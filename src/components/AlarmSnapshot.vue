<template>
  <div
    ref="viewportEl"
    class="alarm-snapshot"
    :class="{
      'alarm-snapshot--zoomable': zoomable,
      'alarm-snapshot--zoomed': zoomable && scale > 1,
      'alarm-snapshot--panning': panning,
    }"
    @pointerdown="handlePointerDown"
    @pointermove="handlePointerMove"
    @pointerup="handlePointerUp"
    @pointercancel="handlePointerUp"
    @dblclick="handleDoubleClick"
  >
    <div class="alarm-snapshot__stage" :style="stageStyle">
    <img
      v-if="displaySrc"
      ref="imageEl"
      class="alarm-snapshot__image"
      :src="displaySrc"
      :alt="alt"
      :loading="lazy ? 'lazy' : 'eager'"
      decoding="async"
      referrerpolicy="no-referrer"
      draggable="false"
      @load="handleImageLoad"
    />
    <svg
      v-if="laidOutBoxes.length"
      class="alarm-snapshot__overlay"
      :viewBox="`0 0 ${imageSize.width} ${imageSize.height}`"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
    >
      <g>
        <g
          v-for="box in laidOutBoxes"
          v-show="box.labelLayout"
          :key="`label-${box.index}`"
        >
          <rect
            :x="box.labelLayout?.x"
            :y="box.labelLayout?.y"
            :width="box.labelLayout?.width"
            :height="box.labelLayout?.height"
            :fill="box.color"
            rx="2"
          />
          <text
            :x="box.labelLayout?.x + box.labelLayout?.padding"
            :y="box.labelLayout?.y + box.labelLayout?.height / 2"
            fill="#ffffff"
            :font-size="box.labelLayout?.fontSize"
            font-family="Arial, 'Microsoft YaHei', sans-serif"
            font-weight="600"
            dominant-baseline="middle"
          >{{ box.displayLabel }}</text>
        </g>
      </g>
      <!-- 框线最后绘制，始终位于文字标签之上，避免被标签遮挡。 -->
      <g>
        <rect
          v-for="box in laidOutBoxes"
          :key="`box-${box.index}`"
          :x="box.displayRect.x"
          :y="box.displayRect.y"
          :width="box.displayRect.width"
          :height="box.displayRect.height"
          fill="none"
          :stroke="box.color"
          stroke-width="2.5"
          :stroke-dasharray="box.dashPattern"
          vector-effect="non-scaling-stroke"
        />
      </g>
    </svg>
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useAuthenticatedImage } from '@/composables/useAuthenticatedImage'

const emit = defineEmits(['zoomChange'])

const props = defineProps({
  src: {
    type: String,
    required: true,
  },
  lazy: {
    type: Boolean,
    default: false,
  },
  alt: {
    type: String,
    default: '告警抓拍',
  },
  boxes: {
    type: [Object, Array],
    default: null,
  },
  minConfidence: {
    type: Number,
    default: null,
  },
  zoomable: {
    type: Boolean,
    default: false,
  },
})

const MIN_SCALE = 1
const MAX_SCALE = 6
const ZOOM_STEP = 1.12
// 图片未加载或加载失败时按常见抓拍分辨率排版，避免 100×100 坐标系把标签撑满卡片。
const DEFAULT_IMAGE_WIDTH = 1920
const DEFAULT_IMAGE_HEIGHT = 1080
const LABEL_FONT_RATIO = 52

const imageEl = ref(null)
const viewportEl = ref(null)
const displaySrc = useAuthenticatedImage(() => props.src, () => props.lazy, viewportEl)
const scale = ref(1)
const translateX = ref(0)
const translateY = ref(0)
const panning = ref(false)
const panStart = { x: 0, y: 0, tx: 0, ty: 0 }

