<template>
  <div class="ms-page analysis-page">
    <div class="ms-two-col analysis-grid">
      <div class="ms-panel media-panel">
        <div class="panel-header">
          <div class="ms-section-title" style="margin: 0">
            <el-icon :size="16" :style="{ color: media?.mediaType === 'image' ? '#8b5cf6' : '#2563eb' }">
              <component :is="media?.mediaType === 'image' ? Picture : VideoCamera" />
            </el-icon>
            媒体导入与预览
          </div>
          <el-button v-write
            v-if="media"
            size="small"
            :disabled="isAnalyzing"
            @click="openFilePicker"
          >
            <el-icon><Refresh /></el-icon>
            重新选择
          </el-button>
        </div>

        <input
          ref="fileInputRef"
          type="file"
          accept="video/*,image/*,.mp4,.avi,.mov,.mkv,.webm,.jpg,.jpeg,.png,.webp,.bmp"
          style="display: none"
          :disabled="isAnalyzing"
          @click="resetFileInput"
          @change="handleMediaChange"
        />

        <button v-write
          v-if="!media"
          type="button"
          class="upload-zone"
          :disabled="isAnalyzing"
          @click="openFilePicker"
        >
          <el-icon :size="34" class="upload-zone-icon"><Upload /></el-icon>
          <strong>点击导入视频或图片</strong>
          <span>支持 MP4、AVI、MOV、MKV、WEBM、JPG、PNG 等格式</span>
          <small>文件会上传到边缘节点执行识别</small>
        </button>

        <div v-else ref="previewFrameRef" class="media-preview">
          <video
            v-if="media.mediaType === 'video'"
            ref="mediaElRef"
            :src="media.previewUrl"
            controls
            @timeupdate="onVideoTimeUpdate"
            @loadedmetadata="onVideoLoaded"
          />
          <img
            v-else
            ref="mediaElRef"
            :src="media.previewUrl"
            alt="待解析图片"
            @load="updateOverlayBox"
          />
          <div class="detection-overlay" :style="overlayBoxStyle">
            <div
              v-for="detection in activeDetections"
              :key="detection.id"
              class="detection-box"
              :style="{
                left: `${detection.x}%`,
                top: `${detection.y}%`,
                width: `${detection.w}%`,
                height: `${detection.h}%`,
                borderColor: detection.color,
              }"
            >
              <span :style="{ backgroundColor: detection.color }">
                {{ detection.label }} · {{ formatScore(detection.confidence) }}
              </span>
            </div>
          </div>
          <span v-if="media.mediaType === 'video' && analysisResult" class="playback-time">
            当前帧 {{ playbackTime.toFixed(1) }}s
          </span>
          <span
            v-if="analysisResult && activeDetections.length === 0"
            class="no-detection"
          >
            当前画面未发现目标
          </span>
        </div>

        <div v-if="media" class="media-meta">
          <span :title="media.fileName">{{ media.fileName }}</span>
          <small>{{ media.mediaType === 'video' ? '视频' : '图片' }} · {{ media.fileSize }}</small>
        </div>
        <div v-if="mediaError" class="analysis-error">
          <el-icon :size="14"><Warning /></el-icon>
          {{ mediaError }}
        </div>
      </div>

      <div class="ms-panel algorithm-panel">
        <div class="panel-header">
          <div class="ms-section-title" style="margin: 0">
            <el-icon :size="16" style="color: #8b5cf6"><Cpu /></el-icon>
            选择解析算法
          </div>
          <span class="selected-count">已选 {{ selectedAlgorithmIds.length }} 个</span>
        </div>

        <div v-loading="algorithmsLoading" class="algorithm-list">
          <div v-if="!algorithmsLoading && algorithms.length === 0" class="ms-empty" style="padding: 24px 8px">
            暂无可用算法，请先在模型服务中部署
          </div>
          <label
            v-for="algorithm in algorithms"
            :key="algorithm.id"
            class="algorithm-option"
            :class="{ selected: selectedAlgorithmIds.includes(algorithm.id) }"
          >
            <el-checkbox
              :model-value="selectedAlgorithmIds.includes(algorithm.id)"
              :disabled="isAnalyzing"
              @change="() => toggleAlgorithm(algorithm.id)"
            />
            <span class="algorithm-option-main">
              <strong>{{ algorithm.name }}</strong>
              <small>{{ algorithm.type }}{{ algorithm.model ? ` · ${algorithm.model}` : '' }}</small>
            </span>
            <span v-if="algorithm.status" class="algorithm-status">{{ algorithm.status }}</span>
          </label>
        </div>

        <div class="analysis-hint">
          将按所选算法对导入媒体执行识别。解析在边缘节点完成，进度与识别框会回写到当前页面。
        </div>

        <div v-if="isAnalyzing" class="analysis-progress">
          <div class="analysis-progress-row">
            <span>{{ analysisPhase }}</span>
            <strong>{{ analysisProgress }}%</strong>
          </div>
          <el-progress
            :percentage="analysisProgress"
            :stroke-width="8"
            :show-text="false"
            color="#22c55e"
          />
        </div>
        <div v-if="analysisError" class="analysis-error">
          <el-icon :size="14"><Warning /></el-icon>
          {{ analysisError }}
        </div>
        <el-button v-write
          type="primary"
          class="start-btn"
          :loading="isAnalyzing"
          :disabled="isAnalyzing"
          @click="startAnalysis"
        >
          {{ startButtonLabel }}
        </el-button>
      </div>
    </div>

    <div class="ms-two-col analysis-grid">
      <div class="ms-panel">
        <div class="panel-header">
          <div class="ms-section-title" style="margin: 0">
            <el-icon :size="16" style="color: #2563eb"><Clock /></el-icon>
            分析过程
          </div>
          <span v-if="analysisPhase" class="phase-label">{{ analysisPhase }}</span>
        </div>
        <div ref="logBoxRef" class="ms-terminal analysis-terminal">
          <div v-if="analysisLogs.length === 0" class="terminal-line terminal-line--info">
            等待导入媒体并开始解析。
          </div>
          <div
            v-for="(log, index) in analysisLogs"
            :key="`${log.time}-${index}`"
            class="terminal-line"
            :class="`terminal-line--${log.level}`"
          >
            [{{ log.time }}] {{ log.message }}
          </div>
        </div>
      </div>

      <div class="ms-panel result-panel">
        <div class="panel-header">
          <div class="ms-section-title" style="margin: 0">
            <el-icon :size="16" style="color: #22c55e"><CircleCheck /></el-icon>
            分析结果
          </div>
          <el-tag v-if="analysisResult" type="success" size="small">已完成</el-tag>
        </div>

        <div v-if="!analysisResult" class="ms-empty" style="padding: 32px 8px">
          完成一次解析后，这里会展示识别结果。
        </div>
        <template v-else>
          <div class="result-summary">
            <span><strong>{{ analysisResult.selectedAlgorithms.length }}</strong> 个算法</span>
            <span><strong>{{ analysisResult.detections.length }}</strong> 项识别</span>
            <span class="result-summary--danger">
              <strong>{{ analysisResult.alerts.length }}</strong> 条告警
            </span>
          </div>
          <div v-if="analysisResult.detections.length === 0" class="ms-empty" style="padding: 20px 8px">
            未发现目标，未生成告警。
          </div>
          <div v-else class="alert-list">
            <div
              v-for="alert in analysisResult.alerts"
              :key="alert.id"
              class="alert-item"
              :style="{ borderLeftColor: alert.color }"
            >
              <div>
                <strong>{{ alert.title }}</strong>
                <span>{{ alert.message }}</span>
              </div>
              <small>{{ alert.levelLabel }}</small>
            </div>
          </div>
          <div class="result-footnote">分析时间：{{ analysisResult.analyzedAt }}</div>
        </template>
      </div>
    </div>

  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import {
  CircleCheck,
  Clock,
  Cpu,
  Picture,
  Refresh,
  Upload,
  VideoCamera,
  Warning,
} from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import {
  getAlgorithmCatalog,
  uploadManualMedia,
  startManualAnalysis,
  getManualAnalysisDetail,
} from '@/api/edgeNode'
import {
  toViewAlgorithmCatalogItem,
  toViewAnalysisTask,
  toViewManualRecord,
} from '@/api/edgeNode/adapters.js'

