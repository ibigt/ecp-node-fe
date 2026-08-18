export const VIDEO_ACCESS_PROTOCOLS = [
  { value: "rtsp", label: "RTSP", streamProtocol: "RTSP" },
  { value: "onvif", label: "ONVIF", streamProtocol: "RTSP" },
  { value: "gb28181", label: "GB28181", streamProtocol: "RTP" },
  { value: "hikvision_sdk", label: "海康 SDK", streamProtocol: "SDK" },
  { value: "dahua_sdk", label: "大华 SDK", streamProtocol: "SDK" },
  { value: "dji_sdk", label: "大疆 SDK", streamProtocol: "SDK" }
];

export const VIDEO_STATUS_LABELS = {
  online: "在线",
  offline: "离线",
  pending: "待验证"
};

const legacyProtocolMap = {
  onvif: "onvif",
  ONVIF: "onvif",
  Onvif: "onvif",
  rtsp: "rtsp",
  RTSP: "rtsp",
  gb28181: "gb28181",
  GB28181: "gb28181",
  "海康 SDK": "hikvision_sdk",
  hikvision_sdk: "hikvision_sdk",
  "大华 SDK": "dahua_sdk",
  dahua_sdk: "dahua_sdk",
  "大疆 SDK": "dji_sdk",
  dji_sdk: "dji_sdk"
};

export const normalizeAccessProtocol = (value) => {
  if (legacyProtocolMap[value]) return legacyProtocolMap[value];
  return VIDEO_ACCESS_PROTOCOLS.some(protocol => protocol.value === value) ? value : "rtsp";
};

export const getAccessProtocolLabel = (value) => {
  const normalized = normalizeAccessProtocol(value);
  return VIDEO_ACCESS_PROTOCOLS.find(protocol => protocol.value === normalized)?.label || "RTSP";
};

export const getStreamProtocolLabel = (terminal) => {
  const accessProtocol = normalizeAccessProtocol(terminal?.accessProtocol || terminal?.protocol);
  if (accessProtocol === "onvif") return "ONVIF / RTSP";
  if (accessProtocol === "gb28181") return "GB28181 / RTP";
  if (accessProtocol === "hikvision_sdk") return "海康 SDK";
  if (accessProtocol === "dahua_sdk") return "大华 SDK";
  if (accessProtocol === "dji_sdk") return "大疆 SDK";
  return terminal?.streamProtocol || "RTSP";
};

export const normalizeVideoStatus = (value) => {
  if (value === "online" || value === "active" || value === 1) return "online";
  if (value === "offline" || value === "inactive" || value === 0 || value === 2) return "offline";
  return "pending";
};

export const getVideoStatusLabel = (value) => VIDEO_STATUS_LABELS[normalizeVideoStatus(value)] || "待验证";

export const getCameraDevice = (camera, iotDevices = []) => {
  if (!camera) return null;
  return iotDevices.find(device => (
    device.cameraId === camera.id
    || device.id === camera.cameraDeviceId
    || device.id === `dev-${camera.id}`
  )) || null;
};

export const getCameraChannel = (camera, iotDevices = []) => {
  const device = getCameraDevice(camera, iotDevices);
  if (!device) return null;
  return device.metrics?.find(channel => channel.cameraId === camera.id) || device.metrics?.[0] || null;
};

export const getCameraEndpoint = (camera, device, channel) => (
  camera?.endpoint
  || device?.channel_config?.address
  || channel?.protocol_config?.ip
  || device?.protocol_config?.ip
  || "未配置"
);

export const getCameraPort = (camera, device, channel) => (
  camera?.port
  || device?.channel_config?.port
  || channel?.protocol_config?.port
  || device?.protocol_config?.port
  || "--"
);

export const getCameraChannelName = (camera, device, channel) => (
  channel?.describe
  || camera?.channelName
  || camera?.accessConfig?.channelName
  || device?.name
  || "默认视频通道"
);

export const getCameraPlayUrl = (camera, channel) => (
  channel?.protocol_config?.play_url
  || camera?.previewUrl
  || "/factory_surveillance.png"
);

export const getRunningAlgorithmIds = (cameraId, bindings = []) => Array.from(new Set(
  bindings
    .filter(binding => binding.enabled && binding.cameraIds?.includes(cameraId))
    .flatMap(binding => binding.algorithmIds || [])
));

export const parseRtspEndpoint = (rtspUrl = "") => {
  try {
    const parsed = new URL(rtspUrl);
    return {
      endpoint: parsed.hostname || "",
      port: parsed.port ? Number(parsed.port) : 554
    };
  } catch {
    return { endpoint: "", port: 554 };
  }
};

export const createVideoDeviceMirror = ({
  camera,
  channelId,
  channelName,
  playUrl,
  accessProtocol,
  endpoint,
  port,
  accessConfig = {}
}) => {
  const protocol = normalizeAccessProtocol(accessProtocol);
  const protocolLabel = getAccessProtocolLabel(protocol);
  return {
    id: camera.cameraDeviceId || `dev-${camera.id}`,
    cameraId: camera.id,
    name: camera.name,
    protocol: protocolLabel,
    driver_protocol: 1,
    address: endpoint ? `${endpoint}:${port}` : "待配置",
    status: camera.status === "active" ? 1 : "pending",
    camera_access_protocol: protocol,
    channel_config: {
      address: endpoint,
      port,
      access_protocol: protocol
    },
    protocol_config: {
      ip: endpoint,
      port,
      stream_protocol: camera.streamProtocol || "RTSP",
      manufacturer: accessConfig.manufacturer || protocolLabel,
      status: camera.status === "active" ? "ON" : "PENDING"
    },
    metrics: [{
      id: channelId || `${camera.id}-channel-01`,
      cameraId: camera.id,
      identifier: channelId || `${camera.id}-channel-01`,
      describe: channelName || `${camera.name}主码流`,
      protocol_config: {
        ip: endpoint,
        port,
        play_url: playUrl || "/factory_surveillance.png",
        stream_protocol: camera.streamProtocol || "RTSP"
      }
    }]
  };
};
