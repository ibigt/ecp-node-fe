<template>
  <div class="alarm-snapshot">
    <img
      class="alarm-snapshot__image"
      :src="src"
      :alt="alt"
      referrerpolicy="no-referrer"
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
</template>

<script setup>
import { computed, reactive, watch } from 'vue'

const props = defineProps({
  src: {
    type: String,
    required: true,
  },
  alt: {
    type: String,
    default: '告警抓拍',
  },
  boxes: {
    type: [Object, Array],
    default: null,
  },
})

const imageSize = reactive({ width: 100, height: 100 })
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
    imageSize.width = 100
    imageSize.height = 100
  },
)

const normalizedBoxes = computed(() => {
  const list = Array.isArray(props.boxes) ? props.boxes : props.boxes ? [props.boxes] : []
  return list.filter((box) => box && box.w > 0 && box.h > 0)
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
  imageSize.width = image.naturalWidth || 100
  imageSize.height = image.naturalHeight || 100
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
  let fontSize = Math.max(12, imageSize.width / 35)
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
</script>

<style scoped>
.alarm-snapshot {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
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
}

.alarm-snapshot__overlay {
  pointer-events: none;
  z-index: 2;
}
</style>