const VIDEO_EXTENSIONS = ['.mp4', '.avi', '.mov', '.mkv', '.webm']
const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.bmp']
const SEVERITY_COLORS = {
  warning: '#f59e0b',
  critical: '#ef4444',
  fatal: '#991b1b',
}
const SEVERITY_LABELS = {
  warning: '一般告警',
  critical: '重要告警',
  fatal: '高危告警',
}

const fileInputRef = ref(null)
const previewFrameRef = ref(null)
const mediaElRef = ref(null)
const logBoxRef = ref(null)

const media = ref(null)
const mediaError = ref('')
const previewUrl = ref('')
const algorithms = ref([])
const algorithmsLoading = ref(false)
const selectedAlgorithmIds = ref([])
const analysisStatus = ref('idle')
const analysisProgress = ref(0)
const analysisPhase = ref('')
const analysisError = ref('')
const analysisLogs = ref([])
const analysisResult = ref(null)
const playbackTime = ref(0)
const videoDuration = ref(0)
const overlayBoxStyle = ref({ left: '0px', top: '0px', width: '100%', height: '100%' })

let analysisToken = 0

const isAnalyzing = computed(() => analysisStatus.value === 'analyzing')
const startButtonLabel = computed(() => {
  if (isAnalyzing.value) return '正在手动解析...'
  if (analysisStatus.value === 'completed') return '再次解析'
  if (analysisStatus.value === 'error') return '重试解析'
  return '开始手动解析'
})

