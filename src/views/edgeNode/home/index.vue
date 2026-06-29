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
            <div class="ms-stat-sub" v-html="gauge.sub" />
          </div>
        </div>
      </div>

      <!-- 统计卡片 -->
      <div class="ms-stat-grid">
        <div class="ms-stat-card home-hover-stat-card" :style="{ '--gauge-color': '#22c55e' }">
          <div class="ms-stat-icon ms-stat-icon--success">
            <el-icon :size="18"><Coin /></el-icon>
          </div>
          <div>
            <div class="ms-stat-label">IoT 数据通道在线</div>
            <div class="ms-stat-value" style="color: #22c55e">{{ activeIoT }} / {{ totalIoT }}</div>
            <div class="ms-stat-sub">在线率 {{ onlineRate }}%</div>
          </div>
        </div>
        <div class="ms-stat-card home-hover-stat-card" :style="{ '--gauge-color': '#0284c7' }">
          <div class="ms-stat-icon ms-stat-icon--primary">
            <el-icon :size="18"><VideoCamera /></el-icon>
          </div>
          <div>
            <div class="ms-stat-label">AI 视觉接入通道</div>
            <div class="ms-stat-value" style="color: #0284c7">{{ cameraCount }} 个</div>
            <div class="ms-stat-sub">RTSP 取流就绪</div>
          </div>
        </div>
        <div
          class="ms-stat-card home-hover-stat-card"
          :style="{
            borderColor: activeAlarms > 0 ? 'rgba(239,68,68,.35)' : undefined,
            '--gauge-color': '#ef4444',
          }"
        >
          <div class="ms-stat-icon ms-stat-icon--danger">
            <el-icon :size="18"><Warning /></el-icon>
          </div>
          <div>
            <div class="ms-stat-label">待处理智能告警</div>
            <div class="ms-stat-value" :style="{ color: activeAlarms > 0 ? '#ef4444' : undefined }">
              {{ activeAlarms }} 条
            </div>
            <div class="ms-stat-sub">安全隐患待核销</div>
          </div>
        </div>
        <div class="ms-stat-card home-hover-stat-card" :style="{ '--gauge-color': '#8b5cf6' }">
          <div class="ms-stat-icon ms-stat-icon--purple">
            <el-icon :size="18"><Clock /></el-icon>
          </div>
          <div>
            <div class="ms-stat-label">网关运行时长</div>
            <div class="ms-stat-value" style="font-size: 14px; color: #8b5cf6">{{ safeUptime }}</div>
            <div class="ms-stat-sub">无故障稳定运行</div>
          </div>
        </div>
      </div>

      <!-- 监控墙 + 趋势/告警 -->
      <div class="ms-two-col home-main">
        <div class="ms-panel home-monitor-panel">
          <div
            style="display: flex; justify-content: space-between; align-items: center; padding-bottom: 8px"
          >
            <div style="display: flex; align-items: center; gap: 8px">
              <el-icon :size="14" style="color: #2563eb"><VideoCamera /></el-icon>
              <span class="ms-section-title" style="margin: 0">实时监测</span>
              <el-tag v-if="selectedCam" size="small" type="primary" effect="plain">{{ selectedCam.name }}</el-tag>
            </div>
            <el-tag v-if="selectedCam?.resolution" size="small" effect="plain" style="font-family: monospace">
              {{ selectedCam.resolution }}
            </el-tag>
          </div>

          <div v-if="selectedCam" class="ms-video-preview home-video-preview">
            <img
              v-if="selectedCam.streamUrl"
              :src="selectedCam.streamUrl"
              alt="实时监测画面"
              referrerpolicy="no-referrer"
            />
            <RoiOverlay :roi="selectedCam.roi" />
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

          <div class="home-cam-tabs">
            <el-button
              v-for="cam in cameraStreams"
              :key="cam.id"
              size="small"
              :type="selectedCam?.id === cam.id ? 'primary' : 'default'"
              @click="selectedCam = cam"
            >
              {{ cam.name }}
            </el-button>
          </div>
        </div>

        <div class="home-side-col">
          <div class="ms-panel trend-panel">
            <div class="ms-section-title">
              <el-icon :size="13" style="color: #2563eb"><TrendCharts /></el-icon>
              智算算力与 CPU 负载
            </div>
            <div ref="chartRef" class="trend-chart" />
          </div>

          <div class="ms-panel home-alarm-panel">
            <div class="ms-section-title">
              <el-icon :size="13" style="color: #ef4444"><Warning /></el-icon>
              AI 告警轮转
            </div>
            <div class="home-alarm-list">
              <div
                v-for="alarm in alarms"
                :key="alarm.id"
                style="
                  padding: 8px 11px;
                  border: 1px solid #e2e8f0;
                  border-radius: 7px;
                  background: #f8fafc;
                  margin-bottom: 7px;
                "
                :style="{ borderLeft: `3px solid ${alarmBorderColor(alarm.level)}` }"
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
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import * as echarts from 'echarts'
import { Coin, VideoCamera, Warning, Clock, TrendCharts } from '@element-plus/icons-vue'
import RoiOverlay from '@/components/RoiOverlay.vue'
import { useEdgeNodeStore, useEdgePolling } from '@/composables/useEdgeNodeStore'

useEdgePolling()

const { nodeStats, cameraStreams, alarms } = useEdgeNodeStore()

const selectedCam = ref(null)
const liveTime = ref(new Date().toLocaleTimeString())
const chartRef = ref(null)
let chartInstance = null
let liveTimer = null

