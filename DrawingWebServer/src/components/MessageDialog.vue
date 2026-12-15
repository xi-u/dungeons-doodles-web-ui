<script setup>
// A pop-up with one message and an OK button, for errors the player has to notice (game full, already started…).
// Same look as the clear-canvas dialog: parchment with the wooden border over a dark backdrop
const props = defineProps({
  message: { type: String, required: true },
});

const emit = defineEmits(["close"]);
</script>

<template>
  <div class="backdrop" role="alertdialog" aria-modal="true" aria-labelledby="message-dialog-title"
       aria-describedby="message-dialog-text">
    <div class="panel panel--parchment">
      <h2 id="message-dialog-title" class="panel__title text-heading">Oops</h2>
      <p id="message-dialog-text" class="text-body">{{ props.message }}</p>
      <button type="button" class="btn btn--primary" autofocus @click="emit('close')">OK</button>
    </div>
  </div>
</template>

<style scoped>
.panel p {
  margin: 0 0 18px;
  line-height: 1.5;
}
</style>
