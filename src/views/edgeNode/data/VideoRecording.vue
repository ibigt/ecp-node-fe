<template>
  <div class="ms-page">
    <div class="search-bar">
      <div class="search-wrap">
        <div class="filter-select-wrap">
          <span class="filter-label">NVR 来源</span>
          <el-select
            v-model="filters.nvrId"
            class="filter-select-el filter-nvr-el"
            placeholder="请选择 NVR 来源"
            clearable
            popper-class="ms-topbar-select-dropdown"
            :disabled="nvrSources.length === 0"
            @change="handleNvrChange"
          >
            <el-option
              v-for="source in nvrSources"
              :key="source.nvrId"
              :label="source.name"
              :value="source.nvrId"
            />
          </el-select>
        </div>
        <div class="filter-select-wrap">
          <span class="filter-label">视频通道</span>
          <el-select
            v-model="filters.channelId"
            class="filter-select-el"
            placeholder="请选择视频通道"
            clearable
            popper-class="ms-topbar-select-dropdown"
            :disabled="!filters.nvrId || channelOptions.length === 0"
            @change="clearQueryError"
          >
            <el-option
              v-for="channel in channelOptions"
              :key="channel.id"
              :label="channel.name"
              :value="channel.id"
            />
          </el-select>
        </div>
        <div class="filter-select-wrap">
          <span class="filter-label">录像类型</span>
          <el-select
            v-model="filters.recordType"
            class="filter-select-el"
            placeholder="请选择录像类型"
            clearable
            popper-class="ms-topbar-select-dropdown"
            @change="clearQueryError"
          >
            <el-option
              v-for="(label, value) in recordTypeOptions"
              :key="value"
              :label="label"
              :value="value"
            />
          </el-select>
        </div>
        <div class="filter-select-wrap">
          <span class="filter-label">起始时间</span>
          <el-date-picker
            v-model="filters.startTime"
            type="datetime"
            placeholder="起始时间"
            value-format="YYYY-MM-DD HH:mm:ss"
            class="filter-datetime"
            popper-class="ms-topbar-select-dropdown"
            @change="clearQueryError"
          />
        </div>
        <div class="filter-select-wrap">
          <span class="filter-label">终止时间</span>
          <el-date-picker
            v-model="filters.endTime"
            type="datetime"
            placeholder="终止时间"
            value-format="YYYY-MM-DD HH:mm:ss"
            class="filter-datetime"
            popper-class="ms-topbar-select-dropdown"
            @change="clearQueryError"
          />
        </div>
      </div>
      <div class="header-actions">
        <el-button :icon="Refresh" @click="handleReset">重置</el-button>
        <el-button type="primary" :icon="Search" :loading="loading" @click="handleQuery">查询</el-button>
      </div>
    </div>

    <el-alert
      v-if="queryError || hasInvalidTimeRange"
      type="error"
      :closable="false"
      show-icon
      class="page-alert"
      :title="queryError || '起始时间不能晚于终止时间'"
    />

    <div class="data-content" v-loading="loading">
      <div v-if="nvrSources.length === 0" class="ms-empty nvr-empty">
        <el-icon :size="36"><VideoCamera /></el-icon>
        <strong>暂无可用的摄像机</strong>
        <span>请先在终端管理添加摄像机后再查询录像</span>
      </div>

      <div v-else-if="filteredRecords.length === 0" class="ms-empty nvr-empty">
        <el-icon :size="36"><Search /></el-icon>
        <strong>当前筛选条件下暂无 NVR 录像</strong>
        <span>请检查 NVR 来源、视频通道和时间范围</span>
      </div>

      <template v-else>
        <el-table
          empty-text="当前筛选条件下暂无 NVR 录像"
          :data="pagedRecords"
          style="width: 100%"
          class="custom-table"
          :max-height="tableHeight"
        >
          <el-table-column label="序号" width="80" align="center">
            <template #default="{ $index }">
              <span class="nvr-index">{{ String(startIndex + $index + 1).padStart(2, '0') }}</span>
            </template>
          </el-table-column>
          <el-table-column label="NVR 来源" min-width="180">
            <template #default="{ row }">
              <div class="nvr-source-cell">
                <span class="nvr-vendor-badge" :class="(row.vendor || '').toLowerCase()">{{ row.vendorLabel }}</span>
                <strong>{{ row.nvrName }}</strong>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="视频通道" min-width="160">
            <template #default="{ row }">
              <div class="nvr-channel-cell">
                <strong>{{ row.channelName }}</strong>
                <span>通道 {{ row.channelNumber }}</span>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="录像类型" min-width="110">
            <template #default="{ row }">
              <span class="nvr-type-badge" :class="row.recordType">
                {{ getNvrRecordTypeLabel(row.recordType) }}
              </span>
            </template>
          </el-table-column>
          <el-table-column label="开始时间" min-width="170">
            <template #default="{ row }">
              <span class="nvr-time">{{ row.startTime }}</span>
            </template>
          </el-table-column>
          <el-table-column label="结束时间" min-width="170">
            <template #default="{ row }">
              <span class="nvr-time">{{ row.endTime }}</span>
            </template>
          </el-table-column>
          <el-table-column label="录像时长" min-width="110">
            <template #default="{ row }">
              {{ formatNvrDuration(row.durationSeconds) }}
            </template>
          </el-table-column>
          <el-table-column label="回放状态" min-width="110">
            <template #default="{ row }">
              <span class="nvr-status" :class="row.status">
                {{ getNvrPlaybackStatusLabel(row.status) }}
              </span>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="100" align="center" fixed="right">
            <template #default="{ row }">
              <el-button
                type="primary"
                link
                :disabled="!canPlay(row)"
                @click="handlePlay(row)"
              >
                回放
              </el-button>
            </template>
          </el-table-column>
        </el-table>

        <div class="custom-page">
          <el-pagination
            v-model:current-page="currentPage"
            v-model:page-size="pageSize"
            :total="filteredRecords.length"
            :page-sizes="[10, 20, 50, 100]"
            layout="total, sizes, prev, pager, next, jumper"
            @size-change="handleSizeChange"
          />
        </div>
      </template>
    </div>

    <el-dialog
      v-model="dialogVisible"
      width="860px"
      destroy-on-close
      class="nvr-playback-dialog"
      @opened="startPlayback"
      @closed="resetPlayback"
    >
      <template #header>
        <div v-if="playbackItem" class="nvr-playback-header">
          <span class="nvr-vendor-badge" :class="(playbackItem.vendor || '').toLowerCase()">{{ playbackItem.vendorLabel }}</span>
          <strong>{{ playbackItem.nvrName }} · {{ playbackItem.channelName }}</strong>
        </div>
      </template>

      <div v-if="playbackItem" class="playback-dialog">
        <div v-loading="playbackLoading" :element-loading-text="playbackLoadingText" class="video-dialog-player">
          <template
            v-if="!playbackError && (playbackLoading || isPlayableType(playbackItem.playback_type) || playbackItem.playbackUrl)"
          >
            <video ref="videoRef" controls autoplay playsinline muted preload="metadata" @error="handleVideoError" />
            <div v-if="playbackItem.playback_type === 'webrtc-streamer'" class="playback-badge">WebRTC</div>
            <div v-else-if="playbackItem.playback_type === 'whep'" class="playback-badge">WHEP</div>
            <div v-else-if="playbackItem.playback_type === 'ts'" class="playback-badge">TS</div>
            <div v-else-if="playbackItem.playback_type === 'flv'" class="playback-badge">FLV</div>
            <p
              v-if="['webrtc-streamer', 'whep', 'flv', 'ts'].includes(playbackItem.playback_type)"
              class="playback-hint"
            >
              默认静音以支持自动播放，可点击播放器取消静音
            </p>
          </template>
          <div v-else class="playback-fallback">
            <el-icon :size="40"><Warning /></el-icon>
            <p class="playback-fallback-title">
              {{ playbackError || '回放流暂不可用' }}
            </p>
            <p v-if="maskedPlaybackUri" class="rtsp-url">{{ maskedPlaybackUri }}</p>
            <el-button v-if="maskedPlaybackUri" type="primary" @click="copyPlaybackUri">复制回放地址</el-button>
          </div>
        </div>

        <div class="nvr-playback-details">
          <div>
            <span>录像类型</span>
            <strong>{{ getNvrRecordTypeLabel(playbackItem.recordType) }}</strong>
          </div>
          <div>
            <span>开始时间</span>
            <strong>{{ playbackItem.startTime }}</strong>
          </div>
          <div>
            <span>结束时间</span>
            <strong>{{ playbackItem.endTime }}</strong>
          </div>
          <div>
            <span>录像时长</span>
            <strong>{{ formatNvrDuration(playbackItem.durationSeconds) }}</strong>
          </div>
          <div>
            <span>回放协议</span>
            <strong>{{ playbackItem.streamProtocol || 'SDK 回放流' }}</strong>
          </div>
          <div>
            <span>回放状态</span>
            <strong>{{ getNvrPlaybackStatusLabel(playbackItem.status) }}</strong>
          </div>
        </div>
      </div>
      <template #footer>
        <span class="nvr-playback-footnote">
          <el-icon :size="13"><Clock /></el-icon>
          NVR 回放流
        </span>
        <el-button @click="dialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Clock, Refresh, Search, VideoCamera, Warning } from '@element-plus/icons-vue'
