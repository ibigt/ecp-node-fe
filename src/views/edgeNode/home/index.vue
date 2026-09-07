<template>
  <div class="ms-page home-page">
    <div class="data-content">
      <!-- 资源仪表盘 -->
      <div class="ms-stat-grid home-gauge-grid">
          <div
            v-for="gauge in resourceGauges"
            :key="gauge.key"
            class="ms-stat-card home-hover-stat-card"
            :style="{ borderTop: `3px solid ${gauge.color}`, '--gauge-color': gauge.color }"
          >
          <div style="position: relative; width: 56px; height: 56px; flex-shrink: 0">
            <el-progress
              type="circle"
              :percentage="gauge.percent"
              :width="56"
              :stroke-width="5"
              :color="gauge.color"
              :show-text="false"
            />
            <div
              style="
                position: absolute;
                inset: 0;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 11px;
                font-weight: 700;
                font-family: monospace;
                color: #1e293b;
              "
            >
              {{ gauge.percent }}%
            </div>
          </div>
          <div>
            <div class="ms-stat-label">{{ gauge.title }}</div>
            <div class="ms-stat-value">{{ gauge.value }}</div>
            <div v-if="gauge.sub" class="ms-stat-sub" v-html="gauge.sub" />
          </div>
        </div>
      </div>

      <!-- 统计卡片 -->
      <div class="ms-stat-grid">
        <div class="ms-stat-card home-hover-stat-card" :style="{ '--gauge-color': '#f59e0b' }">
          <div class="ms-stat-icon ms-stat-icon--warning">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M14 4v10.54a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0Z" />
            </svg>
          </div>
          <div>
            <div class="ms-stat-label">设备温度</div>
            <div class="ms-stat-value" style="color: #f59e0b">{{ deviceTemperature }}</div>
          </div>
        </div>
        <div
          class="ms-stat-card home-hover-stat-card home-stat-card--clickable"
          role="button"
          tabindex="0"
          :style="{ '--gauge-color': '#0284c7' }"
          @click="goTo('/terminal/video')"
          @keydown="onNavCardKeydown('/terminal/video', $event)"
        >
          <div class="ms-stat-icon ms-stat-icon--primary">
            <el-icon :size="18"><Monitor /></el-icon>
          </div>
          <div>
            <div class="ms-stat-label">视频接入终端</div>
            <div class="ms-stat-value" style="color: #0284c7">{{ cameraCount }} 个</div>
          </div>
        </div>
        <div
          class="ms-stat-card home-hover-stat-card home-stat-card--clickable"
          role="button"
          tabindex="0"
          :style="{
            borderColor: activeAlarms > 0 ? 'rgba(239,68,68,.35)' : undefined,
            '--gauge-color': '#ef4444',
          }"
          @click="goTo('/alarm/video')"
          @keydown="onNavCardKeydown('/alarm/video', $event)"
        >
          <div class="ms-stat-icon ms-stat-icon--danger">
            <el-icon :size="18"><Warning /></el-icon>
          </div>
          <div>
            <div class="ms-stat-label">待处理智能告警</div>
            <div class="ms-stat-value" :style="{ color: activeAlarms > 0 ? '#ef4444' : undefined }">
              {{ activeAlarms }} 条
            </div>
          </div>
          <span v-if="activeAlarms > 0" class="indicator-dot alert home-alarm-dot" />
        </div>
        <div class="ms-stat-card home-hover-stat-card" :style="{ '--gauge-color': '#8b5cf6' }">
          <div class="ms-stat-icon ms-stat-icon--purple">
            <el-icon :size="18"><Clock /></el-icon>
          </div>
          <div>
            <div class="ms-stat-label">网关运行时长</div>
            <div class="ms-stat-value" style="font-size: 13px; color: #8b5cf6">{{ safeUptime }}</div>
          </div>
        </div>
      </div>

      <!-- 监控墙 + 趋势/告警 -->
      <div class="ms-two-col home-main">
        <div class="ms-panel home-monitor-panel">
          <div class="home-monitor-header">
            <div class="home-monitor-title">
              <el-icon :size="14" style="color: #2563eb"><VideoCamera /></el-icon>
              <span class="ms-section-title" style="margin: 0">实时监测</span>
            </div>
            <div class="home-monitor-controls">
              <el-button
                size="small"
                class="home-split-toggle"
                :aria-expanded="splitScreenOpen"
                aria-controls="overview-split-screen-panel"
                @click="splitScreenOpen = !splitScreenOpen"
              >
                {{ splitScreenOpen ? '收起分屏' : '分屏展示' }}
              </el-button>
              <span class="home-terminal-label">视频终端</span>
              <el-select
                v-model="selectedCamId"
                size="small"
                class="home-terminal-select"
                placeholder="暂无视频终端"
                filterable
                no-match-text="无匹配视频终端"
                :disabled="!cameraStreams.length"
                popper-class="home-terminal-select-dropdown"
                aria-label="选择视频终端"
              >
                <el-option
                  v-for="cam in cameraStreams"
                  :key="cam.id"
                  :label="cameraOptionLabel(cam)"
                  :value="cam.id"
                >
                  <span class="home-terminal-option">
                    <span class="home-terminal-option-name">{{ cam.name }}</span>
                    <span v-if="cameraIpText(cam)" class="home-terminal-option-ip">{{ cameraIpText(cam) }}</span>
                  </span>
                </el-option>
              </el-select>
            </div>
          </div>

          <div v-if="!selectedCam" class="ms-video-preview home-video-preview home-video-empty">
            <span>暂无视频终端</span>
          </div>
          <div v-else class="ms-video-preview home-video-preview">
            <img
              v-if="homeStreamUrl"
              :key="homeStreamUrl"
              :src="homeStreamUrl"
              alt="实时监测画面"
              referrerpolicy="no-referrer"
              @load="markLiveStreamReady"
              @error="retryLiveStream"
            />
            <span v-if="liveStreamRetrying" class="home-stream-status">视频流连接中…</span>
            <RoiOverlay :roi="selectedCam.roi" />
            <div class="home-detect-overlay">
              <div
                v-for="(obj, index) in selectedCam.detectedObjects || []"
                :key="`${selectedCam.id}-${index}`"
                class="home-detect-box"
                :class="`home-detect-box--${obj.type || 'info'}`"
                :style="{
                  left: `${obj.x}%`,
                  top: `${obj.y}%`,
                  width: `${obj.w}%`,
                  height: `${obj.h}%`,
                }"
              >
                <span>{{ obj.label }}</span>
              </div>
            </div>
            <div
              style="
                position: absolute;
                top: 0;
                left: 0;
                right: 0;
                height: 26px;
                background: linear-gradient(to bottom, rgba(5, 15, 40, 0.75) 0%, transparent 100%);
                display: flex;
                align-items: flex-start;
                padding: 6px 10px 0;
                z-index: 11;
              "
            >
              <span style="display: flex; align-items: center; gap: 4px; font-size: 9px; font-weight: bold; color: #f87171">
                <span style="width: 7px; height: 7px; border-radius: 50%; background: #ef4444" />
                REC LIVE
              </span>
            </div>
            <div
              style="
                position: absolute;
                bottom: 0;
                left: 0;
                right: 0;
                height: 28px;
                background: linear-gradient(to top, rgba(5, 15, 40, 0.85) 0%, transparent 100%);
                display: flex;
                align-items: flex-end;
                padding: 0 10px 5px;
                justify-content: space-between;
                z-index: 11;
              "
            >
              <span
                style="
                  background: rgba(15, 23, 42, 0.82);
                  padding: 2px 8px;
                  border-radius: 4px;
                  font-size: 9px;
                  font-family: monospace;
                  color: #e2e8f0;
                "
              >
                RTSP: {{ selectedCam.rtspUrl }}
              </span>
              <span
                style="
                  background: rgba(15, 23, 42, 0.82);
                  padding: 2px 8px;
                  border-radius: 4px;
                  font-size: 9px;
                  font-family: monospace;
                  color: #a5f3fc;
                "
              >
                {{ liveTime }}
              </span>
            </div>
          </div>

        </div>

        <div class="home-side-col">
          <div class="ms-panel home-alarm-panel">
            <div class="ms-section-title">
              <el-icon :size="13" style="color: #ef4444"><Warning /></el-icon>
              告警事件（{{ activeAlarms }} 条）
            </div>
            <div class="home-alarm-list">
              <div
                v-for="alarm in alarms"
                :key="alarm.id"
                class="home-alarm-row"
                role="button"
                tabindex="0"
                :style="{ borderLeft: `3px solid ${alarmBorderColor(alarm.level)}` }"
                @click="goToAlarm(alarm)"
                @keydown="onAlarmRowKeydown(alarm, $event)"
              >
                <div style="display: flex; justify-content: space-between; align-items: center">
                  <span
                    style="font-size: 11px; font-weight: bold"
                    :style="{
                      color:
                        alarm.level === 'fatal'
                          ? '#ef4444'
                          : alarm.level === 'critical'
                            ? '#d97706'
                            : '#1e293b',
                    }"
                  >
                    {{ alarm.alertName }}
                  </span>
                  <span style="font-size: 9px; color: #94a3b8; font-family: monospace">{{ alarm.time }}</span>
                </div>
                <div
                  style="
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-top: 4px;
                    font-size: 10px;
                    color: #64748b;
                  "
                >
                  <span>来源: {{ alarm.cameraName }}</span>
                  <el-tag
                    size="small"
                    :type="alarm.isConfirmed ? 'info' : 'danger'"
                    effect="plain"
                    style="font-size: 9px"
                  >
                    {{ alarm.isConfirmed ? '已核销' : '待确认' }}
                  </el-tag>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <Teleport to="#cloud-platform-root">
      <div
        v-if="splitScreenOpen"
        class="home-split-overlay"
        role="dialog"
        aria-modal="true"
        aria-label="分屏展示"
      >
        <div class="home-split-modal">
          <div class="home-split-modal-header">
            <span>分屏展示</span>
            <button
              type="button"
              class="home-split-modal-close"
              aria-label="关闭分屏展示"
              title="关闭分屏展示"
              @click="splitScreenOpen = false"
            >
              <el-icon :size="16"><Close /></el-icon>
            </button>
          </div>
          <div class="home-split-modal-body">
            <SplitScreenPanel id="overview-split-screen-panel" compact />
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { Monitor, VideoCamera, Warning, Clock, Close } from '@element-plus/icons-vue'
import RoiOverlay from '@/components/RoiOverlay.vue'
import SplitScreenPanel from '@/views/edgeNode/terminal/SplitScreenPanel.vue'
import { useEdgeNodeStore, useEdgePolling } from '@/composables/useEdgeNodeStore'
import { getCameraStreamUrl } from '@/api/edgeNode/cameras'

