import { getZlmFlvBaseUrl, getZlmRtspBase } from '@/config/zlm.js'

/** 边缘节点 API 字段与页面结构的互转 */

export function parsePercent(value) {
  if (value == null || value === '') return 0
  const n = parseFloat(String(value).replace('%', '').trim())
  return Number.isNaN(n) ? 0 : Math.round(n)
}

export function parsePageData(res) {
  const page = res?.data ?? {}
  return {
    records: page.records ?? [],
    total: page.total ?? 0,
    current: page.current ?? 1,
    size: page.size ?? 10,
    pages: page.pages ?? 0,
  }
}

/** /api/data/management/offline/cache/status → 离线缓存状态 */
export function toViewOfflineCacheStatus(data = {}) {
  return {
    offlineMode: Boolean(data.offlineMode),
    cachedCount: data.cachedCount ?? 0,
    cacheSizeMB: parseFloat(data.cacheSizeMB) || 0,
    maxCacheMB: data.maxCacheMB ?? 500,
  }
}

/** /api/data/management/offline/cache/link → 主干链路状态 */
export function toViewLinkStatus(data = {}) {
  const latencyMs = data.latencyMs
  return {
    connected: Boolean(data.connected),
    centerHost: data.centerHost ?? '-',
    latencyMs,
    latencyLabel: latencyMs == null || latencyMs < 0 ? '—' : `${latencyMs} ms`,
  }
}

/** 将后端返回的绝对 streamUrl 转为相对路径，便于开发代理与生产同源访问 */
export function normalizeStreamUrl(streamUrl, id) {
  if (!streamUrl) {
    return id ? `/api/cameras/${id}/stream` : ''
  }
  if (streamUrl.startsWith('/')) return streamUrl
  try {
    const { pathname, search } = new URL(streamUrl)
    if (pathname.startsWith('/api/cameras/')) {
      return `${pathname}${search}`
    }
  } catch {
    /* 非标准 URL，原样返回 */
  }
  return streamUrl
}

/** rtspUrl 为空时根据品牌/IP 生成展示用地址（不含密码） */
export function resolveRtspDisplayUrl(cam) {
  if (!cam) return ''
  if (cam.rtspUrl) return cam.rtspUrl
  const { cameraBrand, ip, port = 554, streamType } = cam
  if (!ip) return ''
  if (cameraBrand === 'HIKVISION') {
    const channel = streamType === 'sub' ? '102' : '101'
    return `rtsp://${ip}:${port}/Streaming/Channels/${channel}`
  }
  if (cameraBrand === 'DAHUA') {
    const subtype = streamType === 'sub' ? '1' : '0'
    return `rtsp://${ip}:${port}/cam/realmonitor?channel=1&subtype=${subtype}`
  }
  return `rtsp://${ip}:${port}/`
}

/** /api/dashboard/overview → 页面统一 stats 结构 */
export function toViewNodeStats(overview = {}) {
  return {
    cpuUsage: parsePercent(overview.cpuUsage),
    npuUsage: parsePercent(overview.npuUsage),
    ramUsage: parsePercent(overview.ramUsage),
    diskUsage: parsePercent(overview.diskUsage),
    iotTotal: overview.iotTotal ?? 0,
    iotOnline: overview.iotOnline ?? 0,
    cameraChannels: overview.cameraChannels ?? 0,
    pendingAlarms: overview.pendingAlarms ?? 0,
    systemUptime: overview.uptime || '-',
    firmwareVersion: '-',
    npuModel: '-',
    cpuSerial: '-',
    macAddress: '-',
    macEth1: '-',
    isAuthorized: false,
    licenseKey: '',
  }
}

