<template>
  <div class="ms-page">
    <div class="data-content">
      <SplitScreenPanel />
    </div>
  </div>
</template>

<script setup>
import SplitScreenPanel from './SplitScreenPanel.vue'
import { useEdgePolling } from '@/composables/useEdgeNodeStore'

useEdgePolling()
</script>
