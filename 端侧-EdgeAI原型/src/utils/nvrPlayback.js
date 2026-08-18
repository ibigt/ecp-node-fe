import { getCameraDevice } from "./videoTerminal";

export const NVR_VENDOR_META = {
  hikvision: { label: "海康 NVR", color: "hikvision" },
  dahua: { label: "大华 NVR", color: "dahua" }
};

export const NVR_RECORD_TYPE_LABELS = {
  all: "全部录像",
  continuous: "全天录像",
  alarm: "告警录像",
  manual: "手动录像"
};

const normalizeNvrVendor = value => {
  if (value === "hikvision" || value === "海康" || value === "海康威视") return "hikvision";
  if (value === "dahua" || value === "大华") return "dahua";
  return "";
};

const normalizeText = (value, fallback = "") => (
  ["string", "number", "boolean"].includes(typeof value) ? String(value) : fallback
);

const getChannelList = (camera, iotDevices) => {
  const device = getCameraDevice(camera, iotDevices);
  const metrics = Array.isArray(device?.metrics) ? device.metrics : [];
  if (metrics.length > 0) {
    return metrics.map((metric, index) => ({
      id: normalizeText(metric?.id || metric?.identifier, `${camera.id}-channel-${index + 1}`),
      name: normalizeText(
        metric?.describe || metric?.name,
        camera.channelName || `${camera.name}主码流`
      ),
      number: normalizeText(
        metric?.protocol_config?.channel_no || metric?.channelNo || metric?.identifier,
        `${index + 1}`
      ),
      streamProtocol: normalizeText(
        metric?.protocol_config?.stream_protocol,
        camera.streamProtocol || "SDK"
      )
    }));
  }

  return [{
    id: `${camera.id}-channel-01`,
    name: camera.channelName || `${camera.name}主码流`,
    number: "1",
    streamProtocol: camera.streamProtocol || "SDK"
  }];
};

export const createNvrRecordingSource = ({
  accessProtocol,
  cameraId,
  cameraName,
  endpoint,
  port
}) => {
  const vendor = accessProtocol === "hikvision_sdk"
    ? "hikvision"
    : accessProtocol === "dahua_sdk"
      ? "dahua"
      : "";

  if (!vendor) return null;

  const vendorMeta = NVR_VENDOR_META[vendor];
  return {
    type: "nvr",
    vendor,
    nvrId: `nvr-${vendor}-${cameraId}`,
    name: `${vendorMeta.label} · ${cameraName}`,
    endpoint: normalizeText(endpoint, ""),
    port: Number(port) || 0,
    protocol: "SDK"
  };
};

export const normalizeNvrSource = (camera, iotDevices = []) => {
  const source = camera?.recordingSource;
  const vendor = normalizeNvrVendor(source?.vendor);
  if (source?.type !== "nvr" || !vendor || !camera?.id) return null;

  const vendorMeta = NVR_VENDOR_META[vendor];
  const channels = getChannelList(camera, iotDevices);
  return {
    id: normalizeText(source.nvrId, `nvr-${vendor}-${camera.id}`),
    nvrId: normalizeText(source.nvrId, `nvr-${vendor}-${camera.id}`),
    cameraId: camera.id,
    name: normalizeText(source.name, `${vendorMeta.label} · ${camera.name}`),
    vendor,
    vendorLabel: vendorMeta.label,
    endpoint: normalizeText(source.endpoint || camera.endpoint, "未配置"),
    port: Number(source.port || camera.port) || 0,
    protocol: normalizeText(source.protocol, "SDK"),
    status: camera.status || "pending",
    channels
  };
};

export const getNvrSources = (cameraStreams = [], iotDevices = []) => {
  const sourceMap = new Map();

  cameraStreams.forEach(camera => {
    const source = normalizeNvrSource(camera, iotDevices);
    if (!source) return;

    const existing = sourceMap.get(source.nvrId);
    if (!existing) {
      sourceMap.set(source.nvrId, source);
      return;
    }

    const channels = [...existing.channels];
    source.channels.forEach(channel => {
      if (!channels.some(item => item.id === channel.id)) channels.push(channel);
    });
    sourceMap.set(source.nvrId, { ...existing, channels });
  });

  return Array.from(sourceMap.values());
};

export const normalizeNvrTime = value => {
  if (!value) return "";
  const normalized = String(value).replace("T", " ");
  return normalized.length === 16 ? `${normalized}:00` : normalized;
};

const getRecordTime = (record, key) => normalizeNvrTime(record?.[key]);

export const filterNvrRecordings = (recordings = [], sources = [], filters = {}) => {
  const startTime = normalizeNvrTime(filters.startTime);
  const endTime = normalizeNvrTime(filters.endTime);
  if (startTime && endTime && startTime > endTime) return [];

  return recordings.flatMap(record => {
    const source = sources.find(item => item.nvrId === record?.nvrId);
    if (!source) return [];
    const channel = source.channels.find(item => item.id === record?.channelId);
    if (!channel) return [];

    const recordStart = getRecordTime(record, "startTime");
    const recordEnd = getRecordTime(record, "endTime") || recordStart;
    const sourceMatches = !filters.nvrId || filters.nvrId === "all" || source.nvrId === filters.nvrId;
    const channelMatches = !filters.channelId || filters.channelId === "all" || channel.id === filters.channelId;
    const typeMatches = !filters.recordType || filters.recordType === "all" || record.recordType === filters.recordType;
    const timeMatches = (!startTime || recordEnd >= startTime) && (!endTime || recordStart <= endTime);

    if (!sourceMatches || !channelMatches || !typeMatches || !timeMatches) return [];

    return [{
      ...record,
      nvrId: source.nvrId,
      nvrName: source.name,
      vendor: source.vendor,
      vendorLabel: source.vendorLabel,
      channelName: channel.name,
      channelNumber: channel.number,
      streamProtocol: source.protocol || channel.streamProtocol,
      startTime: recordStart || "--",
      endTime: recordEnd || "--"
    }];
  });
};

export const getNvrRecordTypeLabel = recordType => (
  NVR_RECORD_TYPE_LABELS[recordType] || "未知类型"
);
