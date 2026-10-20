<template>
  <div class="ms-page assistant-page">
    <div class="ms-two-col assistant-layout">
      <div class="assistant-left-col">
        <div class="ms-panel">
          <div class="ms-section-title">
            <el-icon :size="16" style="color: #2563eb"><VideoCamera /></el-icon>
            实时监控视频源选择
          </div>

          <el-form class="cam-channel-form" label-position="left" label-width="auto">
            <el-form-item label="切换监控通道">
              <el-select
                v-model="chatCamId"
                class="cam-channel-select"
                :loading="camerasLoading"
                placeholder="请选择监控通道"
                no-data-text="暂无可用视频终端"
              >
                <el-option
                  v-for="cam in assistantCameras"
                  :key="cam.id"
                  :label="formatCameraLabel(cam)"
                  :value="cam.id"
                />
              </el-select>
            </el-form-item>
          </el-form>

          <div class="ms-video-preview">
            <img v-if="videoPreviewSrc" :src="videoPreviewSrc" alt="视频流画面" referrerpolicy="no-referrer" />
            <div
              style="
                position: absolute;
                inset: 0;
                background: linear-gradient(to bottom, rgba(5, 15, 40, 0.55) 0%, transparent 40%, rgba(5, 15, 40, 0.4) 100%);
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                color: #e2e8f0;
                gap: 6px;
                z-index: 1;
              "
            >
              <el-icon :size="24" style="color: #38bdf8"><Monitor /></el-icon>
              <span
                style="background: rgba(0, 0, 0, 0.5); padding: 2px 10px; border-radius: 4px; font-size: 10px; font-family: monospace"
              >
                NPU 多模态视频帧采样缓存中...
              </span>
              <span style="font-size: 9px; color: #94a3b8; font-family: monospace">[ ONVIF / RTSP Gateway Frame Ready ]</span>
            </div>
            <RoiOverlay :roi="chatCam?.roi" />
            <div
              style="
                position: absolute;
                top: 10px;
                left: 10px;
                display: flex;
                align-items: center;
                gap: 6px;
                background: rgba(0, 0, 0, 0.6);
                padding: 4px 10px;
                border-radius: 4px;
                font-size: 11px;
                color: #e2e8f0;
                z-index: 12;
              "
            >
              <span style="width: 6px; height: 6px; border-radius: 50%; background: #22c55e" />
              {{ chatCam?.name ?? '未知通道' }}
            </div>
            <div
              style="
                position: absolute;
                top: 10px;
                right: 10px;
                background: rgba(0, 0, 0, 0.6);
                padding: 4px 8px;
                border-radius: 4px;
                font-size: 10px;
                font-family: monospace;
                color: #94a3b8;
                z-index: 12;
              "
            >
              25 FPS
            </div>
          </div>
        </div>

        <div class="ms-panel">
          <div class="ms-section-title">
            <el-icon :size="16" style="color: #8b5cf6"><Cpu /></el-icon>
            模型信息
          </div>
          <div class="model-info-grid">
            <div class="model-info-row">
              <span class="model-info-label">加载模型包</span>
              <el-select v-model="selectedModelId" size="small" class="model-info-select">
                <el-option
                  v-for="m in models"
                  :key="m.id"
                  :label="m.name"
                  :value="m.id"
                />
              </el-select>
            </div>
            <div v-for="field in activeModelFields" :key="field.label" class="model-info-row">
              <span class="model-info-label">{{ field.label }}</span>
              <span
                class="model-info-value"
                :style="field.color ? { color: field.color } : undefined"
                :title="field.title"
              >
                {{ field.value }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div class="ms-panel chat-terminal-panel">
        <div class="ms-section-title">
          <el-icon :size="16" style="color: #8b5cf6"><Cpu /></el-icon>
          智能助手 视觉智能问答终端
        </div>

        <div class="chat-panel">
          <div ref="messagesRef" class="chat-messages">
            <div v-if="chatMessages.length === 0 && !isBotResponding" class="chat-empty">
              您好！我是部署在边缘端 RK3588 的 Qwen3-VL 视觉大模型。请选择通道并发起中文自然语言询问！
            </div>
            <div
              v-for="(msg, index) in chatMessages"
              :key="index"
              :class="['chat-msg', msg.sender === 'user' ? 'chat-msg--user' : 'chat-msg--bot']"
            >
              <div class="chat-avatar">{{ msg.sender === 'user' ? 'U' : 'AI' }}</div>
              <div style="display: flex; flex-direction: column; gap: 4px; max-width: 80%">
                <div v-if="msg.thoughts?.length" class="chat-reasoning">
                  <div style="font-weight: 700; margin-bottom: 2px; font-size: 9px">[NPU 思考过程]</div>
                  <div v-for="(th, i) in msg.thoughts" :key="i">• {{ th }}</div>
                </div>
                <div class="chat-bubble">{{ msg.text }}</div>
                <img
                  v-if="msg.image"
                  :src="msg.image"
                  alt="告警抓拍"
                  class="chat-alert-image"
                  referrerpolicy="no-referrer"
                />
              </div>
            </div>
            <div v-if="isBotResponding" class="chat-msg chat-msg--bot">
              <div class="chat-avatar">AI</div>
              <div style="display: flex; flex-direction: column; gap: 4px; max-width: 80%">
                <div v-if="botThoughts.length" class="chat-reasoning">
                  <div style="font-weight: 700; margin-bottom: 2px; font-size: 9px">[NPU 思考过程]</div>
                  <div v-for="(th, i) in botThoughts" :key="i">• {{ th }}</div>
                </div>
                <div class="chat-bubble" style="font-style: italic; color: #64748b">
                  {{ typedBotResponse || 'Qwen-VL 思考中...' }}
                </div>
              </div>
            </div>
          </div>

          <div class="chat-input-area">
            <div class="chat-mode-toggle">
              <button
                type="button"
                class="chat-mode-btn"
                :class="{ active: chatMode === 'instant' }"
                :disabled="isGuardRunning"
                @click="switchChatMode('instant')"
              >
                即时对话 (单次)
              </button>
              <button
                type="button"
                class="chat-mode-btn"
                :class="{ active: chatMode === 'guard' }"
                @click="switchChatMode('guard')"
              >
                <svg class="chat-mode-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path
                    d="M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3zm0 2.18l6 2.25v4.66c0 3.88-2.55 7.52-6 8.65-3.45-1.13-6-4.77-6-8.65V6.43l6-2.25zM11 10h2v5h-2v-5zm0-3h2v2h-2V7z"
                  />
                </svg>
                智能布防 (持续)
              </button>
            </div>

            <form v-write class="chat-input-row" @submit.prevent="handleInputSubmit">
              <el-input
                v-model="userPrompt"
                :placeholder="inputPlaceholder"
                :disabled="isBotResponding || (chatMode === 'guard' && isGuardRunning)"
                style="flex: 1"
              />
              <el-button v-write
                v-if="chatMode === 'instant'"
                type="primary"
                native-type="submit"
                :disabled="isBotResponding || !userPrompt.trim()"
              >
                <el-icon><Promotion /></el-icon>
              </el-button>
              <el-button v-write
                v-else
                :type="isGuardRunning ? 'danger' : 'primary'"
                native-type="submit"
                :disabled="isBotResponding || (!isGuardRunning && !userPrompt.trim())"
              >
                <el-icon><component :is="isGuardRunning ? VideoPause : VideoPlay" /></el-icon>
              </el-button>
            </form>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { VideoCamera, Monitor, Cpu, Promotion, VideoPlay, VideoPause } from '@element-plus/icons-vue'
import RoiOverlay from '@/components/RoiOverlay.vue'
import { ElMessage } from 'element-plus'
import { getAssistantModels, getCameraList, stopGuardMonitoring as stopGuardApi, getActiveGuardCameras } from '@/api/edgeNode'
import { streamAssistantChat, streamGuardMonitoring } from '@/api/edgeNode/sseChat.js'
import { parsePageData, toViewAssistantModel, toViewCameraTerminal } from '@/api/edgeNode/adapters.js'

const assistantCameras = ref([])
const camerasLoading = ref(false)

const chatCamId = ref('')
const chatMode = ref('instant')
const userPrompt = ref('')
const chatMessages = ref([])
const isBotResponding = ref(false)
const botThoughts = ref([])
const typedBotResponse = ref('')
const messagesRef = ref(null)
const models = ref([])
const selectedModelId = ref('')
const chatAbortController = ref(null)
const guardAbortController = ref(null)
const isGuardRunning = ref(false)
const guardTopic = ref('')

const inputPlaceholder = computed(() =>
  chatMode.value === 'guard'
    ? '请输入您要监控的主题，例如：有人经过提醒我...'
    : '请用中文提问，例如：图中是否有明火？...',
)

const chatCam = computed(() => assistantCameras.value.find((c) => c.id === chatCamId.value))

const selectedModel = computed(() => models.value.find((m) => m.id === selectedModelId.value))

function formatCameraLabel(cam) {
  if (!cam) return '—'
  const addr = cam.ip ? `${cam.ip}${cam.port ? `:${cam.port}` : ''}` : '—'
  return `${cam.name} (${addr})`
}

const activeModelFields = computed(() => {
  const m = selectedModel.value
  if (!m) {
    return [
      { label: '部署类型', value: '-' },
      { label: '运行状态', value: '-' },
      { label: 'NPU 核心绑定', value: '-' },
      { label: 'API 端点', value: '-' },
    ]
  }

  const fields = [
    { label: '部署类型', value: m.deployType || '-' },
    { label: '运行状态', value: m.status || '-', color: m.active ? '#22c55e' : undefined },
    { label: 'NPU 核心绑定', value: m.coreBinding || m.npuCore || '-' },
  ]

  if (m.computeCost) {
    fields.push({ label: '推理算力开销', value: m.computeCost, color: '#8b5cf6' })
  } else if (m.throughput) {
    fields.push({ label: '推理吞吐延迟', value: m.throughput, color: '#22c55e' })
  } else {
    fields.push({
      label: 'API 端点',
      value: m.apiEndpoint ? truncateEndpoint(m.apiEndpoint) : '-',
      title: m.apiEndpoint || undefined,
    })
  }

  return fields
})

function truncateEndpoint(url) {
  if (!url || url.length <= 36) return url || '-'
  return `${url.slice(0, 18)}…${url.slice(-14)}`
}

const videoPreviewSrc = computed(() => chatCam.value?.streamUrl ?? '')

watch(
  assistantCameras,
  (streams) => {
    if (!chatCamId.value && streams?.length) {
      chatCamId.value = streams[0].id
    }
  },
  { immediate: true },
)

async function loadCameras() {
  camerasLoading.value = true
  try {
    const res = await getCameraList({ current: 1, size: 100, keyword: '' })
    const { records } = parsePageData(res)
    assistantCameras.value = records.map(toViewCameraTerminal)
    if (assistantCameras.value.length && !chatCamId.value) {
      chatCamId.value = assistantCameras.value[0].id
    }
  } catch {
    assistantCameras.value = []
    /* request 拦截器已提示 */
  } finally {
    camerasLoading.value = false
  }
}

async function loadModels() {
  try {
    const res = await getAssistantModels()
    models.value = (res?.data ?? []).map((m, index) => toViewAssistantModel(m, index))
    if (models.value.length && !selectedModelId.value) {
      selectedModelId.value = models.value[0].id
    }
  } catch {
    /* request 拦截器已提示 */
  }
}

function scrollToBottom() {
  nextTick(() => {
    if (messagesRef.value) {
      messagesRef.value.scrollTop = messagesRef.value.scrollHeight
    }
  })
}

async function captureFrameBase64() {
  const src = videoPreviewSrc.value
  if (!src) return ''

  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas')
        canvas.width = img.naturalWidth || 640
        canvas.height = img.naturalHeight || 360
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0)
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8)
        resolve(dataUrl.replace(/^data:image\/\w+;base64,/, ''))
      } catch {
        resolve('')
      }
    }
    img.onerror = () => resolve('')
    img.src = `${src}${src.includes('?') ? '&' : '?'}t=${Date.now()}`
  })
}

