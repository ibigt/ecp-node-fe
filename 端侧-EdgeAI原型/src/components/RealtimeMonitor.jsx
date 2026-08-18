import { useEffect, useState } from "react";
import { Tv } from "lucide-react";

const EMPTY_CAMERA = {
  id: "",
  name: "暂无摄像头",
  rtspUrl: "-",
  detectedObjects: []
};

export default function RealtimeMonitor({
  cameraStreams = [],
  selectedCamId = "",
  onSelectedCamChange,
  fillHeight = false,
  splitScreenOpen = false,
  onSplitScreenToggle
}) {
  const [liveTime, setLiveTime] = useState(new Date().toLocaleTimeString());

  useEffect(() => {
    const timer = setInterval(() => setLiveTime(new Date().toLocaleTimeString()), 1000);
    return () => clearInterval(timer);
  }, []);

  const selectedCam = cameraStreams.find(cam => cam.id === selectedCamId) ?? cameraStreams[0] ?? EMPTY_CAMERA;
  const detectedObjects = selectedCam.detectedObjects ?? [];
  const monitorCardStyle = {
    display: "flex",
    flexDirection: "column",
    gap: "10px",
    padding: "12px",
    minHeight: 0,
    ...(fillHeight ? { flex: 1 } : {})
  };
  const monitorImageStyle = fillHeight
    ? { flex: 1, minHeight: 0, height: 0, aspectRatio: "auto" }
    : { aspectRatio: "16 / 9" };

  return (
    <div className="tech-card" style={monitorCardStyle}>
      <div
        className="realtime-monitor-header"
        style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--border-light)", paddingBottom: "8px" }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <Tv size={14} style={{ color: "var(--color-primary)" }} />
          <span style={{ fontWeight: "bold", fontSize: "13px" }}>实时监测</span>
        </div>
        <div className="realtime-monitor-controls">
          <button
            type="button"
            className="btn btn-secondary btn-sm realtime-monitor-split-button"
            onClick={onSplitScreenToggle}
            aria-expanded={splitScreenOpen}
            aria-controls="overview-split-screen-panel"
          >
            {splitScreenOpen ? "收起分屏" : "分屏展示"}
          </button>
          <label
            htmlFor="realtime-monitor-video-terminal-select"
            style={{ fontSize: "10px", color: "var(--text-muted)", whiteSpace: "nowrap" }}
          >
            视频终端
          </label>
          <select
            id="realtime-monitor-video-terminal-select"
            className="form-select"
            aria-label="选择视频终端"
            value={selectedCam.id}
            onChange={(event) => onSelectedCamChange?.(event.target.value)}
            style={{ width: "150px", height: "28px", padding: "0 6px", fontSize: "10px" }}
            disabled={!cameraStreams.length}
          >
            {cameraStreams.map(cam => (
              <option key={cam.id} value={cam.id}>{cam.name}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="realtime-monitor-wrap" style={monitorImageStyle}>
        <img src="/factory_surveillance.png" alt="实时监测画面" className="realtime-monitor-img" />
        <div className="realtime-monitor-top">
          <div className="realtime-monitor-rec">
            <div className="realtime-monitor-rec-dot" />
            REC LIVE
          </div>
        </div>

        <div style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 10 }}>
          {detectedObjects.map((obj, index) => {
            const color = obj.type === "danger" ? "#ef4444" : obj.type === "success" ? "#10b981" : "#0284c7";
            return (
              <div
                key={`${selectedCam.id}-${index}`}
                className="realtime-monitor-yolo blink-indicator"
                style={{ left: `${obj.x}%`, top: `${obj.y}%`, width: `${obj.w}%`, height: `${obj.h}%`, borderColor: color }}
              >
                <span className="realtime-monitor-yolo-label" style={{ backgroundColor: color }}>{obj.label}</span>
              </div>
            );
          })}
        </div>

        <div className="realtime-monitor-bottom">
          <span className="realtime-monitor-badge">RTSP: {selectedCam.rtspUrl ?? "-"}</span>
          <span className="realtime-monitor-badge" style={{ color: "#a5f3fc" }}>{liveTime}</span>
        </div>
      </div>
    </div>
  );
}
