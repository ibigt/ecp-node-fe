import { useMemo, useState } from "react";
import { 
  Settings, 
  Cpu, 
  Database, 
  ShieldCheck, 
  List, 
  Terminal, 
  Play, 
  CheckCircle2, 
  RefreshCw, 
  AlertCircle, 
  X, 
  Key,
  Filter,
  Download
} from "lucide-react";
import { 
  initialNodeStats, 
  initialWhitelist, 
  initialSystemLogs, 
  simulatePingCommand 
} from "../mock/mockData";
import { navigationConfig } from "../navigationConfig";

const LOG_CATEGORY_OPTIONS = [
  { value: "all", label: "全部日志" },
  { value: "system", label: "系统日志" },
  { value: "alarm", label: "告警日志" },
  { value: "operation", label: "操作日志" },
  { value: "login", label: "登录日志" }
];

const LOG_LEVEL_LABELS = {
  info: "信息",
  success: "成功",
  warning: "警告",
  error: "错误"
};

const LOG_CATEGORY_LABELS = LOG_CATEGORY_OPTIONS.reduce((labels, option) => {
  if (option.value !== "all") labels[option.value] = option.label;
  return labels;
}, {});

const normalizeLogFilterTime = value => {
  if (!value) return "";
  const normalized = value.replace("T", " ");
  return normalized.length === 16 ? `${normalized}:00` : normalized;
};

const filterSystemLogs = (logs, category, startTime, endTime) => {
  if (startTime && endTime && startTime > endTime) return [];

  return logs.filter(log => {
    const matchesCategory = category === "all" || log.category === category;
    const matchesStart = !startTime || log.time >= startTime;
    const matchesEnd = !endTime || log.time <= endTime;
    return matchesCategory && matchesStart && matchesEnd;
  });
};

const escapeCsvField = value => {
  const text = String(value ?? "");
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

const normalizeLogText = (value, fallback) => {
  if (["string", "number", "boolean"].includes(typeof value)) return String(value);
  return fallback;
};

const getExportFileTimestamp = () => {
  const now = new Date();
  const pad = value => String(value).padStart(2, "0");
  return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
};

const normalizeSystemLog = (log, index) => {
  if (typeof log === "string") {
    const match = log.match(/^(\S+\s+\S+)\s+\[([^\]]+)\]\s*(.*)$/);
    const rawLevel = match?.[2]?.toLowerCase();
    const level = ["info", "success", "warning", "error"].includes(rawLevel) ? rawLevel : "info";
    return {
      id: `legacy-system-log-${index + 1}`,
      category: "system",
      categoryLabel: "系统日志",
      source: "system",
      level,
      time: match?.[1] || "--",
      message: match?.[3] || log
    };
  }

  const safeLog = log && typeof log === "object" ? log : {};
  const requestedCategory = Object.prototype.hasOwnProperty.call(LOG_CATEGORY_LABELS, safeLog.category)
    ? safeLog.category
    : "system";
  const category = requestedCategory === "alarm" && safeLog.source !== "ai_visual"
    ? "system"
    : requestedCategory;
  const source = safeLog.source || category;
  const level = ["info", "success", "warning", "error"].includes(safeLog.level)
    ? safeLog.level
    : "info";
  const rawTime = safeLog.time ?? safeLog.timestamp;
  const rawMessage = safeLog.message ?? safeLog.text;

  return {
    id: normalizeLogText(safeLog.id, `system-log-${index + 1}`),
    category,
    categoryLabel: LOG_CATEGORY_LABELS[category],
    source: normalizeLogText(source, category),
    level,
    time: normalizeLogText(rawTime, "--"),
    message: normalizeLogText(rawMessage, "暂无日志内容")
  };
};

