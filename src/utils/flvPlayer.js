import mpegts from 'mpegts.js'

function createFlvPlayer(videoElement, flvUrl) {
  const player = mpegts.createPlayer(
    {
      type: 'flv',
      url: flvUrl,
      isLive: true,
      // 监控录像常见 G.711(idx:7)，mpegts.js 不支持，仅解视频
      hasAudio: false,
      hasVideo: true,
    },
    {
      enableStashBuffer: false,
      stashInitialSize: 128,
    },
  )

  player.attachMediaElement(videoElement)
  player.load()
  return player
}

function playFlvOnce(videoElement, flvUrl) {
  if (!videoElement || !flvUrl) {
    throw new Error('缺少视频元素或 FLV 地址')
  }
  if (!mpegts.getFeatureList().mseLivePlayback) {
    throw new Error('当前浏览器不支持 FLV 播放（需 MSE 能力）')
  }

  const player = createFlvPlayer(videoElement, flvUrl)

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
      reject(new Error('FLV 流加载超时，请检查录像是否可用'))
    }, 8000)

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
      finish(reject, new Error(info || 'FLV 播放失败'))
    })

    player.on(mpegts.Events.LOADING_COMPLETE, () => {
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

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * 通过 HTTP-FLV 播放 ZLM 录像回放（WHEP 地址由 adapters 转为 FLV）
 * getPlayUrl 触发 ZLM 拉流后可能需要短暂等待，内置重试
 */
export async function connectFlvPlayback(videoElement, flvUrl, options = {}) {
  const { retries = 1, retryDelayMs = 800 } = options
  let lastError = new Error('FLV 播放失败')

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    if (attempt > 0) {
      await wait(retryDelayMs)
    }
    try {
      return await playFlvOnce(videoElement, flvUrl)
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err))
    }
  }

  throw lastError
}

export function disconnectFlvPlayback(player) {
  if (!player) return
  try {
    player.pause()
    player.unload()
    player.detachMediaElement()
    player.destroy()
  } catch {
    /* ignore */
  }
}
