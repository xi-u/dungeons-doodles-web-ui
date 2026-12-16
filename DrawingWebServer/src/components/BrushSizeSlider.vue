<script setup>
import {computed} from "vue";

const props = defineProps({
  brushSize: {
    type: Number,
    default: 6,
  },
  scale: {
    type: Number,
    default: 1,
  },
});

const emit = defineEmits(["brush-size-change"]);

const PREVIEW_SLOT_SIZE = 40;
const MIN_PREVIEW_DIAMETER = 4;

const previewDiameter = computed(() => {
  const diameter = props.brushSize * props.scale;
  return Math.min(Math.max(diameter, MIN_PREVIEW_DIAMETER), PREVIEW_SLOT_SIZE);
});

function onBrushSizeChange(event) {
  emit("brush-size-change", Number(event.target.value));
}
</script>

<template>
  <div class="brush-size-control">
    <span class="brush-size-preview-slot" aria-hidden="true">
      <span class="brush-size-preview" :style="{ width: previewDiameter + 'px', height: previewDiameter + 'px' }"></span>
    </span>
    <input
      id="brush-size"
      :value="props.brushSize"
      type="range"
      min="2"
      max="30"
      step="1"
      aria-label="Brush size"
      @input="onBrushSizeChange"/>
  </div>
</template>

<style scoped>
.brush-size-control {
  display: flex;
  align-items: center;
  gap: 10px;
  width: min(75vw, 430px);
  color: white;
  text-shadow: -1px -1px 0 #000, 1px -1px 0 #000,
  -1px 1px 0 #000, 1px 1px 0 #000;
  font-weight: 700;
}

.brush-size-preview-slot {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
}

.brush-size-preview {
  flex: none;
  display: block;
  border-radius: 50%;
  background: linear-gradient(145deg, #ffe18a, #e5a52e 60%, #a96316);
  border: 2px solid #704015;
  box-shadow: 0 2px 5px #0006;
}

#brush-size {
  margin: 0;
  flex: 1;
  height: 8px;
  appearance: none;
  -webkit-appearance: none;
  background: #3b2113;
  border: 1px solid #8b5a2b;
  border-radius: 10px;
  outline: none;
  cursor: pointer;
}

#brush-size::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: linear-gradient(145deg, #ffe18a, #e5a52e 60%, #a96316);
  border: 2px solid #704015;
  box-shadow: 0 2px 5px #0006;
  cursor: grab;
}

#brush-size::-webkit-slider-thumb:active {
  cursor: grabbing;
  box-shadow: 0 0 8px #f5bd4f99;
}

#brush-size::-moz-range-thumb {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: linear-gradient(145deg, #ffe18a, #e5a52e 60%, #a96316);
  border: 2px solid #704015;
  box-shadow: 0 2px 5px #0006;
  cursor: grab;
}

#brush-size:focus-visible {
  outline: 2px solid #ffd66b;
  outline-offset: 5px;
}
</style>
