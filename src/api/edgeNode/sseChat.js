import { resolveSnapshotData } from './adapters.js'

function buildAuthHeaders(extra = {}) {
  let token = localStorage.getItem('modelCenter_token') || ''
  token = token.trim()
  const headers = { ...extra }
  if (token) {
    headers.authorization = token.toLowerCase().startsWith('bearer ') ? token : `Bearer ${token}`
  }
  return headers
}

function extractChatText(json) {

  if (!json || typeof json !== 'object') return ''

  return String(json.content ?? json.data ?? json.text ?? json.msg ?? '')

}



/** @returns {{ reason: string, image: string, cameraId: string, timestamp?: number } | null} */

function extractGuardAlert(json) {

  if (!json || typeof json !== 'object') return null

  const hasAlert =

    json.reason != null || json.image != null || json.cameraId != null || json.timestamp != null

  if (!hasAlert) return null

  return {

    reason: json.reason != null ? String(json.reason) : '',

    image: json.image != null ? String(json.image) : '',

    cameraId: json.cameraId != null ? String(json.cameraId) : '',

    timestamp: json.timestamp,

  }

}



function normalizeAlertImage(image) {
  return resolveSnapshotData(image)
}



function normalizeAlert(alert) {

  if (!alert) return alert

  return {

    ...alert,

    image: normalizeAlertImage(alert.image),

  }

}



function dispatchSsePayload(payload, eventType, handlers = {}) {

  const { onChunk, onAlert, onStatus } = handlers

  if (!payload || payload === '[DONE]') return



  try {

    const json = JSON.parse(payload)

    const alert = extractGuardAlert(json)

    if (alert && onAlert) {

      onAlert(normalizeAlert(alert))

      return

    }

    const text =

      extractChatText(json) ||

      (alert?.reason?.trim() ?? '') ||

      (json.reason != null ? String(json.reason) : '')

    if (text) {

      onChunk?.(text)

      return

    }

  } catch {

    /* plain text payload */

  }



  if (eventType === 'message') {

    if (payload === 'MONITOR_STARTED') {

      onStatus?.('started')

    } else {

      onChunk?.(payload)

    }

    return

  }



  if (payload) onChunk?.(payload)

}



function flushSseEvent(state, handlers) {

  if (!state.dataLines.length) {

    state.eventType = ''

    return

  }

  const payload = state.dataLines.join('\n')

  const eventType = state.eventType

  state.dataLines = []

  state.eventType = ''

  dispatchSsePayload(payload, eventType, handlers)

}



function parseSseLine(trimmed, state, handlers) {

  if (!trimmed || trimmed.startsWith(':')) return



  if (trimmed.startsWith('event:')) {

    state.eventType = trimmed.slice(6).trim()

    return

  }



  if (trimmed.startsWith('data:')) {

    state.dataLines.push(trimmed.slice(5).trim())

    return

  }



  if (!trimmed.startsWith('id:')) {

    handlers.onChunk?.(trimmed)

  }

}



async function readSseStream(response, handlers = {}) {

  const { onDone, onError } = handlers

  const reader = response.body?.getReader()

  if (!reader) {

    onError?.(new Error('无法读取流式响应'))

    return

  }



  const decoder = new TextDecoder()

  let buffer = ''

  const state = { eventType: '', dataLines: [] }



  try {

    while (true) {

      const { done, value } = await reader.read()

      if (done) break



      buffer += decoder.decode(value, { stream: true })

      const parts = buffer.split(/\r?\n/)

      buffer = parts.pop() ?? ''



      for (const line of parts) {

        const trimmed = line.trim()

        if (!trimmed) {

          flushSseEvent(state, handlers)

          continue

        }

        parseSseLine(trimmed, state, handlers)

      }

    }



    flushSseEvent(state, handlers)

    onDone?.()

  } catch (err) {

    if (err?.name !== 'AbortError') {

      onError?.(err instanceof Error ? err : new Error(String(err)))

    }

  }

}



/**

 * 流式视觉问答 SSE（打字机效果）

 * @param {object} form - { cameraId, modelId, question, imageBase64 }

 * @param {{ onChunk?: (text: string) => void, onDone?: () => void, onError?: (err: Error) => void, signal?: AbortSignal }} handlers

 */

export async function streamAssistantChat(form, handlers = {}) {

  const { onChunk, onDone, onError, signal } = handlers



  let response

  try {

    response = await fetch('/api/ai/assistant/chat', {

      method: 'POST',

      headers: buildAuthHeaders({ 'Content-Type': 'application/json' }),

      body: JSON.stringify(form),

      signal,

    })

  } catch (err) {

    onError?.(err instanceof Error ? err : new Error(String(err)))

    return

  }



  if (!response.ok) {

    onError?.(new Error(`请求失败 (${response.status})`))

    return

  }



  await readSseStream(response, handlers)

}



/**

 * 开启视频流监控（智能布防，SSE 实时接收告警）

 * @param {object} params - { cameraId, modelId, question }

 * @param {{ onAlert?: (alert: { reason: string, image: string, cameraId: string, timestamp?: number }) => void, onChunk?: (text: string) => void, onStatus?: (status: string) => void, onDone?: () => void, onError?: (err: Error) => void, signal?: AbortSignal }} handlers

 */

export async function streamGuardMonitoring(params, handlers = {}) {

  const { onError, signal } = handlers

  const query = new URLSearchParams({

    cameraId: params.cameraId ?? '',

    modelId: params.modelId ?? '',

    question: params.question ?? '',

  })



  let response

  try {

    response = await fetch(`/api/ai/start?${query}`, {

      method: 'GET',

      headers: buildAuthHeaders({ Accept: 'text/event-stream' }),

      signal,

    })

  } catch (err) {

    onError?.(err instanceof Error ? err : new Error(String(err)))

    return

  }



  if (!response.ok) {

    onError?.(new Error(`布防启动失败 (${response.status})`))

    return

  }



  await readSseStream(response, handlers)

}


