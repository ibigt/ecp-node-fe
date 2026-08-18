<template>
  <div
    :id="id"
    class="split-screen-dark"
    :class="{ 'split-screen-dark--compact': compact }"
  >
    <aside class="split-tree">
      <div class="split-tree__head">
        <el-icon :size="15" style="color: #38bdf8"><Setting /></el-icon>
        <span>视频流设备通道树</span>
      </div>

      <div class="split-tree-nodes">
        <div v-for="dev in videoDevices" :key="dev.id" class="split-tree-group">
          <div class="split-tree-node split-tree-node--parent" @click="toggleTreeNode(dev.id)">
            <el-icon :size="14" class="split-tree-chevron">
              <ArrowDown v-if="expandedTreeNodes[dev.id]" />
              <ArrowRight v-else />
            </el-icon>
            <el-icon :size="13" style="color: #0284c7"><VideoCamera /></el-icon>
            <span class="split-tree-label">{{ dev.name }}</span>
          </div>

          <div v-if="expandedTreeNodes[dev.id]" class="split-tree-children">
            <div
              v-for="channel in dev.metrics"
              :key="channel.id"
              class="split-tree-node split-tree-node--child"
              :class="{ 'split-tree-node--active': isPlaying(channel.id) }"
              @click="handleNodeClick(channel)"
            >
              <el-icon :size="12"><VideoPlay /></el-icon>
              <span class="split-tree-label">{{ channel.describe }}</span>
            </div>
          </div>
        </div>
        <div v-if="!videoDevices.length" class="split-tree-empty">暂无视频流设备</div>
      </div>
    </aside>

    <Teleport to="body" :disabled="!isFullscreen">
    <section
      class="split-wall"
      :class="{ 'split-wall--fullscreen': isFullscreen }"
    >
      <div class="split-wall-head">
        <div class="split-wall-title">
          <el-icon :size="16" style="color: #38bdf8"><Monitor /></el-icon>
          <span>流媒体分屏大屏诊断墙</span>
        </div>

        <div class="split-wall-controls">
          <div class="split-layout-btns">
            <el-button
              v-for="sz in [1, 4, 6]"
              :key="sz"
              size="small"
              class="split-layout-btn"
              :class="{ 'split-layout-btn--active': playType === sz }"
              @click="setPlayType(sz)"
            >
              {{ sz === 1 ? '单屏' : sz === 4 ? '四分屏' : '六分屏' }}
            </el-button>
          </div>
          <el-button size="small" class="split-fullscreen-btn" @click="isFullscreen = !isFullscreen">
            <el-icon><FullScreen /></el-icon>
            {{ isFullscreen ? '退出全屏' : '全屏大幕' }}
          </el-button>
        </div>
      </div>

      <div
        class="split-wall-grid"
        :style="{
          gridTemplateColumns:
            playType === 1
              ? 'minmax(0, 1fr)'
              : playType === 4
                ? 'repeat(2, minmax(0, 1fr))'
                : 'repeat(3, minmax(0, 1fr))',
          gridTemplateRows: playType === 1 ? 'minmax(0, 1fr)' : 'repeat(2, minmax(0, 1fr))',
        }"
      >
        <div
          v-for="(_, index) in playType"
          :key="index"
          class="split-video-cell"
          :class="{ 'split-video-cell--active': playList[index] }"
        >
          <div class="split-scan-lines" />

          <template v-if="playList[index]">
            <div class="split-video-content">
              <video
                v-if="isVideoSrc(playList[index].src)"
                :src="playList[index].src"
                autoplay
                muted
                loop
                class="split-video-media"
              />
              <img
                v-else-if="playList[index].src"
                :src="playList[index].src"
                :alt="playList[index].name"
                class="split-video-media"
              />
              <div v-else class="split-video-empty">
                <el-icon :size="24"><VideoCamera /></el-icon>
                <span>RTSP 流: {{ playList[index].rtsp }}</span>
              </div>

              <div class="split-video-info">
                <div class="split-video-name">CAM-{{ index + 1 }}: {{ playList[index].name }}</div>
                <div>RTSP: {{ playList[index].rtsp }}</div>
              </div>

              <button type="button" class="split-video-close" title="释放流" @click="closeVideoItem(index)">
                <el-icon :size="12"><Close /></el-icon>
              </button>

              <div class="split-video-meta split-video-meta--left">FPS: 25.0 | Bitrate: 2048 kbps</div>
              <div class="split-video-meta split-video-meta--right">{{ currentTimeStr }}</div>
            </div>
          </template>

          <template v-else>
            <div class="split-video-empty">
              <el-icon :size="24"><VideoCamera /></el-icon>
              <span>等待通道信号载入...</span>
            </div>
          </template>
        </div>
      </div>
    </section>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import {
  VideoCamera,
  Monitor,
  Setting,
  VideoPlay,
  FullScreen,
  Close,
  ArrowDown,
  ArrowRight,
} from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { useEdgeNodeStore } from '@/composables/useEdgeNodeStore'
import { getCameraChannelTree } from '@/api/edgeNode'
import { toViewChannelTree } from '@/api/edgeNode/adapters.js'

