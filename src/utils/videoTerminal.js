export const VIDEO_ACCESS_PROTOCOLS = [
  { value: 'rtsp', label: 'RTSP', streamProtocol: 'RTSP' },
  { value: 'onvif', label: 'ONVIF', streamProtocol: 'RTSP' },
  { value: 'gb28181', label: 'GB28181', streamProtocol: 'RTP' },
  { value: 'hikvision_sdk', label: '海康 SDK', streamProtocol: 'SDK' },
  { value: 'dahua_sdk', label: '大华 SDK', streamProtocol: 'SDK' },
  { value: 'dji_sdk', label: '大疆 SDK', streamProtocol: 'SDK' },
]

export const CAMERA_BRAND_OPTIONS = [
  { value: 'HIKVISION', label: '海康威视 (HIKVISION)', protocol: 'hikvision_sdk' },
  { value: 'DAHUA', label: '大华 (DAHUA)', protocol: 'dahua_sdk' },
  { value: 'GENERIC', label: '通用 RTSP (GENERIC)', protocol: 'rtsp' },
]

export const CAMERA_BRAND_LABELS = {
  HIKVISION: '海康威视',
  DAHUA: '大华',
  GENERIC: '通用 RTSP',
}

export const VIDEO_STATUS_LABELS = {
  online: '在线',
  offline: '离线',
  pending: '待验证',
}

const legacyProtocolMap = {
  onvif: 'onvif',
  ONVIF: 'onvif',
  Onvif: 'onvif',
  rtsp: 'rtsp',
  RTSP: 'rtsp',
  gb28181: 'gb28181',
  GB28181: 'gb28181',
  '海康 SDK': 'hikvision_sdk',
  hikvision_sdk: 'hikvision_sdk',
  '大华 SDK': 'dahua_sdk',
  dahua_sdk: 'dahua_sdk',
  '大疆 SDK': 'dji_sdk',
  dji_sdk: 'dji_sdk',
}

export const normalizeAccessProtocol = (value) => {
  if (legacyProtocolMap[value]) return legacyProtocolMap[value]
  return VIDEO_ACCESS_PROTOCOLS.some((protocol) => protocol.value === value) ? value : 'rtsp'
}

export const getAccessProtocolLabel = (value) => {
  const normalized = normalizeAccessProtocol(value)
  return VIDEO_ACCESS_PROTOCOLS.find((protocol) => protocol.value === normalized)?.label || 'RTSP'
}

export const getStreamProtocolLabel = (terminal) => {
  const accessProtocol = normalizeAccessProtocol(terminal?.accessProtocol || terminal?.protocol)
  if (accessProtocol === 'onvif') return 'ONVIF / RTSP'
  if (accessProtocol === 'gb28181') return 'GB28181 / RTP'
  if (accessProtocol === 'hikvision_sdk') return '海康 SDK'
  if (accessProtocol === 'dahua_sdk') return '大华 SDK'
  if (accessProtocol === 'dji_sdk') return '大疆 SDK'
  return terminal?.streamProtocol || 'RTSP'
}

export const normalizeVideoStatus = (value) => {
  if (value === 'online' || value === 'active' || value === 1) return 'online'
  if (value === 'offline' || value === 'inactive' || value === 0 || value === 2) return 'offline'
  return 'pending'
}

export const getVideoStatusLabel = (value) => VIDEO_STATUS_LABELS[normalizeVideoStatus(value)] || '待验证'

export const getCameraDevice = (camera, iotDevices = []) => {
  if (!camera) return null
  return (
    iotDevices.find(
      (device) =>
        device.cameraId === camera.id ||
        device.id === camera.cameraDeviceId ||
        device.id === `dev-${camera.id}`,
    ) || null
  )
}

export const getCameraChannel = (camera, iotDevices = []) => {
  const device = getCameraDevice(camera, iotDevices)
  if (!device) return null
  return device.metrics?.find((channel) => channel.cameraId === camera.id) || device.metrics?.[0] || null
}

export const getCameraEndpoint = (camera, device, channel) =>
  camera?.endpoint ||
  device?.channel_config?.address ||
  channel?.protocol_config?.ip ||
  device?.protocol_config?.ip ||
  '未配置'

