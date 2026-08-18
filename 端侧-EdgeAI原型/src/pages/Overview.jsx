import { useState } from "react";
import {
  AlertTriangle,
  Tv,
  Thermometer,
  Clock,
  X
} from "lucide-react";
import RealtimeMonitor from "../components/RealtimeMonitor";
import SplitScreenPanel from "../components/SplitScreenPanel";

// Compact arc gauge component
function ArcGauge({ value, max = 100, color, size = 56, strokeWidth = 5 }) {
  const r = (size - strokeWidth * 2) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const circ = 2 * Math.PI * r;
  const pct = Math.min(Math.max(value / max, 0), 1);
  const offset = circ - pct * circ;
  return (
    <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--border-light)" strokeWidth={strokeWidth} />
      <circle
        cx={cx} cy={cy} r={r} fill="none"
        stroke={color} strokeWidth={strokeWidth} strokeLinecap="round"
        strokeDasharray={circ} strokeDashoffset={offset}
        style={{ transition: "stroke-dashoffset 0.8s ease" }}
      />
    </svg>
  );
}

export default function Overview({ nodeStats, cameraStreams, iotDevices = [], alarms, setActiveTab, onAlarmClick }) {
  const [selectedCamId, setSelectedCamId] = useState(cameraStreams?.[0]?.id ?? "");
  const [splitScreenOpen, setSplitScreenOpen] = useState(false);
  const [safeUptime] = useState("12d 4h 32m");
  const deviceTemperature = Math.max(nodeStats?.tempCpu ?? 0, nodeStats?.tempNPU ?? 0);
  const pendingAlarms = alarms?.filter(a => !a.confirmed) ?? [];
  const activeAlarms = pendingAlarms.length;
  const ramPct = Math.round((nodeStats.ramUsage / nodeStats.ramTotal) * 100);
  const diskPct = Math.round((nodeStats.diskUsed / nodeStats.diskTotal) * 100);

  const handleNavigationCardKeyDown = (tabId, event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (setActiveTab) setActiveTab(tabId);
    }
  };

  const handleAlarmKeyDown = (alarm, event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (onAlarmClick) onAlarmClick(alarm);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "12px", height: "100%", minHeight: "100%" }}>

      <style dangerouslySetInnerHTML={{__html: `
        .ov-kpi4 { display: grid; grid-template-columns: repeat(4,1fr); gap: 12px; }

        .ov-res-card {
          background: var(--bg-card);
          border: 1px solid var(--border-light);
          border-radius: 10px;
          padding: 12px 14px;
          display: flex; align-items: center; gap: 12px;
          position: relative;
          box-shadow: var(--shadow-sm);
          transition: all 0.2s ease;
          overflow: hidden;
        }
        .ov-res-card::before {
          content:""; position:absolute; top:0; left:0; right:0; height:2px;
          border-radius: 10px 10px 0 0;
          background: var(--ac, var(--color-primary)); opacity:.75;
        }
        .ov-res-card:hover { transform:translateY(-2px); box-shadow:0 4px 14px rgba(0,0,0,0.07); border-color:var(--ac,var(--color-primary)); }
        .ov-gauge-wrap { position:relative; width:56px; height:56px; flex-shrink:0; }
        .ov-gauge-lbl {
          position:absolute; inset:0; display:flex; align-items:center; justify-content:center;
          font-size:11px; font-weight:800; font-family:var(--font-mono); color:var(--text-primary);
        }
        .ov-kpi-info { display:flex; flex-direction:column; gap:2px; }
        .ov-kpi-title { font-size:10px; color:var(--text-muted); text-transform:uppercase; letter-spacing:.4px; }
        .ov-kpi-val { font-size:15px; font-weight:800; font-family:var(--font-mono); line-height:1.15; }
        .ov-kpi-sub { font-size:9px; color:var(--text-muted); }
        .ov-kpi-sub em { font-style:normal; font-weight:600; color:var(--ac,var(--color-primary)); }

        .ov-stat-card {
          background: var(--bg-card); border:1px solid var(--border-light);
          border-radius:10px; padding:11px 14px; display:flex; align-items:center; gap:12px;
          box-shadow:var(--shadow-sm); transition: all 0.2s ease; position:relative;
        }
        .ov-stat-card:hover { transform:translateY(-2px); box-shadow:0 4px 14px rgba(0,0,0,0.07); }
        .ov-stat-icon { width:38px; height:38px; border-radius:9px; display:flex; align-items:center; justify-content:center; flex-shrink:0; }
        .ov-stat-info { display:flex; flex-direction:column; gap:1px; }
        .ov-stat-title { font-size:10px; color:var(--text-muted); }
        .ov-stat-val { font-size:16px; font-weight:800; font-family:var(--font-mono); line-height:1.2; }
        .ov-stat-sub { font-size:9px; color:var(--text-muted); }

        /* Bottom 2-col layout */
        .ov-bottom { display:grid; grid-template-columns:1.15fr 1fr; gap:12px; }
        /* Right col: scrollable alarms */
        .ov-right-col { display:flex; flex-direction:column; gap:12px; min-height:0; }
        .ov-right-col > .ov-alarm-card { flex:1 1 0; min-height:170px; }

        /* alarm list scroll */
        .ov-alarm-scroll { flex:1; overflow-y:auto; padding-right:2px; }
        .ov-alarm-row {
          padding:8px 11px; border:1px solid var(--border-light); border-radius:7px;
          background:var(--bg-input); margin-bottom:7px;
        }
      `}} />

      {/* ── ROW 1: Resource gauges ── */}
      <div className="ov-kpi4">
        <div className="ov-res-card" style={{"--ac":"var(--color-primary)"}}>
          <div className="ov-gauge-wrap">
            <ArcGauge value={nodeStats.cpuUsage} color="var(--color-primary)" />
            <div className="ov-gauge-lbl">{nodeStats.cpuUsage}%</div>
          </div>
          <div className="ov-kpi-info">
            <span className="ov-kpi-title">CPU</span>
            <span className="ov-kpi-val">{nodeStats.cpuUsage}%</span>
            <span className="ov-kpi-sub">核心数 <em>{nodeStats.cpuCores ?? 8} 核</em></span>
          </div>
        </div>

        <div className="ov-res-card" style={{"--ac":"var(--color-purple)"}}>
          <div className="ov-gauge-wrap">
            <ArcGauge value={nodeStats.npuUsage} color="var(--color-purple)" />
            <div className="ov-gauge-lbl">{nodeStats.npuUsage}%</div>
          </div>
          <div className="ov-kpi-info">
            <span className="ov-kpi-title">综合算力</span>
            <span className="ov-kpi-val">{nodeStats.npuTopsUsed}T</span>
            <span className="ov-kpi-sub">总量 <em>6.0 TOPS</em></span>
          </div>
        </div>

        <div className="ov-res-card" style={{"--ac":"var(--color-warning)"}}>
          <div className="ov-gauge-wrap">
            <ArcGauge value={ramPct} color="var(--color-warning)" />
            <div className="ov-gauge-lbl">{ramPct}%</div>
          </div>
          <div className="ov-kpi-info">
            <span className="ov-kpi-title">内存 RAM</span>
            <span className="ov-kpi-val">{nodeStats.ramUsage}G</span>
            <span className="ov-kpi-sub">共 <em>{nodeStats.ramTotal} GB</em></span>
          </div>
        </div>

        <div className="ov-res-card" style={{"--ac":"var(--color-success)"}}>
          <div className="ov-gauge-wrap">
            <ArcGauge value={diskPct} color="var(--color-success)" />
            <div className="ov-gauge-lbl">{diskPct}%</div>
          </div>
          <div className="ov-kpi-info">
            <span className="ov-kpi-title">磁盘存储</span>
            <span className="ov-kpi-val">{nodeStats.diskUsed}G</span>
            <span className="ov-kpi-sub">共 <em>{nodeStats.diskTotal} GB</em></span>
          </div>
        </div>
      </div>

      {/* ── ROW 2: Stat cards ── */}
      <div className="ov-kpi4">
        <div className="ov-stat-card">
          <div className="ov-stat-icon" style={{background:"rgba(245,158,11,0.1)",color:"var(--color-warning)"}}>
            <Thermometer size={18} />
          </div>
          <div className="ov-stat-info">
            <span className="ov-stat-title">设备温度</span>
            <span className="ov-stat-val" style={{color:"var(--color-warning)"}}>{deviceTemperature}°C</span>
          </div>
        </div>

        <div
          className="ov-stat-card"
          role="button"
          tabIndex={0}
          onClick={() => setActiveTab && setActiveTab("AI_sceneManagement")}
          onKeyDown={(event) => handleNavigationCardKeyDown("AI_sceneManagement", event)}
          style={{ cursor: "pointer" }}
        >
          <div className="ov-stat-icon" style={{background:"rgba(2,132,199,0.1)",color:"var(--color-primary)"}}>
            <Tv size={18} />
          </div>
          <div className="ov-stat-info">
            <span className="ov-stat-title">视频接入终端</span>
            <span className="ov-stat-val" style={{color:"var(--color-primary)"}}>{cameraStreams?.length ?? 0} 个</span>
          </div>
        </div>

        <div
          className="ov-stat-card"
          role="button"
          tabIndex={0}
          onClick={() => setActiveTab && setActiveTab("historicalRecords_imageAnalysis")}
          onKeyDown={(event) => handleNavigationCardKeyDown("historicalRecords_imageAnalysis", event)}
          style={{
            borderColor: activeAlarms > 0 ? "rgba(239,68,68,.35)" : "var(--border-light)",
            cursor: "pointer"
          }}
        >
          <div className="ov-stat-icon" style={{background:"rgba(239,68,68,0.1)",color:"var(--color-danger)"}}>
            <AlertTriangle size={18} />
          </div>
          <div className="ov-stat-info">
            <span className="ov-stat-title">待处理智能告警</span>
            <span className="ov-stat-val" style={{color: activeAlarms > 0 ? "var(--color-danger)" : "inherit"}}>{activeAlarms} 条</span>
          </div>
          {activeAlarms > 0 && <span className="indicator-dot alert" style={{position:"absolute",top:10,right:10}} />}
        </div>

        <div className="ov-stat-card">
          <div className="ov-stat-icon" style={{background:"rgba(139,92,246,0.1)",color:"var(--color-purple)"}}>
            <Clock size={18} />
          </div>
          <div className="ov-stat-info">
            <span className="ov-stat-title">网关运行时长</span>
            <span className="ov-stat-val" style={{fontSize:"13px",color:"var(--color-purple)"}}>{safeUptime}</span>
          </div>
        </div>
      </div>

      {/* ── ROW 3: Real-time monitor (left) + alarms (right) ── */}
      <div className="ov-bottom" style={{ flex: 1, minHeight: 0 }}>

        {/* Left: Real-time monitor */}
        <RealtimeMonitor
          cameraStreams={cameraStreams}
          selectedCamId={selectedCamId}
          onSelectedCamChange={setSelectedCamId}
          splitScreenOpen={splitScreenOpen}
          onSplitScreenToggle={() => setSplitScreenOpen(previous => !previous)}
          fillHeight
        />

        {/* Right: Alarm list remains in place while the split-screen opens as an overlay */}
        <div className="ov-right-col">
          {/* Alarm list */}
          <div className="tech-card ov-alarm-card" style={{ padding:"12px", minHeight:0, display:"flex", flexDirection:"column" }}>
            <div style={{ borderBottom:"1px solid var(--border-light)", paddingBottom:"8px", marginBottom:"10px" }}>
              <div style={{ display:"flex", alignItems:"center", gap:"7px" }}>
                <AlertTriangle size={13} style={{color:"var(--color-danger)"}}/>
                <span style={{fontWeight:"bold", fontSize:"12px"}}>告警事件（{pendingAlarms.length} 条）</span>
              </div>
            </div>
            <div className="ov-alarm-scroll">
              {pendingAlarms.length > 0 ? pendingAlarms.map(alarm => {
                const isCritical = alarm.level === "critical";
                return (
                  <div
                    key={alarm.id}
                    className="ov-alarm-row"
                    role="button"
                    tabIndex={0}
                    onClick={() => onAlarmClick && onAlarmClick(alarm)}
                    onKeyDown={(event) => handleAlarmKeyDown(alarm, event)}
                    style={{
                      borderLeft:`3px solid ${isCritical ? "#f59e0b" : "#3b82f6"}`,
                      cursor:"pointer"
                    }}
                  >
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                      <span style={{ fontSize:"11px", fontWeight:"bold", color:isCritical ? "#d97706" : "var(--text-primary)" }}>
                        {alarm.alertName}
                      </span>
                      <span style={{ fontSize:"9px", color:"var(--text-muted)", fontFamily:"monospace" }}>{alarm.time}</span>
                    </div>
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginTop:"4px", fontSize:"10px", color:"var(--text-muted)" }}>
                      <span>来源: {alarm.cameraName}{alarm.reminderCount > 0 ? ` · 已提醒 ${alarm.reminderCount} 次` : ""}</span>
                      <span style={{
                        fontSize:"9px", padding:"1px 5px", borderRadius:"4px", fontWeight:"600",
                        backgroundColor:"rgba(239,68,68,0.08)",
                        color:"var(--color-danger)"
                      }}>待确认</span>
                    </div>
                  </div>
                );
              }) : (
                <div style={{ padding:"28px 12px", textAlign:"center", color:"var(--text-muted)", fontSize:"12px" }}>
                  暂无未处理告警
                </div>
              )}
            </div>
          </div>
        </div>

      </div>

      {splitScreenOpen && (
        <div
          className="overview-split-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="分屏展示"
        >
          <div className="overview-split-modal">
            <div className="overview-split-modal-header">
              <span>分屏展示</span>
              <button
                type="button"
                className="overview-split-modal-close"
                aria-label="关闭分屏展示"
                title="关闭分屏展示"
                onClick={() => setSplitScreenOpen(false)}
              >
                <X size={16} />
              </button>
            </div>
            <div className="overview-split-modal-body">
              <SplitScreenPanel
                id="overview-split-screen-panel"
                iotDevices={iotDevices}
                cameraStreams={cameraStreams}
                compact
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
