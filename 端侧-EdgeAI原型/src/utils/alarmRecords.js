import { initialHistoricalAiRecords } from "../mock/mockData";

export const DEFAULT_ALARM_FILTERS = {
  selectedSource: "",
  dateStart: "",
  dateEnd: "",
  confidenceThreshold: "",
  confirmedStatus: "all"
};

export const MOCK_IMAGES = {
  factory_entrance: "https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=900&q=80",
  refinery_tank: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=900&q=80",
  warehouse_loading: "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=900&q=80"
};

export const FIXED_BOXES = [
  { x: 18, y: 20, w: 25, h: 30 },
  { x: 53, y: 27, w: 22, h: 34 },
  { x: 31, y: 51, w: 29, h: 25 },
  { x: 66, y: 15, w: 19, h: 26 }
];

export const WEEKDAY_LABELS = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

const pad = value => String(value).padStart(2, "0");

export const toLocalDateTime = (date = new Date()) => (
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
);

export const normalizeAlarmTime = value => {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  if (/^\d{1,2}:\d{2}(?::\d{2})?$/.test(raw)) {
    const [hours, minutes, seconds = "00"] = raw.split(":");
    const now = new Date();
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }
  return raw.replace("T", " ");
};

export const formatAnalysisTime = value => {
  const raw = String(value ?? "").trim();
  if (!raw) return "--";

  const match = raw.match(/^(\d{4})[-/]?(\d{1,2})[-/]?(\d{1,2})(?:[ T](\d{1,2}):?(\d{2})(?::?(\d{2}))?)?/);
  if (!match) return raw;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4] || 0);
  const minute = Number(match[5] || 0);
  const second = Number(match[6] || 0);
  const date = new Date(year, month - 1, day, hour, minute, second);

  if (
    Number.isNaN(date.getTime())
    || date.getFullYear() !== year
    || date.getMonth() !== month - 1
    || date.getDate() !== day
  ) return raw;

  return `${year}年${pad(month)}月${pad(day)}日 ${pad(hour)}时${pad(minute)}分${pad(second)}秒 ${WEEKDAY_LABELS[date.getDay()]}`;
};