function switchChatMode(mode) {
  if (mode === chatMode.value) return
  if (mode === 'instant' && isGuardRunning.value) {
    void stopGuardMonitoring()
  }
  chatMode.value = mode
}

async function stopGuardMonitoring(notifyServer = true, cameraId = chatCamId.value) {
  guardAbortController.value?.abort()
  guardAbortController.value = null
  isGuardRunning.value = false
  guardTopic.value = ''

  if (notifyServer && cameraId) {
    try {
      await stopGuardApi(cameraId)
    } catch {
      /* request 拦截器已提示 */
    }
  }
}

async function checkCameraGuardActive(cameraId = chatCamId.value, { notify = false } = {}) {
  if (!cameraId) return
  try {
    const res = await getActiveGuardCameras()
    const activeIds = res?.data ?? []
    if (activeIds.includes(cameraId)) {
      isGuardRunning.value = true
      chatMode.value = 'guard'
      if (notify) {
        chatMessages.value = [
          ...chatMessages.value,
          {
            sender: 'bot',
            text: '检测到当前通道已有布防任务在服务端运行。如需接收实时告警，请先停止后重新启动。',
          },
        ]
        scrollToBottom()
      }
    }
  } catch {
    /* request 拦截器已提示 */
  }
}

function handleInputSubmit() {
  if (chatMode.value === 'guard') {
    if (isGuardRunning.value) {
      void stopGuardMonitoring().then(() => {
        chatMessages.value = [...chatMessages.value, { sender: 'bot', text: '智能布防已停止。' }]
        scrollToBottom()
      })
      return
    }
    void startGuardMonitoring()
    return
  }
  handleChatSubmit()
}

