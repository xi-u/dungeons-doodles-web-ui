<script setup>
import { useInkMeter } from "../composables/useInkMeter";

const { inkCurrent, inkMax, inkPercent, characterCreated } = useInkMeter();
</script>

<template>
  <aside v-if="characterCreated" class="ink-hud" aria-label="Ink meter" role="group">
    <div class="ink-header">
      <span class="ink-label">Ink</span>
      <span class="ink-value" aria-live="polite">
        {{ Math.round(inkCurrent) }}/{{ Math.round(inkMax) }}
      </span>
    </div>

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
    </div>
  </aside>
</template>

<style scoped>
.ink-hud {
  position: fixed;
  top: 12px;
  left: 12px;
  z-index: 9999;
  width: min(210px, calc(100vw - 96px));
  padding: 6px 10px 8px;
  border: 2px solid #d5a448;
  border-radius: 10px;
  background: linear-gradient(180deg, #4b2b11 0%, #261407 100%);
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.65);
  color: #e2d6bc;
  font-family: "Playfair", serif;
  pointer-events: none;
}

.ink-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 5px;
  font-size: 0.85rem;
  line-height: 1.1;
}

.ink-label {
  color: #ffe18c;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.ink-value {
  font-family: "InkFree", "Playfair", serif;
  font-variant-numeric: tabular-nums;
  color: #f3e8cf;
}

.ink-track {
  position: relative;
  width: 100%;
  height: 14px;
  border: 1px solid #8f6524;
  border-radius: 999px;
  background: #140a04;
  box-shadow: inset 0 2px 5px rgba(0, 0, 0, 0.75);
  overflow: hidden;
}

.ink-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #1d3557 0%, #3a6ea5 55%, #6aa6d8 100%);
  transition: width 180ms ease-out;
}
</style>