const stageStyle = computed(() => ({
  transform: `translate(${translateX.value}px, ${translateY.value}px) scale(${scale.value})`,
}))
const imageSize = reactive({
  width: DEFAULT_IMAGE_WIDTH,
  height: DEFAULT_IMAGE_HEIGHT,
})
// 前 15 个检测结果使用不同颜色，超过 15 个后按索引取模循环。
const BOX_COLORS = [
  '#ef4444', // 红
  '#f97316', // 橙
  '#2563eb', // 蓝
  '#a855f7', // 紫
  '#0891b2', // 青
  '#db2777', // 粉
  '#16a34a', // 绿
  '#4f46e5', // 靛蓝
  '#c2410c', // 深橙
  '#0f766e', // 蓝绿
  '#be123c', // 玫红
  '#7e22ce', // 深紫
  '#3f6212', // 橄榄绿
  '#334155', // 蓝灰
  '#a16207', // 金棕
]
const OVERLAP_DASH_PATTERNS = [null, '8 5', '3 4', '12 4 3 4']
const LABEL_FONT_FAMILY = "Arial, 'Microsoft YaHei', sans-serif"
let measurementContext = null

watch(
  () => props.src,
  () => {
    imageSize.width = DEFAULT_IMAGE_WIDTH
    imageSize.height = DEFAULT_IMAGE_HEIGHT
    resetZoom()
  },
)

const normalizedBoxes = computed(() => {
  const list = Array.isArray(props.boxes) ? props.boxes : props.boxes ? [props.boxes] : []
  const threshold = Number(props.minConfidence)
  const hasThreshold = props.minConfidence != null && Number.isFinite(threshold)
  return list.filter((box) => {
    if (!box || box.w <= 0 || box.h <= 0) return false
    if (!hasThreshold) return true
    const score = Number(box.score)
    if (!Number.isFinite(score)) return true
    return score >= threshold
  })
})

const laidOutBoxes = computed(() => {
  const boxes = addOverlapOutlines(normalizedBoxes.value.map((box, index) => ({
    ...box,
    index,
    color: BOX_COLORS[index % BOX_COLORS.length],
    imageRect: {
      x: toImageX(box.x),
      y: toImageY(box.y),
      width: toImageX(box.w),
      height: toImageY(box.h),
    },
  })))
  const placedLabels = []

  return boxes.map((box) => {
    if (!box.displayLabel) return { ...box, labelLayout: null }
    const labelLayout = findLabelPosition(box, boxes, placedLabels)
    placedLabels.push(labelLayout)
    return { ...box, labelLayout }
  })
})

function handleImageLoad(event) {
  const image = event.currentTarget
  const width = image.naturalWidth || DEFAULT_IMAGE_WIDTH
  const height = image.naturalHeight || DEFAULT_IMAGE_HEIGHT
  // 缩略图沿用原有 1920 宽的叠框坐标空间，避免最小字号、标签间距和
  // 重叠框偏移因图片缩小而改变；目标百分比坐标及图片比例保持一致。
  const isThumbnail = /^\/api\/alarms\/[^/]+\/thumbnail(?:\?|$)/.test(props.src)
  imageSize.width = isThumbnail ? DEFAULT_IMAGE_WIDTH : width
  imageSize.height = isThumbnail ? height * DEFAULT_IMAGE_WIDTH / width : height
}

function resetZoom() {
  scale.value = 1
  translateX.value = 0
  translateY.value = 0
  panning.value = false
  emit('zoomChange', 1)
}

function clampPan(nextScale = scale.value, nextX = translateX.value, nextY = translateY.value) {
  if (nextScale <= MIN_SCALE) {
    return { scale: MIN_SCALE, x: 0, y: 0 }
  }
  const viewport = viewportEl.value
  if (!viewport) return { scale: nextScale, x: nextX, y: nextY }
  const width = viewport.clientWidth
  const height = viewport.clientHeight
  const minX = width - width * nextScale
  const minY = height - height * nextScale
  return {
    scale: nextScale,
    x: Math.min(0, Math.max(minX, nextX)),
    y: Math.min(0, Math.max(minY, nextY)),
  }
}

