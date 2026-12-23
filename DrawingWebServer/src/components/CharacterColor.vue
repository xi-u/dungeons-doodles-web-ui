<script setup>
// A component that lets the player pick a personal color, using the browser's native color picker plus a few presets.

defineProps({
  modelValue: {type: String, default: "#d5a448"},
  playerName: {type: String, default: ""},
});
defineEmits(["update:modelValue"]);

const presets = ["#e63946", "#f4a261", "#e9c46a", "#2a9d8f", "#4cc9f0", "#4361ee", "#9b5de5", "#f15bb5"];
</script>

<template>
  <div class="color-step">
    <p class="color-hint">Pick your personal color!</p>
    <p class="color-hint-subtitle">Choose one of the presets or click the color picker to select a custom color.</p>
    <label class="color-picker" for="character-color">
      <input id="character-color" type="color" :value="modelValue"
             @input="$emit('update:modelValue', $event.target.value)"/>
      <span class="color-code">{{ modelValue.toUpperCase() }}</span>
    </label>
    <div class="color-presets" role="group" aria-label="Color presets">
      <button v-for="color in presets" :key="color" type="button" class="color-preset"
              :class="{ 'color-preset--active': color === modelValue.toLowerCase() }"
              :style="{ background: color }" :aria-label="`Use color ${color}`"
              @click="$emit('update:modelValue', color)"></button>
    </div>
  </div>
</template>

<style scoped>
.color-hint-subtitle {
  margin: 0;
  font-size: 0.9rem;
  color: #e2d6bc;
  text-align: center;
}

.color-step {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  padding: 8px 0;
  color: #e2d6bc;
  font-family: "Playfair", serif;
}

.color-hint {
  margin: 0;
  text-align: center;
}

.color-picker {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.color-picker input {
  width: 160px;
  height: 160px;
  padding: 0;
  border: 4px solid #d5a448;
  border-radius: 50%;
  background: none;
  cursor: pointer;
}

.color-picker input::-webkit-color-swatch-wrapper {
  padding: 0;
}

.color-picker input::-webkit-color-swatch {
  border: none;
  border-radius: 50%;
}

.color-picker input::-moz-color-swatch {
  border: none;
  border-radius: 50%;
}

.color-code {
  font-family: monospace;
}

.color-presets {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
}

.color-preset {
  width: 40px;
  height: 40px;
  border: 2px solid #281507;
  border-radius: 50%;
  cursor: pointer;
}

.color-preset--active {
  outline: 3px solid #fff;
}

.color-preview {
  margin: 0;
  font: 1.6rem "InkFree", serif;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.8);
}
</style>