import { useTableHeight } from '@/utils/useTableHeight'
import { searchCameraRecordings, getCameraList, getPlayUrl } from '@/api/edgeNode'
import {
  parsePageData,
  toViewCameraTerminal,
  toViewNvrRecording,
  parsePlayUrlResponse,
  applyPlayUrlToRecording,
  maskPlaybackUri,
  isRtspUrl,
} from '@/api/edgeNode/adapters.js'
import { useEdgeNodeStore } from '@/composables/useEdgeNodeStore'
import { getWebRtcStreamerServerUrl } from '@/config/webrtcStreamer.js'
import {
  connectWebRtcStreamer,
  disconnectWebRtcStreamer,
  clearVideoElement,
} from '@/utils/webrtcStreamerPlayer.js'
import { connectFlvPlayback, disconnectFlvPlayback } from '@/utils/flvPlayer.js'
import { connectWhepPlayback, disconnectWhepPlayback } from '@/utils/whepPlayer.js'
import { connectZlmHttpFallback, disconnectZlmHttpPlayer } from '@/utils/zlmHttpPlayer.js'
import {
  NVR_RECORD_TYPE_LABELS,
  filterNvrRecordings,
  formatNvrDuration,
  getNvrPlaybackStatusLabel,
  getNvrRecordTypeLabel,
  normalizeNvrSource,
  normalizeNvrTime,
} from '@/utils/nvrPlayback.js'

