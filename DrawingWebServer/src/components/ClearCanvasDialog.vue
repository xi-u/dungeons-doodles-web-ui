<script setup>
// This is the clear canvas dialog component. It displays a confirmation dialog when the user clicks the clear button in the brush toolbar.

// The parent component (DrawingView) can listen to the confirm and cancel events emitted by this component to either
// clear the canvas or close the dialog without clearing the canvas.
const emit = defineEmits(["confirm", "cancel"]);
</script>

<template>
  <div id="clear-dialog" class="backdrop" role="dialog" aria-modal="true" aria-labelledby="clear-dialog-title"
       @click="(event) => { if (event.target === event.currentTarget) emit('cancel'); }">
    <div class="panel panel--parchment">
      <h2 id="clear-dialog-title" class="panel__title text-heading">Clear canvas?</h2>
      <p class="text-body">Are you sure you want to clear the entire canvas?</p>
      <div class="dialog-actions">
        <button type="button" class="btn btn--small" id="clear-cancel" @click="emit('cancel')">Cancel</button>
        <button type="button" class="btn btn--small btn--danger" id="clear-confirm" @click="emit('confirm')">Clear</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.panel p {
  margin: 0 0 18px;
  line-height: 1.5;
}

.dialog-actions {
  display: flex;
  justify-content: center;
  gap: 12px;
}
</style>