function applyTransform(nextScale, nextX, nextY) {
  const clamped = clampPan(nextScale, nextX, nextY)
  scale.value = clamped.scale
  translateX.value = clamped.x
  translateY.value = clamped.y
  emit('zoomChange', clamped.scale)
}

function zoomFromCenter(factor) {
  if (!props.zoomable) return
  const viewport = viewportEl.value
  if (!viewport) return
  const centerX = viewport.clientWidth / 2
  const centerY = viewport.clientHeight / 2
  const oldScale = scale.value
  const nextScale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, oldScale * factor))
  if (nextScale === oldScale) return
  const contentX = (centerX - translateX.value) / oldScale
  const contentY = (centerY - translateY.value) / oldScale
  applyTransform(nextScale, centerX - contentX * nextScale, centerY - contentY * nextScale)
}

function zoomIn() {
  zoomFromCenter(ZOOM_STEP)
}

function zoomOut() {
  zoomFromCenter(1 / ZOOM_STEP)
}

function handleWheel(event) {
  if (!props.zoomable) return
  event.preventDefault()
  event.stopPropagation()

  const viewport = viewportEl.value
  if (!viewport) return

  const rect = viewport.getBoundingClientRect()
  const mouseX = event.clientX - rect.left
  const mouseY = event.clientY - rect.top
  const oldScale = scale.value
  const factor = event.deltaY < 0 ? ZOOM_STEP : 1 / ZOOM_STEP
  const nextScale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, oldScale * factor))
  if (nextScale === oldScale) return

  const contentX = (mouseX - translateX.value) / oldScale
  const contentY = (mouseY - translateY.value) / oldScale
  applyTransform(
    nextScale,
    mouseX - contentX * nextScale,
    mouseY - contentY * nextScale,
  )
}

onMounted(() => {
  if (!props.zoomable || !viewportEl.value) return
  viewportEl.value.addEventListener('wheel', handleWheel, { passive: false })
})

onBeforeUnmount(() => {
  viewportEl.value?.removeEventListener('wheel', handleWheel)
})

function handlePointerDown(event) {
  if (!props.zoomable || scale.value <= MIN_SCALE || event.button !== 0) return
  event.preventDefault()
  viewportEl.value?.setPointerCapture(event.pointerId)
  panning.value = true
  panStart.x = event.clientX
  panStart.y = event.clientY
  panStart.tx = translateX.value
  panStart.ty = translateY.value
}

function handlePointerMove(event) {
  if (!panning.value) return
  applyTransform(
    scale.value,
    panStart.tx + (event.clientX - panStart.x),
    panStart.ty + (event.clientY - panStart.y),
  )
}

function handlePointerUp(event) {
  if (!panning.value) return
  panning.value = false
  if (viewportEl.value?.hasPointerCapture?.(event.pointerId)) {
    viewportEl.value.releasePointerCapture(event.pointerId)
  }
}

function handleDoubleClick() {
  if (!props.zoomable) return
  resetZoom()
}

function toImageX(percent) {
  return (percent / 100) * imageSize.width
}

function toImageY(percent) {
  return (percent / 100) * imageSize.height
}

function measureLabel(text, fontSize) {
  if (!measurementContext && typeof document !== 'undefined') {
    measurementContext = document.createElement('canvas').getContext('2d')
  }
  if (measurementContext) {
    measurementContext.font = `600 ${fontSize}px ${LABEL_FONT_FAMILY}`
    return measurementContext.measureText(text).width
  }
  return Array.from(text).reduce(
    (width, char) => width + (/[^\u0000-\u00ff]/.test(char) ? fontSize : fontSize * 0.62),
    0,
  )
}

function overlaps(a, b, gap = 0) {
  return !(
    a.x + a.width + gap <= b.x ||
    b.x + b.width + gap <= a.x ||
    a.y + a.height + gap <= b.y ||
    b.y + b.height + gap <= a.y
  )
}

