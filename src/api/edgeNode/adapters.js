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

/** 合并 /api/dashboard/overview 与 /api/system/info 为页面统一 stats 结构 */
export function toViewNodeStats(overview = {}, systemInfo = {}) {
  return {
    cpuUsage: parsePercent(overview.cpuUsage),
    npuUsage: parsePercent(overview.npuUsage),
    ramUsage: parsePercent(overview.ramUsage),
    diskUsage: parsePercent(overview.diskUsage),
    iotTotal: overview.iotTotal ?? 0,
    iotOnline: overview.iotOnline ?? 0,
    cameraChannels: overview.cameraChannels ?? 0,
    pendingAlarms: overview.pendingAlarms ?? 0,
    systemUptime: overview.uptime || systemInfo.uptime || '-',
    firmwareVersion: systemInfo.firmwareVersion ?? '-',
    npuModel: systemInfo.cpuArch ?? '-',
    cpuSerial: systemInfo.cpuSerial ?? '-',
    macAddress: systemInfo.macEth0 ?? '-',
    macEth1: systemInfo.macEth1 ?? '-',
    isAuthorized: systemInfo.isAuthorized === 1,
    licenseKey: systemInfo.licenseKey ?? '',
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

export function toViewAlarm(record) {
  if (!record) return record
  const snapshotUrl = resolveAlarmSnapshot(record)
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
    yoloBoxJson: record.yoloBoxJson,
    confirmed: record.confirmed,
    ai_file: snapshotUrl,
    source_id: record.cameraId,
    ai_value: record.yoloBoxJson || '[]',
  }
}

export function toViewCameraTerminal(cam) {
  if (!cam) return cam
  const hasRoi = cam.roiX != null || cam.roiY != null
  const rtspDisplay = resolveRtspDisplayUrl(cam)
  return {
    id: cam.id,
    name: cam.name,
    rtspUrl: rtspDisplay,
    streamUrl: normalizeStreamUrl(cam.streamUrl, cam.id),
    resolution: cam.resolution || '',
    status: cam.status,
    roi: hasRoi ? [{ x: cam.roiX ?? 0, y: cam.roiY ?? 0, w: cam.roiW ?? 0, h: cam.roiH ?? 0 }] : [],
    cameraBrand: cam.cameraBrand,
    ip: cam.ip,
    port: cam.port,
    username: cam.username,
    password: cam.password,
    streamType: cam.streamType,
    _raw: cam,
  }
}

export function toApiCameraTerminal(viewCam, roi) {
  const raw = viewCam._raw ?? viewCam
  const roiBox = roi ?? viewCam.roi?.[0]
  return {
    id: raw.id ?? viewCam.id,
    name: raw.name ?? viewCam.name,
    cameraBrand: raw.cameraBrand ?? 'GENERIC',
    ip: raw.ip ?? '',
    port: raw.port ?? 554,
    username: raw.username ?? '',
    password: raw.password ?? '',
    streamType: raw.streamType ?? 'main',
    rtspUrl: raw.rtspUrl ?? viewCam.rtspUrl ?? '',
    resolution: raw.resolution ?? viewCam.resolution ?? '',
    status: raw.status ?? viewCam.status ?? '',
    streamUrl: raw.streamUrl ?? viewCam.streamUrl ?? '',
    roiX: roiBox?.x ?? raw.roiX ?? 0,
    roiY: roiBox?.y ?? raw.roiY ?? 0,
    roiW: roiBox?.w ?? raw.roiW ?? 0,
    roiH: roiBox?.h ?? raw.roiH ?? 0,
  }
}

export function toViewNetworkRealtime(item) {
  const ipv4 = item.ipv4Addresses?.[0] ?? ''
  const isUp = item.status === 'up'
  const isWireless = Boolean(item.wireless)
  const isCellular = item.name?.startsWith('ppp') || item.name?.startsWith('wwan')
  return {
    id: item.name,
    interface: item.name,
    name: item.displayName || item.name,
    type: isWireless ? 'wireless' : isCellular ? 'cellular' : 'wired',
    connected: isUp && Boolean(ipv4),
    mac: item.mac ?? '',
    ip: ipv4,
    netmask: '',
    gateway: item.gateway ?? '',
    net_type: ipv4 ? 1 : 0,
    is_default: 0,
    is_nat: 0,
    dns1: '',
    dns2: '',
    isWireless,
    mtu: item.mtu,
    ipv4Addresses: item.ipv4Addresses ?? [],
    ipv6Addresses: item.ipv6Addresses ?? [],
    loopback: item.loopback,
  }
}

export function toViewAiModel(model, index = 0) {
  if (!model) return model
  return {
    id: model.id,
    name: model.modelName ?? '',
    type: model.modelArch ?? '',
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

export function toViewVideoRecording(record, index = 0) {
  return {
    id: `${record.cameraName}-${record.startTime}-${index}`,
    source_id: record.cameraId,
    source_name: record.cameraName,
    describe: record.cameraName,
    file_name: `${record.cameraName}_${record.startTime ?? ''}.mp4`,
    video_record_type: 1,
    file_size: record.fileSize ?? 0,
    time_len: record.timeLen ?? 0,
    analyse_status: record.synced ? 2 : 1,
    file_path: record.playbackUri ?? '',
    startTime: record.startTime,
    endTime: record.endTime,
    synced: record.synced,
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
  return {
    username: form.username?.trim(),
    role: roleKey,
    email: form.email?.trim() || '',
    status: form.status || 'active',
    passwordHash: form.password || form.passwordHash || '',
    regDate: form.regDate || new Date().toISOString().split('T')[0],
  }
}
