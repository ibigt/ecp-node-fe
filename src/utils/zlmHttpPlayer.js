import mpegts from 'mpegts.js'
import { connectFlvPlayback, disconnectFlvPlayback } from '@/utils/flvPlayer.js'

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/** 探测 HTTP 流是否在超时内有数据（避免 FLV/TS 长时间挂起） */
export async function probeStreamHasData(url, timeoutMs = 5000) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(url, { signal: controller.signal })
    if (!response.ok || !response.body) return false

    const reader = response.body.getReader()
    const readTask = reader.read()
    const timeoutTask = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('timeout')), timeoutMs)
    })

    try {
      const { done, value } = await Promise.race([readTask, timeoutTask])
      return !done && value?.length > 0
    } finally {
      reader.cancel().catch(() => {})
    }
  } catch {
    return false
  } finally {
    clearTimeout(timer)
  }
}

function connectMpegtsPlayback(videoElement, url, type) {
  if (!videoElement || !url) {
    throw new Error('缺少视频元素或播放地址')
  }
  if (!mpegts.getFeatureList().mseLivePlayback) {
    throw new Error('当前浏览器不支持 MSE 直播播放')
  }

  const player = mpegts.createPlayer(
    {
      type,
      url,
      isLive: true,
      hasAudio: true,
      hasVideo: true,
    },
    {
      enableStashBuffer: false,
      stashInitialSize: 128,
    },
  )

  player.attachMediaElement(videoElement)
  player.load()

  return new Promise((resolve, reject) => {
    let settled = false
    const timeoutId = setTimeout(() => {
      if (settled) return
      settled = true
      try {
        player.pause()
        player.unload()
        player.detachMediaElement()
        player.destroy()
      } catch {
        /* ignore */
      }
      reject(new Error('流加载超时'))
    }, 10000)

    const finish = (fn, value) => {
      if (settled) return
      settled = true
      clearTimeout(timeoutId)
      fn(value)
    }

    player.on(mpegts.Events.ERROR, (_type, _detail, info) => {
      try {
        player.pause()
        player.unload()
        player.detachMediaElement()
        player.destroy()
      } catch {
        /* ignore */
      }
      finish(reject, new Error(info || '播放失败'))
    })

    player.on(mpegts.Events.MEDIA_INFO, () => {
      finish(resolve, player)
    })

    player
      .play()
      .then(() => finish(resolve, player))
      .catch((err) => {
        try {
          player.pause()
          player.unload()
          player.detachMediaElement()
          player.destroy()
        } catch {
          /* ignore */
        }
        finish(reject, err)
      })
  })
}

/**
 * WHEP 失败后的 HTTP 降级：优先 TS，再 FLV；无数据则快速跳过
 */
export async function connectZlmHttpFallback(videoElement, { tsUrl, flvUrl }) {
  const protocols = [
    tsUrl ? { mode: 'ts', url: tsUrl, label: 'HTTP-TS' } : null,
    flvUrl ? { mode: 'flv', url: flvUrl, label: 'HTTP-FLV' } : null,
  ].filter(Boolean)

  if (!protocols.length) {
    throw new Error('无可用的 HTTP 降级地址')
  }

  let lastError = new Error('HTTP 回放失败')

  for (let attempt = 0; attempt < 2; attempt += 1) {
    if (attempt > 0) await wait(1200)

    for (const item of protocols) {
      const hasData = await probeStreamHasData(item.url)
      if (!hasData) {
        lastError = new Error(`${item.label} 无数据（录像流可能仅支持 WebRTC/WHEP）`)
        continue
      }

      try {
        if (item.mode === 'ts') {
          const player = await connectMpegtsPlayback(videoElement, item.url, 'mpegts')
          return { player, mode: 'ts' }
        }
        const player = await connectFlvPlayback(videoElement, item.url, { retries: 0 })
        return { player, mode: 'flv' }
      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err))
      }
    }
  }

  throw new Error(
    `${lastError.message}。请在 ZLM 配置 rtc.externIP，或开启录像流的 HTTP-TS/FLV 转封装`,
  )
}

export function disconnectZlmHttpPlayer(player) {
  disconnectFlvPlayback(player)
}
