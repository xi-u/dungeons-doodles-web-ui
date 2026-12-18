<script setup>
// Confirmation dialog shown before the character sheet is saved and the player is marked ready.
// The parent component (CharacterCustomization) listens to the confirm and cancel events to either
// proceed with saving the character or close the dialog without saving.
const emit = defineEmits(["confirm", "cancel"]);
</script>

<template>
  <div id="save-dialog" class="backdrop" role="dialog" aria-modal="true" aria-labelledby="save-dialog-title"
       @click="(event) => { if (event.target === event.currentTarget) emit('cancel'); }">
    <div class="panel panel--parchment">
      <h2 id="save-dialog-title" class="panel__title text-heading">Save character?</h2>
      <p class="text-body">Are you sure you want to save your character and mark yourself as ready?</p>
      <div class="dialog-actions">
        <button type="button" class="btn btn--small" id="save-cancel" @click="emit('cancel')">Cancel</button>
        <button type="button" class="btn btn--small btn--primary" id="save-confirm"
                @click="emit('confirm')">Save</button>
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
