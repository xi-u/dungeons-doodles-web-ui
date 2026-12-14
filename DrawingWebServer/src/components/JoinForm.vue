<script setup>
import { ref } from "vue";

// The first screen for a player: pick a name. The server checks the name again; this check only helps the player
const emit = defineEmits(["join"]);
const name = ref("");
const logo = new URL("../assets/img/logo.png", import.meta.url).href;

function submit() {
  const trimmed = name.value.trim();
  if (trimmed) {
    emit("join", trimmed);
  }
}
</script>

<template>
  <img class="logo" :src="logo" alt="Dungeons & Doodles" />

  <form class="panel panel--parchment" @submit.prevent="submit">
    <h2 class="panel__title text-heading">Join the adventure</h2>
    <p class="text-body"><label for="player-name">What's your name?</label></p>
    <input id="player-name" class="input" v-model="name" maxlength="12" autocomplete="nickname" required />
    <button class="btn btn--primary" type="submit">JOIN</button>
  </form>
</template>

<style scoped>
.logo {
  width: min(70vw, 280px);
}

</style>