const DEFAULT_FILTERS = {
  nvrId: '',
  channelId: '',
  recordType: '',
  startTime: '',
  endTime: '',
}

const recordTypeOptions = Object.fromEntries(
  Object.entries(NVR_RECORD_TYPE_LABELS).filter(([value]) => value !== 'all'),
)

const tableHeight = useTableHeight(320)
const { cameraStreams, setCameraStreams } = useEdgeNodeStore()

const pageSize = ref(10)
const currentPage = ref(1)
const allRecords = ref([])
const filters = reactive({ ...DEFAULT_FILTERS })
const appliedFilters = reactive({ ...DEFAULT_FILTERS })
const queryError = ref('')
const dialogVisible = ref(false)
const playbackItem = ref(null)
const playbackLoading = ref(false)
const playbackLoadingText = ref('正在连接回放流...')
const playbackError = ref('')
const videoRef = ref(null)
const loading = ref(false)

let webrtcStreamer = null
let whepPeer = null
let flvPlayer = null

function resolveRecordingSource(camera) {
  const source = normalizeNvrSource(camera)
  if (source) return source
  if (!camera?.id) return null
  return {
    nvrId: `cam-${camera.id}`,
    cameraId: camera.id,
    name: camera.name || camera.id,
    vendor: camera.cameraBrand || '',
    vendorLabel: camera.cameraBrand || '',
    endpoint: camera.endpoint || camera.ip || '',
    port: Number(camera.port) || 0,
    protocol: camera.streamProtocol || camera.accessProtocol || 'RTSP',
    status: camera.status || 'pending',
    channels: [
      {
        id: camera.channelId || `${camera.id}-channel-01`,
        name: camera.channelName || camera.name || '主码流',
        number: String(camera.channelNo || 1),
        streamProtocol: camera.streamProtocol || 'RTSP',
      },
    ],
  }
}