const router = useRouter()

useEdgePolling()

const { nodeStats, cameraStreams, alarms } = useEdgeNodeStore()

const selectedCamId = ref('')
const splitScreenOpen = ref(false)
const selectedCam = computed(
  () => cameraStreams.value.find((cam) => cam.id === selectedCamId.value) ?? cameraStreams.value[0] ?? null,
)
// 与算法管理页使用相同的同源 MJPEG 接口，不能直接使用列表接口中可能
// 带有旧主机地址或 RTSP 地址的 streamUrl。
const liveStreamRevision = ref(0)
const liveStreamRetrying = ref(false)
const homeStreamUrl = computed(() => {
  const cameraId = selectedCam.value?.id
  return cameraId ? `${getCameraStreamUrl(encodeURIComponent(cameraId))}?v=${liveStreamRevision.value}` : ''
})
const liveTime = ref(new Date().toLocaleTimeString())
let liveTimer = null
let liveStreamRetryTimer = null

watch(
  cameraStreams,
  (streams) => {
    if (!streams?.length) {
      selectedCamId.value = ''
      return
    }
    if (!streams.find((cam) => cam.id === selectedCamId.value)) {
      selectedCamId.value = streams[0].id
    }
  },
  { immediate: true },
)

watch(
  () => selectedCam.value?.id,
  () => {
    if (liveStreamRetryTimer) clearTimeout(liveStreamRetryTimer)
    liveStreamRetrying.value = false
    liveStreamRevision.value += 1
  },
  { immediate: true },
)

