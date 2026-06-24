const SCRIPT_BASE = '/js/webrtc-streamer'
let scriptsReady = null

function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve()
      return
    }
    const script = document.createElement('script')
    script.src = src
    script.onload = () => resolve()
    script.onerror = () => reject(new Error(`加载脚本失败: ${src}`))
    document.head.appendChild(script)
  })
}

export function ensureWebRtcStreamerScripts() {
  if (!scriptsReady) {
    scriptsReady = (async () => {
      await loadScript(`${SCRIPT_BASE}/adapter.min.js`)
      await loadScript(`${SCRIPT_BASE}/webrtcstreamer.js`)
      if (!window.WebRtcStreamer) {
        throw new Error('WebRtcStreamer 未加载')
      }
    })()
  }
  return scriptsReady
}

/**
 * 通过 WebRTC-Streamer 播放 RTSP 回放
 * @param {HTMLVideoElement} videoElement
 * @param {string} rtspUrl 纯 RTSP 地址
 * @param {string} serverUrl WebRTC-Streamer 服务地址（如 /webrtc-streamer）
 */
export async function connectWebRtcStreamer(
  videoElement,
  rtspUrl,
  serverUrl,
  options = 'rtptransport=tcp&timeout=60',
) {
  if (!videoElement || !rtspUrl) {
    throw new Error('缺少视频元素或 RTSP 地址')
  }

  await ensureWebRtcStreamerScripts()

  videoElement.muted = true
  videoElement.playsInline = true

  return new Promise((resolve, reject) => {
    const streamer = new window.WebRtcStreamer(videoElement, serverUrl)
    let settled = false

    const timeoutId = setTimeout(() => {
      if (settled) return
      settled = true
      streamer.disconnect()
      reject(
        new Error(
          'WebRTC-Streamer 信令已成功但媒体未连通，请检查 ICE/UDP 或 RTSP 回放地址是否有效',
        ),
      )
    }, 60000)

    const finish = (fn, value) => {
      if (settled) return
      settled = true
      clearTimeout(timeoutId)
      videoElement.removeEventListener('playing', onPlaying)
      fn(value)
    }

    const attachStream = (stream) => {
      if (!(stream instanceof MediaStream) || stream.getTracks().length === 0) return
      videoElement.srcObject = stream
      videoElement.muted = true
      videoElement.play().catch(() => {})
      finish(resolve, streamer)
    }

    const onPlaying = () => {
      if (videoElement.srcObject) {
        finish(resolve, streamer)
      }
    }
    videoElement.addEventListener('playing', onPlaying)

    const originalCreatePeerConnection = streamer.createPeerConnection.bind(streamer)
    streamer.createPeerConnection = function createPeerConnectionWithTrack() {
      const pc = originalCreatePeerConnection()
      pc.addEventListener('track', (event) => {
        const stream = event.streams?.[0] ?? new MediaStream([event.track])
        attachStream(stream)
      })
      pc.addEventListener('iceconnectionstatechange', () => {
        if (pc.iceConnectionState === 'failed') {
          finish(reject, new Error('ICE 连接失败，请检查 WebRTC-Streamer 网络或 TURN 配置'))
        }
      })
      return pc
    }

    const originalOnAddStream = streamer.onAddStream.bind(streamer)
    streamer.onAddStream = (event) => {
      originalOnAddStream(event)
      finish(resolve, streamer)
    }

    const originalOnError = streamer.onError.bind(streamer)
    streamer.onError = (status) => {
      originalOnError(status)
      finish(reject, new Error(`WebRTC-Streamer 错误: ${status}`))
    }

    try {
      streamer.connect(rtspUrl, '', options)
    } catch (err) {
      finish(reject, err)
    }
  })
}

export function disconnectWebRtcStreamer(streamer) {
  if (!streamer) return
  try {
    streamer.disconnect()
  } catch {
    /* ignore */
  }
}

export function clearVideoElement(videoElement) {
  if (!videoElement) return
  const stream = videoElement.srcObject
  if (stream instanceof MediaStream) {
    stream.getTracks().forEach((t) => t.stop())
  }
  videoElement.srcObject = null
}