const nvrSources = computed(() => {
  const sourceMap = new Map()
  ;(cameraStreams.value ?? []).forEach((camera) => {
    const source = resolveRecordingSource(camera)
    if (!source) return
    const existing = sourceMap.get(source.nvrId)
    if (!existing) {
      sourceMap.set(source.nvrId, source)
      return
    }
    const channels = [...existing.channels]
    source.channels.forEach((channel) => {
      if (!channels.some((item) => item.id === channel.id)) channels.push(channel)
    })
    sourceMap.set(source.nvrId, { ...existing, channels })
  })
  return Array.from(sourceMap.values())
})

const channelOptions = computed(() => {
  if (!filters.nvrId) return []
  const sourceList = nvrSources.value.filter((source) => source.nvrId === filters.nvrId)
  const channels = sourceList.flatMap((source) =>
    source.channels.map((channel) => ({
      ...channel,
      sourceName: source.name,
      sourceId: source.nvrId,
    })),
  )
  return channels.filter((channel, index, list) => list.findIndex((item) => item.id === channel.id) === index)
})

const filteredRecords = computed(() =>
  filterNvrRecordings(allRecords.value, nvrSources.value, { ...appliedFilters }),
)

const startIndex = computed(() => (currentPage.value - 1) * pageSize.value)
const pagedRecords = computed(() =>
  filteredRecords.value.slice(startIndex.value, startIndex.value + pageSize.value),
)

const normalizedStartTime = computed(() => normalizeNvrTime(filters.startTime))
const normalizedEndTime = computed(() => normalizeNvrTime(filters.endTime))
const hasInvalidTimeRange = computed(
  () =>
    Boolean(normalizedStartTime.value && normalizedEndTime.value && normalizedStartTime.value > normalizedEndTime.value),
)

const maskedPlaybackUri = computed(() =>
  playbackItem.value ? maskPlaybackUri(playbackItem.value.playback_uri || playbackItem.value.playbackUrl) : '',
)

function isPlayableType(type) {
  return ['webrtc-streamer', 'whep', 'direct', 'flv', 'ts'].includes(type)
}

function canPlay(row) {
  return Boolean((row.playbackUrl || row.list_playback_uri || row.relative_path) && row.status === 'ready')
}

function clearQueryError() {
  queryError.value = ''
}

function getDefaultNvrFilters() {
  const firstSource = nvrSources.value[0]
  const firstChannel = firstSource?.channels?.[0]
  return {
    nvrId: firstSource?.nvrId || '',
    channelId: firstChannel?.id || '',
    recordType: '',
    startTime: '',
    endTime: '',
  }
}

function applyDefaultNvrChannel() {
  assignFilters(filters, getDefaultNvrFilters())
  assignFilters(appliedFilters, { ...filters })
}

function handleNvrChange(nvrId) {
  filters.nvrId = nvrId || ''
  const source = nvrSources.value.find((item) => item.nvrId === filters.nvrId)
  filters.channelId = source?.channels?.[0]?.id || ''
  clearQueryError()
}

function assignFilters(target, source) {
  target.nvrId = source.nvrId
  target.channelId = source.channelId
  target.recordType = source.recordType
  target.startTime = source.startTime
  target.endTime = source.endTime
}

function toIsoRange(dateStr) {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  return Number.isNaN(date.getTime()) ? '' : date.toISOString()
}

async function loadCameras() {
  try {
    const res = await getCameraList({ current: 1, size: 100, keyword: '' })
    const { records } = parsePageData(res)
    setCameraStreams(records.map(toViewCameraTerminal))
  } catch {
    /* request 拦截器已提示 */
  }
}

function camerasForFilters() {
  if (!appliedFilters.nvrId) return []
  const seen = new Set()
  return (cameraStreams.value ?? []).filter((camera) => {
    if (!camera?.id || seen.has(camera.id)) return false
    const source = resolveRecordingSource(camera)
    if (!source) return false
    if (appliedFilters.nvrId && source.nvrId !== appliedFilters.nvrId) return false
    if (
      appliedFilters.channelId &&
      !source.channels.some((channel) => channel.id === appliedFilters.channelId)
    ) {
      return false
    }
    seen.add(camera.id)
    return true
  })
}