function retryLiveStream() {
  if (liveStreamRetryTimer) return
  liveStreamRetrying.value = true
  liveStreamRetryTimer = setTimeout(() => {
    liveStreamRetryTimer = null
    liveStreamRevision.value += 1
  }, 2000)
}

function markLiveStreamReady() {
  liveStreamRetrying.value = false
}

function handleSplitOverlayKeydown(event) {
  if (event.key === 'Escape' && splitScreenOpen.value) {
    splitScreenOpen.value = false
  }
}

onMounted(() => {
  liveTimer = setInterval(() => {
    liveTime.value = new Date().toLocaleTimeString()
  }, 1000)
  window.addEventListener('keydown', handleSplitOverlayKeydown)
})

onUnmounted(() => {
  if (liveTimer) clearInterval(liveTimer)
  if (liveStreamRetryTimer) clearTimeout(liveStreamRetryTimer)
  window.removeEventListener('keydown', handleSplitOverlayKeydown)
})

function hasNumber(value) {
  return value != null && value !== '' && Number.isFinite(Number(value))
}

const resourceGauges = computed(() => {
  const stats = nodeStats.value ?? {}
  return [
    {
      key: 'cpu',
      title: 'CPU',
      percent: stats.cpuUsage ?? 0,
      value: `${stats.cpuUsage ?? 0}%`,
      sub: hasNumber(stats.cpuCores) ? `核心数 <em>${stats.cpuCores} 核</em>` : '',
      color: '#2563eb',
    },
    {
      key: 'npu',
      title: '综合算力',
      percent: stats.npuUsage ?? 0,
      value: hasNumber(stats.npuTopsUsed) ? `${stats.npuTopsUsed}T` : `${stats.npuUsage ?? 0}%`,
      sub: hasNumber(stats.npuTopsTotal) ? `总量 <em>${stats.npuTopsTotal} TOPS</em>` : '',
      color: '#8b5cf6',
    },
    {
      key: 'ram',
      title: '内存 RAM',
      percent: stats.ramUsage ?? 0,
      value: hasNumber(stats.ramUsed) ? `${stats.ramUsed}G` : `${stats.ramUsage ?? 0}%`,
      sub: hasNumber(stats.ramTotal) ? `共 <em>${stats.ramTotal} GB</em>` : '',
      color: '#f59e0b',
    },
    {
      key: 'disk',
      title: '磁盘存储',
      percent: stats.diskUsage ?? 0,
      value: hasNumber(stats.diskUsed) ? `${stats.diskUsed}G` : `${stats.diskUsage ?? 0}%`,
      sub: hasNumber(stats.diskTotal) ? `共 <em>${stats.diskTotal} GB</em>` : '',
      color: '#10b981',
    },
  ]
})