function intersectionOverUnion(a, b) {
  const left = Math.max(a.x, b.x)
  const top = Math.max(a.y, b.y)
  const right = Math.min(a.x + a.width, b.x + b.width)
  const bottom = Math.min(a.y + a.height, b.y + b.height)
  const intersection = Math.max(0, right - left) * Math.max(0, bottom - top)
  if (intersection <= 0) return 0
  const union = a.width * a.height + b.width * b.height - intersection
  return union > 0 ? intersection / union : 0
}

/**
 * 算法可能用不同类别命中同一物体，导致多个 bbox 几乎完全重合。
 * 对 IoU > 0.8 的框逐层向外扩展，并使用不同虚线样式，让每个结果都可见。
 */
function addOverlapOutlines(boxes) {
  const groups = []
  for (const box of boxes) {
    let group = groups.find((items) =>
      items.some((item) => intersectionOverUnion(item.imageRect, box.imageRect) > 0.8),
    )
    if (!group) {
      group = []
      groups.push(group)
    }
    group.push(box)
  }

  const outlineStep = Math.max(5, imageSize.width / 180)
  for (const group of groups) {
    group.forEach((box, overlapIndex) => {
      const offset = overlapIndex * outlineStep
      const x = Math.max(0, box.imageRect.x - offset)
      const y = Math.max(0, box.imageRect.y - offset)
      const right = Math.min(
        imageSize.width,
        box.imageRect.x + box.imageRect.width + offset,
      )
      const bottom = Math.min(
        imageSize.height,
        box.imageRect.y + box.imageRect.height + offset,
      )
      box.overlapIndex = overlapIndex
      box.overlapCount = group.length
      box.dashPattern = OVERLAP_DASH_PATTERNS[
        overlapIndex % OVERLAP_DASH_PATTERNS.length
      ]
      box.displayRect = { x, y, width: right - x, height: bottom - y }
    })
  }
  return boxes
}

function findLabelPosition(box, allBoxes, placedLabels) {
  const margin = Math.max(4, imageSize.width / 320)
  const gap = Math.max(3, imageSize.width / 480)
  const maxWidth = imageSize.width - margin * 2
  let fontSize = Math.max(10, imageSize.width / LABEL_FONT_RATIO)
  let padding = fontSize * 0.28
  let textWidth = measureLabel(box.displayLabel, fontSize)

  if (textWidth + padding * 2 > maxWidth) {
    const scale = maxWidth / (textWidth + padding * 2)
    fontSize *= scale
    padding = fontSize * 0.28
    textWidth = measureLabel(box.displayLabel, fontSize)
  }

  // 给不同字体的实际渲染差异预留安全宽度，确保末尾百分号始终在底色内。
  const width = Math.min(maxWidth, textWidth + padding * 2 + fontSize * 0.18)
  const height = fontSize + padding * 2
  const target = box.displayRect
  const targetCenterX = target.x + target.width / 2
  const clampX = (x) => Math.min(imageSize.width - margin - width, Math.max(margin, x))
  const candidates = []

  for (let row = 0; row < Math.max(4, allBoxes.length); row += 1) {
    const offset = row * (height + gap)
    const xPositions = [
      clampX(target.x),
      clampX(targetCenterX - width / 2),
      clampX(target.x + target.width - width),
    ]
    for (const x of xPositions) {
      candidates.push({ x, y: target.y - height - gap - offset, width, height })
      candidates.push({ x, y: target.y + target.height + gap + offset, width, height })
    }
    candidates.push({
      x: target.x + target.width + gap + offset,
      y: target.y,
      width,
      height,
    })
    candidates.push({
      x: target.x - width - gap - offset,
      y: target.y,
      width,
      height,
    })
  }

  const otherTargets = allBoxes
    .filter((candidate) => candidate.index !== box.index)
    .map((candidate) => candidate.displayRect)
  const isUsable = (candidate) =>
    candidate.x >= margin &&
    candidate.y >= margin &&
    candidate.x + candidate.width <= imageSize.width - margin &&
    candidate.y + candidate.height <= imageSize.height - margin &&
    !placedLabels.some((label) => overlaps(candidate, label, gap)) &&
    !otherTargets.some((rect) => overlaps(candidate, rect, gap))

  let position = candidates.find(isUsable)

  // 极端密集场景下扫描可用行，仍优先保证标签之间不重叠。
  if (!position) {
    const preferredX = clampX(targetCenterX - width / 2)
    for (let y = margin; y + height <= imageSize.height - margin; y += height + gap) {
      const rowCandidates = [preferredX, margin, imageSize.width - margin - width]
      position = rowCandidates
        .map((x) => ({ x, y, width, height }))
        .find((candidate) => !placedLabels.some((label) => overlaps(candidate, label, gap)))
      if (position) break
    }
  }

  position ??= {
    x: clampX(target.x),
    y: Math.min(imageSize.height - margin - height, Math.max(margin, target.y - height - gap)),
    width,
    height,
  }

  return { ...position, fontSize, padding }
}

