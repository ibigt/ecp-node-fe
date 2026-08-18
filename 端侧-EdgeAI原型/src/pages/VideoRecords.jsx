import { useMemo, useState } from "react";
import {
  AlertCircle,
  Clock,
  Filter,
  Play,
  RefreshCw,
  Search,
  Video,
  X
} from "lucide-react";
import { initialNvrRecordings } from "../mock/mockData";
import {
  filterNvrRecordings,
  getNvrRecordTypeLabel,
  getNvrSources,
  NVR_RECORD_TYPE_LABELS,
  normalizeNvrTime
} from "../utils/nvrPlayback";

const DEFAULT_FILTERS = {
  nvrId: "all",
  channelId: "all",
  recordType: "all",
  startTime: "",
  endTime: ""
};

const ITEMS_PER_PAGE = 10;

const formatDuration = seconds => {
  const value = Number(seconds);
  if (!Number.isFinite(value) || value < 0) return "--";
  const totalSeconds = Math.round(value);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const remainingSeconds = totalSeconds % 60;
  if (hours > 0) return `${hours}小时${String(minutes).padStart(2, "0")}分`;
  if (minutes > 0) return `${minutes}分${String(remainingSeconds).padStart(2, "0")}秒`;
  return `${remainingSeconds}秒`;
};

const getStatusLabel = status => status === "ready" ? "可回放" : "流暂不可用";

function FilterField({ label, children }) {
  return (
    <label className="nvr-record-filter-field">
      <span>{label}</span>
      {children}
    </label>
  );
}