const deviceTemperature = computed(() => {
  const temps = [nodeStats.value?.tempCpu, nodeStats.value?.tempNPU].filter(hasNumber)
  if (!temps.length) return '-'
  return `${Math.max(...temps.map(Number))}°C`
})
const cameraCount = computed(
  () => cameraStreams.value.length || (nodeStats.value?.cameraChannels ?? 0),
)
const activeAlarms = computed(() => nodeStats.value?.pendingAlarms ?? 0)
const safeUptime = computed(() => nodeStats.value?.systemUptime ?? '-')

function goTo(path) {
  router.push(path)
}

function goToAlarm(alarm) {
  if (!alarm?.id) {
    router.push('/alarm/video')
    return
  }
  router.push({ path: '/alarm/video', query: { id: String(alarm.id) } })
}

function onNavCardKeydown(path, event) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    goTo(path)
  }
}

function onAlarmRowKeydown(alarm, event) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    goToAlarm(alarm)
  }
}

function alarmBorderColor(level) {
  if (level === 'fatal') return '#ef4444'
  if (level === 'critical') return '#f59e0b'
  return '#3b82f6'
}

function cameraIpText(cam) {
  return cam?.ip || cam?.endpoint || ''
}

function cameraOptionLabel(cam) {
  const ip = cameraIpText(cam)
  return ip ? `${cam.name} ${ip}` : cam.name
}

</script>

<style scoped>
:deep(.el-progress-circle) {
  width: 56px !important;
  height: 56px !important;
}

.home-page {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  padding: 12px 16px;
}

.home-page .data-content {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.home-page .ms-stat-grid {
  margin-bottom: 10px;
  flex-shrink: 0;
}

.home-hover-stat-card {
  position: relative;
  transition: border-color 0.2s, box-shadow 0.2s, transform 0.2s;
  cursor: default;
}

.home-hover-stat-card:hover {
  border-color: var(--gauge-color);
  box-shadow: 0 2px 10px color-mix(in srgb, var(--gauge-color) 18%, transparent);
  transform: translateY(-2px);
}

.home-stat-card--clickable {
  cursor: pointer;
}

.home-alarm-dot {
  position: absolute;
  top: 10px;
  right: 10px;
}

.home-gauge-grid .ms-stat-sub :deep(em) {
  font-style: normal;
  font-weight: 600;
  color: var(--gauge-color);
}

.home-main {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  grid-template-columns: 7fr 3fr;
}

@media (max-width: 1024px) {
  .home-main {
    grid-template-columns: 1fr;
  }
}

.home-main > * {
  min-height: 0;
  overflow: hidden;
}

.home-monitor-panel {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 0;
}

.home-monitor-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  padding-bottom: 8px;
  border-bottom: 1px solid #e2e8f0;
}

.home-monitor-title {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.home-monitor-controls {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  min-width: 0;
}

.home-split-toggle {
  flex: 0 0 auto;
  white-space: nowrap;
}

.home-terminal-label {
  font-size: 10px;
  color: #94a3b8;
  white-space: nowrap;
}

.home-terminal-select {
  width: 280px;
}

.home-terminal-select :deep(.el-select__wrapper) {
  min-height: 28px;
  font-size: 12px;
}

.home-video-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  color: #64748b;
  font-size: 13px;
}

