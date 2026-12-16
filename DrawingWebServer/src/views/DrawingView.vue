<script setup>
import { computed, onMounted, ref, watch } from "vue";
import BrushToolbar from "../components/BrushToolbar.vue";
import ClearCanvasDialog from "../components/ClearCanvasDialog.vue";
import DrawingCanvas from "../components/DrawingCanvas.vue";
import { useDrawingTools } from "../composables/useDrawingTools";

// The drawing screen. It doesn't talk to the server: it hands the finished drawing up to GameView.
// As a sketchpad (secondsLeft is null) it shows no countdown.
const props = defineProps({
  secondsLeft: {
    type: Number,
    default: null,
  },
});

const emit = defineEmits(["submit"]);

// Define a ref for the DrawingCanvas component to access its methods
const drawingCanvasRef = ref(null);
const canUndo = ref(false);
const canRedo = ref(false);
const canvasScale = ref(1);

const { tool, brushSize, showClearDialog, updateTool, openClearDialog, closeClearDialog } = useDrawingTools();

const headerText = computed(() => {
  if (props.secondsLeft === null) return "Let your creativity flow! Draw and send it to the game!";
  return props.secondsLeft > 0 ? `Draw! ${props.secondsLeft} seconds left` : "Time's up! Sending your drawing…";
});

// Automatically submit the drawing when the timer reaches zero
function submitWhenTimeIsUp() {
  if (props.secondsLeft === 0) {
    drawingCanvasRef.value?.submitDrawing();
  }
}

// Watch for changes in secondsLeft and call submitWhenTimeIsUp when it reaches zero
watch(() => props.secondsLeft, submitWhenTimeIsUp);
onMounted(submitWhenTimeIsUp);

// Handle tool change event from the BrushToolbar component
function handleToolChange(value) {
  updateTool(value);
}

// Handle brush size change event from the BrushToolbar component
function handleBrushSizeChange(value) {
  brushSize.value = value;
}

function handleHistoryChange(state) {
  canUndo.value = state.canUndo;
  canRedo.value = state.canRedo;
}

// Handle confirm event from the ClearCanvasDialog component
function handleClearDialogConfirm() {
  if (drawingCanvasRef.value) {
    drawingCanvasRef.value.resetCanvas();
  }

  closeClearDialog();
}
</script>

<template>
  <section class="drawing">
    <p class="header text-heading">{{ headerText }}</p>

    <BrushToolbar
      :tool="tool"
      :brush-size="brushSize"
      :can-undo="canUndo"
      :can-redo="canRedo"
      :scale="canvasScale"
      @tool-change="handleToolChange"
      @clear="openClearDialog()"
      @brush-size-change="handleBrushSizeChange"
      @undo="drawingCanvasRef?.undo()"
      @redo="drawingCanvasRef?.redo()"/>

    <DrawingCanvas
      ref="drawingCanvasRef"
      :tool="tool"
      :brush-size="brushSize"
      @history-change="handleHistoryChange"
      @scale-change="canvasScale = $event"
      @submit="(png) => emit('submit', png)"/>

    <div class="buttons">
      <button class="btn btn--primary" id="send" type="button" @click="drawingCanvasRef?.submitDrawing()">SEND TO GAME</button>
    </div>

    <ClearCanvasDialog
      v-if="showClearDialog"
      @confirm="handleClearDialogConfirm"
      @cancel="closeClearDialog()"/>
  </section>
</template>

<style scoped>
.drawing :deep(#canvas) {
  width: min(95vw, 720px);
  height: min(95vw, 720px);
}

.drawing {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.header {
  text-align: center;
  margin-bottom: 26px;
}

.buttons {
  width: min(88vw, 360px);
}
</style>