const activeDetections = computed(() => {
  const detections = analysisResult.value?.detections || []
  if (media.value?.mediaType !== 'video' || videoDuration.value <= 0) return detections
  return detections.filter(
    (item) => playbackTime.value >= (item.startSeconds ?? 0) && playbackTime.value <= (item.endSeconds || videoDuration.value),
  )
})

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function formatScore(score) {
  const n = Number(score)
  if (!Number.isFinite(n)) return '-'
  const pct = n <= 1 ? n * 100 : n
  return `${Math.round(pct)}%`
}

function getMediaType(fileName = '') {
  const lowerName = fileName.toLowerCase()
  if (VIDEO_EXTENSIONS.some((ext) => lowerName.endsWith(ext))) return 'video'
  if (IMAGE_EXTENSIONS.some((ext) => lowerName.endsWith(ext))) return 'image'
  return null
}

function revokePreviewUrl() {
  if (previewUrl.value && previewUrl.value.startsWith('blob:')) {
    URL.revokeObjectURL(previewUrl.value)
  }
  previewUrl.value = ''
}

function resetFileInput(event) {
  event.currentTarget.value = ''
}

function openFilePicker() {
  if (isAnalyzing.value) return
  fileInputRef.value?.click()
}

function updateOverlayBox() {
  const frame = previewFrameRef.value
  const el = mediaElRef.value
  if (!frame || !el) return
  const cw = frame.clientWidth
  const ch = frame.clientHeight
  const mw = el.videoWidth || el.naturalWidth || 0
  const mh = el.videoHeight || el.naturalHeight || 0
  if (!cw || !ch || !mw || !mh) {
    overlayBoxStyle.value = { left: '0px', top: '0px', width: '100%', height: '100%' }
    return
  }
  const scale = Math.min(cw / mw, ch / mh)
  const width = mw * scale
  const height = mh * scale
  overlayBoxStyle.value = {
    left: `${(cw - width) / 2}px`,
    top: `${(ch - height) / 2}px`,
    width: `${width}px`,
    height: `${height}px`,
  }
}

function onVideoTimeUpdate(event) {
  playbackTime.value = event.currentTarget.currentTime || 0
}

function onVideoLoaded(event) {
  videoDuration.value = event.currentTarget.duration || 0
  updateOverlayBox()
}

