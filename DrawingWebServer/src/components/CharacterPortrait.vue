<script setup>
import {ref} from "vue";
import BrushToolbar from "./BrushToolbar.vue";
import BrushSizeSlider from "./BrushSizeSlider.vue";
import ClearCanvasDialog from "./ClearCanvasDialog.vue";
import DrawingCanvas from "./DrawingCanvas.vue";
import {useDrawingTools} from "../composables/useDrawingTools";

// A component that allows the user to draw a character portrait. It includes a brush toolbar,
// a drawing canvas, and a clear canvas dialog.

defineEmits(["change", "submit"]);
const canvas = ref(null);
const canUndo = ref(false);
const canRedo = ref(false);
const canvasScale = ref(1);
const {tool, brushSize, showClearDialog, updateTool, openClearDialog, closeClearDialog} = useDrawingTools();

// Submit the drawing by calling the submitDrawing method on the DrawingCanvas component
function submitDrawing() {
  canvas.value?.submitDrawing();
}

// Handle history change event from the DrawingCanvas component
function handleHistoryChange(state) {
  canUndo.value = state.canUndo;
  canRedo.value = state.canRedo;
}

defineExpose({submitDrawing});
</script>

<template>
  <section class="portrait-section">
    <h2>Draw your portrait</h2>
    <BrushToolbar :tool="tool" :brush-size="brushSize" :can-undo="canUndo" :can-redo="canRedo"
                  :show-size-slider="false" @tool-change="updateTool" @brush-size-change="brushSize = $event"
                  @clear="openClearDialog" @undo="canvas?.undo()" @redo="canvas?.redo()"/>
    <DrawingCanvas class="drawing-canvas" ref="canvas" :tool="tool" :brush-size="brushSize"
                   @change="$emit('change', $event)" @submit="$emit('submit', $event)"
                   @history-change="handleHistoryChange" @scale-change="canvasScale = $event"/>
    <BrushSizeSlider :brush-size="brushSize" :scale="canvasScale" @brush-size-change="brushSize = $event"/>
    <ClearCanvasDialog v-if="showClearDialog" @confirm="canvas?.resetCanvas(); closeClearDialog()"
                       @cancel="closeClearDialog"/>
  </section>
</template>

<style scoped>
.portrait-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.portrait-section h2 {
  width: 100%;
  margin: 0;
  color: #E2D6BC;
  font: 1.65rem "Playfair", serif;
  text-shadow: none;
}

.portrait-section :deep(#canvas) {
  width: clamp(140px, calc(100dvh - 400px), min(80vw, 380px));
  height: clamp(140px, calc(100dvh - 400px), min(80vw, 380px));
}

@media (max-width: 650px) {
  .portrait-section h2 {
    font-size: 1.35rem;
  }
}
</style>
