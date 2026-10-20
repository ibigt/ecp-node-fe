<template>
  <div class="polygon-fence-editor">
    <div ref="canvasRef" class="fence-canvas" @click="addPoint">
      <img v-if="streamUrl && !imageFailed" :src="streamUrl" alt="摄像头围栏预览" @error="imageFailed = true" />
      <div v-else class="fence-empty">当前摄像头暂无可用预览</div>
      <svg class="fence-layer" viewBox="0 0 1 1" preserveAspectRatio="none">
        <polygon
          v-if="points.length >= 3"
          :points="svgPoints"
          fill="rgba(37, 99, 235, 0.2)"
          stroke="#2563eb"
          stroke-width="0.004"
          stroke-dasharray="0.012 0.008"
          vector-effect="non-scaling-stroke"
        />
        <polyline
          v-else-if="points.length >= 2"
          :points="svgPoints"
          fill="none"
          stroke="#2563eb"
          stroke-width="0.004"
          vector-effect="non-scaling-stroke"
        />
        <g v-for="(point, index) in points" :key="index">
          <circle :cx="point[0]" :cy="point[1]" r="0.009" fill="#fff" stroke="#2563eb" stroke-width="0.004" />
        </g>
      </svg>
      <div v-if="points.length === 0" class="fence-guide">{{ readonly ? '暂无围栏点位' : '点击画面添加围栏顶点' }}</div>
    </div>
    <div class="fence-toolbar">
      <span class="fence-status" :class="{ complete: points.length >= 3 }">
        <i />
        {{ points.length >= 3 ? `${points.length} 点围栏已完成` : `${points.length} 个点，至少需要 3 个` }}
      </span>
      <div class="fence-actions">
        <el-button size="small" text @click="showPointData = !showPointData">
          {{ showPointData ? '收起点位' : (readonly ? '查看点位' : '编辑点位') }}
        </el-button>
        <el-button v-if="!readonly" size="small" text :disabled="points.length === 0" @click="undo">撤销</el-button>
        <el-button v-if="!readonly" size="small" text type="danger" :disabled="points.length === 0" @click="clear">清空</el-button>
      </div>
    </div>
    <div v-if="showPointData" class="point-data-panel" :class="{ invalid: pointTextError }">
      <div class="point-data-header">
        <strong>点位数据</strong>
        <span>{{ points.length }} 个点</span>
      </div>
      <el-input
        v-model="pointText"
        :readonly="readonly"
        type="textarea"
        :autosize="{ minRows: 4, maxRows: 6 }"
        resize="vertical"
        spellcheck="false"
        placeholder="例如：[[0.1, 0.2], [0.8, 0.2], [0.8, 0.8]]"
        @focus="editingPointText = true"
        @input="handlePointTextInput"
        @blur="finishPointTextEditing"
      />
      <div class="point-data-message" :class="{ error: pointTextError }">
        {{ pointTextError || (readonly ? '当前为只读模式，点位不可修改。' : '有效 JSON 坐标会立即同步到围栏画面。') }}
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  streamUrl: { type: String, default: '' },
  readonly: { type: Boolean, default: false },
})
const emit = defineEmits(['update:modelValue'])

const canvasRef = ref(null)
const imageFailed = ref(false)
const points = computed(() => (Array.isArray(props.modelValue) ? props.modelValue : []))
const svgPoints = computed(() => points.value.map((point) => `${point[0]},${point[1]}`).join(' '))
const pointText = ref('[]')
const pointTextError = ref('')
const editingPointText = ref(false)
const showPointData = ref(false)

function formatPoints(value) {
  return JSON.stringify(Array.isArray(value) ? value : [], null, 2)
}

watch(() => props.streamUrl, () => {
  imageFailed.value = false
})

watch(
  () => props.modelValue,
  (value) => {
    if (editingPointText.value) return
    pointText.value = formatPoints(value)
    pointTextError.value = ''
  },
  { deep: true, immediate: true },
)

