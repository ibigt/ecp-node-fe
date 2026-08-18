import { useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Download,
  Minus,
  Plus,
  RotateCcw,
  ShieldAlert,
  X,
  ZoomIn
} from "lucide-react";
import {
  formatAnalysisTime,
  formatConfidence,
  getAlgorithmMeta,
  getAnalysisRows,
  getDetectionColor,
  getRecordDetections,
  getRecordMediaType,
  getRecordPreview,
  isConfirmed,
  toLocalDateTime
} from "../utils/alarmRecords";

export default function AlarmDetailModal({
  record,
  algorithmCatalog = [],
  algorithmBindings = [],
  onClose,
  onRecordUpdate
}) {
  const [confirmationVisible, setConfirmationVisible] = useState(false);
  const [processingNoteDraft, setProcessingNoteDraft] = useState(record?.processingNote || "");
  const [imageViewerVisible, setImageViewerVisible] = useState(false);
  const [imageZoom, setImageZoom] = useState(1);
  const [imagePan, setImagePan] = useState({ x: 0, y: 0 });
  const [isImagePanning, setIsImagePanning] = useState(false);
  const imagePanStartRef = useRef(null);

  const analysisRows = useMemo(() => getAnalysisRows(record), [record]);
  const detections = useMemo(
    () => getRecordDetections(record, analysisRows),
    [record, analysisRows]
  );
  const algorithmMeta = useMemo(
    () => getAlgorithmMeta(record, algorithmCatalog, algorithmBindings),
    [record, algorithmCatalog, algorithmBindings]
  );

  const resetImageViewer = () => {
    setImageViewerVisible(false);
    setImageZoom(1);
    setImagePan({ x: 0, y: 0 });
    setIsImagePanning(false);
    imagePanStartRef.current = null;
  };

  useEffect(() => {
    if (!isImagePanning) return undefined;

    const handleMouseMove = event => {
      const start = imagePanStartRef.current;
      if (!start) return;
      setImagePan({
        x: start.originX + event.clientX - start.clientX,
        y: start.originY + event.clientY - start.clientY
      });
    };
    const handleMouseUp = () => {
      setIsImagePanning(false);
      imagePanStartRef.current = null;
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isImagePanning]);

  useEffect(() => {
    const handleKeyDown = event => {
      if (event.key === "Escape") {
        if (imageViewerVisible) resetImageViewer();
        else onClose?.();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [imageViewerVisible, onClose]);

  if (!record) return null;

  const renderDetectionOverlay = (items, className = "alarm-detection-layer") => (
    <div className={className}>
      {items.map((detection, index) => {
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

  const openImageViewer = () => {
    if (getRecordMediaType(record) !== "image") return;
    setImageZoom(1);
    setImagePan({ x: 0, y: 0 });
    setImageViewerVisible(true);
  };

  const handleImageWheel = event => {
    event.preventDefault();
    setImageZoom(previous => {
      const next = previous + (event.deltaY < 0 ? 0.1 : -0.1);
      return Math.min(4, Math.max(0.5, Number(next.toFixed(2))));
    });
  };

  const handleImageMouseDown = event => {
    if (imageZoom <= 1) return;
    event.preventDefault();
    setIsImagePanning(true);
    imagePanStartRef.current = {
      clientX: event.clientX,
      clientY: event.clientY,
      originX: imagePan.x,
      originY: imagePan.y
    };
  };

  const handleSubmitConfirmation = () => {
    if (isConfirmed(record)) return;
    onRecordUpdate?.(record.id, {
      confirmed: true,
      processingNote: processingNoteDraft.trim(),
      confirmedAt: toLocalDateTime()
    });
    setConfirmationVisible(false);
  };

  const handleDownload = () => {
    const link = document.createElement("a");
    link.href = getRecordPreview(record);
    link.download = record.fileName
      || `${record.id}.${getRecordMediaType(record) === "video" ? "mp4" : "jpg"}`;
    link.target = "_blank";
    link.rel = "noreferrer";
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const mediaType = getRecordMediaType(record);

  return (
    <>
      <div
        className="alarm-modal-overlay"
        onClick={event => {
          if (event.target === event.currentTarget) onClose?.();
        }}
      >
        <div className="tech-card alarm-detail-modal" role="dialog" aria-modal="true" aria-label="告警事件详情">
          <div className="alarm-detail-header">
            <div className="alarm-detail-title"><ShieldAlert size={18} /><span>告警事件详情 ({record.id})</span></div>
            <button type="button" className="alarm-icon-button" onClick={onClose} aria-label="关闭告警详情"><X size={17} /></button>
          </div>

          <div className="alarm-detail-main">
            <div
              className={`alarm-detail-media ${mediaType === "image" ? "clickable" : ""}`}
              onClick={mediaType === "image" ? openImageViewer : undefined}
              role={mediaType === "image" ? "button" : undefined}
              tabIndex={mediaType === "image" ? 0 : undefined}
              onKeyDown={event => {
                if (mediaType === "image" && (event.key === "Enter" || event.key === " ")) openImageViewer();
              }}
            >
              {mediaType === "video" && record.previewUrl ? (
                <video src={getRecordPreview(record)} controls preload="metadata" />
              ) : (
                <img src={getRecordPreview(record)} alt="告警抓拍" referrerPolicy="no-referrer" />
              )}
              {renderDetectionOverlay(detections)}
              {mediaType === "image" && (
                <span className="alarm-image-zoom-hint"><ZoomIn size={13} />点击图片放大查看</span>
              )}
              {detections.length === 0 && <span className="alarm-no-detection">未发现识别目标</span>}
            </div>

            <div className="alarm-detail-meta">
              <div className="alarm-meta-item">
                <span>事件名称:</span>
                <strong>{record.alertName || analysisRows[0]?.name || "视觉识别结果"}</strong>
              </div>
              <div className="alarm-meta-item">
                <span>抓拍防区:</span>
                <strong>{record.cameraName || "未知设备"}</strong>
              </div>
              <div className="alarm-meta-item">
                <span>分析时间:</span>
                <strong className="alarm-mono-text">{formatAnalysisTime(record.time)}</strong>
              </div>
              <div className="alarm-meta-item">
                <span>算法名称:</span>
                <strong>{algorithmMeta.name}</strong>
              </div>
              <div className="alarm-meta-item">
                <span>算法类型:</span>
                <strong>{algorithmMeta.type}</strong>
              </div>
              <div className="alarm-meta-item">
                <span>默认阈值:</span>
                <strong>{algorithmMeta.threshold === null ? "--" : `${algorithmMeta.threshold}%`}</strong>
              </div>
              <div className="alarm-meta-item">
                <span>处理意见:</span>
                <strong>{record.processingNote || "暂无处理意见"}</strong>
              </div>
              <div className="alarm-meta-item">
                <span>核销状态:</span>
                <strong className={isConfirmed(record) ? "alarm-confirmed-text" : "alarm-unconfirmed-text"}>
                  {isConfirmed(record) ? "已核销" : "未核销"}
                </strong>
              </div>
              {record.sourceType === "manual" && (
                <>
                  <div className="alarm-meta-item"><span>分析来源:</span><strong>手动解析</strong></div>
                  <div className="alarm-meta-item"><span>导入文件:</span><strong className="alarm-break-text">{record.fileName || "本地媒体文件"}</strong></div>
                  <div className="alarm-meta-item"><span>媒体类型:</span><strong>{mediaType === "video" ? "视频" : "图片"}</strong></div>
                </>
              )}
            </div>
          </div>

          <section className="alarm-analysis-section">
            <div className="alarm-section-title">分析结果</div>
            <table className="tech-table alarm-analysis-table">
              <thead>
                <tr><th>序号</th><th>分析内容</th><th>置信度</th></tr>
              </thead>
              <tbody>
                {analysisRows.length > 0 ? analysisRows.map((row, index) => (
                  <tr key={row.id || index}>
                    <td className="alarm-row-number">{String(index + 1).padStart(2, "0")}</td>
                    <td>{row.name}</td>
                    <td>{formatConfidence(row.confidence)}</td>
                  </tr>
                )) : (
                  <tr><td colSpan="3" className="alarm-no-results">暂无可用识别结果</td></tr>
                )}
              </tbody>
            </table>
          </section>

          {confirmationVisible && !isConfirmed(record) && (
            <div className="alarm-confirmation-panel">
              <label htmlFor={`alarm-processing-note-${record.id}`}>处理意见</label>
              <textarea
                id={`alarm-processing-note-${record.id}`}
                className="form-input"
                rows="3"
                value={processingNoteDraft}
                onChange={event => setProcessingNoteDraft(event.target.value)}
                placeholder="请输入处理意见（可选）"
              />
              <div className="alarm-confirmation-actions">
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setConfirmationVisible(false)}>取消</button>
                <button type="button" className="btn btn-primary btn-sm" onClick={handleSubmitConfirmation}>提交核销</button>
              </div>
            </div>
          )}

          <div className="alarm-detail-footer">
            <span className="alarm-confirmed-time">{record.confirmedAt ? `核销时间：${record.confirmedAt}` : "检测事件状态未因核销改变"}</span>
            <div className="alarm-detail-actions">
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleDownload}>
                <Download size={13} />{mediaType === "video" ? "下载媒体" : "下载图片"}
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={isConfirmed(record)}
                onClick={() => setConfirmationVisible(true)}
              >
                <CheckCircle2 size={13} />{isConfirmed(record) ? "已核销" : "确认核销"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {imageViewerVisible && (
        <div
          className="alarm-lightbox"
          onClick={event => {
            if (event.target === event.currentTarget) resetImageViewer();
          }}
        >
          <div className="alarm-lightbox-toolbar" onClick={event => event.stopPropagation()}>
            <span><ZoomIn size={14} />图片查看 · {imageZoom.toFixed(1)}x</span>
            <div>
              <button type="button" onClick={() => setImageZoom(previous => Math.max(0.5, Number((previous - 0.1).toFixed(2))))} aria-label="缩小"><Minus size={14} /></button>
              <button type="button" onClick={() => setImageZoom(previous => Math.min(4, Number((previous + 0.1).toFixed(2))))} aria-label="放大"><Plus size={14} /></button>
              <button type="button" onClick={() => { setImageZoom(1); setImagePan({ x: 0, y: 0 }); }}><RotateCcw size={14} />重置缩放</button>
              <button type="button" onClick={resetImageViewer} aria-label="关闭图片查看"><X size={16} /></button>
            </div>
          </div>
          <div
            className={`alarm-lightbox-viewport ${isImagePanning ? "panning" : ""}`}
            onWheel={handleImageWheel}
            onMouseDown={handleImageMouseDown}
            onClick={event => {
              if (event.target === event.currentTarget) resetImageViewer();
            }}
          >
            <div
              className="alarm-lightbox-image-wrap"
              style={{ transform: `translate(${imagePan.x}px, ${imagePan.y}px) scale(${imageZoom})` }}
            >
              <img src={getRecordPreview(record)} alt="放大查看" referrerPolicy="no-referrer" draggable="false" />
              {renderDetectionOverlay(detections, "alarm-detection-layer alarm-lightbox-detection-layer")}
            </div>
          </div>
          <span className="alarm-lightbox-help">滚动鼠标滑轮缩放，放大后按住鼠标拖动查看 · 点击遮罩或按 Esc 关闭</span>
        </div>
      )}
    </>
  );
}
