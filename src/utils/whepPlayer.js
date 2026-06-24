function waitForIceGatheringComplete(pc, maxMs = 5000) {
  if (pc.iceGatheringState === 'complete') return Promise.resolve()
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, maxMs)
    const done = () => {
      clearTimeout(timer)
      pc.removeEventListener('icegatheringstatechange', onStateChange)
      pc.removeEventListener('icecandidate', onCandidate)
      resolve()
    }
    const onStateChange = () => {
      if (pc.iceGatheringState === 'complete') done()
    }
    const onCandidate = (event) => {
      if (!event.candidate) done()
    }
    pc.addEventListener('icegatheringstatechange', onStateChange)
    pc.addEventListener('icecandidate', onCandidate)
  })
}

/** 将 ZLM 返回的 Location 转为开发代理路径 /whep/... */
export function normalizeWhepSessionUrl(location, fallback) {
  if (!location) return fallback
  try {
    const url = new URL(location, window.location.origin)
    const match = url.pathname.match(/\/api\/whep(\/.*)?$/)
    if (match) {
      return `/whep${match[1] || ''}${url.search}`
    }
    return `${url.pathname}${url.search}`
  } catch {
    return fallback
  }
}

function parseBundledMids(sdp) {
  const groupLine = sdp.match(/^a=group:BUNDLE (.+)$/m)
  if (!groupLine) return ['0', '1']
  return groupLine[1].trim().split(/\s+/).filter(Boolean)
}

function buildTrickleIceBody(candidates, bundledMids) {
  const byMid = new Map()
  for (const candidate of candidates) {
    const mid = candidate.sdpMid ?? bundledMids[0] ?? '0'
    if (!byMid.has(mid)) byMid.set(mid, [])
    byMid.get(mid).push(candidate)
  }

  const mids = bundledMids.length ? bundledMids : [...byMid.keys()].sort()
  const lines = [`a=group:BUNDLE ${mids.join(' ')}`]
  for (const mid of mids) {
    lines.push(`a=mid:${mid}`)
    for (const candidate of byMid.get(mid) ?? []) {
      lines.push(`a=${candidate.candidate}`)
    }
  }
  lines.push('a=end-of-candidates')
  return `${lines.join('\r\n')}\r\n`
}

async function patchTrickleIce(sessionUrl, etag, candidates, bundledMids) {
  if (!sessionUrl || !etag) return
  const headers = {
    'Content-Type': 'application/trickle-ice-sdpfrag',
    'If-Match': etag,
  }

  const response = await fetch(sessionUrl, {
    method: 'PATCH',
    headers,
    body: buildTrickleIceBody(candidates, bundledMids),
  })

  if (!response.ok && response.status !== 204 && response.status !== 200) {
    const detail = (await response.text().catch(() => '')).slice(0, 120)
    if (import.meta.env.DEV) {
      console.warn(`[WHEP] PATCH ${response.status}${detail ? `: ${detail}` : ''}`)
    }
  }
}

async function deleteWhepSession(sessionUrl) {
  if (!sessionUrl) return
  try {
    await fetch(sessionUrl, { method: 'DELETE' })
  } catch {
    /* ignore */
  }
}