export const getCameraPort = (camera, device, channel) =>
  camera?.port ||
  device?.channel_config?.port ||
  channel?.protocol_config?.port ||
  device?.protocol_config?.port ||
  '--'

export const getCameraChannelName = (camera, device, channel) =>
  channel?.describe ||
  camera?.channelName ||
  camera?.accessConfig?.channelName ||
  device?.name ||
  '默认视频通道'

export const getRunningAlgorithmIds = (cameraId, bindings = []) =>
  Array.from(
    new Set(
      bindings
        .filter((binding) => binding.enabled && binding.cameraIds?.includes(cameraId))
        .flatMap((binding) => binding.algorithmIds || []),
    ),
  )

export const parseRtspEndpoint = (rtspUrl = '') => {
  try {
    const parsed = new URL(rtspUrl)
    return {
      endpoint: parsed.hostname || '',
      port: parsed.port ? Number(parsed.port) : 554,
    }
  } catch {
    return { endpoint: '', port: 554 }
  }
}

export const isValidIpv4 = (value = '') => {
  const ip = value.trim()
  if (!ip) return false
  const parts = ip.split('.')
  if (parts.length !== 4) return false
  return parts.every((part) => {
    if (!/^\d+$/.test(part)) return false
    const num = Number(part)
    return num >= 0 && num <= 255
  })
}

export const createProtocolDefaults = (protocol) => {
  switch (protocol) {
    case 'onvif':
      return { endpoint: '', port: 80, username: '', password: '', channelName: '' }
    case 'gb28181':
      return { deviceId: '', channelId: '', sipServer: '', sipPort: 5060, password: '', transport: 'UDP' }
    case 'hikvision_sdk':
      return { endpoint: '', sdkPort: 8000, username: '', password: '', channelNo: '', streamMode: '主码流' }
    case 'dahua_sdk':
      return { endpoint: '', sdkPort: 37777, username: '', password: '', channelNo: '', streamMode: '主码流' }
    case 'dji_sdk':
      return { deviceSerial: '', sdkServer: '', channelNo: '', token: '' }
    case 'rtsp':
    default:
      return { ip: '', port: 554, username: '', password: '' }
  }
}

export const getProtocolStream = (protocol) =>
  VIDEO_ACCESS_PROTOCOLS.find((item) => item.value === protocol)?.streamProtocol || 'RTSP'

export const getProtocolPlaceholder = (protocol) => {
  if (protocol === 'rtsp') return '192.168.1.60'
  if (protocol === 'dji_sdk') return 'https://edge-gateway.local:9443'
  return '192.168.1.60 或设备域名'
}

export const toApiCameraUpdatePayload = (form, id) => {
  const created = toApiCameraCreatePayload(form)
  return {
    id,
    ...created,
    // 完整编辑：密码为空表示不修改（后端仅在非空时覆盖）
    password: form.config?.password || '',
  }
}

export const toApiCameraTestPayload = (form) => {
  const created = toApiCameraCreatePayload(form)
  return {
    cameraBrand: created.cameraBrand || 'GENERIC',
    ip: created.ip || '',
    port: Number(created.port || 554),
    username: created.username || '',
    password: created.password || '',
    streamType: created.streamType || 'main',
  }
}