/** 网关返回的抓拍路径如 /./snapshots/xxx.jpg → 浏览器可访问的 /snapshots/xxx.jpg */
export function resolveSnapshotUrl(path) {
  if (!path) return ''
  const value = String(path).trim()
  if (!value) return ''
  if (value.startsWith('data:') || value.startsWith('http://') || value.startsWith('https://')) {
    return value
  }
  return value.replace(/^\/\.\//, '/')
}

/** 抓拍文件路径（JPEG base64 常以 /9j/ 开头，勿误判为路径） */
function isSnapshotFilePath(value) {
  return /^\/\.?\/?snapshots\//i.test(value)
}

/** 接口 snapshotData 字段（纯 base64 或 data URL）→ img 可用地址 */
export function resolveSnapshotData(data) {
  if (data == null || data === '') return ''
  const value = String(data).trim()
  if (!value) return ''
  if (value.startsWith('data:')) return value
  if (value.startsWith('http://') || value.startsWith('https://')) return value
  if (isSnapshotFilePath(value)) return resolveSnapshotUrl(value)
  return `data:image/jpeg;base64,${value}`
}

/** 优先 snapshotData，其次 snapshotPath */
export function resolveAlarmSnapshot(record) {
  if (!record) return ''
  return resolveSnapshotData(record.snapshotData) || resolveSnapshotUrl(record.snapshotPath)
}

function trimAlertName(name) {
  if (!name) return ''
  const text = String(name).trim()
  return text.replace(/^[，,、\s]+/, '').trim() || text
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function parseDetectionImageSize(value) {
  if (Array.isArray(value) && value.length >= 2) {
    const [width, height] = value.map(Number)
    return width > 0 && height > 0 ? { width, height } : null
  }
  if (value && typeof value === 'object') {
    const width = Number(value.width ?? value.w)
    const height = Number(value.height ?? value.h)
    return width > 0 && height > 0 ? { width, height } : null
  }
  return null
}

function parseDetectionBox(raw, fallbackLabel = '', parentImageSize = null) {
  if (!raw) return null

  let x
  let y
  let w
  let h
  let xyxy = null
  let coordinatesArePixels = false
  const imageSize = parseDetectionImageSize(raw.image_size ?? raw.imageSize) ?? parentImageSize
  if (Array.isArray(raw) && raw.length >= 4) {
    ;[x, y, w, h] = raw
  } else if (typeof raw === 'object') {
    x = raw.roiX ?? raw.x ?? raw.left
    y = raw.roiY ?? raw.y ?? raw.top
    w = raw.roiW ?? raw.w ?? raw.width
    h = raw.roiH ?? raw.h ?? raw.height

    // 常见算法回传的 bbox_xyxy/box 数组为原图像素 [x1, y1, x2, y2]。
    xyxy = raw.bbox_xyxy ?? raw.bboxXyxy ?? raw.box
    if ([x, y, w, h].some((value) => value == null) && Array.isArray(xyxy)) {
      const [x1, y1, x2, y2] = xyxy
      x = x1
      y = y1
      w = Number(x2) - Number(x1)
      h = Number(y2) - Number(y1)
      coordinatesArePixels = Boolean(imageSize)
    }
  }

  let values = [x, y, w, h].map(Number)
  if (values.some((value) => !Number.isFinite(value))) return null

  // 存在 image_size 时，将 bbox_xyxy 的原图像素坐标换算为百分比。
  if (coordinatesArePixels) {
    values = [
      (values[0] / imageSize.width) * 100,
      (values[1] / imageSize.height) * 100,
      (values[2] / imageSize.width) * 100,
      (values[3] / imageSize.height) * 100,
    ]
  }

  // 同时兼容 0-1 归一化坐标和接口约定的 0-100 百分比坐标。
  const scale = Math.max(...values.map(Math.abs)) <= 1 ? 100 : 1
  const normalizedX = clamp(values[0] * scale, 0, 100)
  const normalizedY = clamp(values[1] * scale, 0, 100)
  const normalizedW = clamp(values[2] * scale, 0, 100 - normalizedX)
  const normalizedH = clamp(values[3] * scale, 0, 100 - normalizedY)
  if (normalizedW <= 0 || normalizedH <= 0) return null

  const label = String(raw.label ?? raw.name ?? raw.className ?? fallbackLabel ?? '').trim()
  const scoreValue = raw.confidence ?? raw.score
  const score = Number(scoreValue)
  const scorePercent = scoreValue != null && Number.isFinite(score)
    ? (score <= 1 ? score * 100 : score)
    : null
  const scoreLabel = scorePercent != null ? ` ${scorePercent.toFixed(1)}%` : ''

  return {
    x: normalizedX,
    y: normalizedY,
    w: normalizedW,
    h: normalizedH,
    label,
    score: scorePercent,
    displayLabel: `${label}${label ? scoreLabel : ''}`,
  }
}

/** boxJson/yoloBoxJson → 百分比检测框数组，兼容单框、多框和常见 YOLO 结构。 */
export function parseYoloBoxes(json, fallbackLabel = '') {
  if (json == null || json === '') return []
  try {
    const parsed = typeof json === 'string' ? JSON.parse(json) : json
    const imageSize = parseDetectionImageSize(parsed?.image_size ?? parsed?.imageSize)
    let candidates
    if (Array.isArray(parsed)) {
      candidates = parsed.length >= 4 && parsed.slice(0, 4).every((value) => Number.isFinite(Number(value)))
        ? [parsed]
        : parsed
    } else {
      candidates = parsed?.boxes ?? parsed?.detections ?? parsed?.results ?? [parsed]
    }
    if (!Array.isArray(candidates)) candidates = [candidates]
    return candidates
      .map((box) => parseDetectionBox(box, fallbackLabel, imageSize))
      .filter(Boolean)
  } catch {
    return []
  }
}

/** 兼容原有单框调用方。 */
export function parseYoloBoxJson(json) {
  return parseYoloBoxes(json)[0] ?? null
}

export function isAlarmConfirmed(confirmed) {
  return confirmed === 1 || confirmed === true
}

export function toViewAlarm(record) {
  if (!record) return record
  const snapshotUrl = resolveAlarmSnapshot(record)
  const boxJson = record.boxJson ?? record.yoloBoxJson
  const detectionBoxes = parseYoloBoxes(boxJson, trimAlertName(record.alertName))
  return {
    id: record.id,
    cameraId: record.cameraId,
    cameraName: record.cameraName,
    algorithm: record.algorithm,
    alertName: trimAlertName(record.alertName),
    level: record.level,
    time: record.time,
    snapshotPath: resolveSnapshotUrl(record.snapshotPath),
    snapshotData: record.snapshotData ?? '',
    snapshotUrl,
    boxJson,
    yoloBoxJson: record.yoloBoxJson ?? boxJson,
    detectionBoxes,
    roiBox: detectionBoxes[0] ?? null,
    confirmed: record.confirmed,
    isConfirmed: isAlarmConfirmed(record.confirmed),
    ai_file: snapshotUrl,
    source_id: record.cameraId,
  }
}

export function toViewCameraTerminal(cam) {
  if (!cam) return cam
  const hasRoi =
    cam.roiX != null ||
    cam.roiY != null ||
    cam.roiW != null ||
    cam.roiH != null
  const rtspDisplay = resolveRtspDisplayUrl(cam)
  const modelIds = Array.isArray(cam.modelIds) ? [...cam.modelIds] : []
  return {
    id: cam.id,
    name: cam.name,
    rtspUrl: rtspDisplay,
    streamUrl: normalizeStreamUrl(cam.streamUrl, cam.id),
    resolution: cam.resolution || '',
    status: cam.status,
    roi: hasRoi
      ? [
          {
            x: cam.roiX ?? 0,
            y: cam.roiY ?? 0,
            w: cam.roiW ?? 0,
            h: cam.roiH ?? 0,
          },
        ]
      : [],
    cameraBrand: cam.cameraBrand,
    ip: cam.ip,
    port: cam.port,
    username: cam.username,
    password: cam.password,
    streamType: cam.streamType,
    modelIds,
    _raw: {
      ...cam,
      modelIds,
    },
  }
}

export function toApiCameraTerminal(viewCam, roi) {
  const raw = viewCam._raw ?? viewCam
  const roiBox = roi ?? viewCam.roi?.[0]
  return {
    id: raw.id ?? viewCam.id,
    name: raw.name ?? viewCam.name,
    cameraBrand: raw.cameraBrand ?? viewCam.cameraBrand ?? 'GENERIC',
    ip: raw.ip ?? viewCam.ip ?? '',
    port: raw.port ?? viewCam.port ?? 554,
    username: raw.username ?? viewCam.username ?? '',
    password: raw.password ?? '',
    streamType: raw.streamType ?? viewCam.streamType ?? 'main',
    rtspUrl: raw.rtspUrl ?? '',
    resolution: raw.resolution ?? viewCam.resolution ?? '',
    status: raw.status ?? viewCam.status ?? '',
    streamUrl: raw.streamUrl ?? '',
    roiX: roiBox?.x ?? raw.roiX ?? 0,
    roiY: roiBox?.y ?? raw.roiY ?? 0,
    roiW: roiBox?.w ?? raw.roiW ?? 0,
    roiH: roiBox?.h ?? raw.roiH ?? 0,
    modelIds: viewCam.modelIds ?? raw.modelIds ?? [],
  }
}

export function toViewNetworkRealtime(item) {
  const isWireless = Boolean(item.wireless)
  const isCellular = item.name?.startsWith('ppp') || item.name?.startsWith('wwan')
  const displayName = item.displayName || item.name
  return {
    id: item.name,
    name: displayName,
    interfaceName: item.name,
    wireless: isWireless,
    type: isWireless ? 'wireless' : isCellular ? 'cellular' : 'wired',
    status: item.status ?? '',
    isUp: item.status === 'up',
    mac: item.mac ?? '',
    mtu: item.mtu,
    ipv4Addresses: item.ipv4Addresses ?? [],
    ipv6Addresses: item.ipv6Addresses ?? [],
    gateway: item.gateway ?? '',
    loopback: item.loopback,
  }
}

export function toViewAiModel(model, index = 0) {
  if (!model) return model
  return {
    id: model.id,
    name: model.modelName ?? '',
    type: model.modelArch ?? '',
    modelType: model.modelType ?? '',
    size: model.size ?? '-',
    npuCore: model.npuCore ?? '-',
    sourceType: model.sourceType ?? '-',
    status: model.status ?? '-',
    filePath: model.filePath,
    deployType: model.deployType ?? '-',
    apiEndpoint: model.apiEndpoint ?? '',
    computeCost: model.computeCost ?? null,
    throughput: model.throughput ?? null,
    coreBinding: model.coreBinding ?? null,
    active: model.status === '运行中' || (model.status && model.status !== '已卸载'),
  }
}

/** /api/cameras/list/algorithm → 视频终端关联算法下拉选项 */
export function toViewCameraAlgorithmOption(model) {
  if (!model?.id) return null
  const name = model.modelName ?? model.id
  const modelType = model.modelType ?? ''
  const modelArch = model.modelArch ?? ''
  const suffix =
    modelType && modelType !== name
      ? modelType
      : modelArch && modelArch !== name
        ? modelArch
        : ''
  return {
    id: model.id,
    label: suffix ? `${name} (${suffix})` : name,
    status: model.status ?? '',
  }
}

/** /api/cameras/identify/algorithm → 识别结果展示项 */
export function parseIdentifyAlgorithmResponse(data) {
  if (!Array.isArray(data)) return []

  const items = []
  for (const entry of data) {
    let parsed = entry
    if (typeof entry === 'string') {
      try {
        parsed = JSON.parse(entry)
      } catch {
        if (entry.trim()) {
          items.push({ type: 'text', text: entry.trim() })
        }
        continue
      }
    }

    if (!parsed || typeof parsed !== 'object') continue

    const modelId = parsed.model_id ?? parsed.modelId ?? ''
    const results = Array.isArray(parsed.results) ? parsed.results : []

    if (!results.length) {
      const status = parsed.status ?? ''
      items.push({
        type: 'summary',
        status,
        modelId,
        text:
          status === 'success'
            ? `识别成功${modelId ? `（${modelId}）` : ''}，暂无检测目标`
            : status || '识别完成，暂无结果',
      })
      continue
    }

    for (const result of results) {
      items.push({
        type: 'detection',
        modelId,
        label: result.label ?? '-',
        score: result.score,
        classId: result.class_id ?? result.classId,
        box: Array.isArray(result.box) ? result.box : [],
      })
    }
  }

  return items
}

export function formatIdentifyScore(score) {
  if (score == null || Number.isNaN(Number(score))) return '-'
  return `${(Number(score) * 100).toFixed(1)}%`
}

export function formatIdentifyBox(box) {
  if (!Array.isArray(box) || box.length < 4) return '-'
  return `[${box.map((n) => Math.round(Number(n) || 0)).join(', ')}]`
}

const IDENTIFY_BOX_COLORS = ['#22c55e', '#2563eb', '#f59e0b', '#ef4444', '#a855f7', '#06b6d4']

/** 在抓帧图上绘制检测框，返回 data URL */
export function renderIdentifyResultImage(base64, detections) {
  return new Promise((resolve) => {
    const items = (detections ?? []).filter(
      (item) => item?.type === 'detection' && Array.isArray(item.box) && item.box.length >= 4,
    )
    if (!base64 || !items.length) {
      resolve('')
      return
    }

    const img = new Image()
    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        resolve('')
        return
      }

      ctx.drawImage(img, 0, 0)
      const lineWidth = Math.max(2, Math.round(canvas.width / 320))
      const fontSize = Math.max(12, Math.round(canvas.width / 72))

      items.forEach((item, index) => {
        const [x1, y1, x2, y2] = item.box.map(Number)
        const width = x2 - x1
        const height = y2 - y1
        if (width <= 0 || height <= 0) return

        const color = IDENTIFY_BOX_COLORS[index % IDENTIFY_BOX_COLORS.length]
        const label = `${item.label} ${formatIdentifyScore(item.score)}`

        ctx.strokeStyle = color
        ctx.lineWidth = lineWidth
        ctx.strokeRect(x1, y1, width, height)

        ctx.font = `600 ${fontSize}px sans-serif`
        const textWidth = ctx.measureText(label).width
        const padding = 4
        const tagHeight = fontSize + padding * 2
        const tagY = Math.max(0, y1 - tagHeight)

        ctx.fillStyle = color
        ctx.fillRect(x1, tagY, textWidth + padding * 2, tagHeight)
        ctx.fillStyle = '#ffffff'
        ctx.fillText(label, x1 + padding, tagY + fontSize + padding / 2)
      })

      resolve(canvas.toDataURL('image/jpeg', 0.92))
    }
    img.onerror = () => resolve('')
    img.src = `data:image/jpeg;base64,${base64}`
  })
}