function parsePointText(value) {
  let parsed
  try {
    parsed = JSON.parse(value)
  } catch {
    throw new Error('点位数据不是有效的 JSON 格式')
  }
  if (!Array.isArray(parsed)) throw new Error('点位数据必须是二维数组')
  if (parsed.length > 64) throw new Error('围栏点位不能超过 64 个')
  return parsed.map((point, index) => {
    if (!Array.isArray(point) || point.length !== 2) {
      throw new Error(`第 ${index + 1} 个点必须是 [x, y] 格式`)
    }
    if (typeof point[0] !== 'number' || typeof point[1] !== 'number') {
      throw new Error(`第 ${index + 1} 个点的 x、y 必须是数字`)
    }
    const x = Number(point[0])
    const y = Number(point[1])
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      throw new Error(`第 ${index + 1} 个点包含无效数字`)
    }
    if (x < 0 || x > 1 || y < 0 || y > 1) {
      throw new Error(`第 ${index + 1} 个点超出范围，x、y 必须在 0～1 之间`)
    }
    return [Number(x.toFixed(6)), Number(y.toFixed(6))]
  })
}

function handlePointTextInput(value) {
  if (props.readonly) return
  try {
    const nextPoints = parsePointText(value)
    pointTextError.value = ''
    emit('update:modelValue', nextPoints)
  } catch (error) {
    pointTextError.value = error instanceof Error ? error.message : '点位数据格式无效'
  }
}

function finishPointTextEditing() {
  editingPointText.value = false
  if (!pointTextError.value) pointText.value = formatPoints(props.modelValue)
}

function addPoint(event) {
  if (props.readonly) return
  const rect = canvasRef.value?.getBoundingClientRect()
  if (!rect?.width || !rect?.height || points.value.length >= 64) return
  const x = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width))
  const y = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height))
  emit('update:modelValue', [
    ...points.value,
    [Number(x.toFixed(6)), Number(y.toFixed(6))],
  ])
}

function undo(event) {
  if (props.readonly) return
  event.stopPropagation()
  emit('update:modelValue', points.value.slice(0, -1))
}

function clear(event) {
  if (props.readonly) return
  event.stopPropagation()
  emit('update:modelValue', [])
}
</script>

<style scoped>
.polygon-fence-editor {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 8px;
}

.fence-canvas {
  position: relative;
  height: 300px;
  overflow: hidden;
  border: 1px solid #d7dee8;
  border-radius: 6px;
  background: #0f172a;
  cursor: crosshair;
  user-select: none;
}

.fence-canvas img,
.fence-layer {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.fence-canvas img {
  object-fit: fill;
  pointer-events: none;
}

.fence-layer {
  pointer-events: none;
}

.fence-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: #94a3b8;
  font-size: 13px;
}

.fence-guide {
  position: absolute;
  left: 50%;
  bottom: 16px;
  transform: translateX(-50%);
  padding: 5px 10px;
  border-radius: 999px;
  color: #fff;
  background: rgba(15, 23, 42, 0.72);
  font-size: 12px;
  pointer-events: none;
}

.fence-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  color: #94a3b8;
  font-size: 12px;
}

.fence-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.fence-status i {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #cbd5e1;
}

.fence-status.complete {
  color: #16a34a;
}

.fence-status.complete i {
  background: #22c55e;
}

.fence-actions {
  display: flex;
  align-items: center;
  gap: 2px;
}

.fence-actions :deep(.el-button + .el-button) {
  margin-left: 0;
}

.point-data-panel {
  display: flex;
  padding: 10px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  background: #fafbfd;
  transition: border-color 0.2s, background-color 0.2s;
}

.point-data-panel.invalid {
  border-color: #fca5a5;
  background: #fff7f7;
}

.point-data-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 8px;
}

.point-data-header strong {
  color: #1e293b;
  font-size: 13px;
}

.point-data-header span,
.point-data-message {
  color: #64748b;
  font-size: 12px;
}

.point-data-panel :deep(.el-textarea__inner) {
  color: #334155;
  font-family: Consolas, 'Courier New', monospace;
  font-size: 12px;
  line-height: 1.55;
}

.point-data-message {
  margin-top: 6px;
}

.point-data-message.error {
  color: #dc2626;
}
</style>