function handleMediaChange(event) {
  const file = event.target.files?.[0]
  if (!file) return

  const mediaType = getMediaType(file.name)
  if (!mediaType) {
    revokePreviewUrl()
    media.value = null
    mediaError.value = '请选择支持的视频或图片格式（MP4、AVI、MOV、MKV、WEBM、JPG、PNG 等）'
    analysisResult.value = null
    analysisStatus.value = 'idle'
    return
  }

  revokePreviewUrl()
  const url = URL.createObjectURL(file)
  previewUrl.value = url
  media.value = {
    file,
    fileName: file.name,
    fileSize: formatFileSize(file.size),
    mediaType,
    previewUrl: url,
    mediaId: '',
  }
  mediaError.value = ''
  analysisError.value = ''
  analysisStatus.value = 'idle'
  analysisProgress.value = 0
  analysisPhase.value = ''
  analysisLogs.value = []
  analysisResult.value = null
  playbackTime.value = 0
  videoDuration.value = 0
  nextTick(updateOverlayBox)
}

function toggleAlgorithm(algorithmId) {
  if (isAnalyzing.value) return
  const ids = selectedAlgorithmIds.value
  selectedAlgorithmIds.value = ids.includes(algorithmId)
    ? ids.filter((id) => id !== algorithmId)
    : [...ids, algorithmId]
  analysisError.value = ''
}

function appendLog(level, message) {
  analysisLogs.value = [
    ...analysisLogs.value,
    { time: new Date().toLocaleTimeString(), level, message },
  ]
  nextTick(() => {
    const box = logBoxRef.value
    if (box) box.scrollTop = box.scrollHeight
  })
}

function setProgress(progress, phase) {
  analysisProgress.value = progress
  analysisPhase.value = phase
}

function applyTaskLogs(logs) {
  if (!Array.isArray(logs) || !logs.length) return
  analysisLogs.value = logs
  nextTick(() => {
    const box = logBoxRef.value
    if (box) box.scrollTop = box.scrollHeight
  })
}

function decorateResult(record, selectedAlgorithms) {
  const view = toViewManualRecord(record) || {
    detections: [],
    alerts: [],
    selectedAlgorithms: [],
    analyzedAt: '',
  }
  const named = (selectedAlgorithms || []).length
    ? selectedAlgorithms
    : view.selectedAlgorithms || []
  return {
    ...view,
    selectedAlgorithms: named,
    detections: (view.detections || []).map((item) => ({
      ...item,
      color: item.color || SEVERITY_COLORS[item.severity] || '#2563eb',
    })),
    alerts: (view.alerts || []).map((item) => ({
      ...item,
      color: item.color || SEVERITY_COLORS[item.level] || '#2563eb',
      levelLabel: item.levelLabel || SEVERITY_LABELS[item.level] || '一般告警',
    })),
  }
}

async function waitForTask(taskId, token) {
  while (token === analysisToken) {
    const res = await getManualAnalysisDetail(taskId)
    const task = toViewAnalysisTask(res?.data || {})
    if (task.progress) setProgress(task.progress, task.phase)
    else if (task.phase) analysisPhase.value = task.phase
    applyTaskLogs(task.logs)
    if (task.status === 'completed') return task
    if (task.status === 'error') {
      throw new Error(task.error || '解析失败')
    }
    await sleep(1000)
  }
  return null
}