defineProps({
  compact: { type: Boolean, default: false },
  id: { type: String, default: undefined },
})

const { cameraStreams } = useEdgeNodeStore()
const channelDevices = ref([])

const playType = ref(4)
const isFullscreen = ref(false)
const playList = ref([])
const expandedTreeNodes = ref({})
const currentTimeStr = ref(new Date().toLocaleTimeString())

const fallbackDevices = computed(() =>
  (cameraStreams.value ?? []).map((cam) => ({
    id: cam.id,
    name: cam.name,
    metrics: [
      {
        id: cam.id,
        describe: cam.name,
        rtspUrl: cam.rtspUrl,
        streamUrl: cam.streamUrl,
        protocol_config: { ip: cam.ip, port: cam.port ?? 554 },
      },
    ],
  })),
)

const videoDevices = computed(() => (
  channelDevices.value.length ? channelDevices.value : fallbackDevices.value
))

async function fetchChannelTree() {
  try {
    const res = await getCameraChannelTree()
    channelDevices.value = toViewChannelTree(res?.data)
  } catch {
    channelDevices.value = []
  }
}

let timeTimer = null

watch(
  videoDevices,
  (devices) => {
    if (!devices.length) return
    expandedTreeNodes.value = {
      ...expandedTreeNodes.value,
      ...Object.fromEntries(devices.map((d) => [d.id, true])),
    }
  },
  { immediate: true },
)

onMounted(() => {
  fetchChannelTree()
  timeTimer = setInterval(() => {
    currentTimeStr.value = new Date().toLocaleTimeString()
  }, 1000)
  window.addEventListener('keydown', handleFullscreenKeydown, true)
})

onUnmounted(() => {
  if (timeTimer) clearInterval(timeTimer)
  window.removeEventListener('keydown', handleFullscreenKeydown, true)
  document.body.style.overflow = ''
})

function handleFullscreenKeydown(event) {
  if (event.key !== 'Escape' || !isFullscreen.value) return
  event.stopImmediatePropagation()
  isFullscreen.value = false
}

watch(isFullscreen, (fullscreen) => {
  document.body.style.overflow = fullscreen ? 'hidden' : ''
})

function toggleTreeNode(nodeId) {
  expandedTreeNodes.value = {
    ...expandedTreeNodes.value,
    [nodeId]: !expandedTreeNodes.value[nodeId],
  }
}

function isPlaying(channelId) {
  return playList.value.some((v) => v.id === channelId)
}

function isVideoSrc(src) {
  return src && (src.includes('.mp4') || src.includes('preview'))
}

function handleNodeClick(channel) {
  if (isPlaying(channel.id)) {
    ElMessage.warning('请勿重复添加此视频通道信号！')
    return
  }
  if (playList.value.length >= playType.value) {
    ElMessage.warning(`当前分屏模式为 ${playType.value} 分屏，播放通道已达最大上限！请先关闭其它画面。`)
    return
  }

  const cfg = channel.protocol_config ?? {}
  playList.value = [
    ...playList.value,
    {
      id: channel.id,
      name: channel.describe,
      rtsp: channel.rtspUrl || `rtsp://${cfg.ip}:${cfg.port}/live/main`,
      src: channel.streamUrl || '',
    },
  ]
}

function closeVideoItem(index) {
  playList.value = playList.value.filter((_, idx) => idx !== index)
}

function setPlayType(sz) {
  playType.value = sz
  playList.value = playList.value.slice(0, sz)
}
</script>

<style scoped>
.split-screen-dark {
  display: flex;
  height: calc(100vh - 180px);
  gap: 16px;
  background: #030712;
  padding: 16px;
  border-radius: 12px;
  border: 1px solid #1e293b;
  color: #e2e8f0;
  overflow: hidden;
}

.split-screen-dark--compact {
  height: 100%;
  min-height: 0;
  padding: 10px;
  gap: 10px;
}

.split-tree {
  width: 250px;
  min-width: 250px;
  background: #090d16;
  border-radius: 8px;
  padding: 16px;
  border: 1px solid #1e293b;
  display: flex;
  flex-direction: column;
  gap: 12px;
  overflow-y: auto;
}

.split-screen-dark--compact .split-tree {
  width: 205px;
  min-width: 205px;
  padding: 10px;
  gap: 8px;
}

.split-tree__head {
  display: flex;
  align-items: center;
  gap: 8px;
  border-bottom: 1px solid #1e293b;
  padding-bottom: 10px;
  font-weight: bold;
  font-size: 14px;
  color: #f8fafc;
}

.split-screen-dark--compact .split-tree__head {
  font-size: 12px;
  padding-bottom: 8px;
}

