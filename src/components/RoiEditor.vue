<template>
  <div
    ref="rootRef"
    class="roi-editor"
    :class="{ 'is-drawing': drawing }"
    @mousedown.prevent="onMouseDown"
  >
    <img
      v-if="streamUrl"
      :src="streamUrl"
      alt="视频预览"
      referrerpolicy="no-referrer"
      draggable="false"
    />
    <div v-else class="roi-empty">暂无预览画面</div>
    <svg v-if="hasBox" class="roi-layer" aria-hidden="true">
      <rect
        :x="`${normalized.x}%`"
        :y="`${normalized.y}%`"
        :width="`${normalized.w}%`"
        :height="`${normalized.h}%`"
        fill="rgba(37, 99, 235, 0.16)"
        stroke="#2563eb"
        stroke-width="2"
        stroke-dasharray="4 4"
      />
    </svg>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, ref } from 'vue'

const props = defineProps({
  streamUrl: { type: String, default: '' },
  modelValue: {
    type: Object,
    default: () => ({ x: 0, y: 0, w: 0, h: 0 }),
  },
  editable: { type: Boolean, default: true },
})

const emit = defineEmits(['update:modelValue'])

const rootRef = ref(null)
const drawing = ref(false)
const startPoint = ref({ x: 0, y: 0 })

const normalized = computed(() => ({
  x: Number(props.modelValue?.x) || 0,
  y: Number(props.modelValue?.y) || 0,
  w: Number(props.modelValue?.w) || 0,
  h: Number(props.modelValue?.h) || 0,
}))

const hasBox = computed(() => normalized.value.w > 0 && normalized.value.h > 0)

function clamp(value) {
  return Math.min(100, Math.max(0, value))
}

function percentPoint(event) {
  const rect = rootRef.value?.getBoundingClientRect()
  if (!rect?.width || !rect?.height) return { x: 0, y: 0 }
  return {
    x: clamp(((event.clientX - rect.left) / rect.width) * 100),
    y: clamp(((event.clientY - rect.top) / rect.height) * 100),
  }
}

function roundBox(box) {
  return {
    x: Number(box.x.toFixed(1)),
    y: Number(box.y.toFixed(1)),
    w: Number(box.w.toFixed(1)),
    h: Number(box.h.toFixed(1)),
  }
}

function onMouseMove(event) {
  if (!drawing.value) return
  const current = percentPoint(event)
  emit('update:modelValue', roundBox({
    x: Math.min(startPoint.value.x, current.x),
    y: Math.min(startPoint.value.y, current.y),
    w: Math.abs(current.x - startPoint.value.x),
    h: Math.abs(current.y - startPoint.value.y),
  }))
}

function stopDrawing() {
  drawing.value = false
  window.removeEventListener('mousemove', onMouseMove)
  window.removeEventListener('mouseup', stopDrawing)
}

function onMouseDown(event) {
  if (!props.editable || event.button !== 0) return
  drawing.value = true
  startPoint.value = percentPoint(event)
  emit('update:modelValue', { x: startPoint.value.x, y: startPoint.value.y, w: 0, h: 0 })
  window.addEventListener('mousemove', onMouseMove)
  window.addEventListener('mouseup', stopDrawing)
}

onBeforeUnmount(stopDrawing)
</script>

<style scoped>
.roi-editor {
  position: relative;
  overflow: hidden;
  aspect-ratio: 16 / 9;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  background: #0f172a;
  user-select: none;
}

.roi-editor.is-drawing {
  cursor: crosshair;
}

.roi-editor img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  pointer-events: none;
}

.roi-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: #94a3b8;
  font-size: 13px;
}

.roi-layer {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
</style>