function waitForImage(img) {
  if (img.complete && img.naturalWidth) return Promise.resolve()
  return new Promise((resolve, reject) => {
    img.addEventListener('load', () => resolve(), { once: true })
    img.addEventListener('error', () => reject(new Error('image load failed')), { once: true })
  })
}

function fillRoundRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2)
  ctx.beginPath()
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, width, height, r)
  } else {
    ctx.rect(x, y, width, height)
  }
  ctx.fill()
}

function parseDashPattern(pattern) {
  if (!pattern) return []
  return String(pattern)
    .split(/\s+/)
    .map(Number)
    .filter((value) => Number.isFinite(value))
}

async function exportAnnotatedBlob() {
  const img = imageEl.value
  if (!img) throw new Error('image not ready')
  await waitForImage(img)

  const width = img.naturalWidth || imageSize.width
  const height = img.naturalHeight || imageSize.height
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas unavailable')

  ctx.drawImage(img, 0, 0, width, height)

  const scaleX = width / (imageSize.width || width)
  const scaleY = height / (imageSize.height || height)
  const lineWidth = Math.max(2.5, width / 480)

  for (const box of laidOutBoxes.value) {
    const layout = box.labelLayout
    if (!layout) continue
    ctx.fillStyle = box.color
    fillRoundRect(
      ctx,
      layout.x * scaleX,
      layout.y * scaleY,
      layout.width * scaleX,
      layout.height * scaleY,
      2 * scaleX,
    )
    ctx.fillStyle = '#ffffff'
    ctx.font = `600 ${layout.fontSize * scaleY}px ${LABEL_FONT_FAMILY}`
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'left'
    ctx.fillText(
      box.displayLabel,
      (layout.x + layout.padding) * scaleX,
      (layout.y + layout.height / 2) * scaleY,
    )
  }

  for (const box of laidOutBoxes.value) {
    const rect = box.displayRect
    if (!rect) continue
    ctx.strokeStyle = box.color
    ctx.lineWidth = lineWidth
    ctx.setLineDash(parseDashPattern(box.dashPattern))
    ctx.strokeRect(rect.x * scaleX, rect.y * scaleY, rect.width * scaleX, rect.height * scaleY)
  }
  ctx.setLineDash([])

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('toBlob failed'))),
      'image/png',
    )
  })
}

defineExpose({ exportAnnotatedBlob, resetZoom, zoomIn, zoomOut })
</script>

<style scoped>
.alarm-snapshot {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.alarm-snapshot--zoomable {
  cursor: zoom-in;
  touch-action: none;
  user-select: none;
}

.alarm-snapshot--zoomed {
  cursor: grab;
}

.alarm-snapshot--panning {
  cursor: grabbing;
}

.alarm-snapshot__stage {
  position: relative;
  width: 100%;
  height: 100%;
  transform-origin: 0 0;
  will-change: transform;
}

.alarm-snapshot__image,
.alarm-snapshot__overlay {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.alarm-snapshot__image {
  display: block;
  object-fit: contain;
  pointer-events: none;
}

.alarm-snapshot__overlay {
  pointer-events: none;
  z-index: 2;
}
</style>