export const toApiCameraCreatePayload = (form) => {
  const name = form.name.trim()
  const config = form.config || {}
  const streamType = config.streamMode === '子码流' ? 'sub' : 'main'
  const accessProtocol = normalizeAccessProtocol(form.accessProtocol)
  const remark = form.remark?.trim() || ''
  const towerDeviceCode = form.towerDeviceCode?.trim() || ''
  const towerChannelCode = form.towerChannelCode?.trim() || ''

  switch (form.accessProtocol) {
    case 'onvif':
      return {
        name,
        accessProtocol,
        cameraBrand: 'GENERIC',
        ip: config.endpoint?.trim() || '',
        port: Number(config.port || 80),
        username: config.username || '',
        password: config.password || '',
        streamType: 'main',
        streamUrl: config.endpoint?.trim() || '',
        rtspUrl: '',
        resolution: '1920x1080',
        remark,
        towerDeviceCode,
        towerChannelCode,
      }
    case 'gb28181':
      return {
        name,
        accessProtocol,
        cameraBrand: 'GENERIC',
        ip: config.sipServer?.trim() || '',
        port: Number(config.sipPort || 5060),
        username: config.deviceId || '',
        password: config.password || '',
        streamType: 'main',
        streamUrl: `gb28181://${config.deviceId}/${config.channelId}`,
        rtspUrl: `gb28181://${config.deviceId}/${config.channelId}`,
        resolution: '1920x1080',
        remark,
        towerDeviceCode,
        towerChannelCode,
      }
    case 'hikvision_sdk':
      return {
        name,
        accessProtocol,
        cameraBrand: 'HIKVISION',
        ip: config.endpoint?.trim() || '',
        port: Number(config.sdkPort || 554),
        username: config.username || '',
        password: config.password || '',
        streamType,
        streamUrl: config.endpoint?.trim() || '',
        rtspUrl: '',
        resolution: '1920x1080',
        remark,
        towerDeviceCode,
        towerChannelCode,
      }
    case 'dahua_sdk':
      return {
        name,
        accessProtocol,
        cameraBrand: 'DAHUA',
        ip: config.endpoint?.trim() || '',
        port: Number(config.sdkPort || 554),
        username: config.username || '',
        password: config.password || '',
        streamType,
        streamUrl: config.endpoint?.trim() || '',
        rtspUrl: '',
        resolution: '1920x1080',
        remark,
        towerDeviceCode,
        towerChannelCode,
      }
    case 'dji_sdk':
      return {
        name,
        accessProtocol,
        cameraBrand: 'GENERIC',
        ip: '',
        port: 554,
        username: config.deviceSerial || '',
        password: config.token || '',
        streamType: 'main',
        streamUrl: config.sdkServer?.trim() || `dji://${config.deviceSerial}/${config.channelNo}`,
        rtspUrl: `dji://${config.deviceSerial}/${config.channelNo}`,
        resolution: '1920x1080',
        remark,
        towerDeviceCode,
        towerChannelCode,
      }
    case 'rtsp':
    default: {
      const ip = config.ip?.trim() || ''
      const port = Number(config.port || 554)
      return {
        name,
        accessProtocol,
        cameraBrand: 'GENERIC',
        ip,
        port,
        username: config.username || '',
        password: config.password || '',
        streamType: 'main',
        streamUrl: '',
        rtspUrl: '',
        resolution: '1920x1080',
        remark,
        towerDeviceCode,
        towerChannelCode,
      }
    }
  }
}

export const createVideoDeviceMirror = ({
  camera,
  channelId,
  channelName,
  playUrl,
  accessProtocol,
  endpoint,
  port,
  accessConfig = {},
}) => {
  const protocol = normalizeAccessProtocol(accessProtocol)
  const protocolLabel = getAccessProtocolLabel(protocol)
  return {
    id: camera.cameraDeviceId || `dev-${camera.id}`,
    cameraId: camera.id,
    name: camera.name,
    protocol: protocolLabel,
    driver_protocol: 1,
    address: endpoint ? `${endpoint}:${port}` : '待配置',
    status: camera.status === 'active' ? 1 : 'pending',
    camera_access_protocol: protocol,
    channel_config: {
      address: endpoint,
      port,
      access_protocol: protocol,
    },
    protocol_config: {
      ip: endpoint,
      port,
      stream_protocol: camera.streamProtocol || 'RTSP',
      manufacturer: accessConfig.manufacturer || protocolLabel,
      status: camera.status === 'active' ? 'ON' : 'PENDING',
    },
    metrics: [
      {
        id: channelId || `${camera.id}-channel-01`,
        cameraId: camera.id,
        identifier: channelId || `${camera.id}-channel-01`,
        describe: channelName || `${camera.name}主码流`,
        protocol_config: {
          ip: endpoint,
          port,
          play_url: playUrl || '',
          stream_protocol: camera.streamProtocol || 'RTSP',
        },
      },
    ],
  }
}

export const getCameraBrandLabel = (brand) => CAMERA_BRAND_LABELS[brand] || brand || '未配置'