export const parseAiValue = record => {
  if (Array.isArray(record?.ai_value)) return record.ai_value;
  if (typeof record?.ai_value !== "string" || !record.ai_value.trim()) return [];

  try {
    const parsed = JSON.parse(record.ai_value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const normalizeConfidence = value => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return null;
  return numeric > 1 ? numeric / 100 : numeric;
};

export const formatConfidence = value => {
  const normalized = normalizeConfidence(value);
  return normalized === null ? "--" : `${Math.round(normalized * 100)}%`;
};

export const getRecordPreview = record => (
  record?.previewUrl || MOCK_IMAGES[record?.ai_file] || MOCK_IMAGES.factory_entrance
);

export const getRecordMediaType = record => record?.mediaType === "video" ? "video" : "image";

export const getEventNames = parsedValue => parsedValue
  .map(value => value?.ai_name)
  .filter(Boolean)
  .join("、");

export const inferAlgorithmId = record => {
  const text = [
    record?.algorithmId,
    record?.algorithm,
    record?.alertName,
    record?.cameraName,
    getEventNames(parseAiValue(record))
  ].filter(Boolean).join(" ");

  if (/安全帽|工作服|反光背心/.test(text)) return "helmet_vest";
  if (/明火|烟雾|火灾/.test(text)) return "fire_smoke";
  if (/摔倒|跌倒/.test(text)) return "fall_detection";
  if (/入侵|翻越|滞留/.test(text)) return "loitering";
  return record?.detections?.find(item => item?.algorithmId)?.algorithmId
    || record?.selectedAlgorithmIds?.[0]
    || "";
};

export const getAnalysisRows = record => {
  const manualDetections = Array.isArray(record?.detections) ? record.detections : [];
  if (manualDetections.length > 0) {
    return manualDetections.map((detection, index) => ({
      id: detection.id || `detection-${index}`,
      name: detection.label || detection.name || `识别目标 ${index + 1}`,
      confidence: normalizeConfidence(detection.confidence),
      severity: detection.severity || "warning",
      algorithmId: detection.algorithmId || record?.algorithmId || "",
      algorithmName: detection.algorithmName || "视觉解析算法"
    }));
  }

  return parseAiValue(record).flatMap((value, eventIndex) => {
    const classes = Array.isArray(value?.ai_class) ? value.ai_class : [];
    if (classes.length === 0) {
      return [{
        id: `event-${eventIndex}`,
        name: value?.ai_name || "识别目标",
        confidence: null,
        severity: "warning",
        algorithmId: record?.algorithmId || inferAlgorithmId(record),
        algorithmName: value?.ai_name || "视觉解析算法"
      }];
    }

    return classes.map((item, classIndex) => ({
      id: `event-${eventIndex}-class-${classIndex}`,
      name: item?.name || value?.ai_name || "识别目标",
      confidence: normalizeConfidence(item?.confidence),
      severity: item?.severity || "warning",
      algorithmId: item?.algorithmId || record?.algorithmId || inferAlgorithmId(record),
      algorithmName: value?.ai_name || "视觉解析算法"
    }));
  });
};

export const getDetectionColor = severity => {
  if (severity === "fatal" || severity === "critical") return "#ef4444";
  if (severity === "warning") return "#f59e0b";
  if (severity === "info") return "#38bdf8";
  return "#22c55e";
};

const getNumericCoordinate = (value, fallback) => {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : fallback;
};

export const getRecordDetections = (record, rows) => {
  const directDetections = Array.isArray(record?.detections) ? record.detections : [];
  const historicalDetections = Array.isArray(record?.detectionBoxes)
    ? record.detectionBoxes
    : record?.yoloBox
      ? [record.yoloBox]
      : [];
  const sourceDetections = directDetections.length > 0 ? directDetections : historicalDetections;
  const itemCount = Math.max(rows.length, sourceDetections.length);

  return Array.from({ length: itemCount }, (_, index) => {
    const source = sourceDetections[index] || {};
    const fallback = FIXED_BOXES[index % FIXED_BOXES.length];
    const row = rows[index];
    return {
      id: source.id || `${record?.id || "record"}-box-${index}`,
      x: getNumericCoordinate(source.x, fallback.x),
      y: getNumericCoordinate(source.y, fallback.y),
      w: getNumericCoordinate(source.w, fallback.w),
      h: getNumericCoordinate(source.h, fallback.h),
      label: source.label || source.name || row?.name || "识别目标",
      confidence: normalizeConfidence(source.confidence ?? row?.confidence),
      severity: source.severity || row?.severity || "warning",
      algorithmId: source.algorithmId || row?.algorithmId || record?.algorithmId || "",
      startSeconds: source.startSeconds,
      endSeconds: source.endSeconds
    };
  });
};

const parseYoloBox = record => {
  if (!record?.yoloBox) return [];
  const text = String(record.yoloBox.text || "").trim();
  const match = text.match(/^(.*?)(?:\s*\((\d+(?:\.\d+)?)%\))?$/);
  return [{
    ...record.yoloBox,
    id: record.yoloBox.id || `${record.id || "alarm"}-detection`,
    label: record.yoloBox.label || match?.[1]?.trim() || "识别目标",
    confidence: record.yoloBox.confidence ?? (match?.[2] ? Number(match[2]) / 100 : null),
    severity: record.yoloBox.severity || record.level || "warning",
    algorithmId: record.yoloBox.algorithmId || record.algorithmId || record.algorithm || ""
  }];
};

export const normalizeAlarmRecord = (record, sourceType = "historical") => {
  if (!record || record.isAiVisual === false || record.sourceType === "system") return null;

  const isRealtime = sourceType === "realtime";
  const sourceId = record.source_id || record.cameraId || record.eventKey?.split("::")?.[0] || "";
  const algorithmId = record.algorithmId || record.algorithm || inferAlgorithmId(record);
  const detections = Array.isArray(record.detections) && record.detections.length > 0
    ? record.detections
    : parseYoloBox(record);

  return {
    ...record,
    id: record.id || `${sourceType}-${Date.now()}`,
    sourceType,
    source_id: sourceId,
    cameraName: record.cameraName || record.source_name || sourceId || "未知设备",
    time: normalizeAlarmTime(record.time),
    alertName: record.alertName || record.alert_name || getEventNames(parseAiValue(record)) || detections[0]?.label || "视觉识别告警",
    algorithmId,
    algorithm: record.algorithm || algorithmId,
    ai_file: record.ai_file || record.thumbnail || "factory_entrance",
    detections,
    mediaType: record.mediaType === "video" ? "video" : "image",
    previewUrl: record.previewUrl || "",
    eventStatus: record.eventStatus || (isRealtime ? "active" : "cleared"),
    confirmed: record.confirmed === true,
    processingNote: record.processingNote || "",
    confirmedAt: record.confirmedAt || null
  };
};

export const mergeAlarmRecords = ({ realtimeRecords = [], additionalRecords = [], historicalRecords = initialHistoricalAiRecords } = {}) => {
  const candidates = [
    ...realtimeRecords.map(record => normalizeAlarmRecord(record, "realtime")),
    ...additionalRecords.map(record => normalizeAlarmRecord(record, "manual")),
    ...historicalRecords.map(record => normalizeAlarmRecord(record, "historical"))
  ].filter(Boolean);
  const seen = new Set();
  return candidates.filter(record => {
    if (seen.has(record.id)) return false;
    seen.add(record.id);
    return true;
  });
};

export const getDeviceOptions = (records, cameraStreams = []) => {
  const options = new Map();
  records.forEach(record => {
    if (record.source_id && !options.has(record.source_id)) {
      options.set(record.source_id, record.cameraName || record.source_id);
    }
  });
  cameraStreams.forEach(stream => {
    if (stream?.id && !options.has(stream.id)) {
      options.set(stream.id, stream.name || stream.cameraName || stream.id);
    }
  });
  return [
    { id: "", name: "全部" },
    ...Array.from(options, ([id, name]) => ({ id, name })),
    ...(options.has("manual-import") ? [] : [{ id: "manual-import", name: "手动解析" }])
  ];
};

export const isConfirmed = record => record?.confirmed === true;

export const validateAlarmFilters = filters => {
  const confidenceText = String(filters?.confidenceThreshold ?? "").trim();
  if (confidenceText) {
    const confidence = Number(confidenceText);
    if (!Number.isFinite(confidence) || confidence < 0 || confidence > 100) {
      return "最低置信度必须是 0 至 100 之间的数字";
    }
  }

  if (filters?.dateStart && filters?.dateEnd) {
    const start = new Date(filters.dateStart).getTime();
    const end = new Date(filters.dateEnd).getTime();
    if (Number.isFinite(start) && Number.isFinite(end) && start > end) {
      return "报警时段的起始时间不能晚于终止时间";
    }
  }
  return "";
};

export const filterAlarmRecords = (records, filters) => {
  const thresholdText = String(filters?.confidenceThreshold || "").trim();
  const threshold = thresholdText ? Number(thresholdText) / 100 : null;
  const start = filters?.dateStart ? new Date(filters.dateStart).getTime() : null;
  const end = filters?.dateEnd ? new Date(filters.dateEnd).getTime() : null;

  return records.filter(record => {
    if (filters?.selectedSource && record.source_id !== filters.selectedSource) return false;

    const recordTime = new Date(record.time).getTime();
    if (Number.isFinite(start) && (!Number.isFinite(recordTime) || recordTime < start)) return false;
    if (Number.isFinite(end) && (!Number.isFinite(recordTime) || recordTime > end)) return false;

    if (threshold !== null) {
      const matchesConfidence = getAnalysisRows(record)
        .some(row => row.confidence !== null && row.confidence >= threshold);
      if (!matchesConfidence) return false;
    }

    if (filters?.confirmedStatus === "confirmed" && !isConfirmed(record)) return false;
    if (filters?.confirmedStatus === "unconfirmed" && isConfirmed(record)) return false;
    return true;
  });
};

export const getAlgorithmMeta = (record, algorithmCatalog = [], algorithmBindings = []) => {
  const algorithmId = record?.algorithmId || record?.algorithm || getAnalysisRows(record)[0]?.algorithmId;
  const algorithm = algorithmCatalog.find(item => item.id === algorithmId);
  const binding = algorithmBindings.find(item => (
    item.enabled
    && item.cameraIds?.includes(record?.source_id)
    && item.algorithmIds?.includes(algorithmId)
  ));

  return {
    id: algorithmId || "",
    name: algorithm?.name || (algorithmId ? algorithmId : "视觉解析算法"),
    type: algorithm?.type || (algorithmId ? "未标注" : "未标注"),
    threshold: binding?.timing?.confidence ?? null
  };
};

export const getHighestConfidence = record => {
  const values = getAnalysisRows(record)
    .map(row => row.confidence)
    .filter(value => value !== null);
  return values.length > 0 ? Math.max(...values) : null;
};
