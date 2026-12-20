<script setup>
import { computed, ref, watch } from "vue";
import InkBar from "./InkBar.vue";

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
  <InkBar />
  <form class="panel panel--parchment" @submit.prevent="submit">
    <h2 class="panel__title text-heading"><label for="answer">{{ headerText }}</label></h2>
    <p class="text-body">Look at the big screen and type your idea</p>
    <!-- Enter sends: an answer is one line, the box only wraps it -->
    <textarea
        id="answer"
        class="input"
        v-model="text"
        :maxlength="MAX_LENGTH"
        rows="3"
        required
        autocomplete="off"
        @keydown.enter.prevent="submit"/>
    <p class="counter text-body">{{ text.length }} / {{ MAX_LENGTH }}</p>
    <button class="btn btn--primary" type="submit">SEND TO GAME</button>
  </form>
</template>

<style scoped>
textarea {
  margin: 12px 0 4px;
  resize: none;
}

.counter {
  text-align: right;
  margin-bottom: 14px;
}
</style>