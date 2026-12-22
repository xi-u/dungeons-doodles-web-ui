<script setup>
import { useInkMeter } from "../composables/useInkMeter";

const { inkCurrent, inkMax, inkPercent, characterCreated } = useInkMeter();
const inkIconUrl = new URL("../assets/img/ink.png", import.meta.url).href;
</script>

<template>
  <div v-if="characterCreated" class="ink-bar" aria-label="Ink meter" role="group">
    <div
      class="ink-track"
      role="progressbar"
      :aria-valuenow="Math.round(inkCurrent)"
      :aria-valuemin="0"
      :aria-valuemax="Math.round(inkMax)"
    >
      <div
        class="ink-fill"
        :style="{ width: `${Math.min(100, Math.max(0, inkPercent))}%` }"
      />

      <div class="ink-content">
        <img
          :src="inkIconUrl"
          alt=""
          aria-hidden="true"
          class="ink-icon"
        />
        <span class="ink-value" aria-live="polite">
          {{ Math.round(inkCurrent) }}/{{ Math.round(inkMax) }}
        </span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.ink-bar {
  position: fixed;
  top: 12px;
  left: 12px;
  z-index: 9999;
  width: min(230px, calc(100vw - 24px));
  pointer-events: none;
}

.ink-track {
  position: relative;
  height: 22px;
  background: #0d0b0a;
  border: 1px solid rgba(255, 255, 255, 0.16);
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.55);
  overflow: hidden;
}

.ink-fill {
  position: absolute;
  inset: 0 auto 0 0;
  background: #171514;
  transition: width 160ms ease-out;
}

.ink-content {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  height: 100%;
  padding: 0 8px;
  gap: 8px;
  color: #f3ece0;
}

.ink-icon {
  flex: none;
  width: 14px;
  height: 14px;
  object-fit: contain;
  opacity: 0.95;
}

.ink-value {
  flex: 1;
  text-align: center;
  font-family: "InkFree", "Playfair", serif;
  font-size: 0.92rem;
  font-style: italic;
  font-variant-numeric: tabular-nums;
  line-height: 1;
  letter-spacing: 0.03em;
}
</style>