async function fetchRecordings() {
  if (hasInvalidTimeRange.value) {
    queryError.value = '起始时间不能晚于终止时间'
    allRecords.value = []
    return
  }

  queryError.value = ''
  const cameras = camerasForFilters()
  if (!cameras.length) {
    allRecords.value = []
    return
  }

  loading.value = true
  try {
    const records = []
    // ISAPI 录像检索同一设备不能并发，必须按摄像机串行查询
    for (const camera of cameras) {
      const source = resolveRecordingSource(camera)
      const channel =
        source.channels.find((item) => item.id === appliedFilters.channelId) || source.channels[0]
      try {
        const res = await searchCameraRecordings({
          cameraId: camera.id,
          startTime: toIsoRange(appliedFilters.startTime),
          endTime: toIsoRange(appliedFilters.endTime),
          maxResults: 200,
        })
        records.push(
          ...(res?.data ?? []).map((record, index) => toViewNvrRecording(record, source, channel, index)),
        )
      } catch {
        /* 单路失败不影响其他摄像机；request 拦截器已提示 */
      }
    }
    allRecords.value = records
  } catch {
    allRecords.value = []
  } finally {
    loading.value = false
  }
}

function handleQuery() {
  assignFilters(appliedFilters, filters)
  currentPage.value = 1
  fetchRecordings()
}

function handleReset() {
  applyDefaultNvrChannel()
  queryError.value = ''
  currentPage.value = 1
  fetchRecordings()
}

function handleSizeChange() {
  currentPage.value = 1
}

function handlePlay(item) {
  playbackError.value = ''
  playbackItem.value = { ...item }
  dialogVisible.value = true
}

function handleVideoError() {
  if (!playbackItem.value?.playbackUrl) return
  playbackError.value = '回放流暂不可用，请稍后重试'
}

function waitMs(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function getRtspPlaybackCandidates(item) {
  return [item.zlm_rtsp_uri, isRtspUrl(item.list_playback_uri) ? item.list_playback_uri : ''].filter(Boolean)
}

function isDirectPlaybackUrl(url) {
  return typeof url === 'string' && /^https?:\/\//i.test(url) && !isRtspUrl(url)
}

/** ZLM 录像：优先 WHEP（信令 201），再 WebRTC-Streamer，最后 HTTP */
async function playZlmRecording(item) {
  if (!videoRef.value) {
    throw new Error('播放器初始化失败，请关闭后重试')
  }

  const videoEl = videoRef.value
  let lastError = new Error('回放失败')

  if (item.playback_uri) {
    playbackLoadingText.value = '正在通过 WebRTC (WHEP) 连接回放...'
    try {
      disconnectWhepPlayback(whepPeer)
      whepPeer = await connectWhepPlayback(videoEl, item.playback_uri)
      playbackItem.value = { ...item, playback_type: 'whep' }
      return
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err))
      disconnectWhepPlayback(whepPeer)
      whepPeer = null
      clearVideoElement(videoEl)
    }
  }

  const rtspCandidates = getRtspPlaybackCandidates(item)
  if (rtspCandidates.length) {
    playbackLoadingText.value = 'WHEP 不可用，正在通过流媒体服务拉取 RTSP...'
    await waitMs(800)

    for (const rtspUrl of rtspCandidates) {
      try {
        disconnectWebRtcStreamer(webrtcStreamer)
        webrtcStreamer = await connectWebRtcStreamer(
          videoEl,
          rtspUrl,
          getWebRtcStreamerServerUrl(),
          item.stream_options,
        )
        playbackItem.value = { ...item, playback_type: 'webrtc-streamer' }
        return
      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err))
        clearVideoElement(videoEl)
        disconnectWebRtcStreamer(webrtcStreamer)
        webrtcStreamer = null
      }
    }
  }

  const { ts_uri, flv_uri } = item
  if (ts_uri || flv_uri) {
    playbackLoadingText.value = '正在尝试 HTTP 流回放...'
    try {
      disconnectZlmHttpPlayer(flvPlayer)
      const httpPlayback = await connectZlmHttpFallback(videoEl, {
        tsUrl: ts_uri,
        flvUrl: flv_uri,
      })
      flvPlayer = httpPlayback.player
      playbackItem.value = { ...item, playback_type: httpPlayback.mode }
      return
    } catch (err) {
      const httpMsg = err instanceof Error ? err.message : String(err)
      throw new Error(
        `${lastError.message}。${httpMsg}。后端在服务器本机可播属正常；远程浏览器需 WebRTC-Streamer(:8000) 或 ZLM [rtc] externIP`,
      )
    }
  }

  throw new Error(
    `${lastError.message}。后端在服务器本机可播属正常；远程浏览器需 WebRTC-Streamer(:8000) 或 ZLM [rtc] externIP`,
  )
}