async function runVisionQuery(question) {
  if (!selectedModelId.value) {
    ElMessage.warning('请先选择模型')
    return null
  }

  isBotResponding.value = true
  botThoughts.value = ['正在连接 NPU 多模态推理引擎...']
  typedBotResponse.value = ''
  scrollToBottom()

  chatAbortController.value?.abort()
  chatAbortController.value = new AbortController()

  const imageBase64 = await captureFrameBase64()
  let responseText = ''

  await streamAssistantChat(
    {
      cameraId: chatCamId.value,
      modelId: selectedModelId.value,
      question,
      imageBase64,
    },
    {
      signal: chatAbortController.value.signal,
      onChunk: (text) => {
        if (botThoughts.value.length === 1 && !typedBotResponse.value) {
          botThoughts.value = ['视觉帧已采样，正在生成回答...']
        }
        typedBotResponse.value += text
        responseText += text
        scrollToBottom()
      },
      onDone: () => {
        isBotResponding.value = false
        if (typedBotResponse.value) {
          chatMessages.value = [
            ...chatMessages.value,
            {
              sender: 'bot',
              thoughts: [...botThoughts.value],
              text: typedBotResponse.value,
            },
          ]
        }
        botThoughts.value = []
        typedBotResponse.value = ''
        scrollToBottom()
      },
      onError: (err) => {
        isBotResponding.value = false
        ElMessage.error(err.message || '对话请求失败')
        botThoughts.value = []
        typedBotResponse.value = ''
      },
    },
  )

  return responseText.trim() || null
}