/** /api/ai/assistant/models 列表项 → 智能助手页面模型结构 */
export function toViewAssistantModel(model, index = 0) {
  const view = toViewAiModel(model, index)
  return {
    ...view,
    stats: {
      tops: view.computeCost ?? '-',
      latency: view.throughput ?? '-',
      cores: view.coreBinding || view.npuCore || '-',
      deployType: view.deployType,
      sourceType: view.sourceType,
      apiEndpoint: view.apiEndpoint,
      status: view.status,
    },
  }
}

/** 从 playbackUri 或嵌套 url 参数解析文件大小（字节） */
export function parsePlaybackUriSize(playbackUri) {
  if (!playbackUri) return null

  const parseSize = (value) => {
    if (value == null || value === '') return null
    const n = Number(value)
    return Number.isFinite(n) && n > 0 ? n : null
  }

  try {
    const url = new URL(playbackUri, 'http://localhost')
    const nested = url.searchParams.get('url')
    if (nested) {
      const decoded = decodeURIComponent(nested)
      const fromNested = parseSize(new URL(decoded, 'http://localhost').searchParams.get('size'))
        ?? parseSize(decoded.match(/[?&]size=(\d+)/i)?.[1])
      if (fromNested) return fromNested
    }
    return parseSize(url.searchParams.get('size'))
  } catch {
    const match = String(playbackUri).match(/[?&]size=(\d+)/i)
    return match ? parseSize(match[1]) : null
  }
}

