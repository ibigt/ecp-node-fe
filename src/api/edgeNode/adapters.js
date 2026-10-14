import { getZlmFlvBaseUrl, getZlmRtspBase } from '@/config/zlm.js'
import { getProtocolStream, normalizeAccessProtocol } from '@/utils/videoTerminal.js'
import { createNvrRecordingSource } from '@/utils/nvrPlayback.js'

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
  const ip = cam.ip || cam.endpoint
  const { cameraBrand, port = 554, streamType } = cam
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

function toOptionalNumber(value) {
  if (value == null || value === '') return null
  const n = Number(value)
  return Number.isFinite(n) ? n : null
}

/** /api/dashboard/overview → 页面统一 stats 结构 */
export function toViewNodeStats(overview = {}) {
  const ramPercent = overview.ramPercent ?? overview.ramUsage
  const diskPercent = overview.diskPercent ?? overview.diskUsage
  const temperature = overview.deviceTemperature ?? overview.tempCpu
  return {
    cpuUsage: parsePercent(overview.cpuUsage),
    gpuUsage: parsePercent(overview.gpuUsage),
    npuUsage: parsePercent(overview.npuUsage),
    ramUsage: parsePercent(ramPercent),
    diskUsage: parsePercent(diskPercent),
    cpuCores: toOptionalNumber(overview.cpuCores),
    npuTopsUsed: toOptionalNumber(overview.npuTopsUsed),
    npuTopsTotal: toOptionalNumber(overview.npuTopsTotal),
    ramUsed: toOptionalNumber(overview.ramUsage),
    ramTotal: toOptionalNumber(overview.ramTotal),
    diskUsed: toOptionalNumber(overview.diskUsed),
    diskTotal: toOptionalNumber(overview.diskTotal),
    tempCpu: toOptionalNumber(temperature),
    tempNPU: toOptionalNumber(overview.tempNPU ?? temperature),
    iotTotal: overview.iotTotal ?? 0,
    iotOnline: overview.iotOnline ?? 0,
    cameraChannels: overview.cameraChannels ?? 0,
    pendingAlarms: overview.pendingAlarms ?? 0,
    systemUptime: overview.systemUptime || overview.uptime || '-',
    firmwareVersion: overview.firmwareVersion || '-',
    npuModel: overview.npuModel || '-',
    cpuSerial: overview.cpuSerial || '-',
    macAddress: overview.macAddress || '-',
    macEth1: overview.eth1Mac || overview.macEth1 || '-',
    isAuthorized: false,
    licenseKey: '',
  }
}