async function handleChatSubmit() {
  if (!userPrompt.value.trim() || isBotResponding.value) return

  const userText = userPrompt.value.trim()
  chatMessages.value = [...chatMessages.value, { sender: 'user', text: userText }]
  userPrompt.value = ''
  await runVisionQuery(userText)
}

async function startGuardMonitoring() {
  if (!userPrompt.value.trim() || isBotResponding.value || isGuardRunning.value) return
  if (!selectedModelId.value) {
    ElMessage.warning('请先选择模型')
    return
  }
  if (!chatCamId.value) {
    ElMessage.warning('请先选择监控通道')
    return
  }

  const topic = userPrompt.value.trim()
  const cameraId = chatCamId.value
  guardTopic.value = topic
  userPrompt.value = ''
  isGuardRunning.value = true

  chatMessages.value = [
    ...chatMessages.value,
    { sender: 'user', text: `[智能布防] ${topic}` },
    { sender: 'bot', text: `智能布防已启动，将持续监控：「${topic}」。检测到异常时将自动提醒。` },
  ]
  scrollToBottom()

  guardAbortController.value?.abort()
  guardAbortController.value = new AbortController()

  await streamGuardMonitoring(
    {
      cameraId,
      modelId: selectedModelId.value,
      question: topic,
    },
    {
      signal: guardAbortController.value.signal,
      onAlert: (alert) => {
        if (!isGuardRunning.value) return
        const timeStr = alert.timestamp
          ? new Date(alert.timestamp).toLocaleString('zh-CN')
          : ''
        const reason = alert.reason?.trim() || '检测到异常'
        chatMessages.value = [
          ...chatMessages.value,
          {
            sender: 'bot',
            text: `[布防提醒] ${reason}${timeStr ? ` · ${timeStr}` : ''}`,
            image: alert.image || undefined,
          },
        ]
        scrollToBottom()
      },
      onStatus: (status) => {
        if (!isGuardRunning.value || status !== 'started') return
        chatMessages.value = [
          ...chatMessages.value,
          { sender: 'bot', text: '监控服务已就绪，正在持续分析视频流...' },
        ]
        scrollToBottom()
      },
      onChunk: (text) => {
        if (!isGuardRunning.value || !text?.trim() || text === 'MONITOR_STARTED') return
        chatMessages.value = [
          ...chatMessages.value,
          { sender: 'bot', text: `[布防提醒] ${text}` },
        ]
        scrollToBottom()
      },
      onDone: () => {
        if (!isGuardRunning.value) return
        isGuardRunning.value = false
        guardTopic.value = ''
        chatMessages.value = [...chatMessages.value, { sender: 'bot', text: '智能布防连接已结束。' }]
        scrollToBottom()
      },
      onError: (err) => {
        if (err?.name === 'AbortError') return
        isGuardRunning.value = false
        guardTopic.value = ''
        ElMessage.error(err.message || '智能布防连接失败')
      },
    },
  )
}