export function formatRecordingTimeLabel(isoTime) {
  if (!isoTime) return ''
  const date = new Date(isoTime)
  if (Number.isNaN(date.getTime())) return isoTime
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

function buildRecordingFileName(cameraName, startTime) {
  const label = formatRecordingTimeLabel(startTime)
  if (!label) return `${cameraName}_recording.mp4`
  return `${cameraName}_${label.replace(/[:\s]/g, '-')}.mp4`
}

export function resolveRecordingFileSize(record) {
  if (record?.fileSize != null && record.fileSize > 0) return record.fileSize
  return parsePlaybackUriSize(record?.playbackUri) ?? 0
}

export function isRtspUrl(url) {
  return typeof url === 'string' && url.toLowerCase().startsWith('rtsp://')
}

/** WHEP WebRTC 回放地址（如 /api/whep?url=rtsp... 或 ZLM /index/api/whep?app=...&stream=...） */
export function isWhepPlaybackUrl(url) {
  if (!url) return false
  const value = String(url)
  if (value.startsWith('/whep')) return true
  try {
    const { pathname } = new URL(value, 'http://localhost')
    return pathname.includes('/api/whep')
  } catch {
    return value.includes('/api/whep')
  }
}

/** 从 ZLM 播放地址解析 app / stream（支持直连 FLV、query 包装、WHEP） */
export function parseZlmLiveStream(playbackUri) {
  if (!playbackUri) return null
  try {
    const parsed = new URL(playbackUri, 'http://localhost')
    const pathMatch = parsed.pathname.match(/^\/([^/]+)\/([^/]+)\.live\.flv$/i)
    if (pathMatch) {
      return { app: pathMatch[1], stream: pathMatch[2] }
    }
    const app = parsed.searchParams.get('app')
    let stream = parsed.searchParams.get('stream')
    if (app && stream) {
      stream = stream.replace(/\.live\.flv$/i, '')
      return { app, stream }
    }
  } catch {
    /* fall through */
  }
  return null
}

/** stream 参数含 .live.flv（query 包装格式） */
export function isZlmFlvQueryPlaybackUrl(url) {
  if (!url) return false
  try {
    const parsed = new URL(url, 'http://localhost')
    const stream = parsed.searchParams.get('stream') || ''
    return parsed.searchParams.has('app') && /\.live\.flv$/i.test(stream)
  } catch {
    return /[?&]stream=[^&]*\.live\.flv/i.test(String(url))
  }
}

/** ZLM HTTP-FLV 播放地址（直连路径或 query 包装） */
export function isZlmHttpFlvPlaybackUrl(url) {
  if (!url) return false
  if (isZlmFlvQueryPlaybackUrl(url)) return true
  try {
    const parsed = new URL(url, 'http://localhost')
    return /\.live\.flv$/i.test(parsed.pathname)
  } catch {
    return /\/[^/?#]+\.live\.flv/i.test(String(url))
  }
}

function toBrowserZlmHttpPath(path, playbackUri) {
  const base = getZlmFlvBaseUrl()
  if (base) return `${base}${path}`
  if (import.meta.env.DEV) return path
  if (/^https?:\/\//i.test(playbackUri)) {
    try {
      return `${new URL(playbackUri).origin}${path}`
    } catch {
      /* fall through */
    }
  }
  return path
}

/** ZLM 原生 WHEP 回放（app + stream，stream 不含 .live.flv） */
export function isZlmWhepPlaybackUrl(url) {
  if (!isWhepPlaybackUrl(url) || isZlmFlvQueryPlaybackUrl(url)) return false
  try {
    const parsed = new URL(url, 'http://localhost')
    return parsed.searchParams.has('app') && parsed.searchParams.has('stream')
  } catch {
    return /[?&]app=/.test(url) && /[?&]stream=/.test(url) && !/[?&]stream=[^&]*\.live\.flv/i.test(url)
  }
}

/** 解析 ZLM 同源 HTTP 播放路径（开发走 /live 代理） */
export function resolveZlmHttpPath(playbackUri, suffix) {
  if (!isZlmWhepPlaybackUrl(playbackUri) && !isZlmFlvQueryPlaybackUrl(playbackUri)) return ''
  try {
    const parsed = new URL(playbackUri, 'http://localhost')
    const app = parsed.searchParams.get('app')
    const stream = parsed.searchParams.get('stream')
    if (!app || !stream) return ''
    const path = `/${app}/${stream}${suffix}`
    return toBrowserZlmHttpPath(path, playbackUri)
  } catch {
    return ''
  }
}

/** 从 ZLM WHEP 地址解析 HTTP-FLV 相对路径 */
export function resolveZlmFlvUrl(playbackUri) {
  const flv = resolveFlvPlaybackUrl(playbackUri)
  if (!flv) return ''
  try {
    const parsed = new URL(flv, 'http://localhost')
    return parsed.pathname
  } catch {
    return flv.startsWith('/') ? flv : `/${flv}`
  }
}

/** 浏览器可播放的 FLV 地址 */
export function resolveFlvPlaybackUrl(playbackUri) {
  if (!playbackUri) return ''

  if (isZlmFlvQueryPlaybackUrl(playbackUri)) {
    try {
      const parsed = new URL(playbackUri, 'http://localhost')
      const app = parsed.searchParams.get('app')
      const stream = parsed.searchParams.get('stream')
      if (!app || !stream) return ''
      return toBrowserZlmHttpPath(`/${app}/${stream}`, playbackUri)
    } catch {
      return ''
    }
  }

  if (isZlmHttpFlvPlaybackUrl(playbackUri)) {
    try {
      const parsed = new URL(playbackUri, 'http://localhost')
      return toBrowserZlmHttpPath(parsed.pathname, playbackUri)
    } catch {
      return ''
    }
  }

  return resolveZlmHttpPath(playbackUri, '.live.flv')
}

/** 浏览器可播放的 HTTP-TS 地址 */
export function resolveTsPlaybackUrl(playbackUri) {
  const live = parseZlmLiveStream(playbackUri)
  if (live) {
    return toBrowserZlmHttpPath(`/${live.app}/${live.stream}.live.ts`, playbackUri)
  }
  return resolveZlmHttpPath(playbackUri, '.live.ts')
}

/** 从播放地址推导 ZLM RTSP（供 WebRTC-Streamer 同机拉流） */
export function resolveZlmRtspUrl(playbackUri) {
  const live = parseZlmLiveStream(playbackUri)
  if (live) {
    return `${getZlmRtspBase()}/${live.app}/${live.stream}`
  }
  if (!isZlmWhepPlaybackUrl(playbackUri)) return ''
  try {
    const parsed = new URL(playbackUri, 'http://localhost')
    const app = parsed.searchParams.get('app')
    const stream = parsed.searchParams.get('stream')
    if (!app || !stream) return ''
    return `${getZlmRtspBase()}/${app}/${stream}`
  } catch {
    return ''
  }
}

export function isDirectMediaUrl(url) {
  if (!url || isRtspUrl(url) || isWhepPlaybackUrl(url) || isZlmHttpFlvPlaybackUrl(url)) return false
  return /\.(mp4|m3u8|webm)(\?|$)/i.test(url)
}

/** @deprecated 使用 isDirectMediaUrl / isWhepPlaybackUrl */
export function isBrowserPlayableMediaUrl(url) {
  return isDirectMediaUrl(url)
}

/** 将绝对播放地址转为开发代理路径 */
export function normalizePlaybackUri(playbackUri) {
  if (!playbackUri) return ''
  if (isZlmHttpFlvPlaybackUrl(playbackUri)) {
    return resolveFlvPlaybackUrl(playbackUri) || playbackUri
  }
  if (playbackUri.startsWith('/whep')) return playbackUri
  try {
    const url = new URL(playbackUri)
    if (url.pathname.includes('/api/whep')) {
      return `/whep${url.search}`
    }
    if (playbackUri.startsWith('/')) return playbackUri
  } catch {
    /* 非标准 URL */
  }
  return playbackUri
}

/** 从 playbackUri 解析 RTSP 与拉流参数（支持纯 RTSP 或 WHEP 包装地址） */
export function resolvePlaybackStream(playbackUri) {
  const empty = { rtspUrl: '', streamOptions: 'rtptransport=tcp&timeout=60', playbackUri: '' }
  if (!playbackUri) return empty

  if (isRtspUrl(playbackUri)) {
    return {
      rtspUrl: playbackUri,
      streamOptions: 'rtptransport=tcp&timeout=60',
      playbackUri,
    }
  }

  if (isWhepPlaybackUrl(playbackUri)) {
    try {
      const parsed = new URL(playbackUri, 'http://localhost')
      const nested = parsed.searchParams.get('url')
      const options = parsed.searchParams.get('options') || 'rtptransport=tcp&timeout=60'
      if (nested) {
        const rtspUrl = decodeURIComponent(nested)
        if (isRtspUrl(rtspUrl)) {
          return { rtspUrl, streamOptions: options, playbackUri }
        }
      }
    } catch {
      /* fall through */
    }
  }

  return { ...empty, playbackUri }
}

export function getPlaybackType(playbackUri) {
  if (!playbackUri) return 'unknown'
  if (resolvePlaybackStream(playbackUri).rtspUrl) return 'webrtc-streamer'
  if (isZlmHttpFlvPlaybackUrl(playbackUri)) return 'flv'
  if (isZlmWhepPlaybackUrl(playbackUri)) return 'whep'
  if (isDirectMediaUrl(playbackUri)) return 'direct'
  return 'unknown'
}

export function maskPlaybackUri(url) {
  if (!url) return ''
  if (isRtspUrl(url)) return maskRtspCredentials(url)
  try {
    const parsed = new URL(url, 'http://localhost')
    const nested = parsed.searchParams.get('url')
    if (nested) {
      const decoded = decodeURIComponent(nested)
      const masked = maskRtspCredentials(decoded)
      parsed.searchParams.set('url', masked)
      return parsed.pathname.startsWith('/whep')
        ? `/whep?${parsed.searchParams.toString()}`
        : `${parsed.origin}${parsed.pathname}?${parsed.searchParams.toString()}`
    }
  } catch {
    /* fall through */
  }
  return url
}

export function maskRtspCredentials(url) {
  if (!url) return ''
  return url.replace(/^(rtsp:\/\/)([^:]+):([^@]+)@/i, '$1$2:****@')
}

/** 从列表 playbackUri 提取 getPlayUrl 所需的 relativePath */
export function resolvePlaybackRelativePath(playbackUri) {
  if (!playbackUri) return ''
  try {
    const parsed = new URL(playbackUri)
    return `${parsed.pathname}${parsed.search}`
  } catch {
    return playbackUri.startsWith('/') ? playbackUri : `/${playbackUri}`
  }
}

/** getPlayUrl 响应：msg 为 HTTP-FLV / WHEP 等播放地址（data 常为 null） */
export function parsePlayUrlResponse(res) {
  if (!res) return ''
  for (const value of [res.msg, res.data]) {
    if (typeof value !== 'string') continue
    const trimmed = value.trim()
    if (/^https?:\/\//i.test(trimmed)) return trimmed
  }
  return ''
}

/** 将 getPlayUrl 返回的地址转为播放器所需字段 */
export function applyPlayUrlToRecording(record, playUrl) {
  const stream = resolvePlaybackStream(playUrl)
  return {
    ...record,
    playback_uri: normalizePlaybackUri(playUrl),
    flv_uri: resolveFlvPlaybackUrl(playUrl),
    ts_uri: resolveTsPlaybackUrl(playUrl),
    zlm_rtsp_uri: resolveZlmRtspUrl(playUrl),
    rtsp_uri: stream.rtspUrl,
    stream_options: stream.streamOptions,
    playback_type: getPlaybackType(playUrl),
  }
}

export function toViewVideoRecording(record, index = 0, cameraId = '') {
  const playbackUri = record.playbackUri ?? ''
  const sourceId = record.cameraId ?? cameraId
  return {
    id: `${record.cameraName}-${record.startTime}-${index}`,
    source_id: sourceId,
    source_name: record.cameraName,
    describe: record.cameraName,
    file_name: buildRecordingFileName(record.cameraName, record.startTime),
    file_size: resolveRecordingFileSize(record),
    time_len: record.timeLen ?? 0,
    synced: Boolean(record.synced),
    relative_path: resolvePlaybackRelativePath(playbackUri),
    list_playback_uri: playbackUri,
    playback_uri: '',
    flv_uri: '',
    ts_uri: '',
    zlm_rtsp_uri: '',
    rtsp_uri: '',
    stream_options: 'rtptransport=tcp&timeout=60',
    playback_type: 'unknown',
    startTime: record.startTime,
    endTime: record.endTime,
  }
}

const USER_ROLE_LABELS = {
  Admin: '管理员 (Admin)',
  Operator: '操作员 (Operator)',
  Guest: '只读访客 (Guest)',
}

const USER_ROLE_VALUES = {
  '管理员 (Admin)': 'Admin',
  '操作员 (Operator)': 'Operator',
  '只读访客 (Guest)': 'Guest',
}

export function toViewUserAccount(user) {
  if (!user) return user
  return {
    id: user.id,
    username: user.username,
    role: USER_ROLE_LABELS[user.role] || user.role,
    email: user.email || '无',
    status: user.status || 'active',
    regDate: user.regDate || '-',
  }
}

export function toApiUserAccount(form) {
  const roleKey = USER_ROLE_VALUES[form.role] || form.role
  const payload = {
    username: form.username?.trim(),
    role: roleKey,
    email: form.email?.trim() || '',
    status: form.status || 'active',
    regDate: form.regDate || new Date().toISOString().split('T')[0],
  }
  if (form.id) payload.id = form.id
  const pwd = form.password || form.passwordHash
  if (pwd) payload.passwordHash = pwd
  return payload
}