.split-tree-nodes {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.split-tree-group {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.split-tree-chevron {
  color: #64748b;
  flex-shrink: 0;
}

.split-tree-node {
  display: flex;
  align-items: center;
  padding: 8px 10px;
  border-radius: 6px;
  font-size: 13px;
  color: #94a3b8;
  cursor: pointer;
  transition: all 0.2s ease;
  gap: 6px;
}

.split-tree-node:hover {
  background: rgba(255, 255, 255, 0.05);
  color: #f1f5f9;
}

.split-tree-node--parent {
  font-weight: 600;
  color: #cbd5e1;
}

.split-tree-node--child {
  font-size: 12px;
  margin-left: 8px;
  padding-left: 16px;
  border-left: 1px dashed #334155;
}

.split-tree-node--active {
  background: rgba(2, 132, 199, 0.15);
  border-left: 3px solid #0284c7;
  color: #38bdf8;
}

.split-tree-children {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-left: 16px;
  margin-top: 4px;
}

.split-tree-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.split-tree-empty {
  padding: 16px 10px;
  font-size: 12px;
  color: #64748b;
  text-align: center;
}

.split-wall {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
  min-height: 0;
  height: 100%;
  overflow: hidden;
}

.split-wall--fullscreen {
  position: fixed !important;
  inset: 0 !important;
  z-index: 10000 !important;
  width: auto !important;
  height: auto !important;
  min-width: 0 !important;
  background: #020205 !important;
  padding: 24px !important;
  border-radius: 0;
  gap: 16px;
  overflow: hidden;
}

.split-screen-dark--compact .split-wall {
  gap: 8px;
}

.split-wall-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 18px;
  background: #090d16;
  border: 1px solid #1e293b;
  border-radius: 8px;
  gap: 8px;
  flex-shrink: 0;
}

.split-screen-dark--compact .split-wall-head {
  padding: 8px 10px;
}

.split-wall-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: bold;
  font-size: 14px;
  color: #f8fafc;
  min-width: 0;
}

.split-screen-dark--compact .split-wall-title {
  font-size: 12px;
}

.split-wall-title span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.split-wall-controls {
  display: flex;
  gap: 10px;
  align-items: center;
  flex-shrink: 0;
}

.split-layout-btns {
  display: flex;
  gap: 2px;
  background: #020617;
  border: 1px solid #1e293b;
  padding: 2px;
  border-radius: 6px;
}

.split-layout-btn {
  background: transparent !important;
  border: none !important;
  color: #94a3b8 !important;
  box-shadow: none !important;
}

.split-layout-btn--active {
  background: #0284c7 !important;
  color: #fff !important;
}

.split-fullscreen-btn {
  background: #1e293b !important;
  border-color: #334155 !important;
  color: #cbd5e1 !important;
}

.split-wall-grid {
  flex: 1;
  display: grid;
  gap: 12px;
  background: #020205;
  padding: 12px;
  border-radius: 10px;
  border: 1px solid #1e293b;
  overflow: hidden;
  min-height: 0;
}

.split-screen-dark--compact .split-wall-grid {
  gap: 8px;
  padding: 8px;
}

.split-video-cell {
  position: relative;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  background: #020617;
  border: 1px solid #1e293b;
  border-radius: 8px;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.5);
}

.split-video-cell--active {
  border-color: #0284c7;
  box-shadow: 0 0 12px rgba(2, 132, 199, 0.3);
}

.split-scan-lines {
  position: absolute;
  inset: 0;
  background-image: linear-gradient(rgba(16, 185, 129, 0.04) 50%, transparent 50%);
  background-size: 100% 4px;
  pointer-events: none;
  z-index: 1;
}

.split-video-content {
  width: 100%;
  height: 100%;
  position: relative;
}

.split-video-media {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.split-video-info {
  position: absolute;
  top: 10px;
  left: 10px;
  background: rgba(3, 7, 18, 0.75);
  padding: 6px 10px;
  border-radius: 6px;
  border: 1px solid #334155;
  font-size: 10px;
  font-family: ui-monospace, monospace;
  color: #38bdf8;
  backdrop-filter: blur(4px);
  z-index: 2;
}

.split-video-name {
  font-weight: bold;
  color: #f8fafc;
  margin-bottom: 2px;
}

.split-video-close {
  position: absolute;
  top: 10px;
  right: 10px;
  background: rgba(239, 68, 68, 0.8);
  border: none;
  color: #fff;
  border-radius: 4px;
  width: 22px;
  height: 22px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  z-index: 2;
}

.split-video-meta {
  position: absolute;
  bottom: 8px;
  font-size: 10px;
  font-family: ui-monospace, monospace;
  text-shadow: 0 1px 2px black;
  z-index: 2;
}

.split-video-meta--left {
  left: 10px;
  color: #10b981;
}

.split-video-meta--right {
  right: 10px;
  color: #cbd5e1;
}

.split-video-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  color: #475569;
  font-size: 11px;
  letter-spacing: 1px;
  z-index: 2;
}

.split-video-empty .el-icon {
  color: #334155;
}
</style>