async function startAnalysis() {
  if (isAnalyzing.value) return
  if (!media.value?.file && !media.value?.mediaId) {
    analysisError.value = '请先导入一个视频或图片文件'
    return
  }
  if (!selectedAlgorithmIds.value.length) {
    analysisError.value = '请至少选择一个解析算法'
    return
  }

  const selectedAlgorithms = selectedAlgorithmIds.value
    .map((id) => algorithms.value.find((item) => item.id === id))
    .filter(Boolean)
  if (!selectedAlgorithms.length) {
    analysisError.value = '所选算法已不可用，请重新选择'
    return
  }

  const token = ++analysisToken
  analysisError.value = ''
  analysisStatus.value = 'analyzing'
  analysisResult.value = null
  analysisLogs.value = []
  setProgress(8, '准备解析')
  appendLog('info', `已导入${media.value.mediaType === 'video' ? '视频' : '图片'}：${media.value.fileName}`)

  try {
    let mediaId = media.value.mediaId
    if (!mediaId) {
      setProgress(18, '上传解析媒体')
      appendLog('info', `正在上传 ${media.value.fileName}（${media.value.fileSize}）`)
      const uploadRes = await uploadManualMedia(media.value.file)
      if (token !== analysisToken) return
      const uploaded = uploadRes?.data || {}
      mediaId = uploaded.mediaId
      if (!mediaId) throw new Error('上传成功但未返回媒体 ID')
      media.value = {
        ...media.value,
        mediaId,
        fileName: uploaded.fileName || media.value.fileName,
        fileSize: uploaded.fileSize || media.value.fileSize,
        mediaType: uploaded.mediaType || media.value.mediaType,
      }
      appendLog('success', '媒体已上传')
    }

    setProgress(32, '提交解析任务')
    appendLog('info', `已加载 ${selectedAlgorithms.length} 个解析算法`)
    const startRes = await startManualAnalysis({
      mediaId,
      algorithmIds: selectedAlgorithmIds.value,
    })
    if (token !== analysisToken) return
    const taskId = typeof startRes?.data === 'string' ? startRes.data : startRes?.data?.taskId
    if (!taskId) throw new Error('未返回解析任务 ID')

    setProgress(40, '执行视觉推理')
    appendLog('info', '解析任务已提交，正在等待结果')
    const task = await waitForTask(taskId, token)
    if (!task || token !== analysisToken) return

    const result = decorateResult(task.result, selectedAlgorithms)
    setProgress(100, task.phase || '分析完成')
    analysisStatus.value = 'completed'
    analysisResult.value = result
    nextTick(updateOverlayBox)
    ElMessage.success('手动解析完成')
  } catch (error) {
    if (token !== analysisToken) return
    const message = error?.message || '无法完成解析'
    appendLog('error', `分析失败：${message}`)
    analysisStatus.value = 'error'
    analysisPhase.value = '分析异常'
    analysisError.value = message
  }
}

async function fetchAlgorithms() {
  algorithmsLoading.value = true
  try {
    const res = await getAlgorithmCatalog()
    const list = Array.isArray(res?.data) ? res.data : []
    algorithms.value = list.map(toViewAlgorithmCatalogItem).filter(Boolean)
  } catch {
    algorithms.value = []
  } finally {
    algorithmsLoading.value = false
  }
}

function handleResize() {
  updateOverlayBox()
}

onMounted(() => {
  fetchAlgorithms()
  window.addEventListener('resize', handleResize)
})

onBeforeUnmount(() => {
  analysisToken += 1
  revokePreviewUrl()
  window.removeEventListener('resize', handleResize)
})
</script>


<style scoped lang="scss">
.analysis-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.analysis-page .ms-panel + .ms-panel {
  margin-top: 0;
}

.analysis-grid {
  align-items: stretch;
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}

.media-panel,
.algorithm-panel,
.result-panel {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.upload-zone {
  min-height: 260px;
  width: 100%;
  padding: 28px 20px;
  border: 2px dashed #e2e8f0;
  border-radius: 8px;
  background: #f8fafc;
  color: #1e293b;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 7px;
  cursor: pointer;
  font-family: inherit;
  transition: border-color 0.2s, background-color 0.2s;
}

.upload-zone:hover:not(:disabled) {
  border-color: #2563eb;
  background: #eff6ff;
}

.upload-zone:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}

.upload-zone-icon {
  color: #2563eb;
  margin-bottom: 4px;
}

.upload-zone strong {
  font-size: 13px;
}

.upload-zone span,
.upload-zone small {
  color: #94a3b8;
  font-size: 11px;
}

.media-preview {
  position: relative;
  width: 100%;
  min-height: 260px;
  aspect-ratio: 16 / 9;
  border-radius: 8px;
  overflow: hidden;
  background: #0f172a;
  border: 1px solid #e2e8f0;
}

