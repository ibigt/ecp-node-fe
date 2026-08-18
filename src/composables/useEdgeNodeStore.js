import { ref, shallowRef, computed, onMounted, onUnmounted } from 'vue'
import {
  getDashboardOverview,
  getRecentAlerts,
  getCameraList,
  getRealtimeMetrics,
} from '@/api/edgeNode'
import {
  toViewNodeStats,
  applyRealtimeMetrics,
  toViewAlarm,
  toViewCameraTerminal,
  parsePageData,
  isAlarmConfirmed,
} from '@/api/edgeNode/adapters.js'

const POLL_INTERVAL_MS = 5000

const nodeStats = ref({
  cpuUsage: 0,
  gpuUsage: 0,
  npuUsage: 0,
  ramUsage: 0,
  diskUsage: 0,
  cpuCores: null,
  npuTopsUsed: null,
  npuTopsTotal: null,
  ramUsed: null,
  ramTotal: null,
  diskUsed: null,
  diskTotal: null,
  tempCpu: null,
  tempNPU: null,
  iotTotal: 0,
  iotOnline: 0,
  cameraChannels: 0,
  pendingAlarms: 0,
  systemUptime: '-',
  firmwareVersion: '-',
  npuModel: '-',
  cpuSerial: '-',
  macAddress: '-',
  macEth1: '-',
  isAuthorized: false,
  licenseKey: '',
})
const cameraStreams = shallowRef([])
const alarms = shallowRef([])
const dataLoaded = ref(false)
const dataLoading = ref(false)

const unconfirmedAlarmsCount = computed(() =>
  alarms.value.filter((a) => !isAlarmConfirmed(a.confirmed)).length,
)

let pollRefCount = 0
let refreshTimer = null

async function refreshEdgeData() {
  if (dataLoading.value) return
  dataLoading.value = true

  try {
    const [overviewRes, metricsRes, alertsRes, camerasRes] = await Promise.allSettled([
      getDashboardOverview(),
      getRealtimeMetrics(),
      getRecentAlerts(),
      getCameraList({ current: 1, size: 100, keyword: '' }),
    ])

    if (overviewRes.status === 'fulfilled') {
      nodeStats.value = toViewNodeStats(overviewRes.value?.data)
    }

    if (metricsRes.status === 'fulfilled') {
      nodeStats.value = applyRealtimeMetrics(nodeStats.value, metricsRes.value?.data)
    }

    if (alertsRes.status === 'fulfilled') {
      const records = alertsRes.value?.data ?? []
      alarms.value = records.map(toViewAlarm)
    }

    if (camerasRes.status === 'fulfilled') {
      const { records } = parsePageData(camerasRes.value)
      cameraStreams.value = records.map(toViewCameraTerminal)
    }

    dataLoaded.value = true
  } catch (err) {
    console.error('边缘节点数据加载失败:', err)
  } finally {
    dataLoading.value = false
  }
}

export function startEdgePolling() {
  pollRefCount += 1
  if (pollRefCount > 1) return

  refreshEdgeData()
  refreshTimer = setInterval(refreshEdgeData, POLL_INTERVAL_MS)
}

export function stopEdgePolling() {
  pollRefCount = Math.max(0, pollRefCount - 1)
  if (pollRefCount > 0) return

  if (refreshTimer) {
    clearInterval(refreshTimer)
    refreshTimer = null
  }
}

/** 在需要实时数据的页面 setup 中调用，离开页面自动停止轮询 */
export function useEdgePolling() {
  onMounted(startEdgePolling)
  onUnmounted(stopEdgePolling)
}

function setCameraStreams(updater) {
  cameraStreams.value =
    typeof updater === 'function' ? updater(cameraStreams.value) : updater
}

function setAlarms(updater) {
  alarms.value = typeof updater === 'function' ? updater(alarms.value) : updater
}

export function useEdgeNodeStore() {
  return {
    nodeStats,
    cameraStreams,
    setCameraStreams,
    alarms,
    setAlarms,
    unconfirmedAlarmsCount,
    dataLoaded,
    dataLoading,
    refreshEdgeData,
  }
}