async function startPlayback() {
  if (!playbackItem.value) return

  playbackLoading.value = true
  playbackLoadingText.value = '正在获取播放地址...'
  playbackError.value = ''

  try {
    const item = playbackItem.value
    if (isDirectPlaybackUrl(item.playbackUrl) && videoRef.value) {
      playbackItem.value = { ...item, playback_type: 'direct', playback_uri: item.playbackUrl }
      videoRef.value.src = item.playbackUrl
      await videoRef.value.play()
      return
    }

    const { source_id, relative_path } = item
    if (!source_id || !relative_path) {
      throw new Error('缺少摄像头或录像路径信息')
    }

    const playRes = await getPlayUrl({
      cameraId: source_id,
      relativePath: relative_path,
    })
    const playUrl = parsePlayUrlResponse(playRes)
    if (!playUrl) {
      throw new Error('未获取到播放地址')
    }

    playbackItem.value = applyPlayUrlToRecording(item, playUrl)

    const { playback_type, rtsp_uri, stream_options } = playbackItem.value

    if (playback_type === 'whep') {
      await playZlmRecording(playbackItem.value)
    } else if (playback_type === 'webrtc-streamer') {
      playbackLoadingText.value = '正在通过 WebRTC-Streamer 拉取 RTSP 回放...'
      if (!videoRef.value) {
        throw new Error('播放器初始化失败，请关闭后重试')
      }
      if (!rtsp_uri) {
        throw new Error('无法从 playbackUri 解析 RTSP 地址')
      }
      disconnectWebRtcStreamer(webrtcStreamer)
      webrtcStreamer = await connectWebRtcStreamer(
        videoRef.value,
        rtsp_uri,
        getWebRtcStreamerServerUrl(),
        stream_options,
      )
    } else if (playback_type === 'flv') {
      playbackLoadingText.value = '正在加载 FLV 录像回放...'
      if (!videoRef.value) {
        throw new Error('播放器初始化失败，请关闭后重试')
      }
      if (!playbackItem.value.flv_uri) {
        throw new Error('无法从 playbackUri 解析 FLV 地址')
      }
      disconnectFlvPlayback(flvPlayer)
      flvPlayer = await connectFlvPlayback(videoRef.value, playbackItem.value.flv_uri, {
        retries: 1,
      })
    } else if (playback_type === 'direct' && videoRef.value) {
      videoRef.value.src = playbackItem.value.playback_uri
      await videoRef.value.play()
    } else {
      playbackError.value = '不支持的回放地址格式'
    }
  } catch (err) {
    playbackError.value = err?.message || '回放加载失败'
    disconnectWebRtcStreamer(webrtcStreamer)
    webrtcStreamer = null
    disconnectWhepPlayback(whepPeer)
    whepPeer = null
    disconnectZlmHttpPlayer(flvPlayer)
    flvPlayer = null
    clearVideoElement(videoRef.value)
  } finally {
    playbackLoading.value = false
  }
}

function resetPlayback() {
  disconnectWebRtcStreamer(webrtcStreamer)
  webrtcStreamer = null
  disconnectWhepPlayback(whepPeer)
  whepPeer = null
  disconnectZlmHttpPlayer(flvPlayer)
  flvPlayer = null
  clearVideoElement(videoRef.value)
  playbackItem.value = null
  playbackError.value = ''
  playbackLoading.value = false
}

async function copyPlaybackUri() {
  const url = playbackItem.value?.playback_uri || playbackItem.value?.playbackUrl
  if (!url) return
  try {
    await navigator.clipboard.writeText(url)
    ElMessage.success('回放地址已复制')
  } catch {
    ElMessage.error('复制失败，请手动复制')
  }
}

onMounted(async () => {
  await loadCameras()
  applyDefaultNvrChannel()
  await fetchRecordings()
})
</script>

<style scoped lang="scss">
.search-bar .search-wrap {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
  min-width: 0;
  flex-wrap: wrap;
}