.media-preview video,
.media-preview img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  display: block;
  background: #0f172a;
}

.detection-overlay {
  position: absolute;
  pointer-events: none;
}

.detection-box {
  position: absolute;
  border: 2px solid #2563eb;
  box-sizing: border-box;
}

.detection-box span {
  position: absolute;
  left: -2px;
  top: -18px;
  max-width: calc(100% + 80px);
  padding: 1px 6px;
  border-radius: 3px;
  color: #fff;
  font-size: 11px;
  line-height: 16px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.playback-time,
.no-detection {
  position: absolute;
  z-index: 2;
  padding: 4px 8px;
  border-radius: 4px;
  background: rgba(0, 0, 0, 0.6);
  color: #e2e8f0;
  font-size: 11px;
}

.playback-time {
  right: 10px;
  bottom: 10px;
  font-family: ui-monospace, monospace;
}

.no-detection {
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
}

.media-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 10px;
  min-width: 0;
  font-size: 12px;
  color: #1e293b;
}

.media-meta span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.media-meta small {
  flex-shrink: 0;
  color: #94a3b8;
}

.selected-count,
.phase-label {
  color: #64748b;
  font-size: 12px;
}

.algorithm-panel {
  min-height: 390px;
}

.algorithm-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 180px;
  max-height: 280px;
  overflow-y: auto;
}

.algorithm-option {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 10px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  cursor: pointer;
  transition: border-color 0.15s, background-color 0.15s;
}

.algorithm-option:hover {
  border-color: #cbd5e1;
  background: #f8fafc;
}

.algorithm-option.selected {
  border-color: rgba(37, 99, 235, 0.45);
  background: #eff6ff;
}

.algorithm-option-main {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  flex: 1;
}

.algorithm-option-main strong {
  color: #1e293b;
  font-size: 13px;
}

.algorithm-option-main small,
.algorithm-status {
  overflow: hidden;
  color: #94a3b8;
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.algorithm-status {
  flex-shrink: 0;
  margin-top: 2px;
}

.analysis-hint {
  margin-top: 10px;
  padding: 8px 10px;
  border: 1px solid #eff6ff;
  border-radius: 6px;
  background: #f8fafc;
  color: #64748b;
  font-size: 12px;
  line-height: 1.5;
}

.analysis-progress {
  margin-top: 12px;
}

.analysis-progress-row {
  display: flex;
  justify-content: space-between;
  margin-bottom: 6px;
  color: #64748b;
  font-size: 12px;
}

.analysis-progress-row strong {
  color: #2563eb;
  font-family: ui-monospace, monospace;
}

.analysis-error {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 10px;
  color: #ef4444;
  font-size: 12px;
  line-height: 1.45;
}

.start-btn {
  width: 100%;
  margin-top: auto;
}

.analysis-terminal {
  min-height: 220px;
}

.terminal-line--info {
  color: #4ade80;
}

.terminal-line--warning {
  color: #fbbf24;
}

.terminal-line--success {
  color: #22d3ee;
}

.terminal-line--error {
  color: #f87171;
}

.result-summary {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  margin-bottom: 12px;
  color: #64748b;
  font-size: 12px;
}

.result-summary strong {
  margin-right: 4px;
  color: #1e293b;
  font-size: 16px;
}

.result-summary--danger strong {
  color: #ef4444;
}

.alert-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 240px;
  overflow-y: auto;
}

.alert-item {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 12px;
  border: 1px solid #e2e8f0;
  border-left-width: 3px;
  border-radius: 8px;
  background: #fff;
}

.alert-item strong {
  display: block;
  color: #1e293b;
  font-size: 13px;
}

.alert-item span {
  display: block;
  margin-top: 4px;
  color: #64748b;
  font-size: 12px;
  line-height: 1.5;
}

.alert-item small {
  flex-shrink: 0;
  color: #94a3b8;
  font-size: 11px;
}

.result-footnote {
  margin-top: 12px;
  color: #94a3b8;
  font-size: 12px;
}

@media (max-width: 1024px) {
  .algorithm-panel {
    min-height: 0;
  }
}
</style>
