import { DRAWING_SIZE, MAX_ANSWER_LENGTH, MAX_NAME_LENGTH, MAX_PHONES_PER_SESSION, PUBLIC_BASE_URL } from "./config.js";
import { hash, playerId as newPlayerId, timingSafeEqual, token } from "./sessionStore.js";

// Socket.IO room that holds every phone that joined a session as a player
const playersRoom = sessionId => `players:${sessionId}`;

/**
 * Registers the socket handlers that connect the Unity game, the phones, and the voting.
 */
export function registerSocketHandlers(io, sessionStore) {
    const pendingCustomizations = new Map();
    // the session of this game socket, or null if this socket isn't the registered game
    const gameSessionOf = socket => {
        const session = sessionStore.getSession(socket.data.gameSessionId);
        return session && session.gameSocketId === socket.id ? session : null;
    };

    // The session of this phone socket, or null if the phone isn't joined (anymore)
    const phoneSessionOf = socket => {
        const session = sessionStore.getSession(socket.data.phoneSessionId);
        return session && session.phoneSocketIds.has(socket.id) ? session : null;
    };

    // Sends a phone that comes back the round everyone else is in, and then its own part in it (drew, voted).
    // A drawing or writing round gets only the time that's left
    const replayTo = (socket, session, player) => {
        for (const { event, data, endsAt } of [...session.replay, ...player.replay]) {
            if (endsAt) {
                socket.emit(event, { seconds: Math.max(0, Math.round((endsAt - Date.now()) / 1000)) });
            } else if (event === "vote:open") {
                socket.emit(event, {
                    ...data,
                    seconds: Math.max(0, Math.round((endsAt - Date.now()) / 1000))
                });
            } else {
                socket.emit(event, data);
            }
        }
    };

    // A new round, or the vote ended: what each player did before no longer matters to a phone that comes back
    const forgetPlayerReplays = session => {
        for (const player of session.players.values()) {
            player.replay = [];
        }
    };

    // The host started a drawing or writing round: tell every player how long they have
    const openRound = (socket, event, data) => {
        const session = gameSessionOf(socket);
        if (!session) {
            return;
        }

        const seconds = Number(data?.seconds) || 0;
        // A phone that comes back during this round gets only the time that's left
        session.replay = [{ event, endsAt: Date.now() + seconds * 1000 }];
        forgetPlayerReplays(session);
        io.to(playersRoom(socket.data.gameSessionId)).emit(event, { seconds });
    };

    // The host says whether one player's drawing or answer counted; tell only that phone
    const sendResult = (socket, event, data) => {
        const player = gameSessionOf(socket)?.players.get(data?.playerId);
        if (!player) {
            return;
        }

        const message = { accepted: data.accepted === true };
        // Remembered, so after a refresh this player sees "it's in" instead of an empty canvas or text box
        if (message.accepted) {
            player.replay = [{ event, data: message }];
        }

        if (player.socketId) {
            io.to(player.socketId).emit(event, message);
        }
    };

    io.on("connection", socket => {
        console.log("Socket.IO client connected:", socket.id);

        // Unity registers; only the host says it accepts phone players
        socket.on("game:register", (data, ack = () => {}) => {
            if (!data || typeof data.gameToken !== "string" || data.gameToken.length < 32) {
                return ack({ ok: false, error: "Invalid game token" });
            }

            const { sessionId, webToken } = sessionStore.createSession(socket.id, data.gameToken, data.acceptsPlayers === true);
            socket.data.gameSessionId = sessionId;

            ack({
                ok: true,
                sessionId,
                webToken,
                url: `${PUBLIC_BASE_URL}/?s=${encodeURIComponent(sessionId)}&t=${encodeURIComponent(webToken)}`
            });

            console.log("Unity game registered with session ID:", sessionId);
        });

        // A phone logs in to a session with the token from the QR code
        socket.on("phone:join", (data, ack = () => {}) => {
            const session = sessionStore.getSession(data && data.sessionId);

            if (!session || !timingSafeEqual(session.webHash, hash(data?.webToken ?? ""))) {
                return ack({ ok: false, error: "This QR code has expired. Scan a new code." });
            }

            if (session.phoneSocketIds.size >= MAX_PHONES_PER_SESSION) {
                return ack({ ok: false, error: "This game is full." });
            }

            session.phoneSocketIds.add(socket.id);
            socket.data.phoneSessionId = data.sessionId;

            ack({ ok: true, acceptsPlayers: session.acceptsPlayers });
        });

        // A player who lost the connection (refresh, locked screen) comes back as the same player
        socket.on("player:rejoin", (data, ack = () => {}) => {
            const session = phoneSessionOf(socket);
            const player = session?.players.get(data?.playerId);

            // Same check as the web token: compare hashes in constant time. A connection that's already a player can't switch
            if (!player || socket.data.playerId || typeof data.rejoinToken !== "string" ||
                !timingSafeEqual(player.rejoinHash, hash(data.rejoinToken))) {
                return ack({ ok: false, error: "Join as a new player" });
            }

            // The newest connection wins: the same player still open in an old tab gets closed
            const oldSocketId = player.socketId;
            player.socketId = socket.id;
            io.sockets.sockets.get(oldSocketId)?.disconnect(true);

            socket.data.playerId = data.playerId;
            socket.data.rejoinToken = data.rejoinToken;
            socket.join(playersRoom(socket.data.phoneSessionId));
            io.to(session.gameSocketId).emit("player:back", { playerId: data.playerId });

            ack({ ok: true });
            replayTo(socket, session, player);
        });

        // A logged-in phone becomes a player; the server makes the ID and a rejoin token
        socket.on("player:join", (data, ack = () => {}) => {
            const session = phoneSessionOf(socket);
            if (!session) {
                return ack({ ok: false, error: "Not connected" });
            }

            if (!session.acceptsPlayers) {
                return ack({ ok: false, error: "This game doesn't accept phone players" });
            }

            const name = typeof data?.name === "string" ? data.name.trim() : "";
            if (name.length === 0 || name.length > MAX_NAME_LENGTH) {
                return ack({ ok: false, error: `Name must be 1-${MAX_NAME_LENGTH} characters` });
            }

            // Joining twice from the same connection keeps the same player
            if (!socket.data.playerId) {
                // The host says how many players still fit: 0 when the lobby is full or the game has started
                if (session.slotsLeft <= 0) {
                    return ack({ ok: false, error: "This game is full or has already started." });
                }

                // Count down right away, so phones joining at the same moment can't all slip in before the host answers
                session.slotsLeft--;
                socket.data.playerId = newPlayerId();
                // The phone keeps this token to come back as itself; the session stores only its hash, like the web token
                socket.data.rejoinToken = token();
                session.players.set(socket.data.playerId, { socketId: socket.id, rejoinHash: hash(socket.data.rejoinToken), replay: [] });
                socket.join(playersRoom(socket.data.phoneSessionId));
                io.to(session.gameSocketId).emit("player:joined", { playerId: socket.data.playerId, name });
            }

            ack({ ok: true, playerId: socket.data.playerId, rejoinToken: socket.data.rejoinToken });
        });

        // The catalog comes from Unity's active scene, not from a copy maintained by the web UI.
        socket.on("customization:open", data => {
            const session = gameSessionOf(socket);
            if (!session || !Array.isArray(data?.classes) || !Array.isArray(data?.races) ||
                !Array.isArray(data?.genders)) {
                return;
            }

            const message = { classes: data.classes, races: data.races, genders: data.genders };
            session.replay = [{ event: "customization:open", data: message }];
            forgetPlayerReplays(session);
            io.to(playersRoom(socket.data.gameSessionId)).emit("customization:open", message);
        });

        // Submission of a character from a phone is sent to Unity, which can accept or reject it.
        socket.on("customization:submit", (data, ack = () => {}) => {
            const session = phoneSessionOf(socket);
            const player = session?.players.get(socket.data.playerId);
            const catalog = session?.replay.find(item => item.event === "customization:open")?.data;

            // The player must be joined, and the catalog must be open, to submit a character. A player can submit only once.
            if (!player || player.socketId !== socket.id || !catalog) {
                return ack({ ok: false, error: "Character customization is not available." });
            }

            // The player can submit only once, and Unity can reject it. A replayed submission is ignored, so a refresh doesn't let a player submit again.
            if (player.customizationPending || player.replay.some(item => item.event === "customization:result" && item.data.accepted)) {
                return ack({ ok: false, error: "Your character has already been submitted." });
            }

            // Validate the character choices and portrait. The portrait must be a base64 PNG, and the pronouns must be a string of reasonable length.
            if (!catalog.classes.some(option => option.name === data?.className) ||
                !catalog.races.some(option => option.name === data?.raceName) ||
                !catalog.genders.some(option => option.name === data?.gender) ||
                typeof data?.pronouns !== "string" || data.pronouns.length > 40 ||
                typeof data?.color !== "string" || !/^#[0-9a-fA-F]{6}$/.test(data.color) ||
                typeof data?.portrait !== "string" || !/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(data.portrait) ||
                data.portrait.length > 500000) {
                return ack({ ok: false, error: "Please check your character choices and portrait." });
            }

            // The Unity game must be connected to receive the customization.
            if (!io.sockets.sockets.get(session.gameSocketId)) {
                return ack({ ok: false, error: "Unity game is offline." });
            }

            // The player is now waiting for Unity to accept or reject the customization.
            // A timeout is set in case Unity doesn't respond.
            const requestId = token();
            player.customizationPending = requestId;
            const timer = setTimeout(() => {
                pendingCustomizations.delete(requestId);
                if (player.customizationPending !== requestId) {
                    return;
                }
                player.customizationPending = null;
                if (player.socketId) {
                    io.to(player.socketId).emit("customization:result", {
                        accepted: false, error: "Unity did not respond. Please try again."
                    });
                }
            }, 15000);
            timer.unref();

            // Store the pending customization so that when Unity responds, we can match it to the player and session.
            pendingCustomizations.set(requestId, { session, player, timer });
            io.to(session.gameSocketId).emit("customization:received", {
                requestId, playerId: socket.data.playerId, className: data.className,
                raceName: data.raceName, gender: data.gender, pronouns: data.pronouns.trim(), color: data.color.toLowerCase(),
                pngBase64: data.portrait.slice("data:image/png;base64,".length)
            });
            ack({ ok: true });
        });

        // Unity accepted or rejected a player's customization; tell only that phone
        socket.on("customization:result", data => {
            const session = gameSessionOf(socket);
            const pending = pendingCustomizations.get(data?.requestId);
            if (!session || !pending || pending.session !== session) {
                return;
            }
            clearTimeout(pending.timer);
            pendingCustomizations.delete(data.requestId);
            pending.player.customizationPending = null;
            const message = { accepted: data.accepted === true, error: data.error };
            if (message.accepted) {
                pending.player.replay = [{ event: "customization:result", data: message }];
            }
            if (pending.player.socketId) {
                io.to(pending.player.socketId).emit("customization:result", message);
            }
        });

        // Unity closed the customization catalog; tell every phone that joined this session
        socket.on("customization:close", () => {
            const session = gameSessionOf(socket);
            if (!session || !session.replay.some(item => item.event === "customization:open")) {
                return;
            }
            for (const [requestId, pending] of pendingCustomizations) {
                if (pending.session !== session) {
                    continue;
                }
                clearTimeout(pending.timer);
                pending.player.customizationPending = null;
                pendingCustomizations.delete(requestId);
            }
            session.replay = [];
            forgetPlayerReplays(session);
            io.to(playersRoom(socket.data.gameSessionId)).emit("customization:close");
        });

        // Unchanged, except that every joined phone may now send a drawing
        socket.on("drawing:submit", (data, ack = () => {}) => {
            const session = phoneSessionOf(socket);
            if (!session) {
                return ack({ ok: false, error: "Not connected" });
            }

            if (!data || typeof data.png !== "string" || !data.png.startsWith("data:image/png;base64,")) {
                return ack({ ok: false, error: "Expected a PNG image" });
            }

            const game = io.sockets.sockets.get(session.gameSocketId);
            if (!game) {
                sessionStore.deleteSession(socket.data.phoneSessionId);
                return ack({ ok: false, error: "Unity game is offline" });
            }

            const pngBase64 = data.png.slice("data:image/png;base64,".length);

            if (socket.data.playerId) {
                // A player's drawing is their submission. Like a vote, the player ID comes from this connection
                game.emit("drawing:submitted", { playerId: socket.data.playerId, pngBase64 });
            } else {
                // A phone that isn't a player is still a sketchpad for its Unity instance, like before
                game.emit("drawing:received", { pngBase64, width: DRAWING_SIZE.width, height: DRAWING_SIZE.height });
            }

            ack({ ok: true });
        });

        // A player votes; the server adds who it is
        socket.on("vote:submit", (data, ack = () => {}) => {
            const session = phoneSessionOf(socket);
            if (!session || !socket.data.playerId) {
                return ack({ ok: false, error: "Join as a player first" });
            }

            if (!Number.isInteger(data?.slot)) {
                return ack({ ok: false, error: "Expected a slot number" });
            }

            // The player ID comes from this connection, never from the message, so a phone can't vote as someone else
            io.to(session.gameSocketId).emit("vote:received", { playerId: socket.data.playerId, slot: data.slot });
            ack({ ok: true });
        });

        // A player typed their answer; like a vote, the server adds who it is
        socket.on("answer:submit", (data, ack = () => {}) => {
            const session = phoneSessionOf(socket);
            if (!session || !socket.data.playerId) {
                return ack({ ok: false, error: "Join as a player first" });
            }

            // Cleaned like Unity's VoteManager.CleanAnswer. The phone gets this text back, to find its own answer in the vote
            const text = typeof data?.text === "string" ? data.text.replace(/\s+/g, " ").trim() : "";
            if (text.length === 0 || text.length > MAX_ANSWER_LENGTH) {
                return ack({ ok: false, error: `Your answer must be 1-${MAX_ANSWER_LENGTH} characters` });
            }

            io.to(session.gameSocketId).emit("answer:submitted", { playerId: socket.data.playerId, text });
            ack({ ok: true, text });
        });

        // The host opens a vote; tell every player of this session
        socket.on("vote:open", data => {
            const session = gameSessionOf(socket);
            if (!session || !Array.isArray(data?.options)) {
                return;
            }

            const message = {
                options: data.options,
                // Fase 2: the drawing in each slot as base64 PNG, or null for a text option
                images: Array.isArray(data.images) ? data.images : [],
                seconds: Math.max(0, Number(data.seconds) || 0)
            };
            // A new round: a phone that comes back gets this vote
            session.replay = [{
                event: "vote:open",
                data: message,
                endsAt: Date.now() + message.seconds * 1000
            }];
            forgetPlayerReplays(session);
            io.to(playersRoom(socket.data.gameSessionId)).emit("vote:open", message);
        });

        // The host says whether one player's vote counted; tell only that phone
        socket.on("vote:result", data => {
            const player = gameSessionOf(socket)?.players.get(data?.playerId);
            if (!player) {
                return;
            }

            const message = { accepted: data.accepted === true, slot: data.slot };
            // Remembered, so after a refresh this player sees their vote instead of a fresh choice
            if (message.accepted) {
                player.replay = [{ event: "vote:result", data: message }];
            }

            if (player.socketId) {
                io.to(player.socketId).emit("vote:result", message);
            }
        });

        // The host picked a winner; tell every player of this session
        socket.on("vote:winner", data => {
            const session = gameSessionOf(socket);
            if (!session) {
                return;
            }

            const message = { slot: data?.slot };
            // Added after the vote, so a phone that comes back also gets the options and drawings to show the winner
            session.replay.push({ event: "vote:winner", data: message });
            // The result screen shows the winner; "vote counted" after it would only overwrite the status
            forgetPlayerReplays(session);
            io.to(playersRoom(socket.data.gameSessionId)).emit("vote:winner", message);
        });

        // The host says how many new players still fit
        socket.on("lobby:state", data => {
            const session = gameSessionOf(socket);
            if (!session || !Number.isInteger(data?.slotsLeft)) {
                return;
            }

            session.slotsLeft = data.slotsLeft;
        });

        // The host started a round, or says whether one player's drawing or typed answer counted
        socket.on("drawing:open", data => openRound(socket, "drawing:open", data));
        socket.on("answer:open", data => openRound(socket, "answer:open", data));
        socket.on("drawing:result", data => sendResult(socket, "drawing:result", data));
        socket.on("answer:result", data => sendResult(socket, "answer:result", data));

        // Clean up when a game or a phone disconnects
        socket.on("disconnect", () => {
            if (gameSessionOf(socket)) {
                sessionStore.deleteSession(socket.data.gameSessionId);
            }

            const session = phoneSessionOf(socket);
            session?.phoneSocketIds.delete(socket.id);

            // Tell the host, unless a newer connection of this player already took over (another tab, or a rejoin)
            const player = session?.players.get(socket.data.playerId);
            if (player?.socketId === socket.id) {
                player.socketId = null;
                io.to(session.gameSocketId).emit("player:left", { playerId: socket.data.playerId });
            }
        });
    });

    // Remove expired sessions every 60 seconds
    setInterval(() => {
        sessionStore.pruneExpired();
    }, 60_000).unref();
}