export default function VideoRecords({ cameraStreams = [], iotDevices = [] }) {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState(DEFAULT_FILTERS);
  const [queryError, setQueryError] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [playbackError, setPlaybackError] = useState("");

  const nvrSources = useMemo(
    () => getNvrSources(cameraStreams, iotDevices),
    [cameraStreams, iotDevices]
  );

  const channelOptions = useMemo(() => {
    const sourceList = filters.nvrId === "all"
      ? nvrSources
      : nvrSources.filter(source => source.nvrId === filters.nvrId);
    const channels = sourceList.flatMap(source => source.channels.map(channel => ({
      ...channel,
      sourceName: source.name,
      sourceId: source.nvrId
    })));
    return channels.filter((channel, index, list) => (
      list.findIndex(item => item.id === channel.id) === index
    ));
  }, [filters.nvrId, nvrSources]);

  const filteredRecords = useMemo(
    () => filterNvrRecordings(initialNvrRecordings, nvrSources, appliedFilters),
    [appliedFilters, nvrSources]
  );

  const totalPages = Math.ceil(filteredRecords.length / ITEMS_PER_PAGE) || 1;
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * ITEMS_PER_PAGE;
  const paginatedRecords = filteredRecords.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  const normalizedStartTime = normalizeNvrTime(filters.startTime);
  const normalizedEndTime = normalizeNvrTime(filters.endTime);
  const hasInvalidTimeRange = Boolean(
    normalizedStartTime && normalizedEndTime && normalizedStartTime > normalizedEndTime
  );

  const updateFilter = (key, value) => {
    setFilters(previous => ({
      ...previous,
      [key]: value,
      ...(key === "nvrId" ? { channelId: "all" } : {})
    }));
    setQueryError("");
  };

  const handleQuery = event => {
    event.preventDefault();
    setQueryError(hasInvalidTimeRange ? "起始时间不能晚于终止时间" : "");
    setAppliedFilters({ ...filters });
    setCurrentPage(1);
  };

  const handleReset = () => {
    setFilters(DEFAULT_FILTERS);
    setAppliedFilters(DEFAULT_FILTERS);
    setQueryError("");
    setCurrentPage(1);
  };

  const openPlayback = record => {
    setSelectedRecord(record);
    setPlaybackError("");
  };

  const closePlayback = () => {
    setSelectedRecord(null);
    setPlaybackError("");
  };

  return (
    <div className="nvr-records-page">
      <div className="tech-card nvr-record-filter-card">
        <div className="nvr-record-filter-heading">
          <div className="card-title">
            <Filter size={16} style={{ color: "var(--color-primary)" }} />
            <span>检索 NVR 录像</span>
          </div>
          <span className="nvr-record-source-count">
            {nvrSources.length} 个 NVR 来源 / {nvrSources.reduce((count, source) => count + source.channels.length, 0)} 个通道
          </span>
        </div>

        <form className="nvr-record-filter-controls" onSubmit={handleQuery}>
          <FilterField label="NVR 来源">
            <select
              className="form-select"
              value={filters.nvrId}
              onChange={event => updateFilter("nvrId", event.target.value)}
              aria-label="NVR 来源筛选"
              disabled={nvrSources.length === 0}
            >
              <option value="all">全部 NVR</option>
              {nvrSources.map(source => (
                <option key={source.nvrId} value={source.nvrId}>
                  {source.vendorLabel} · {source.name}
                </option>
              ))}
            </select>
          </FilterField>

          <FilterField label="视频通道">
            <select
              className="form-select"
              value={filters.channelId}
              onChange={event => updateFilter("channelId", event.target.value)}
              aria-label="视频通道筛选"
              disabled={channelOptions.length === 0}
            >
              <option value="all">全部通道</option>
              {channelOptions.map(channel => (
                <option key={channel.id} value={channel.id}>
                  {filters.nvrId === "all" ? `${channel.sourceName} · ` : ""}{channel.name}
                </option>
              ))}
            </select>
          </FilterField>

          <FilterField label="录像类型">
            <select
              className="form-select"
              value={filters.recordType}
              onChange={event => updateFilter("recordType", event.target.value)}
              aria-label="录像类型筛选"
            >
              {Object.entries(NVR_RECORD_TYPE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </FilterField>

          <FilterField label="起始时间">
            <input
              type="datetime-local"
              step="1"
              className="form-input"
              value={filters.startTime}
              onChange={event => updateFilter("startTime", event.target.value)}
              aria-label="NVR 录像起始时间"
            />
          </FilterField>

          <FilterField label="终止时间">
            <input
              type="datetime-local"
              step="1"
              className="form-input"
              value={filters.endTime}
              onChange={event => updateFilter("endTime", event.target.value)}
              aria-label="NVR 录像终止时间"
            />
          </FilterField>

          <div className="nvr-record-filter-actions">
            <button type="submit" className="btn btn-primary btn-sm">
              <Search size={13} />
              <span>查询</span>
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleReset}>
              <RefreshCw size={13} />
              <span>重置</span>
            </button>
          </div>
        </form>

        {(queryError || hasInvalidTimeRange) && (
          <div className="nvr-record-filter-error">
            <AlertCircle size={13} />
            <span>{queryError || "起始时间不能晚于终止时间"}</span>
          </div>
        )}
      </div>

      <div className="tech-card nvr-record-list-card">
        <div className="nvr-record-list-header">
          <div>
            <div className="card-title">
              <Video size={16} style={{ color: "var(--color-primary)" }} />
              <span>NVR 视频录像</span>
            </div>
            <p>从已配置的海康 NVR / 大华 NVR 通道检索回放流</p>
          </div>
          <span className="nvr-record-result-count">
            {filteredRecords.length} 条录像
          </span>
        </div>

        {nvrSources.length === 0 ? (
          <div className="nvr-record-empty">
            <Video size={28} />
            <strong>暂无可用的 NVR 录像来源</strong>
            <span>请先在终端管理配置海康 SDK或大华 SDK终端</span>
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="nvr-record-empty">
            <Search size={28} />
            <strong>当前筛选条件下暂无 NVR 录像</strong>
            <span>请检查 NVR 来源、视频通道和时间范围</span>
          </div>
        ) : (
          <>
            <div className="nvr-record-table-wrap">
              <table className="tech-table nvr-record-table">
                <thead>
                  <tr>
                    <th>序号</th>
                    <th>NVR 来源</th>
                    <th>视频通道</th>
                    <th>录像类型</th>
                    <th>开始时间</th>
                    <th>结束时间</th>
                    <th>录像时长</th>
                    <th>回放状态</th>
                    <th style={{ textAlign: "center" }}>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedRecords.map((record, index) => (
                    <tr key={record.id}>
                      <td className="nvr-record-index">{String(startIndex + index + 1).padStart(2, "0")}</td>
                      <td>
                        <div className="nvr-record-source-cell">
                          <span className={`nvr-vendor-badge ${record.vendor}`}>{record.vendorLabel}</span>
                          <strong>{record.nvrName}</strong>
                        </div>
                      </td>
                      <td>
                        <div className="nvr-record-channel-cell">
                          <strong>{record.channelName}</strong>
                          <span>通道 {record.channelNumber}</span>
                        </div>
                      </td>
                      <td><span className={`nvr-record-type-badge ${record.recordType}`}>{getNvrRecordTypeLabel(record.recordType)}</span></td>
                      <td className="nvr-record-time">{record.startTime}</td>
                      <td className="nvr-record-time">{record.endTime}</td>
                      <td>{formatDuration(record.durationSeconds)}</td>
                      <td><span className={`nvr-record-status ${record.status}`}>{getStatusLabel(record.status)}</span></td>
                      <td style={{ textAlign: "center" }}>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm nvr-record-play-button"
                          onClick={() => openPlayback(record)}
                          disabled={!record.playbackUrl || record.status !== "ready"}
                        >
                          <Play size={12} />
                          <span>回放</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {filteredRecords.length > 0 && (
              <div className="nvr-record-pagination">
                <span>共 {filteredRecords.length} 条记录</span>
                <div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={safeCurrentPage === 1}
                    onClick={() => setCurrentPage(page => Math.max(1, page - 1))}
                  >
                    上一页
                  </button>
                  {Array.from({ length: totalPages }, (_, index) => (
                    <button
                      type="button"
                      key={index + 1}
                      className={`btn btn-sm ${safeCurrentPage === index + 1 ? "btn-primary" : "btn-secondary"}`}
                      onClick={() => setCurrentPage(index + 1)}
                    >
                      {index + 1}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={safeCurrentPage === totalPages}
                    onClick={() => setCurrentPage(page => Math.min(totalPages, page + 1))}
                  >
                    下一页
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {selectedRecord && (
        <div className="nvr-playback-overlay" role="dialog" aria-modal="true" aria-label="NVR 录像回放">
          <div className="nvr-playback-modal">
            <div className="nvr-playback-header">
              <div>
                <span className={`nvr-vendor-badge ${selectedRecord.vendor}`}>{selectedRecord.vendorLabel}</span>
                <strong>{selectedRecord.nvrName} · {selectedRecord.channelName}</strong>
              </div>
              <button type="button" className="nvr-playback-close" aria-label="关闭回放" onClick={closePlayback}>
                <X size={18} />
              </button>
            </div>

            <div className="nvr-playback-player">
              {selectedRecord.playbackUrl && !playbackError ? (
                <video
                  src={selectedRecord.playbackUrl}
                  controls
                  autoPlay
                  preload="metadata"
                  onError={() => setPlaybackError("回放流暂不可用，请稍后重试")}
                />
              ) : (
                <div className="nvr-playback-error">
                  <AlertCircle size={26} />
                  <span>{playbackError || "回放流暂不可用"}</span>
                </div>
              )}
            </div>

            <div className="nvr-playback-details">
              <div><span>录像类型</span><strong>{getNvrRecordTypeLabel(selectedRecord.recordType)}</strong></div>
              <div><span>开始时间</span><strong>{selectedRecord.startTime}</strong></div>
              <div><span>结束时间</span><strong>{selectedRecord.endTime}</strong></div>
              <div><span>录像时长</span><strong>{formatDuration(selectedRecord.durationSeconds)}</strong></div>
              <div><span>回放协议</span><strong>{selectedRecord.streamProtocol || "SDK 回放流"}</strong></div>
              <div><span>回放状态</span><strong>{getStatusLabel(selectedRecord.status)}</strong></div>
            </div>

            <div className="nvr-playback-footer">
              <span><Clock size={13} /> NVR 回放流 · 当前页面会话 mock</span>
              <button type="button" className="btn btn-secondary btn-sm" onClick={closePlayback}>关闭</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