.home-video-preview {
  flex: 1;
  min-height: 0;
  aspect-ratio: unset;
}

.home-stream-status {
  position: absolute;
  top: 50%;
  left: 50%;
  z-index: 12;
  padding: 6px 10px;
  border-radius: 4px;
  transform: translate(-50%, -50%);
  background: rgba(15, 23, 42, 0.78);
  color: #e2e8f0;
  font-size: 12px;
}

.home-detect-overlay {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 10;
}

.home-detect-box {
  position: absolute;
  box-sizing: border-box;
  border: 2px solid #0284c7;
}

.home-detect-box span {
  position: absolute;
  left: -2px;
  top: -18px;
  max-width: calc(100% + 80px);
  padding: 1px 6px;
  border-radius: 3px;
  color: #fff;
  font-size: 10px;
  line-height: 16px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  background: #0284c7;
}

.home-detect-box--danger {
  border-color: #ef4444;
}

.home-detect-box--danger span {
  background: #ef4444;
}

.home-detect-box--success {
  border-color: #10b981;
}

.home-detect-box--success span {
  background: #10b981;
}

.home-detect-box--info {
  border-color: #0284c7;
}

.home-side-col {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-height: 0;
  overflow: hidden;
}

.home-side-col .ms-panel + .ms-panel {
  margin-top: 0;
}

.home-page .ms-panel {
  padding: 12px;
}

.home-alarm-panel {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.home-alarm-list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}

.home-alarm-row {
  padding: 8px 11px;
  border: 1px solid #e2e8f0;
  border-radius: 7px;
  background: #f8fafc;
  margin-bottom: 7px;
  cursor: pointer;
}

.home-alarm-row:hover {
  border-color: rgba(2, 132, 199, 0.38);
}

.home-alarm-row:focus-visible {
  outline: 2px solid #93c5fd;
  outline-offset: 1px;
}

.home-split-overlay {
  position: fixed;
  top: var(--cp-header-h, 60px);
  right: 0;
  bottom: 0;
  left: var(--app-sidebar-w, 208px);
  z-index: 20;
  display: flex;
  box-sizing: border-box;
  min-width: 0;
  min-height: 0;
  padding: 14px 16px 16px;
  overflow: hidden;
  background: rgba(2, 6, 23, 0.52);
  backdrop-filter: blur(2px);
}

.home-split-modal {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  border: 1px solid #334155;
  border-radius: 12px;
  background: #020617;
  box-shadow: 0 18px 55px rgba(2, 6, 23, 0.5);
}

.home-split-modal-header {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 42px;
  padding: 0 10px 0 14px;
  border-bottom: 1px solid #1e293b;
  background: #090d16;
  color: #f8fafc;
  font-size: 13px;
  font-weight: 700;
}

.home-split-modal-close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  width: 29px;
  height: 29px;
  padding: 0;
  border: 1px solid #334155;
  border-radius: 5px;
  background: #1e293b;
  color: #cbd5e1;
  cursor: pointer;
  transition: all 0.2s ease;
}

.home-split-modal-close:hover {
  border-color: #64748b;
  background: #334155;
  color: #ffffff;
}

.home-split-modal-body {
  display: flex;
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  padding: 10px;
  overflow: hidden;
}

.home-split-modal-body > .split-screen-dark {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
}

@media (max-width: 620px) {
  .home-monitor-header {
    flex-wrap: wrap;
    align-items: flex-start;
  }

  .home-monitor-title {
    flex: 1 1 100%;
  }

  .home-monitor-controls {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    width: 100%;
    gap: 6px;
  }

  .home-split-toggle {
    grid-column: 1 / -1;
  }

  .home-terminal-label {
    align-self: center;
  }

  .home-terminal-select {
    width: 100%;
    min-width: 0;
  }
}


</style>

<style>
.cp-page:has(.home-page) {
  overflow: hidden;
}

body:has(.cp-sidebar.is-collapsed) .home-split-overlay {
  left: 56px;
}

.home-terminal-select-dropdown {
  min-width: 320px;
}

.home-terminal-select-dropdown .el-select-dropdown__item {
  height: auto;
  padding: 6px 12px;
  line-height: 1.3;
}

.home-terminal-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-width: 0;
}

.home-terminal-option-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.home-terminal-option-ip {
  flex: 0 0 auto;
  color: #64748b;
  font-size: 11px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}

.home-terminal-select-dropdown .el-select-dropdown__item.is-selected .home-terminal-option-ip,
.home-terminal-select-dropdown .el-select-dropdown__item.selected .home-terminal-option-ip {
  color: inherit;
}
</style>
