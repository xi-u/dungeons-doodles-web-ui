<!--
This is the main entry point for the Vue.js application. It uses the router-view component to render the
appropriate view based on the current route.

The router-view component is a placeholder that will be replaced by the matched component for the current route.
(Router is defined in src/router/index.js)
-->

<script setup>
import { computed } from "vue";
import InkBar from "./components/InkBar.vue";
import { activeScreen, playerProfile } from "./composables/useGameSession";

const showHud = computed(() => {
  const portraitReady = Boolean(playerProfile.value?.portrait);
  const inGameScreen =
    activeScreen.value !== "connecting" &&
    activeScreen.value !== "error" &&
    activeScreen.value !== "join" &&
    activeScreen.value !== "customization";

  return portraitReady || inGameScreen;
});
</script>

<template>
  <InkBar v-if="showHud" />

  <aside
    v-if="playerProfile?.portrait && activeScreen !== 'customization'"
    class="player-hud-badge"
    aria-label="Your character portrait"
  >
    <img :src="playerProfile.portrait" :alt="playerProfile.name || 'Your character portrait'" />
  </aside>

  <router-view />
</template>

<style scoped>
.player-hud-badge {
  position: fixed;
  top: 12px;
  right: 12px;
  z-index: 9999;
  width: 56px;
  height: 56px;
  padding: 2px;
  border: 2px solid #d5a448;
  border-radius: 10px;
  background: #291507;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.65);
  overflow: hidden;
  pointer-events: none;
}

.player-hud-badge img {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: 7px;
  object-fit: contain;
}
</style>