function generateChartData(stats) {
  return {
    labels: ['当前'],
    npu: [stats?.npuUsage ?? 0],
    cpu: [stats?.cpuUsage ?? 0],
  }
}

function renderChart() {
  if (!chartRef.value) return
  if (!chartInstance) {
    chartInstance = echarts.init(chartRef.value)
  }

  const data = generateChartData(nodeStats.value)

  chartInstance.setOption({
    grid: { left: 36, right: 12, top: 16, bottom: 24 },
    tooltip: {
      trigger: 'axis',
      backgroundColor: '#fff',
      borderColor: '#e2e8f0',
      borderRadius: 8,
      textStyle: { fontSize: 11, color: '#334155' },
    },
    xAxis: {
      type: 'category',
      data: data.labels,
      axisLine: { lineStyle: { color: '#cbd5e1' } },
      axisLabel: { color: '#94a3b8', fontSize: 9 },
      axisTick: { show: false },
    },
    yAxis: {
      type: 'value',
      axisLine: { show: false },
      axisLabel: { color: '#94a3b8', fontSize: 9 },
      splitLine: { lineStyle: { color: '#f1f5f9' } },
    },
    series: [
      {
        name: 'NPU负载(%)',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 4,
        data: data.npu,
        lineStyle: { color: '#8b5cf6', width: 2 },
        itemStyle: { color: '#8b5cf6' },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0.05, color: 'rgba(139, 92, 246, 0.15)' },
            { offset: 0.95, color: 'rgba(139, 92, 246, 0)' },
          ]),
        },
      },
      {
        name: 'CPU负载(%)',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 4,
        data: data.cpu,
        lineStyle: { color: '#0284c7', width: 2 },
        itemStyle: { color: '#0284c7' },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0.05, color: 'rgba(2, 132, 199, 0.15)' },
            { offset: 0.95, color: 'rgba(2, 132, 199, 0)' },
          ]),
        },
      },
    ],
  })
}

function handleResize() {
  chartInstance?.resize()
}

watch(
  cameraStreams,
  (streams) => {
    if (!selectedCam.value && streams?.length) selectedCam.value = streams[0]
    if (selectedCam.value && !streams.find((c) => c.id === selectedCam.value?.id)) {
      selectedCam.value = streams[0] ?? null
    }
  },
  { immediate: true },
)

onMounted(() => {
  liveTimer = setInterval(() => {
    liveTime.value = new Date().toLocaleTimeString()
  }, 1000)
  renderChart()
  nextTick(() => chartInstance?.resize())
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  if (liveTimer) clearInterval(liveTimer)
  window.removeEventListener('resize', handleResize)
  chartInstance?.dispose()
  chartInstance = null
})

watch(nodeStats, renderChart, { deep: true })

const resourceGauges = computed(() => {
  const stats = nodeStats.value ?? {}
  return [
    {
      key: 'cpu',
      title: 'CPU',
      percent: stats.cpuUsage ?? 0,
      value: `${stats.cpuUsage ?? 0}%`,
      sub: '实时占用',
      color: '#2563eb',
    },
    {
      key: 'npu',
      title: 'NPU 算力',
      percent: stats.npuUsage ?? 0,
      value: `${stats.npuUsage ?? 0}%`,
      sub: '实时占用',
      color: '#8b5cf6',
    },
    {
      key: 'ram',
      title: '内存 RAM',
      percent: stats.ramUsage ?? 0,
      value: `${stats.ramUsage ?? 0}%`,
      sub: '实时占用',
      color: '#f59e0b',
    },
    {
      key: 'disk',
      title: '磁盘存储',
      percent: stats.diskUsage ?? 0,
      value: `${stats.diskUsage ?? 0}%`,
      sub: '实时占用',
      color: '#10b981',
    },
  ]
})

const totalIoT = computed(() => nodeStats.value?.iotTotal ?? 0)
const activeIoT = computed(() => nodeStats.value?.iotOnline ?? 0)
const onlineRate = computed(() =>
  totalIoT.value > 0 ? ((activeIoT.value / totalIoT.value) * 100).toFixed(0) : 0,
)
const cameraCount = computed(() => nodeStats.value?.cameraChannels ?? 0)
const activeAlarms = computed(() => nodeStats.value?.pendingAlarms ?? 0)
const safeUptime = computed(() => nodeStats.value?.systemUptime ?? '-')

function alarmBorderColor(level) {
  if (level === 'fatal') return '#ef4444'
  if (level === 'critical') return '#f59e0b'
  return '#3b82f6'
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
  transition: border-color 0.2s, box-shadow 0.2s;
  cursor: default;
}

.home-hover-stat-card:hover {
  border-color: var(--gauge-color);
  box-shadow: 0 2px 10px color-mix(in srgb, var(--gauge-color) 18%, transparent);
}

.home-main {
  flex: 1;
  min-height: 0;
  overflow: hidden;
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

.home-video-preview {
  flex: 1;
  min-height: 0;
  aspect-ratio: unset;
}

.home-cam-tabs {
  flex-shrink: 0;
  display: flex;
  gap: 8px;
  flex-wrap: nowrap;
  overflow: hidden;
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

.trend-panel {
  flex: 0 0 38%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.trend-chart {
  flex: 1;
  min-height: 0;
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

</style>

<style>
.cp-page:has(.home-page) {
  overflow: hidden;
}
</style>