watch(chatCamId, async (newId, oldId) => {
  if (oldId && isGuardRunning.value) {
    await stopGuardMonitoring(true, oldId)
    chatMessages.value = [...chatMessages.value, { sender: 'bot', text: '已切换通道，布防任务已停止。' }]
    scrollToBottom()
  }
  if (newId) {
    await checkCameraGuardActive(newId)
  }
})

onMounted(async () => {
  await Promise.all([loadCameras(), loadModels()])
  await checkCameraGuardActive(chatCamId.value, { notify: true })
})

onBeforeUnmount(() => {
  void stopGuardMonitoring()
})
</script>

<style scoped>
.assistant-page {
  min-height: 0;
}

.assistant-layout {
  flex: 1;
  min-height: 0;
  align-items: stretch;
}

.assistant-left-col {
  display: flex;
  flex-direction: column;
  gap: 20px;
  min-height: 0;
}

.assistant-left-col .ms-panel + .ms-panel {
  margin-top: 0;
}

.cam-channel-form {
  margin-bottom: 8px;
}

.cam-channel-form :deep(.el-form-item) {
  margin-bottom: 0;
  align-items: center;
}

.cam-channel-form :deep(.el-form-item__label) {
  padding-right: 12px;
  margin-bottom: 0;
  line-height: 32px;
}

.cam-channel-form :deep(.el-form-item__content) {
  flex: 1;
  min-width: 0;
}

.cam-channel-select {
  width: 300px;
}

.model-info-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px 16px;
}

.model-info-row {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.model-info-label {
  flex-shrink: 0;
  font-size: 12px;
  color: #64748b;
  line-height: 1.4;
}

.model-info-value {
  flex: 1;
  min-width: 0;
  font-size: 14px;
  font-weight: 600;
  color: #1e293b;
  line-height: 1.4;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.model-info-select {
  width: 200px;
  flex: none;
}

.chat-terminal-panel {
  display: flex;
  flex-direction: column;
  min-height: 0;
  height: 100%;
}

.chat-terminal-panel .ms-section-title {
  flex-shrink: 0;
}

.chat-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  overflow: hidden;
  min-height: 0;
}

.chat-messages {
  flex: 1;
  padding: 12px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
  background: #f8fafc;
  min-height: 0;
}

.chat-empty {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #94a3b8;
  font-size: 13px;
  text-align: center;
  padding: 24px;
}

.chat-msg {
  display: flex;
  gap: 10px;
  max-width: 85%;
}

.chat-msg--user {
  align-self: flex-end;
  flex-direction: row-reverse;
}

.chat-msg--bot {
  align-self: flex-start;
}

.chat-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  font-size: 12px;
  font-weight: bold;
}

.chat-msg--user .chat-avatar {
  background: #eff6ff;
  color: #2563eb;
}

.chat-msg--bot .chat-avatar {
  background: #f5f3ff;
  color: #8b5cf6;
}

.chat-bubble {
  padding: 10px 14px;
  border-radius: 8px;
  font-size: 13px;
  line-height: 1.5;
}

.chat-msg--user .chat-bubble {
  background: #2563eb;
  color: #fff;
  border-top-right-radius: 0;
}

.chat-msg--bot .chat-bubble {
  background: #fff;
  color: #1e293b;
  border: 1px solid #e2e8f0;
  border-top-left-radius: 0;
}

.chat-alert-image {
  max-width: 100%;
  max-height: 200px;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
  object-fit: contain;
  background: #f8fafc;
}

.chat-reasoning {
  background: #f8fafc;
  border-left: 2px solid #8b5cf6;
  padding: 6px 10px;
  border-radius: 0 4px 4px 0;
  font-family: ui-monospace, monospace;
  font-size: 11px;
  color: #8b5cf6;
}

.chat-input-area {
  flex-shrink: 0;
  background: #fff;
  border-top: 1px solid #e2e8f0;
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.chat-mode-toggle {
  display: flex;
  gap: 8px;
}

.chat-mode-btn {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px 12px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  background: #fff;
  color: #64748b;
  font-size: 13px;
  cursor: pointer;
  transition: background 0.2s, color 0.2s, border-color 0.2s;
}

.chat-mode-btn:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}

.chat-mode-btn.active {
  background: #2563eb;
  color: #fff;
  border-color: #2563eb;
}

.chat-mode-btn:not(.active):hover:not(:disabled) {
  border-color: #cbd5e1;
  color: #475569;
}

.chat-mode-icon {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
}

.chat-input-row {
  display: flex;
  gap: 8px;
}
</style>
