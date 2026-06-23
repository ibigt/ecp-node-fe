<template>
  <svg v-if="boxes.length" class="roi-overlay" aria-hidden="true">
    <rect
      v-for="(box, index) in boxes"
      :key="index"
      :x="`${box.x}%`"
      :y="`${box.y}%`"
      :width="`${box.w}%`"
      :height="`${box.h}%`"
      fill="rgba(37, 99, 235, 0.15)"
      stroke="#2563eb"
      stroke-width="2"
      stroke-dasharray="4 4"
    />
  </svg>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  /** 单个 ROI 或 ROI 数组，坐标均为百分比 */
  roi: {
    type: [Object, Array],
    default: null,
  },
})

const boxes = computed(() => {
  const list = Array.isArray(props.roi) ? props.roi : props.roi ? [props.roi] : []
  return list.filter((box) => box && box.w > 0 && box.h > 0)
})
</script>

<style scoped>
.roi-overlay {
  pointer-events: none;
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 10;
}
</style>
