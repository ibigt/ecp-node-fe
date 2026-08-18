import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Clock, Eye, LayoutGrid, List, Trash2 } from "lucide-react";
import AlarmFilterBar from "../components/AlarmFilterBar";
import AlarmDetailModal from "../components/AlarmDetailModal";
import {
  DEFAULT_ALARM_FILTERS,
  filterAlarmRecords,
  formatAnalysisTime,
  formatConfidence,
  getAlgorithmMeta,
  getAnalysisRows,
  getDeviceOptions,
  getDetectionColor,
  getHighestConfidence,
  getRecordDetections,
  getRecordMediaType,
  getRecordPreview,
  isConfirmed,
  mergeAlarmRecords,
  validateAlarmFilters
} from "../utils/alarmRecords";

export default function Alarms({
  focusRecordId,
  onFocusHandled,
  realtimeRecords = [],
  additionalRecords = [],
  recordUpdates = {},
  onRecordUpdate,
  cameraStreams = [],
  algorithmCatalog = [],
  algorithmBindings = []
}) {
  const [localRecordUpdates, setLocalRecordUpdates] = useState({});
  const [filters, setFilters] = useState({ ...DEFAULT_ALARM_FILTERS });
  const [appliedFilters, setAppliedFilters] = useState({ ...DEFAULT_ALARM_FILTERS });
  const [filterError, setFilterError] = useState("");
  const [selectedRecordId, setSelectedRecordId] = useState(null);
  const [viewMode, setViewMode] = useState("card");
  const [deletedRecordIds, setDeletedRecordIds] = useState([]);

  const effectiveRecordUpdates = useMemo(
    () => ({ ...localRecordUpdates, ...recordUpdates }),
    [localRecordUpdates, recordUpdates]
  );

  const allRecords = useMemo(() => {
    const mergedRecords = mergeAlarmRecords({ realtimeRecords, additionalRecords });
    return mergedRecords.map(record => {
      const update = effectiveRecordUpdates[record.id] || {};
      return {
        ...record,
        ...update,
        confirmed: typeof update.confirmed === "boolean" ? update.confirmed : record.confirmed,
        processingNote: typeof update.processingNote === "string"
          ? update.processingNote
          : record.processingNote,
        confirmedAt: update.confirmedAt ?? record.confirmedAt ?? null
      };
    });
  }, [additionalRecords, effectiveRecordUpdates, realtimeRecords]);

  const visibleRecords = useMemo(
    () => allRecords.filter(record => !deletedRecordIds.includes(record.id)),
    [allRecords, deletedRecordIds]
  );

  const recordsList = useMemo(
    () => filterAlarmRecords(visibleRecords, appliedFilters),
    [appliedFilters, visibleRecords]
  );

  const selectedForm = useMemo(
    () => allRecords.find(record => record.id === selectedRecordId) || null,
    [allRecords, selectedRecordId]
  );

  const deviceList = useMemo(
    () => getDeviceOptions(allRecords, cameraStreams),
    [allRecords, cameraStreams]
  );

  useEffect(() => {
    if (!focusRecordId) return undefined;

    const focusTimer = setTimeout(() => {
      const focusedRecord = allRecords.find(record => record.id === focusRecordId);
      if (focusedRecord) setSelectedRecordId(focusedRecord.id);
      onFocusHandled?.();
    }, 0);

    return () => clearTimeout(focusTimer);
  }, [allRecords, focusRecordId, onFocusHandled]);

  const handleQuery = event => {
    event.preventDefault();
    const error = validateAlarmFilters(filters);
    if (error) {
      setFilterError(error);
      return;
    }
    setFilterError("");
    setAppliedFilters({ ...filters });
  };

  const handleReset = () => {
    setFilters({ ...DEFAULT_ALARM_FILTERS });
    setAppliedFilters({ ...DEFAULT_ALARM_FILTERS });
    setFilterError("");
  };

  const handleRecordUpdate = (recordId, update) => {
    setLocalRecordUpdates(previous => ({
      ...previous,
      [recordId]: {
        ...previous[recordId],
        ...update
      }
    }));
    onRecordUpdate?.(recordId, update);
  };

  const handleDeleteRecord = record => {
    const eventName = record.alertName || "这条视频告警";
    if (!window.confirm(`确定删除“${eventName}”吗？删除后仅从当前视频告警列表移除。`)) return;
    setDeletedRecordIds(previous => (
      previous.includes(record.id) ? previous : [...previous, record.id]
    ));
    if (selectedRecordId === record.id) setSelectedRecordId(null);
  };

  const renderDetectionOverlay = (record, limit = null) => {
    const rows = getAnalysisRows(record);
    const detections = getRecordDetections(record, rows);
    const visibleDetections = limit ? detections.slice(0, limit) : detections;
    return (
      <div className="alarm-detection-layer alarm-card-detection-layer">
        {visibleDetections.map((detection, index) => {
          const color = getDetectionColor(detection.severity);
          return (
            <div
              className="alarm-detection-box"
              key={detection.id || index}
              style={{
                left: `${detection.x}%`,
                top: `${detection.y}%`,
                width: `${detection.w}%`,
                height: `${detection.h}%`,
                borderColor: color,
                boxShadow: `0 0 10px ${color}99`
              }}
            >
              <span style={{ backgroundColor: color }}>
                {detection.label} · {formatConfidence(detection.confidence)}
              </span>
            </div>
          );
        })}
      </div>
    );
  };

  const renderCardMedia = record => {
    const mediaType = getRecordMediaType(record);
    return (
      <div className="alarm-card-media">
        {mediaType === "video" && record.previewUrl ? (
          <video src={getRecordPreview(record)} muted preload="metadata" />
        ) : (
          <img src={getRecordPreview(record)} alt="告警抓拍" referrerPolicy="no-referrer" />
        )}
        {renderDetectionOverlay(record, 2)}
      </div>
    );
  };

  return (
    <div className="alarm-page">
      <AlarmFilterBar
        filters={filters}
        setFilters={setFilters}
        deviceList={deviceList}
        onSubmit={handleQuery}
        onReset={handleReset}
        error={filterError}
        idPrefix="video-alarm"
      />

      <div className="alarm-list-summary">
        <div className="alarm-list-summary-copy">
          <span>视频告警</span>
          <small>当前结果 {recordsList.length} 条</small>
        </div>
        <div className="alarm-view-toggle" role="group" aria-label="视频告警展示模式">
          <button
            type="button"
            className={viewMode === "card" ? "active" : ""}
            aria-pressed={viewMode === "card"}
            onClick={() => setViewMode("card")}
          >
            <LayoutGrid size={13} />卡片模式
          </button>
          <button
            type="button"
            className={viewMode === "list" ? "active" : ""}
            aria-pressed={viewMode === "list"}
            onClick={() => setViewMode("list")}
          >
            <List size={13} />列表模式
          </button>
        </div>
      </div>

      {recordsList.length > 0 ? (
        viewMode === "card" ? (
          <div className="alarm-record-grid">
            {recordsList.map(item => {
              const aiName = item.alertName || getAnalysisRows(item)[0]?.name || "视觉识别告警";
              const mediaType = getRecordMediaType(item);
              return (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => setSelectedRecordId(item.id)}
                  className="tech-card hover-glow alarm-record-card"
                >
                  <span className="alarm-record-header">
                    <span className="alarm-record-title" title={aiName}>{aiName}</span>
                    <span className="alarm-card-header-meta">
                      <span className={`alarm-confirmed-tag ${isConfirmed(item) ? "confirmed" : "unconfirmed"}`}>
                        {isConfirmed(item) ? <CheckCircle2 size={11} /> : <AlertTriangle size={11} />}
                        {isConfirmed(item) ? "已核销" : "未核销"}
                      </span>
                      <span className="alarm-record-time"><Clock size={11} />{item.time?.split(" ")[1] || item.time}</span>
                    </span>
                  </span>
                  {renderCardMedia(item)}
                  <span className="alarm-record-footer">
                    <span>{item.cameraName || "未知设备"}</span>
                    <span>{mediaType === "video" ? "视频" : "抓拍图片"}</span>
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="tech-card alarm-list-table-card">
            <div className="alarm-list-table-wrap">
              <table className="tech-table alarm-list-table">
                <thead>
                  <tr>
                    <th>序号</th>
                    <th>告警时间</th>
                    <th>监控设备</th>
                    <th>分析内容</th>
                    <th>识别目标</th>
                    <th>最高置信度</th>
                    <th>算法</th>
                    <th>核销状态</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {recordsList.map((record, index) => {
                    const rows = getAnalysisRows(record);
                    const algorithmMeta = getAlgorithmMeta(record, algorithmCatalog, algorithmBindings);
                    const confirmed = isConfirmed(record);
                    return (
                      <tr key={record.id}>
                        <td className="alarm-list-index">{String(index + 1).padStart(2, "0")}</td>
                        <td><span className="alarm-list-time"><Clock size={12} />{formatAnalysisTime(record.time)}</span></td>
                        <td className="alarm-list-device" title={record.cameraName}>{record.cameraName || "未知设备"}</td>
                        <td className="alarm-list-name" title={record.alertName}>{record.alertName || rows[0]?.name || "视觉识别告警"}</td>
                        <td>{rows.length} 项</td>
                        <td className="alarm-list-confidence">{formatConfidence(getHighestConfidence(record))}</td>
                        <td className="alarm-list-algorithm" title={algorithmMeta.name}>{algorithmMeta.name}</td>
                        <td>
                          <span className={`alarm-confirmed-tag ${confirmed ? "confirmed" : "unconfirmed"}`}>
                            {confirmed ? <CheckCircle2 size={11} /> : <AlertTriangle size={11} />}
                            {confirmed ? "已核销" : "未核销"}
                          </span>
                        </td>
                        <td>
                          <div className="alarm-list-actions">
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm alarm-list-detail-button"
                              onClick={() => setSelectedRecordId(record.id)}
                            >
                              <Eye size={13} />查看详情
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm alarm-list-delete-button"
                              onClick={() => handleDeleteRecord(record)}
                            >
                              <Trash2 size={13} />删除
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : (
        <div className="tech-card alarm-empty-state">
          <AlertTriangle size={36} />
          <span>暂无符合条件的抓拍历史记录</span>
          <small>可以调整设备、时间、置信度或核销状态筛选条件</small>
        </div>
      )}

      {selectedForm && (
        <AlarmDetailModal
          key={selectedForm.id}
          record={selectedForm}
          algorithmCatalog={algorithmCatalog}
          algorithmBindings={algorithmBindings}
          onClose={() => setSelectedRecordId(null)}
          onRecordUpdate={handleRecordUpdate}
        />
      )}
    </div>
  );
}