.filter-select-wrap {
  display: flex;
  align-items: center;
  gap: 6px;
}

.filter-label {
  font-size: 14px;
  color: #1a2233;
  white-space: nowrap;
}

.filter-select-el {
  min-width: 150px;
}

.filter-nvr-el {
  min-width: 220px;
}

.filter-datetime {
  width: 196px;
}

.filter-datetime :deep(.el-input__wrapper) {
  min-height: 32px;
}

.filter-select-el :deep(.el-select__wrapper) {
  min-height: 32px;
}

.page-alert {
  margin: 0 16px 12px;
}

.nvr-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 66px 20px;

  strong {
    color: #1a2233;
    font-size: 13px;
  }

  span {
    color: #94a3b8;
    font-size: 12px;
  }
}

.nvr-index {
  color: #2563eb;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-weight: 700;
}

.nvr-source-cell,
.nvr-channel-cell {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.nvr-source-cell strong,
.nvr-channel-cell strong {
  color: #0f172a;
  font-size: 13px;
}

.nvr-channel-cell span {
  color: #94a3b8;
  font-size: 12px;
}

.nvr-vendor-badge,
.nvr-type-badge,
.nvr-status {
  display: inline-flex;
  align-items: center;
  width: fit-content;
  padding: 3px 6px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 700;
  line-height: 1.3;
  white-space: nowrap;
}

.nvr-vendor-badge.hikvision {
  color: #0369a1;
  background: rgba(2, 132, 199, 0.1);
}

.nvr-vendor-badge.dahua {
  color: #7c2d12;
  background: rgba(234, 88, 12, 0.1);
}

.nvr-type-badge.continuous {
  color: #0369a1;
  background: rgba(2, 132, 199, 0.1);
}

.nvr-type-badge.alarm {
  color: #b91c1c;
  background: rgba(239, 68, 68, 0.1);
}

.nvr-type-badge.manual {
  color: #6d28d9;
  background: rgba(124, 58, 237, 0.1);
}

.nvr-status.ready {
  color: #047857;
  background: rgba(16, 185, 129, 0.1);
}

.nvr-status.unavailable {
  color: #b45309;
  background: rgba(245, 158, 11, 0.12);
}

.nvr-time {
  color: #475569;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
}

.nvr-playback-header {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.nvr-playback-header strong {
  overflow: hidden;
  color: #0f172a;
  font-size: 14px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.video-dialog-player {
  position: relative;
  width: 100%;
  min-height: 390px;
  background: #020617;
  border-radius: 6px;
  overflow: hidden;

  video {
    width: 100%;
    height: 390px;
    object-fit: contain;
    display: block;
  }
}

.playback-badge {
  position: absolute;
  top: 8px;
  left: 10px;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.05em;
  color: #86efac;
  background: rgba(15, 23, 42, 0.75);
}

.playback-hint {
  position: absolute;
  bottom: 8px;
  left: 10px;
  right: 10px;
  margin: 0;
  font-size: 11px;
  color: #94a3b8;
  text-align: center;
}

.playback-fallback {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 390px;
  padding: 24px;
  color: #e5e7eb;
  text-align: center;
  gap: 8px;
}

.playback-fallback-title {
  margin: 8px 0 0;
  font-size: 15px;
  color: #f3f4f6;
}

.rtsp-url {
  margin: 8px 0 12px;
  padding: 10px 12px;
  max-width: 100%;
  word-break: break-all;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  line-height: 1.5;
  color: #d1d5db;
  background: rgba(255, 255, 255, 0.06);
  border-radius: 4px;
}

.nvr-playback-details {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px 14px;
  margin-top: 14px;

  > div {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
  }

  span {
    color: #94a3b8;
    font-size: 12px;
  }

  strong {
    overflow: hidden;
    color: #0f172a;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 12px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

:deep(.el-dialog__footer) {
  display: flex;
  align-items: center;
}

.nvr-playback-footnote {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  margin-right: auto;
  color: #94a3b8;
  font-size: 12px;
}

@media (max-width: 768px) {
  .nvr-playback-details {
    grid-template-columns: 1fr 1fr;
  }

  .video-dialog-player,
  .video-dialog-player video,
  .playback-fallback {
    min-height: 230px;
    height: 230px;
  }
}
</style>