export default function System({
  subRoute,
  moduleVisibility = {},
  onModuleVisibilityChange,
  onResetModuleVisibility
}) {
  // Global & Spec States
  const [stats] = useState(initialNodeStats);
  const [logCategory, setLogCategory] = useState("all");
  const [logStartTime, setLogStartTime] = useState("");
  const [logEndTime, setLogEndTime] = useState("");
  const [selectedLogIds, setSelectedLogIds] = useState([]);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");

  const normalizedSystemLogs = useMemo(
    () => initialSystemLogs.map(normalizeSystemLog),
    []
  );
  const normalizedStartTime = normalizeLogFilterTime(logStartTime);
  const normalizedEndTime = normalizeLogFilterTime(logEndTime);
  const hasInvalidLogTimeRange = Boolean(
    normalizedStartTime && normalizedEndTime && normalizedStartTime > normalizedEndTime
  );
  const selectedLogTimeError = hasInvalidLogTimeRange
    ? "起始时间不能晚于终止时间"
    : "";
  const filteredSystemLogs = useMemo(
    () => filterSystemLogs(
      normalizedSystemLogs,
      logCategory,
      normalizedStartTime,
      normalizedEndTime
    ),
    [logCategory, normalizedEndTime, normalizedStartTime, normalizedSystemLogs]
  );
  const selectedFilteredLogs = useMemo(
    () => filteredSystemLogs.filter(log => selectedLogIds.includes(log.id)),
    [filteredSystemLogs, selectedLogIds]
  );
  const isAllFilteredLogsSelected = filteredSystemLogs.length > 0
    && selectedFilteredLogs.length === filteredSystemLogs.length;

  const syncSelectedLogsToFilters = (category, startTime, endTime) => {
    const nextFilteredIds = new Set(filterSystemLogs(
      normalizedSystemLogs,
      category,
      normalizeLogFilterTime(startTime),
      normalizeLogFilterTime(endTime)
    ).map(log => log.id));
    setSelectedLogIds(previous => {
      const next = previous.filter(logId => nextFilteredIds.has(logId));
      return next.length === previous.length ? previous : next;
    });
  };

  const handleLogCategoryChange = event => {
    const nextCategory = event.target.value;
    setLogCategory(nextCategory);
    syncSelectedLogsToFilters(nextCategory, logStartTime, logEndTime);
  };

  const handleLogStartTimeChange = event => {
    const nextStartTime = event.target.value;
    setLogStartTime(nextStartTime);
    syncSelectedLogsToFilters(logCategory, nextStartTime, logEndTime);
  };

  const handleLogEndTimeChange = event => {
    const nextEndTime = event.target.value;
    setLogEndTime(nextEndTime);
    syncSelectedLogsToFilters(logCategory, logStartTime, nextEndTime);
  };

  const resetLogFilters = () => {
    setLogCategory("all");
    setLogStartTime("");
    setLogEndTime("");
    setSelectedLogIds([]);
  };

  const toggleLogSelection = logId => {
    setSelectedLogIds(previous => previous.includes(logId)
      ? previous.filter(id => id !== logId)
      : [...previous, logId]
    );
  };

  const toggleAllFilteredLogs = () => {
    const filteredIds = filteredSystemLogs.map(log => log.id);
    if (isAllFilteredLogsSelected) {
      setSelectedLogIds(previous => previous.filter(id => !filteredIds.includes(id)));
      return;
    }
    setSelectedLogIds(previous => Array.from(new Set([...previous, ...filteredIds])));
  };

  const handleExportLogs = () => {
    if (selectedFilteredLogs.length === 0 || hasInvalidLogTimeRange) return;

    const rows = [
      ["时间", "日志类型", "日志级别", "日志内容"],
      ...selectedFilteredLogs.map(log => [
        log.time,
        log.categoryLabel,
        LOG_LEVEL_LABELS[log.level],
        log.message
      ])
    ];
    const csvContent = `\uFEFF${rows.map(row => row.map(escapeCsvField).join(",")).join("\r\n")}`;
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const downloadUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = downloadUrl;
    link.download = `运行日志_${getExportFileTimestamp()}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 0);
  };

  // System Authorization (License Modal) States
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [licenseKey, setLicenseKey] = useState("");
  const [isAuthorized, setIsAuthorized] = useState(() => {
    return localStorage.getItem("aiotec_sys_authorized") === "true";
  });
  const [authError, setAuthError] = useState("");

  // System Config (Recording & Resume-Transfer) States
  const [isRecord, setIsRecord] = useState(1); // 1 = Active, 0 = Disabled
  const [isResumeTransfer, setIsResumeTransfer] = useState(1); // 1 = Active, 0 = Disabled
  const [saveDuration, setSaveDuration] = useState(30); // days
  
  // Whitelist Firewall States
  const [whitelistStatus, setWhitelistStatus] = useState(1); // 1 = Enabled, 0 = Disabled
  const [whitelistText, setWhitelistText] = useState(() => {
    const savedText = localStorage.getItem("aiotec_sys_whitelist_raw");
    if (savedText) return savedText;
    return initialWhitelist.map(w => w.ip).join("\n");
  });
  const [whitelists, setWhitelists] = useState(initialWhitelist);

  // Ping Diagnostic States
  const [pingHost, setPingHost] = useState("8.8.8.8");
  const [terminalLines, setTerminalLines] = useState([
    { type: "info", text: "边缘智算平台 独立网卡网络探测诊断箱已加载" }
  ]);
  const [isDiagnosing, setIsDiagnosing] = useState(false);

  // System Authorization Submit
  const handleAuthSubmit = (e) => {
    e.preventDefault();
    if (!licenseKey.trim()) {
      setAuthError("授权码不能为空");
      return;
    }
    if (licenseKey.trim().length < 24) {
      setAuthError("授权秘钥格式错误，请输入有效的 24 位许可证");
      return;
    }

    setIsAuthorized(true);
    localStorage.setItem("aiotec_sys_authorized", "true");
    setShowAuthModal(false);
    triggerSuccess("系统已成功激活永久商业授权");
  };

  // Trigger brief visual success banners
  const triggerSuccess = (msg) => {
    setSuccessMsg(msg);
    setSaveSuccess(true);
    setTimeout(() => {
      setSaveSuccess(false);
      setSuccessMsg("");
    }, 2500);
  };

  // System Configurations save (Recording and Transfer)
  const handleSaveSysSettings = (e) => {
    e.preventDefault();
    triggerSuccess(`系统运行配置已保存 -> 事件录像天数: ${saveDuration}天, 断网续传: ${isResumeTransfer === 1 ? "开启" : "关闭"}`);
  };

  // Whitelist Firewall Save
  const handleSaveWhitelistSettings = (e) => {
    e.preventDefault();
    const parsedIps = whitelistText.split("\n")
      .map(ip => ip.trim())
      .filter(ip => ip !== "");

    // Synchronize parsed list back into state
    const nextList = parsedIps.map((ip, idx) => ({
      id: `wl-${idx}`,
      ip: ip,
      name: `准入访问源0${idx+1}`
    }));
    setWhitelists(nextList);
    localStorage.setItem("aiotec_sys_whitelist_raw", whitelistText);

    triggerSuccess(`防火墙白名单规则保存成功 -> 启用了 ${parsedIps.length} 个 IP 的访问白名单过滤`);
  };

  // Ping Diagnostic Ticker
  const triggerPingTest = () => {
    if (!pingHost.trim() || isDiagnosing) return;
    setIsDiagnosing(true);
    setTerminalLines([{ type: "command", text: `ping ${pingHost.trim()} -c 4 -i eth0` }]);

    const lines = simulatePingCommand(pingHost.trim(), "eth0");
    let idx = 1;
    const interval = setInterval(() => {
      if (idx < lines.length) {
        setTerminalLines(prev => [...prev, lines[idx]]);
        idx++;
      } else {
        clearInterval(interval);
        setIsDiagnosing(false);
      }
    }, 450);
  };

  // Inline CSS declarations for advanced HSL glassmorphism and modals
  const customStyles = `
    .sys-modal-overlay {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(15, 23, 42, 0.45);
      backdrop-filter: blur(8px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 999;
    }
    .sys-glass-modal {
      background: rgba(255, 255, 255, 0.9);
      backdrop-filter: blur(16px);
      border: 1px solid rgba(255, 255, 255, 0.5);
      box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
      border-radius: 12px;
      width: 440px;
      padding: 24px;
      animation: sys-modal-fade 0.2s ease-out;
    }
    @keyframes sys-modal-fade {
      from { opacity: 0; transform: scale(0.96); }
      to { opacity: 1; transform: scale(1); }
    }
    .badge-authorized {
      padding: 4px 10px;
      background-color: rgba(16, 185, 129, 0.08);
      color: var(--color-success);
      font-size: 11px;
      font-weight: 700;
      border-radius: 6px;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      border: 1px solid rgba(16, 185, 129, 0.2);
    }
    .badge-unauthorized {
      padding: 4px 10px;
      background-color: rgba(239, 68, 68, 0.08);
      color: var(--color-danger);
      font-size: 11px;
      font-weight: 700;
      border-radius: 6px;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      border: 1px solid rgba(239, 68, 68, 0.2);
    }
    .sys-banner-success {
      background-color: rgba(16, 185, 129, 0.08);
      border: 1px solid rgba(16, 185, 129, 0.2);
      color: var(--color-success);
      padding: 10px 16px;
      border-radius: 6px;
      font-size: 13px;
      font-weight: 600;
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 16px;
      animation: banner-slide 0.3s ease-out;
    }
    @keyframes banner-slide {
      from { transform: translateY(-8px); opacity: 0; }
      to { transform: translateY(0); opacity: 1; }
    }
  `;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <style dangerouslySetInnerHTML={{ __html: customStyles }} />

      {/* Global Action Banner */}
      {saveSuccess && (
        <div className="sys-banner-success">
          <CheckCircle2 size={16} />
          <span>{successMsg || "系统配置应用成功！"}</span>
        </div>
      )}

      {/* SUBPAGE 1: MODULE MANAGEMENT */}
      {subRoute === "system_moduleManagement" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div className="tech-card">
            <div className="card-header" style={{ marginBottom: "12px" }}>
              <div className="card-title">
                <Settings size={16} style={{ color: "var(--color-primary)" }} />
                <span>管理模块</span>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={onResetModuleVisibility}
                style={{ display: "flex", alignItems: "center", gap: "6px" }}
              >
                <RefreshCw size={13} />
                <span>恢复默认设置</span>
              </button>
            </div>
            <p style={{ color: "var(--text-secondary)", fontSize: "13px", lineHeight: "1.7" }}>
              控制左侧导航二级模块的显示与隐藏。关闭模块只会隐藏导航入口，不会删除该模块的配置、数据或业务能力；设置会自动保存在当前浏览器中。
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "20px" }}>
            {navigationConfig.filter(menu => menu.children).map(menu => {
              const enabledCount = menu.children.filter(child => (
                child.locked || moduleVisibility[child.id] !== false
              )).length;

              return (
                <div className="tech-card" key={menu.id} style={{ padding: "18px" }}>
                  <div className="card-header" style={{ marginBottom: "8px" }}>
                    <div className="card-title" style={{ fontSize: "14px" }}>
                      <span>{menu.name}</span>
                    </div>
                    <span style={{ fontSize: "11px", color: "var(--text-secondary)", fontFamily: "var(--font-mono)" }}>
                      {enabledCount}/{menu.children.length} 已开启
                    </span>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column" }}>
                    {menu.children.map(child => {
                      const isEnabled = child.locked || moduleVisibility[child.id] !== false;

                      return (
                        <div
                          key={child.id}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: "12px",
                            padding: "12px 0",
                            borderBottom: "1px solid var(--border-light)"
                          }}
                        >
                          <div style={{ display: "flex", flexDirection: "column", gap: "3px", minWidth: 0 }}>
                            <span style={{ fontSize: "13px", fontWeight: "600" }}>{child.name}</span>
                            <span style={{ fontSize: "11px", color: isEnabled ? "var(--color-success)" : "var(--text-muted)" }}>
                              {child.locked ? "系统必需入口" : (isEnabled ? "已开启，显示在左侧导航" : "已关闭，左侧导航已隐藏")}
                            </span>
                          </div>
                          <label className="switch-label" style={{ flexShrink: 0 }}>
                            <input
                              type="checkbox"
                              checked={isEnabled}
                              disabled={child.locked}
                              aria-label={`${child.name}${child.locked ? "（系统必需）" : ""}`}
                              onChange={(event) => onModuleVisibilityChange?.(child.id, event.target.checked)}
                            />
                            <span className="switch-control"></span>
                          </label>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUBPAGE 2: SYSTEM AND RECORDING STORAGE CONFIGURATION */}
      {subRoute === "system_systemManagement" && (
        <div style={{ display: "grid", gridTemplateColumns: "1.1fr 0.9fr", gap: "24px" }}>
          {/* Recording & System configurations Form */}
          <div className="tech-card">
            <div className="card-header">
              <div className="card-title">
                <Database size={16} style={{ color: "var(--color-primary)" }} />
                <span>事件录象与存储编排配置</span>
              </div>
            </div>

            <form onSubmit={handleSaveSysSettings} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--border-light)", paddingBottom: "12px" }}>
                <div style={{ display: "flex", flexDirection: "column" }}>
                  <span style={{ fontSize: "13px", fontWeight: "600", color: "var(--text-primary)" }}>事件录像本地存储</span>
                  <span style={{ fontSize: "11px", color: "var(--text-secondary)" }}>开启后，AI告警触发的帧片段会自动保存为 mp4 录像</span>
                </div>
                <label className="switch-label">
                  <input 
                    type="checkbox" 
                    checked={isRecord === 1}
                    onChange={(e) => setIsRecord(e.target.checked ? 1 : 0)}
                  />
                  <span className="switch-control"></span>
                </label>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--border-light)", paddingBottom: "12px" }}>
                <div style={{ display: "flex", flexDirection: "column" }}>
                  <span style={{ fontSize: "13px", fontWeight: "600", color: "var(--text-primary)" }}>断网续传机制</span>
                  <span style={{ fontSize: "11px", color: "var(--text-secondary)" }}>网络异常断开时，缓存分析结果，待网络恢复自动上报</span>
                </div>
                <label className="switch-label">
                  <input 
                    type="checkbox" 
                    checked={isResumeTransfer === 1}
                    onChange={(e) => setIsResumeTransfer(e.target.checked ? 1 : 0)}
                  />
                  <span className="switch-control"></span>
                </label>
              </div>

              <div className="form-group">
                <label className="form-label">事件录像本地存储时长 (天)</label>
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <input 
                    type="number" 
                    className="form-input" 
                    value={saveDuration}
                    onChange={(e) => setSaveDuration(Math.max(1, parseInt(e.target.value) || 1))}
                    min="1"
                    style={{ width: "120px" }}
                  />
                  <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>天（超限自动循环覆盖覆写）</span>
                </div>
              </div>

              <div style={{ display: "flex", gap: "10px", marginTop: "4px" }}>
                <button type="submit" className="btn btn-primary btn-sm" style={{ padding: "0 16px", height: "34px" }}>
                  保存存储配置
                </button>
              </div>
            </form>

            <div style={{ borderTop: "1px solid var(--border-light)", marginTop: "20px", paddingTop: "20px" }}>
              <div style={{ fontSize: "12px", fontWeight: "700", color: "var(--text-primary)", marginBottom: "12px" }}>
                设备管理与备份维护
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "12px" }}>
                <button className="btn btn-secondary btn-sm" onClick={() => triggerSuccess("成功下载 sqlite_gateway_backup.db 备份包")}>
                  备份 SQLite 数据库
                </button>
                <button className="btn btn-secondary btn-sm" onClick={() => triggerSuccess("系统参数配置文件已导入，网关加载完毕")}>
                  恢复参数配置文件
                </button>
              </div>
              <div style={{ display: "flex", gap: "10px" }}>
                <button 
                  className="btn btn-danger btn-sm" 
                  onClick={() => {
                    const confirmReboot = window.confirm("确定要下发 Reboot 指令，冷重启边缘计算盒子吗？");
                    if (confirmReboot) {
                      triggerSuccess("冷重启指令下发中... 请等待 60 秒重连");
                    }
                  }}
                  style={{ flex: 1 }}
                >
                  重启网关设备
                </button>
                <button 
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    const confirmReset = window.confirm("此操作将完全抹除本地参数设置，并恢复出厂默认值，确定？");
                    if (confirmReset) {
                      triggerSuccess("恢复出厂数据库中... 系统自动冷重启");
                    }
                  }}
                  style={{ border: "1px solid var(--color-danger)", color: "var(--color-danger)" }}
                >
                  恢复出厂设置
                </button>
              </div>
            </div>
          </div>

          {/* System diagnosis watchbox */}
          <div className="tech-card">
            <div className="card-header">
              <div className="card-title">
                <AlertCircle size={16} style={{ color: "var(--color-warning)" }} />
                <span>边缘网关健康运行诊断箱</span>
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "12px", fontSize: "13px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid var(--border-light)", paddingBottom: "8px" }}>
                <span style={{ color: "var(--text-secondary)" }}>主存储区保护:</span>
                <span style={{ fontWeight: "bold", color: "var(--color-success)" }}>未写保护 (动态读写正常)</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid var(--border-light)", paddingBottom: "8px" }}>
                <span style={{ color: "var(--text-secondary)" }}>NPU 核心超温阈值:</span>
                <span style={{ fontWeight: "bold" }}>85 °C (当前芯片核心: 48°C)</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid var(--border-light)", paddingBottom: "8px" }}>
                <span style={{ color: "var(--text-secondary)" }}>系统守护线程 (Watchdog):</span>
                <span style={{ fontWeight: "bold", color: "var(--color-success)" }}>动态就绪并挂载</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid var(--border-light)", paddingBottom: "8px" }}>
                <span style={{ color: "var(--text-secondary)" }}>闪存介质磨损指数:</span>
                <span style={{ fontWeight: "bold", fontFamily: "var(--font-mono)" }}>98% (健康度良好)</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUBPAGE 3: FIREWALL IP ACCESS WHITELIST CONFIGURATION */}
      {subRoute === "system_whitelist" && (
        <div style={{ display: "grid", gridTemplateColumns: "1.1fr 0.9fr", gap: "24px" }}>
          {/* Whitelist Settings Form */}
          <div className="tech-card">
            <div className="card-header">
              <div className="card-title">
                <ShieldCheck size={16} style={{ color: "var(--color-success)" }} />
                <span>IP 网络准入安全白名单控制 (ACL)</span>
              </div>
            </div>

            <form onSubmit={handleSaveWhitelistSettings} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--border-light)", paddingBottom: "12px" }}>
                <div style={{ display: "flex", flexDirection: "column" }}>
                  <span style={{ fontSize: "13px", fontWeight: "600", color: "var(--text-primary)" }}>白名单限制状态</span>
                  <span style={{ fontSize: "11px", color: "var(--text-secondary)" }}>开启后，非白名单列表中的 IP 将无法建立连接访问网关</span>
                </div>
                <label className="switch-label">
                  <input 
                    type="checkbox" 
                    checked={whitelistStatus === 1}
                    onChange={(e) => setWhitelistStatus(e.target.checked ? 1 : 0)}
                  />
                  <span className="switch-control"></span>
                </label>
              </div>

              <div className="form-group" style={{ marginBottom: "8px" }}>
                <label className="form-label">准入 IP 白名单过滤清单</label>
                <textarea
                  className="form-input"
                  style={{
                    height: "180px",
                    padding: "10px",
                    fontFamily: "var(--font-mono)",
                    lineHeight: "1.6",
                    resize: "none"
                  }}
                  placeholder="每行输入一个 IP 地址，例如：\n192.168.1.100\n192.168.1.185"
                  value={whitelistText}
                  onChange={(e) => setWhitelistText(e.target.value)}
                  required
                />
                <span style={{ fontSize: "10px", color: "var(--text-muted)", display: "block", marginTop: "4px" }}>
                  提示：每行仅填入单个 IPv4 地址。未启动限制状态下，此白名单静默不拦截。
                </span>
              </div>

              <div style={{ display: "flex", gap: "10px" }}>
                <button type="submit" className="btn btn-primary btn-sm" style={{ padding: "0 16px", height: "34px" }}>
                  应用白名单规则
                </button>
              </div>
            </form>
          </div>

          {/* Active firewall rules overview */}
          <div className="tech-card">
            <div className="card-header">
              <div className="card-title">
                <ShieldCheck size={16} />
                <span>当前处于活动状态的准入规则 ({whitelists.length} 个)</span>
              </div>
            </div>
            <table className="tech-table">
              <thead>
                <tr>
                  <th>网络物理 IP</th>
                  <th>解析标定</th>
                  <th style={{ textAlign: "right" }}>防火墙状态</th>
                </tr>
              </thead>
              <tbody>
              {whitelists.map(wl => (
                  <tr key={wl.id}>
                    <td style={{ fontFamily: "var(--font-mono)", fontWeight: "700" }}>{wl.ip}</td>
                    <td>{wl.name}</td>
                    <td style={{ textAlign: "right", color: "var(--color-success)", fontWeight: "bold", fontSize: "11px" }}>
                      已放行
                    </td>
                  </tr>
                ))}
                {whitelists.length === 0 && (
                  <tr>
                    <td colSpan={3} style={{ textAlign: "center", padding: "20px", color: "var(--text-muted)" }}>
                      无任何 IP 规则放行
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUBPAGE 4: SYSTEM SYSYEMLOG PROCESS LOGGER */}
      {subRoute === "system_systemlog" && (
        <div className="tech-card" style={{ display: "flex", flexDirection: "column" }}>
          <div className="card-header">
            <div className="card-title">
              <List size={16} style={{ color: "var(--color-primary)" }} />
              <span>运行日志</span>
            </div>
            <span style={{ color: "var(--text-muted)", fontFamily: "var(--font-mono)", fontSize: "10px" }}>
              {filteredSystemLogs.length} / {normalizedSystemLogs.length} 条
            </span>
          </div>

          <div className="system-log-filter-bar">
            <div className="system-log-filter-title">
              <Filter size={13} />
              <span>筛选日志</span>
            </div>
            <label className="system-log-filter-field">
              <span>日志类型</span>
              <select
                className="form-select"
                value={logCategory}
                onChange={handleLogCategoryChange}
                aria-label="日志类型筛选"
              >
                {LOG_CATEGORY_OPTIONS.map(option => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </label>
            <label className="system-log-filter-field">
              <span>起始时间</span>
              <input
                type="datetime-local"
                className="form-input"
                step="1"
                value={logStartTime}
                onChange={handleLogStartTimeChange}
                aria-label="运行日志起始时间"
              />
            </label>
            <label className="system-log-filter-field">
              <span>终止时间</span>
              <input
                type="datetime-local"
                className="form-input"
                step="1"
                value={logEndTime}
                onChange={handleLogEndTimeChange}
                aria-label="运行日志终止时间"
              />
            </label>
            <div className="system-log-export-actions">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={resetLogFilters}
              >
                <RefreshCw size={12} />
                <span>重置筛选</span>
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleExportLogs}
                disabled={selectedFilteredLogs.length === 0 || hasInvalidLogTimeRange}
              >
                <Download size={13} />
                <span>批量导出{selectedFilteredLogs.length > 0 ? ` (${selectedFilteredLogs.length})` : ""}</span>
              </button>
            </div>
          </div>

          {selectedLogTimeError && (
            <div className="system-log-filter-error">
              <AlertCircle size={13} />
              <span>{selectedLogTimeError}</span>
            </div>
          )}

          <div className="system-log-list">
            <div className="system-log-list-header">
              <label className="system-log-select-all">
                <input
                  type="checkbox"
                  className="system-log-row-checkbox"
                  checked={isAllFilteredLogsSelected}
                  onChange={toggleAllFilteredLogs}
                  disabled={filteredSystemLogs.length === 0}
                  aria-label="全选当前筛选结果"
                />
                <span>全选当前结果</span>
              </label>
              <span>{selectedFilteredLogs.length} / {filteredSystemLogs.length} 条已选</span>
            </div>
            {filteredSystemLogs.length > 0 ? filteredSystemLogs.map(log => (
              <label key={log.id} className={`system-log-row ${log.level}`}>
                <input
                  type="checkbox"
                  className="system-log-row-checkbox"
                  checked={selectedLogIds.includes(log.id)}
                  onChange={() => toggleLogSelection(log.id)}
                  aria-label={`选择日志 ${log.time} ${log.message}`}
                />
                <span className="system-log-time">{log.time}</span>
                <span className={`system-log-category ${log.category}`}>{log.categoryLabel}</span>
                <span className={`system-log-level ${log.level}`}>{LOG_LEVEL_LABELS[log.level]}</span>
                <span className="system-log-message">{log.message}</span>
              </label>
            )) : (
              <div className="system-log-empty">暂无匹配的运行日志</div>
            )}
          </div>
        </div>
      )}

      {/* SUBPAGE 5: PING NETWORK DIAGNOSTIC TERMINAL */}
      {subRoute === "system_ping" && (
        <div className="tech-card" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div className="card-header">
            <div className="card-title">
              <Terminal size={16} style={{ color: "var(--text-primary)" }} />
              <span>独立网卡 Ping 链路抖动测试工具</span>
            </div>
          </div>

          <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
            <span style={{ fontSize: "13px", fontWeight: "600", color: "var(--text-secondary)" }}>
              输入目标网络主机 IP:
            </span>
            <input 
              type="text" 
              className="form-input" 
              value={pingHost} 
              onChange={(e) => setPingHost(e.target.value)} 
              disabled={isDiagnosing} 
              style={{ width: "240px", height: "36px" }} 
            />
            <button 
              className={`btn ${isDiagnosing ? "btn-danger" : "btn-primary"} btn-sm`} 
              onClick={triggerPingTest} 
              disabled={isDiagnosing}
              style={{ height: "36px" }}
            >
              <Play size={12} />
              <span>开始链路测试</span>
            </button>
          </div>

          <div style={{ flex: 1, minHeight: 0 }}>
            <div className="tech-terminal" style={{ height: "360px" }}>
              {terminalLines.map((line, idx) => (
                <div key={idx} className={`terminal-line ${line.type}`}>
                  {line.text}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* DEFAULT SUBPAGE (system_information): SPECIFICATIONS & OTA UPGRADE */}
      {(!subRoute || subRoute === "system_information") && (
        <div style={{ display: "grid", gridTemplateColumns: "1.1fr 0.9fr", gap: "24px" }}>
          {/* Spec details card */}
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            <div className="tech-card">
              <div className="card-header">
                <div className="card-title">
                  <Cpu size={16} style={{ color: "var(--color-primary)" }} />
                  <span>边缘智算平台 芯片底座规格</span>
                </div>
                <div className="card-actions">
                  <div className={isAuthorized ? "badge-authorized" : "badge-unauthorized"}>
                    <span>{isAuthorized ? "● 商业授权正常" : "● 未商业激活"}</span>
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "12px", fontSize: "13px", marginTop: "6px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid var(--border-light)", paddingBottom: "8px" }}>
                  <span style={{ color: "var(--text-secondary)" }}>边缘硬件芯片架构:</span>
                  <span style={{ fontWeight: "bold" }}>{stats.npuModel}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid var(--border-light)", paddingBottom: "8px" }}>
                  <span style={{ color: "var(--text-secondary)" }}>核心固件版本内核:</span>
                  <span style={{ fontWeight: "bold", fontFamily: "var(--font-mono)" }}>{stats.firmwareVersion}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid var(--border-light)", paddingBottom: "8px" }}>
                  <span style={{ color: "var(--text-secondary)" }}>硬件 SoC CPU 序列号:</span>
                  <span style={{ fontWeight: "bold", fontFamily: "var(--font-mono)", color: "var(--color-primary)" }}>{stats.cpuSerial}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid var(--border-light)", paddingBottom: "8px" }}>
                  <span style={{ color: "var(--text-secondary)" }}>网卡主物理接口 (eth0 MAC):</span>
                  <span style={{ fontWeight: "bold", fontFamily: "var(--font-mono)" }}>{stats.macAddress}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid var(--border-light)", paddingBottom: "8px" }}>
                  <span style={{ color: "var(--text-secondary)" }}>网卡次物理接口 (eth1 MAC):</span>
                  <span style={{ fontWeight: "bold", fontFamily: "var(--font-mono)" }}>3C:1E:04:A2:2B:FC</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid var(--border-light)", paddingBottom: "8px" }}>
                  <span style={{ color: "var(--text-secondary)" }}>系统在线不间断运行时间:</span>
                  <span style={{ fontWeight: "bold" }}>{stats.systemUptime}</span>
                </div>
              </div>

              {/* License activate button */}
              <div style={{ marginTop: "16px", display: "flex", justifyContent: "flex-end" }}>
                <button 
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setLicenseKey("");
                    setAuthError("");
                    setShowAuthModal(true);
                  }}
                  style={{ display: "flex", alignItems: "center", gap: "6px" }}
                >
                  <Key size={13} style={{ color: "var(--color-primary)" }} />
                  <span>设备商业授权激活</span>
                </button>
              </div>
            </div>
          </div>

          {/* Firmware OTA Upgrade card */}
          <div className="tech-card" style={{ display: "flex", flexDirection: "column" }}>
            <div className="card-header">
              <div className="card-title">
                <RefreshCw size={16} style={{ color: "var(--color-success)" }} />
                <span>固件在线 OTA 升级舱</span>
              </div>
            </div>
            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "14px" }}>
              <div style={{
                flex: 1,
                border: "2px dashed var(--border-color)",
                borderRadius: "8px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: "var(--bg-input)",
                padding: "20px",
                textAlign: "center"
              }}>
                <RefreshCw size={32} style={{ color: "var(--text-muted)", marginBottom: "8px" }} />
                <span style={{ fontSize: "12px", fontWeight: "bold", display: "block" }}>
                  选择 OTA 固件映像映像包 (.bin)
                </span>
                <span style={{ fontSize: "10px", color: "var(--text-muted)", marginTop: "4px" }}>
                  支持最大 512MB 二进制文件
                </span>
              </div>

              <button 
                className="btn btn-primary"
                onClick={() => triggerSuccess("OTA 校验包哈希核算正确，系统将在升级完毕后自动重启")}
                style={{ width: "100%", marginTop: "auto" }}
              >
                校验并启动 OTA 升级
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SYSTEM AUTHORIZATION GLASS DIALOG MODAL */}
      {showAuthModal && (
        <div className="sys-modal-overlay">
          <div className="sys-glass-modal">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <h3 style={{ fontSize: "14px", fontWeight: "700", color: "var(--text-primary)", display: "flex", alignItems: "center", gap: "6px" }}>
                <Key size={16} style={{ color: "var(--color-primary)" }} />
                <span>设备商业激活授权</span>
              </h3>
              <button 
                onClick={() => setShowAuthModal(false)}
                style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer" }}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleAuthSubmit}>
              <div className="form-group" style={{ marginBottom: "12px" }}>
                <label className="form-label">硬件 SoC 设备序列号</label>
                <input 
                  type="text" 
                  className="form-input" 
                  value={stats.cpuSerial} 
                  disabled 
                  style={{ fontFamily: "var(--font-mono)", backgroundColor: "var(--border-light)" }}
                />
              </div>

              <div className="form-group" style={{ marginBottom: "16px" }}>
                <label className="form-label">贴入 24 位商业激活码</label>
                <textarea 
                  className="form-input" 
                  placeholder="请输入您的许可证授权秘钥..."
                  value={licenseKey}
                  onChange={(e) => {
                    setLicenseKey(e.target.value);
                    if (e.target.value.trim()) setAuthError("");
                  }}
                  style={{
                    height: "100px",
                    padding: "8px",
                    fontFamily: "var(--font-mono)",
                    resize: "none",
                    lineHeight: "1.4"
                  }}
                  autoFocus
                  required
                />
                {authError && (
                  <span style={{ fontSize: "11px", color: "var(--color-danger)", display: "block", marginTop: "4px" }}>
                    {authError}
                  </span>
                )}
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowAuthModal(false)}>
                  取消
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  确认授权
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
