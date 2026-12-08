<script setup>
import { computed, ref, watch } from "vue";

// The typing screen. Like DrawingView it doesn't talk to the server: it hands the answer up to GameView.
// The server and the host check the length again; maxlength only helps the player
const props = defineProps({
  secondsLeft: { type: Number, default: 0 },
});

const emit = defineEmits(["submit"]);

// Same as MAX_ANSWER_LENGTH on the server
const MAX_LENGTH = 60;
const text = ref("");

const headerText = computed(() =>
  props.secondsLeft > 0 ? `What do you do? ${props.secondsLeft} seconds left` : "Time's up! Sending your answer…");

function submit() {
  const trimmed = text.value.trim();
  if (trimmed) {
    emit("submit", trimmed);
  }
}

// Like a drawing: whatever is typed when the timer reaches zero is sent. An empty box sends nothing
watch(() => props.secondsLeft, seconds => {
  if (seconds === 0) submit();
});
</script>

<template>
  <form class="paper-panel" @submit.prevent="submit">
    <h2><label for="answer">{{ headerText }}</label></h2>
    <p>Look at the big screen and type your idea</p>
    <!-- Enter sends: an answer is one line, the box only wraps it -->
    <textarea
        id="answer"
        v-model="text"
        :maxlength="MAX_LENGTH"
        rows="3"
        required
        autocomplete="off"
        @keydown.enter.prevent="submit"/>
    <p class="counter">{{ text.length }} / {{ MAX_LENGTH }}</p>
    <button class="game-button" type="submit">SEND TO GAME</button>
  </form>
</template>

<style scoped>
/* Same look as the name field in JoinForm */
textarea {
  width: 100%;
  margin: 12px 0 4px;
  padding: 12px;
  font: 1.3rem "InkFree";
  color: #3b2113;
  background: #f3e3c3;
  border: 2px solid #8b5a2b;
  border-radius: 8px;
  resize: none;
}

.counter {
  text-align: right;
  margin-bottom: 14px;
}
</style>