/** /api/dashboard/metrics/realtime → 覆盖仪表盘实时资源字段 */
export function applyRealtimeMetrics(stats = {}, metrics = {}) {
  const temperature = toOptionalNumber(metrics.temperature)
  return {
    ...stats,
    cpuUsage: parsePercent(metrics.cpuUsage ?? stats.cpuUsage),
    gpuUsage: parsePercent(metrics.gpuUsage ?? stats.gpuUsage),
    ramUsage: parsePercent(metrics.ramPercent ?? stats.ramUsage),
    npuUsage: parsePercent(metrics.npuUsage ?? stats.npuUsage),
    npuTopsUsed: toOptionalNumber(metrics.npuTopsUsed) ?? stats.npuTopsUsed,
    tempCpu: temperature ?? stats.tempCpu,
    tempNPU: temperature ?? stats.tempNPU,
    sampleTime: metrics.sampleTime || stats.sampleTime,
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
  // JPEG 纯 base64 误放在 path 字段
  if (value.startsWith('/9j/')) {
    return resolveSnapshotData(value)
  }
  // 非文件路径占位值（如手动解析的 manual_import），不能当 img src
  if (!/[\\/]/.test(value) && !/\.(jpe?g|png|webp|gif|bmp)$/i.test(value)) {
    return ''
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

/** 列表使用缩略图；详情及旧接口继续兼容 Base64 和原图路径。 */
export function resolveAlarmSnapshot(record) {
  if (!record) return ''
  return (
    resolveSnapshotUrl(record.thumbnailUrl) ||
    resolveSnapshotData(record.snapshotBase64) ||
    resolveSnapshotData(record.snapshotData) ||
    resolveSnapshotUrl(record.snapshotPath)
  )
}

function toConfidencePercent(value) {
  if (value == null || value === '') return null
  const n = Number(value)
  if (!Number.isFinite(n)) return null
  return n <= 1 ? n * 100 : n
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
      // bbox_xyxy 可能已经是 0~1 归一化坐标；即使同时返回 image_size，也不能再除一次。
      const xyxyValues = [x1, y1, x2, y2].map(Number)
      const coordinatesAreNormalized = xyxyValues.every(Number.isFinite)
        && xyxyValues.every((value) => value >= 0 && value <= 1.000001)
      coordinatesArePixels = Boolean(imageSize) && !coordinatesAreNormalized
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

  return {
    x: normalizedX,
    y: normalizedY,
    w: normalizedW,
    h: normalizedH,
    label,
    score: scorePercent,
    displayLabel: label,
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
    sourceType: record.sourceType || (!record.cameraId && record.cameraName === '手动解析' ? 'manual' : 'camera'),
    algorithm: record.algorithm,
    alertName: trimAlertName(record.alertName),
    level: record.level,
    time: record.time,
    snapshotPath: resolveSnapshotUrl(record.snapshotPath),
    snapshotData: record.snapshotData ?? record.snapshotBase64 ?? '',
    snapshotBase64: record.snapshotBase64 ?? '',
    snapshotUrl,
    confidence: toConfidencePercent(record.confidence),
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

export function toViewDetectedObject(obj) {
  if (!obj) return null
  const x = Number(obj.x)
  const y = Number(obj.y)
  const w = Number(obj.w)
  const h = Number(obj.h)
  if (![x, y, w, h].every(Number.isFinite) || w <= 0 || h <= 0) return null
  const score = Number(obj.score)
  return {
    label: String(obj.label ?? '').trim(),
    score: Number.isFinite(score) ? score : null,
    x,
    y,
    w,
    h,
    type: obj.type || 'info',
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
  const detectedObjects = Array.isArray(cam.detectedObjects)
    ? cam.detectedObjects.map(toViewDetectedObject).filter(Boolean)
    : []
  const ip = cam.ip || cam.endpoint || ''
  // 列表实际返回完整 CameraTerminal：品牌与接入协议独立（如 HIKVISION + rtsp）
  const accessProtocol = normalizeAccessProtocol(cam.accessProtocol || cam.protocol)
  const streamMode = cam.streamType === 'sub' ? '子码流' : '主码流'
  const firstChannel = Array.isArray(cam.channels) ? cam.channels[0] : null
  const channelName = firstChannel?.channelName || cam.channelName || `${cam.name}${streamMode}`
  const recordingSource =
    cam.recordingSource ||
    createNvrRecordingSource({
      accessProtocol,
      cameraBrand: cam.cameraBrand,
      cameraId: cam.id,
      cameraName: cam.name,
      endpoint: ip,
      port: cam.port,
    })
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
      : Array.isArray(cam.roi)
        ? cam.roi
        : [],
    detectedObjects,
    cameraBrand: cam.cameraBrand,
    accessProtocol,
    streamProtocol: cam.streamProtocol || getProtocolStream(accessProtocol),
    endpoint: ip,
    ip,
    port: cam.port,
    username: cam.username,
    password: cam.password,
    streamType: cam.streamType,
    channelId: cam.channelId || `${cam.id}-channel-01`,
    channelName,
    channelNo: firstChannel?.channelNumber || cam.channelNo || cam.accessConfig?.channelNo || (cam.streamType === 'sub' ? '子码流' : '1'),
    cameraDeviceId: cam.cameraDeviceId,
    recordingSource: recordingSource || undefined,
    accessConfig: {
      username: cam.username,
      password: cam.password,
      endpoint: ip,
      port: cam.port,
      streamMode,
      rtspUrl: rtspDisplay,
      channelNo: firstChannel?.channelNumber || cam.channelNo || cam.accessConfig?.channelNo || '',
    },
    modelIds,
    algorithmCount: cam.algorithmCount ?? modelIds.length,
    fps: cam.fps,
    remark: cam.remark ?? '',
    passwordConfigured: cam.passwordConfigured,
    channels: Array.isArray(cam.channels) ? cam.channels : [],
    algorithms: Array.isArray(cam.algorithms) ? cam.algorithms : [],
    towerDeviceCode: cam.towerDeviceCode ?? '',
    towerChannelCode: cam.towerChannelCode ?? '',
    _raw: {
      ...cam,
      modelIds,
      detectedObjects,
    },
  }
}

function unwrapCameraDetailPayload(raw) {
  if (!raw || typeof raw !== 'object') return raw
  if (raw.id) return raw
  if (raw.data && typeof raw.data === 'object') return raw.data
  return raw
}

/** 详情接口可能对铁塔编码脱敏，优先展示完整值 */
function resolveTowerDisplayCode(detailValue, fallbackValue) {
  const detail = String(detailValue ?? '').trim()
  const fallback = String(fallbackValue ?? '').trim()
  if (!detail) return fallback
  if (detail.includes('*') && fallback && !fallback.includes('*')) return fallback
  return detail
}

/** /api/cameras/detail CameraDetailVO → 详情弹窗结构 */
export function toViewCameraDetail(raw, previous) {
  const detail = unwrapCameraDetailPayload(raw)
  if (!detail) return previous || null
  const prevRaw = previous?._raw ?? previous
  const towerDeviceCode = resolveTowerDisplayCode(
    detail.towerDeviceCode,
    prevRaw?.towerDeviceCode ?? previous?.towerDeviceCode,
  )
  const towerChannelCode = resolveTowerDisplayCode(
    detail.towerChannelCode,
    prevRaw?.towerChannelCode ?? previous?.towerChannelCode,
  )
  const algorithms = Array.isArray(detail.algorithms) ? detail.algorithms : []
  const algorithmIds = algorithms.map((item) => item.id).filter(Boolean)
  const hasRoi =
    detail.roiX != null ||
    detail.roiY != null ||
    detail.roiW != null ||
    detail.roiH != null
  const prevRoi = previous?.roi?.[0]
  const view = toViewCameraTerminal({
    ...previous?._raw,
    ...previous,
    ...detail,
    towerDeviceCode,
    towerChannelCode,
    ip: detail.endpoint || detail.ip || previous?.ip || previous?.endpoint,
    endpoint: detail.endpoint || previous?.endpoint || detail.ip || previous?.ip,
    cameraBrand: detail.cameraBrand || previous?.cameraBrand,
    password: detail.password ?? previous?.password,
    modelIds: algorithmIds.length
      ? algorithmIds
      : Array.isArray(detail.modelIds)
        ? detail.modelIds
        : (previous?.modelIds || []),
    roiX: hasRoi ? detail.roiX : (previous?._raw?.roiX ?? prevRoi?.x),
    roiY: hasRoi ? detail.roiY : (previous?._raw?.roiY ?? prevRoi?.y),
    roiW: hasRoi ? detail.roiW : (previous?._raw?.roiW ?? prevRoi?.w),
    roiH: hasRoi ? detail.roiH : (previous?._raw?.roiH ?? prevRoi?.h),
    detectedObjects: Array.isArray(detail.detectedObjects)
      ? detail.detectedObjects
      : (previous?.detectedObjects || previous?._raw?.detectedObjects || []),
  })
  return {
    ...view,
    fps: detail.fps ?? view.fps,
    remark: detail.remark ?? '',
    towerDeviceCode,
    towerChannelCode,
    passwordConfigured: detail.passwordConfigured,
    streamType: detail.streamType || view.streamType,
    channels: Array.isArray(detail.channels) ? detail.channels : view.channels,
    algorithms: algorithms.map((item) => ({
      id: item.id,
      label: item.name || item.id,
      name: item.name || item.id,
      type: item.type || '',
      model: item.model || '',
      riskLevel: item.riskLevel || '',
      status: '已关联',
    })),
  }
}

/** /api/cameras/update 防区请求体 */
export function toApiCameraRoi(id, roi) {
  const box = Array.isArray(roi) ? roi[0] : roi
  return {
    id,
    roiX: Number(box?.x) || 0,
    roiY: Number(box?.y) || 0,
    roiW: Number(box?.w) || 0,
    roiH: Number(box?.h) || 0,
  }
}

export function toApiCameraTerminal(viewCam, roi) {
  const raw = viewCam._raw ?? viewCam
  const roiBox = roi ?? viewCam.roi?.[0]
  return {
    id: raw.id ?? viewCam.id,
    name: raw.name ?? viewCam.name,
    cameraBrand: raw.cameraBrand ?? viewCam.cameraBrand ?? 'GENERIC',
    accessProtocol: raw.accessProtocol ?? viewCam.accessProtocol ?? 'rtsp',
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
    npuCore: model.coreBinding ?? model.npuCore ?? '-',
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
  const playbackUri = record.playbackUri ?? record.playbackUrl ?? ''
  const sourceId = record.cameraId ?? cameraId
  return {
    id: record.id || `${record.cameraName}-${record.startTime}-${index}`,
    source_id: sourceId,
    source_name: record.cameraName,
    describe: record.cameraName,
    file_name: buildRecordingFileName(record.cameraName, record.startTime),
    file_size: resolveRecordingFileSize(record),
    time_len: record.timeLen ?? record.durationSeconds ?? 0,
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

function mapNvrRecordType(record) {
  const value = record?.recordType ?? record?.video_record_type ?? record?.videoRecordType
  if (value === 'alarm' || value === 2) return 'alarm'
  if (value === 'manual' || value === 3) return 'manual'
  return 'continuous'
}

/** ISAPI 录像记录 → NVR 检索列表行 */
export function toViewNvrRecording(record, source, channel, index = 0) {
  const view = toViewVideoRecording(record, index, source?.cameraId)
  const playbackUri = record.playbackUri ?? record.playbackUrl ?? ''
  const isDirectUrl = typeof playbackUri === 'string' && /^https?:\/\//i.test(playbackUri) && !playbackUri.toLowerCase().includes('rtsp')
  return {
    ...view,
    nvrId: source?.nvrId,
    cameraId: source?.cameraId,
    channelId: channel?.id,
    recordType: mapNvrRecordType(record),
    durationSeconds: Number(record.timeLen ?? record.durationSeconds ?? view.time_len ?? 0),
    playbackUrl: isDirectUrl ? playbackUri : '',
    status: playbackUri ? 'ready' : 'unavailable',
    streamProtocol: source?.protocol || channel?.streamProtocol || 'SDK',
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

function toViewUserStatus(status) {
  if (status === 'enabled' || status === 'active') return 'active'
  if (status === 'disabled') return 'disabled'
  return status || 'active'
}

function toApiUserStatus(status) {
  if (status === 'disabled') return 'disabled'
  return 'enabled'
}

export function toViewUserAccount(user) {
  if (!user) return user
  return {
    id: user.id,
    username: user.username,
    role: USER_ROLE_LABELS[user.role] || user.role,
    email: user.email || '无',
    status: toViewUserStatus(user.status),
    regDate: user.regDate || '-',
  }
}

export function toApiUserAccount(form) {
  const roleKey = USER_ROLE_VALUES[form.role] || form.role
  const payload = {
    username: form.username?.trim(),
    role: roleKey,
    email: form.email?.trim() || '',
    status: toApiUserStatus(form.status),
    regDate: form.regDate || new Date().toISOString().split('T')[0],
  }
  if (form.id) payload.id = form.id
  const pwd = form.password || form.passwordHash
  if (pwd) payload.passwordHash = pwd
  return payload
}

const RISK_COLORS = {
  warning: '#f59e0b',
  critical: '#ef4444',
  fatal: '#991b1b',
}

const RISK_LABELS = {
  warning: '一般告警',
  critical: '重要告警',
  fatal: '高危告警',
}

export function toViewAlgorithmCatalogItem(item) {
  if (!item?.id) return null
  return {
    id: item.id,
    name: item.name || item.id,
    type: item.type || '',
    model: item.model || '',
    riskLevel: item.riskLevel || 'warning',
  }
}

/** /api/ai/bindings 下拉选项 → id + name */
export function toViewIdNameOption(item) {
  if (!item?.id) return null
  return {
    id: item.id,
    name: item.name || item.id,
  }
}

export function parseModelInvokeResult(data) {
  if (data == null || data === '') return { text: '', items: [] }
  if (typeof data === 'string') {
    const trimmed = data.trim()
    try {
      const parsed = JSON.parse(trimmed)
      const list = Array.isArray(parsed) ? parsed : [parsed]
      return { text: trimmed, items: parseIdentifyAlgorithmResponse(list) }
    } catch {
      return { text: trimmed, items: [] }
    }
  }
  if (Array.isArray(data)) {
    return { text: JSON.stringify(data, null, 2), items: parseIdentifyAlgorithmResponse(data) }
  }
  return {
    text: JSON.stringify(data, null, 2),
    items: parseIdentifyAlgorithmResponse([data]),
  }
}

export function toViewBinding(binding = {}) {
  return {
    id: binding.id || '',
    name: binding.name || '',
    enabled: binding.enabled !== false,
    algorithmIds: Array.isArray(binding.algorithmIds) ? [...binding.algorithmIds] : [],
    cameraIds: Array.isArray(binding.cameraIds) ? [...binding.cameraIds] : [],
    faceLibraryIds: Array.isArray(binding.faceLibraryIds) ? [...binding.faceLibraryIds] : [],
    fences: Array.isArray(binding.fences)
      ? binding.fences.map((fence) => ({
          cameraId: fence.cameraId || '',
          algorithmId: fence.algorithmId || '',
          points: Array.isArray(fence.points)
            ? fence.points.map((point) => [Number(point?.[0]), Number(point?.[1])])
            : [],
        }))
      : [],
    timing: {
      confirmDurationSeconds:
        binding.timing?.confirmDurationSeconds ?? binding.timing?.confirmDurationMinutes ?? 3,
      continuousConfirmationEnabled: binding.timing?.continuousConfirmationEnabled !== false,
      repeatMode: binding.timing?.repeatMode || 'periodic',
      repeatIntervalDays:
        binding.timing?.repeatIntervalDays ?? binding.timing?.repeatIntervalValue ?? 1,
      detectionStartTime: binding.timing?.detectionStartTime || '00:00',
      detectionEndTime: binding.timing?.detectionEndTime || '23:59',
      confidence: binding.timing?.confidence ?? 75,
    },
  }
}

export function toApiBinding(binding = {}) {
  const payload = {
    name: binding.name?.trim() || '',
    enabled: binding.enabled !== false,
    algorithmIds: Array.isArray(binding.algorithmIds) ? [...binding.algorithmIds] : [],
    cameraIds: Array.isArray(binding.cameraIds) ? [...binding.cameraIds] : [],
    faceLibraryIds: Array.isArray(binding.faceLibraryIds) ? [...binding.faceLibraryIds] : [],
    fences: Array.isArray(binding.fences)
      ? binding.fences.map((fence) => ({
          cameraId: fence.cameraId,
          algorithmId: fence.algorithmId,
          points: Array.isArray(fence.points)
            ? fence.points.map((point) => [Number(point?.[0]), Number(point?.[1])])
            : [],
        }))
      : [],
    timing: {
      confirmDurationSeconds: Number(binding.timing?.confirmDurationSeconds ?? 3),
      continuousConfirmationEnabled: binding.timing?.continuousConfirmationEnabled !== false,
      repeatMode: binding.timing?.repeatMode || 'periodic',
      repeatIntervalDays: Number(binding.timing?.repeatIntervalDays) || 1,
      detectionStartTime: binding.timing?.detectionStartTime || '00:00',
      detectionEndTime: binding.timing?.detectionEndTime || '23:59',
      confidence: Number(binding.timing?.confidence) || 75,
    },
  }
  if (binding.id) payload.id = binding.id
  return payload
}

export function toViewBindingOverview(data = {}) {
  return {
    totalBindings: data.totalBindings ?? 0,
    enabledBindings: data.enabledBindings ?? 0,
    activeCombos: data.activeCombos ?? 0,
    coveredCameras: data.coveredCameras ?? 0,
  }
}

function parseDeviceAddress(address) {
  if (!address) return { ip: '', port: 554 }
  const [ip, port] = String(address).split(':')
  return { ip: ip || '', port: Number(port) || 554 }
}

/** /api/cameras/channel-tree → 分屏通道树 */
export function toViewChannelTree(nodes = []) {
  return (Array.isArray(nodes) ? nodes : []).map((dev) => {
    const address = parseDeviceAddress(dev.address)
    return {
      id: dev.id || dev.cameraId,
      cameraId: dev.cameraId || dev.id,
      name: dev.name || '',
      protocol: dev.protocol || '',
      address: dev.address || '',
      status: dev.status,
      metrics: (dev.channels || []).map((channel) => ({
        id: channel.id,
        cameraId: channel.cameraId || dev.cameraId || dev.id,
        describe: channel.describe || channel.identifier || channel.id,
        identifier: channel.identifier || '',
        rtspUrl: channel.playUrl || '',
        streamUrl: channel.streamUrl || channel.playUrl || '',
        streamProtocol: channel.streamProtocol || '',
        protocol_config: address,
      })),
    }
  })
}

export function toViewSystemLog(log, index = 0) {
  const category = log?.category || 'system'
  return {
    id: log?.id || `system-log-${index + 1}`,
    category,
    categoryLabel: log?.categoryLabel || '',
    source: log?.source || category,
    level: ['info', 'success', 'warning', 'error'].includes(log?.level) ? log.level : 'info',
    time: log?.time || '--',
    message: log?.message || '暂无日志内容',
    operator: log?.operator || '',
  }
}

export function toViewManualRecord(record) {
  if (!record) return null
  const detections = (record.detections || []).map((item, index) => {
    const severity = item.severity || 'warning'
    return {
      id: item.id || `detection-${index}`,
      algorithmId: item.algorithmId || '',
      algorithmName: item.algorithmName || item.algorithmId || '',
      label: item.label || '',
      confidence: item.confidence ?? 0,
      severity,
      color: RISK_COLORS[severity] || '#2563eb',
      x: item.x ?? 0,
      y: item.y ?? 0,
      w: item.w ?? 0,
      h: item.h ?? 0,
      startSeconds: item.startSeconds ?? 0,
      endSeconds: item.endSeconds ?? 0,
    }
  })
  const alerts = (record.alerts || []).map((item, index) => {
    const level = item.level || 'warning'
    return {
      id: item.id || `alert-${index}`,
      title: item.title || '',
      level,
      levelLabel: RISK_LABELS[level] || '一般告警',
      color: RISK_COLORS[level] || '#2563eb',
      message: item.message || '',
      detectionId: item.detectionId || '',
    }
  })
  const algorithmIds = Array.isArray(record.algorithmIds) ? [...record.algorithmIds] : []
  return {
    id: record.id,
    mediaType: record.mediaType || 'image',
    fileName: record.fileName || '',
    aiFile: record.aiFile || '',
    sourceId: record.sourceId || '',
    cameraName: record.cameraName || '',
    algorithmIds,
    time: record.time || '',
    confirmed: record.confirmed === 1 || record.confirmed === true ? 1 : 0,
    processingNote: record.processingNote || '',
    confirmedAt: record.confirmedAt || '',
    detections,
    alerts,
    analyzedAt: record.time || '',
    selectedAlgorithms: algorithmIds.map((id) => {
      const matched = detections.find((item) => item.algorithmId === id)
      return { id, name: matched?.algorithmName || id }
    }),
  }
}

export function toViewAnalysisTask(task = {}) {
  const logs = Array.isArray(task.logs) ? task.logs.map((log) => ({
    time: log.time || '',
    level: log.level || 'info',
    message: log.message || '',
  })) : []
  return {
    taskId: task.taskId || '',
    status: task.status || '',
    progress: Number(task.progress) || 0,
    phase: task.phase || '',
    logs,
    result: task.result ? toViewManualRecord(task.result) : null,
    error: task.error || '',
  }
}
