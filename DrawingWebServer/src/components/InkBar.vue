<script setup>
import { useInkMeter } from "../composables/useInkMeter";

const { inkCurrent, inkMax, inkPercent, characterCreated } = useInkMeter();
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
        <svg
          class="ink-nib"
          viewBox="0 0 16 16"
          width="13"
          height="13"
          aria-hidden="true"
        >
          <path
            d="M12.7 1.3a1 1 0 0 1 1.4 0l.6.6a1 1 0 0 1 0 1.4L7.4 10.6 5 11.4l.8-2.4 6.9-7.7ZM3 12.2l.8.8-2.3.9.6-2.4.9.7Z"
            fill="currentColor"
          />
        </svg>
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

.ink-nib {
  flex: none;
  opacity: 0.9;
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