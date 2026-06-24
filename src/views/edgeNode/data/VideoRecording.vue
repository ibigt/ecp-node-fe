<template>
  <div class="ms-page">
    <div class="search-bar">
      <div class="search-wrap">
        <div class="filter-select-wrap">
          <span class="filter-label">监控设备</span>
          <el-select
            v-model="selectedSource"
            class="filter-select-el"
            placeholder="请选择监控设备"
            popper-class="ms-topbar-select-dropdown"
          >
            <el-option v-for="dev in deviceList" :key="dev.id" :label="dev.name" :value="dev.id" />
          </el-select>
        </div>
        <div class="filter-select-wrap">
          <span class="filter-label">录制时段</span>
          <el-date-picker
            v-model="dateRange"
            type="datetimerange"
            range-separator="至"
            start-placeholder="开始时间"
            end-placeholder="结束时间"
            value-format="YYYY-MM-DD HH:mm:ss"
            class="filter-date-range"
            popper-class="ms-topbar-select-dropdown"
          />
        </div>
        <el-button type="primary" :loading="loading" @click="handleQuery">查询</el-button>
        <el-button @click="handleReset">重置</el-button>
      </div>
    </div>

    <div class="data-content" v-loading="loading">
      <el-table
        empty-text="无符合筛选条件的录像归档文件"
        :data="pagedRecords"
        style="width: 100%"
        class="custom-table"
        :max-height="tableHeight"
      >
        <el-table-column label="序号" width="80" align="center">
          <template #default="{ $index }">
            {{ startIndex + $index + 1 }}
          </template>
        </el-table-column>
        <el-table-column prop="source_name" label="设备名称" min-width="140">
          <template #default="{ row }">
            <span class="text-bold">{{ row.source_name }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="describe" label="通道名称" min-width="120" />
        <el-table-column prop="file_name" label="视频名称" min-width="200" show-overflow-tooltip />
        <el-table-column label="视频大小" min-width="100">
          <template #default="{ row }">
            {{ formatFileSize(row.file_size) }}
          </template>
        </el-table-column>
        <el-table-column label="录制时长" min-width="100">
          <template #default="{ row }">
            {{ parseFloat(row.time_len || 0).toFixed(2) }}s
          </template>
        </el-table-column>
        <el-table-column label="同步状态" min-width="100">
          <template #default="{ row }">
            <span
              class="opt-status"
              :class="row.synced ? 'opt-status--success' : 'opt-status--pending'"
            >
              <span class="opt-status-dot"></span>
              {{ row.synced ? '已同步' : '未同步' }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="140" align="center" fixed="right">
          <template #default="{ row }">
            <div class="action-buttons">
              <el-button type="primary" link @click="handlePlay(row)">回放</el-button>
              <el-button type="danger" link @click="handleDelete(row)">删除</el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>

      <div class="custom-page">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :total="totalItems"
          :page-sizes="[10, 20, 50, 100]"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
        />
      </div>
    </div>

    <el-dialog
      v-model="dialogVisible"
      title="录像回放"
      width="720px"
      destroy-on-close
      @opened="startPlayback"
      @closed="resetPlayback"
    >
      <div v-if="playbackItem" class="playback-dialog">
        <div class="playback-meta">
          <div><span class="meta-label">设备：</span>{{ playbackItem.source_name }}</div>
          <div>
            <span class="meta-label">时段：</span>
            {{ formatRecordingTimeLabel(playbackItem.startTime) }}
            —
            {{ formatRecordingTimeLabel(playbackItem.endTime) }}
          </div>
          <div><span class="meta-label">时长：</span>{{ parseFloat(playbackItem.time_len || 0).toFixed(2) }}s</div>
        </div>

        <div v-loading="playbackLoading" :element-loading-text="playbackLoadingText" class="video-dialog-player">
          <template
            v-if="!playbackError && (playbackLoading || playbackItem.playback_type === 'webrtc-streamer' || playbackItem.playback_type === 'whep' || playbackItem.playback_type === 'direct' || playbackItem.playback_type === 'flv' || playbackItem.playback_type === 'ts')"
          >
            <video ref="videoRef" controls autoplay playsinline muted />
            <div v-if="playbackItem.playback_type === 'webrtc-streamer'" class="playback-badge">WebRTC</div>
            <div v-else-if="playbackItem.playback_type === 'whep'" class="playback-badge">WHEP</div>
            <div v-else-if="playbackItem.playback_type === 'ts'" class="playback-badge">TS</div>
            <div v-else-if="playbackItem.playback_type === 'flv'" class="playback-badge">FLV</div>
            <p v-if="['webrtc-streamer', 'whep', 'flv', 'ts'].includes(playbackItem.playback_type)" class="playback-hint">
              默认静音以支持自动播放，可点击播放器取消静音
            </p>
          </template>
          <div v-else class="playback-fallback">
            <el-icon :size="40"><VideoCamera /></el-icon>
            <p class="playback-fallback-title">
              {{ playbackError || '不支持的回放地址格式' }}
            </p>
            <p class="rtsp-url">{{ maskedPlaybackUri }}</p>
            <el-button type="primary" @click="copyPlaybackUri">复制回放地址</el-button>
          </div>
        </div>
      </div>
      <template #footer>
        <el-button @click="dialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { VideoCamera } from '@element-plus/icons-vue'
import { useTableHeight } from '@/utils/useTableHeight'
import { searchCameraRecordings, getCameraList, getPlayUrl } from '@/api/edgeNode'
import {
  toViewVideoRecording,
  parsePageData,
  toViewCameraTerminal,
  formatRecordingTimeLabel,
  maskPlaybackUri,
  parsePlayUrlResponse,
  applyPlayUrlToRecording,
  isRtspUrl,
} from '@/api/edgeNode/adapters.js'
import { getWebRtcStreamerServerUrl } from '@/config/webrtcStreamer.js'
import {
  connectWebRtcStreamer,
  disconnectWebRtcStreamer,
  clearVideoElement,
} from '@/utils/webrtcStreamerPlayer.js'
import { connectFlvPlayback, disconnectFlvPlayback } from '@/utils/flvPlayer.js'
import { connectWhepPlayback, disconnectWhepPlayback } from '@/utils/whepPlayer.js'
import { connectZlmHttpFallback, disconnectZlmHttpPlayer } from '@/utils/zlmHttpPlayer.js'

const tableHeight = useTableHeight(259)

const pageSize = ref(10)
const currentPage = ref(1)
const allRecords = ref([])
const recordsList = ref([])

const deviceList = ref([])

const selectedSource = ref('')
const dateRange = ref(null)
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

const totalItems = computed(() => recordsList.value.length)
const startIndex = computed(() => (currentPage.value - 1) * pageSize.value)
const pagedRecords = computed(() =>
  recordsList.value.slice(startIndex.value, startIndex.value + pageSize.value),
)

const maskedPlaybackUri = computed(() =>
  playbackItem.value ? maskPlaybackUri(playbackItem.value.playback_uri) : '',
)

function formatFileSize(bytes) {
  if (!bytes || bytes <= 0) return '-'
  return `${(bytes / 1048576).toFixed(2)}M`
}

async function loadDeviceList() {
  try {
    const res = await getCameraList({ current: 1, size: 100, keyword: '' })
    const { records } = parsePageData(res)
    deviceList.value = records.map((c) => {
      const view = toViewCameraTerminal(c)
      return { id: view.id, name: view.name }
    })
    if (deviceList.value.length) {
      selectedSource.value = deviceList.value[0].id
    }
  } catch {
    deviceList.value = []
  }
}

function toIsoRange(dateStr) {
  if (!dateStr) return ''
  return new Date(dateStr).toISOString()
}

async function fetchRecordings() {
  if (!selectedSource.value) {
    ElMessage.warning('请先选择监控设备')
    return
  }

  loading.value = true
  try {
    const res = await searchCameraRecordings({
      cameraId: selectedSource.value,
      startTime: toIsoRange(dateRange.value?.[0]),
      endTime: toIsoRange(dateRange.value?.[1]),
      maxResults: 200,
    })
    allRecords.value = (res?.data ?? []).map((r, i) =>
      toViewVideoRecording(r, i, selectedSource.value),
    )
    applyFilter()
  } catch {
    /* request 拦截器已提示 */
  } finally {
    loading.value = false
  }
}

function applyFilter() {
  let filtered = [...allRecords.value]

  if (dateRange.value?.[0] && dateRange.value?.[1]) {
    const start = new Date(dateRange.value[0]).getTime()
    const end = new Date(dateRange.value[1]).getTime()
    filtered = filtered.filter((r) => {
      if (!r.startTime) return true
      const ts = new Date(r.startTime).getTime()
      return ts >= start && ts <= end
    })
  }

  recordsList.value = filtered
  currentPage.value = 1
}

function handleQuery() {
  fetchRecordings()
}

function handleReset() {
  selectedSource.value = deviceList.value[0]?.id ?? ''
  dateRange.value = null
  allRecords.value = []
  recordsList.value = []
  currentPage.value = 1
}

function handleSizeChange() {
  currentPage.value = 1
}

function handlePlay(item) {
  playbackError.value = ''
  playbackItem.value = { ...item }
  dialogVisible.value = true
}

function waitMs(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function getRtspPlaybackCandidates(item) {
  return [
    item.zlm_rtsp_uri,
    isRtspUrl(item.list_playback_uri) ? item.list_playback_uri : '',
  ].filter(Boolean)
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
    const { source_id, relative_path } = playbackItem.value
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

    playbackItem.value = applyPlayUrlToRecording(playbackItem.value, playUrl)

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
  const url = playbackItem.value?.playback_uri
  if (!url) return
  try {
    await navigator.clipboard.writeText(url)
    ElMessage.success('回放地址已复制')
  } catch {
    ElMessage.error('复制失败，请手动复制')
  }
}

async function handleDelete(item) {
  try {
    await ElMessageBox.confirm(`确定删除录像 "${item.file_name}"？`, '删除确认', { type: 'warning' })
    allRecords.value = allRecords.value.filter((r) => r.id !== item.id)
    applyFilter()
    ElMessage.success('已从列表移除（远端录像需设备端删除）')
  } catch {
    /* cancelled */
  }
}

onMounted(loadDeviceList)
</script>

<style scoped lang="scss">
.search-bar .search-wrap {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
  min-width: 0;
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
  min-width: 180px;
}

.filter-date-range {
  width: 360px;
}

.filter-date-range :deep(.el-input__wrapper) {
  min-height: 32px;
}

.filter-select-el :deep(.el-select__wrapper) {
  min-height: 32px;
}

.playback-meta {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 12px;
  font-size: 13px;
  color: #4b5563;
}

.meta-label {
  color: #1a2233;
  font-weight: 500;
}

.video-dialog-player {
  position: relative;
  width: 100%;
  min-height: 360px;
  background: #0f172a;
  border-radius: 6px;
  overflow: hidden;

  video {
    width: 100%;
    height: 360px;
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
  min-height: 360px;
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
  font-family: monospace;
  font-size: 12px;
  line-height: 1.5;
  color: #d1d5db;
  background: rgba(255, 255, 255, 0.06);
  border-radius: 4px;
}
</style>