function waitForMediaReady(videoElement, pc, maxMs = 20000) {
  if (videoElement.srcObject instanceof MediaStream && videoElement.srcObject.getVideoTracks().length) {
    return Promise.resolve()
  }

  return new Promise((resolve, reject) => {
    let settled = false
    const timer = setTimeout(() => {
      if (settled) return
      settled = true
      cleanup()
      reject(
        new Error(
          `未收到视频流 (ICE: ${pc.iceConnectionState})，请确认 ZLM [rtc] externIP 或录像是否可用`,
        ),
      )
    }, maxMs)

    const finish = (fn, value) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      cleanup()
      fn(value)
    }

    const attachStream = (stream) => {
      if (!(stream instanceof MediaStream) || !stream.getVideoTracks().length) return
      videoElement.srcObject = stream
      videoElement.muted = true
      videoElement.playsInline = true
      videoElement.play().catch(() => {})
      finish(resolve)
    }

    const onTrack = (event) => {
      const stream = event.streams?.[0] ?? new MediaStream([event.track])
      attachStream(stream)
    }

    const onPlaying = () => {
      if (videoElement.srcObject) finish(resolve)
    }

    const onIceStateChange = () => {
      if (pc.iceConnectionState === 'failed') {
        finish(reject, new Error('WebRTC ICE 连接失败，请在 ZLM 配置 [rtc] externIP'))
      }
    }

    const cleanup = () => {
      pc.removeEventListener('track', onTrack)
      pc.removeEventListener('iceconnectionstatechange', onIceStateChange)
      videoElement.removeEventListener('playing', onPlaying)
    }

    pc.addEventListener('track', onTrack)
    pc.addEventListener('iceconnectionstatechange', onIceStateChange)
    videoElement.addEventListener('playing', onPlaying)
  })
}

async function negotiateWhep(videoElement, whepUrl) {
  const pc = new RTCPeerConnection({
    iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
    bundlePolicy: 'max-bundle',
  })

  const gatheredCandidates = []
  pc.addEventListener('icecandidate', (event) => {
    if (event.candidate) gatheredCandidates.push(event.candidate)
  })

  // ZLM 要求标准 BUNDLE：音视频各一路（仅 video 时易返回 406）
  pc.addTransceiver('video', { direction: 'recvonly' })
  pc.addTransceiver('audio', { direction: 'recvonly' })

  videoElement.muted = true
  videoElement.playsInline = true

  const mediaReady = waitForMediaReady(videoElement, pc)
  let sessionUrl = ''

  try {
    const offer = await pc.createOffer()
    await pc.setLocalDescription(offer)
    await waitForIceGatheringComplete(pc)

    const localSdp = pc.localDescription?.sdp || offer.sdp
    const bundledMids = parseBundledMids(localSdp)

    const response = await fetch(whepUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/sdp',
        Accept: 'application/sdp',
        'Accept-Patch': 'application/trickle-ice-sdpfrag',
      },
      body: localSdp,
    })

    const answerSdp = await response.text()
    if (!response.ok) {
      throw new Error(
        `WHEP 信令失败 (${response.status})${answerSdp ? `: ${answerSdp.slice(0, 200)}` : ''}`,
      )
    }

    sessionUrl = normalizeWhepSessionUrl(response.headers.get('Location'), whepUrl)
    const etag = response.headers.get('ETag') || response.headers.get('Etag') || ''
    pc.whepSessionUrl = sessionUrl

    await pc.setRemoteDescription({ type: 'answer', sdp: answerSdp })

    // Offer 已含 candidate 时 ZLM 通常不需要 PATCH；有 ETag 且 Offer 无 candidate 才 PATCH
    const offerHasCandidates = /a=candidate:/m.test(localSdp)
    if (etag && !offerHasCandidates && gatheredCandidates.length) {
      await patchTrickleIce(sessionUrl, etag, gatheredCandidates, bundledMids)
    }

    await mediaReady
    return pc
  } catch (err) {
    await deleteWhepSession(sessionUrl)
    disconnectWhepPlayback(pc)
    throw err instanceof Error ? err : new Error(String(err))
  }
}

/**
 * 通过 ZLM WHEP 在浏览器播放录像回放
 * @param {HTMLVideoElement} videoElement
 * @param {string} whepUrl 如 /whep?app=live&stream=record_xxx
 */
export async function connectWhepPlayback(videoElement, whepUrl) {
  if (!videoElement || !whepUrl) {
    throw new Error('缺少视频元素或 WHEP 地址')
  }
  return negotiateWhep(videoElement, whepUrl)
}

export function disconnectWhepPlayback(pc) {
  if (!pc) return
  const sessionUrl = pc.whepSessionUrl
  try {
    pc.getReceivers().forEach((receiver) => {
      receiver.track?.stop()
    })
    pc.close()
  } catch {
    /* ignore */
  }
  deleteWhepSession(sessionUrl)
}
