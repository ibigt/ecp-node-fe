import React, { useState, useEffect } from "react";
import { 
  Server, Share2, FileText, Tag, Trash2, Edit, Plus, ArrowLeft, Check, 
  AlertTriangle, Key, Cpu, HelpCircle, HardDrive, Wifi, WifiOff, RefreshCw, X, Link, Link2Off
} from "lucide-react";
import { initialForwardingApps } from "../mock/mockData";

// Mappings for point categories and report types
const pointTypeMap = new Map([
  [1, "遥信"],
  [2, "遥测"],
  [3, "遥控"],
  [4, "遥调"]
]);

const reportTypeListMap = new Map([
  [1, "属性设置"],
  [100, "属性上报"],
  [101, "分析报警"]
]);

const httpReportTypeListMap = new Map([
  [100, "属性"],
  [101, "分析报警"],
  [102, "报警视频"],
  [103, "运行信息"],
  [50, "软件升级"],
  [104, "录像分析"]
]);

const mockScripts = [
  { id: "func-01", name: "vibrationFilter", remarks: "卡尔曼噪声滤波脚本" },
  { id: "func-02", name: "overheatProtection", remarks: "过温继电器自锁脚本" }
];

const availableSourcePoints = [
  { id: "dev-01-temp", name: "机房环境传感器01 - 温度", unit: "°C" },
  { id: "dev-01-humid", name: "机房环境传感器01 - 湿度", unit: "%RH" },
  { id: "dev-02-pressure", name: "2号锅炉压力变送器 - 蒸汽压力", unit: "MPa" },
  { id: "dev-02-flow", name: "2号锅炉压力变送器 - 蒸汽流量", unit: "t/h" },
  { id: "dev-03-voltage", name: "变压器运行监测器 - A相电压", unit: "V" },
  { id: "dev-03-current", name: "变压器运行监测器 - A相电流", unit: "A" },
  { id: "dev-04-vibration", name: "振动传感器04 - 振动烈度", unit: "mm/s" }
];

export default function Forwarding() {
  const [apps, setApps] = useState(() => {
    const local = localStorage.getItem("aiotec_forwarding_apps");
    return local ? JSON.parse(local) : initialForwardingApps;
  });

  const [pageShow, setPageShow] = useState(true);
  const [configInfo, setConfigInfo] = useState(null);
  const [activeName, setActiveName] = useState("1");
  const [loading, setLoading] = useState(false);

  // Dialogs
  const [addVisible, setAddVisible] = useState(false);
  const [addForm, setAddForm] = useState({ apply_name: "", apply_type: 1 });
  const [isAddMode, setIsAddMode] = useState(true);

  // Configuration JSON forms
  const [configForm, setConfigForm] = useState({
    server_config: {},
    notice_config: {},
    report_config: {},
    topic_config: [],
    http_config: [],
    port: 2404,
    max_low_prio_size: 100,
    max_high_prio_size: 100,
    data: []
  });

  // Inner dialogs for configs (Topics or HTTP URLs or 104 Point)
  const [addThemeVisible, setAddThemeVisible] = useState(false);
  const [addThemeTitle, setAddThemeTitle] = useState("新增");
  const [themeForm, setThemeForm] = useState({});
  const [themeIndex, setThemeIndex] = useState(-1);

  // Key-value pairs lists for HTTP
  const [requestHeadersList, setRequestHeadersList] = useState([]);
  const [requestParamsList, setRequestParamsList] = useState([]);

  // 104 Point list Dialogs
  const [pointVisible, setPointVisible] = useState(false);
  const [tagList, setTagList] = useState([{ name: "", category: 1, identifier: "", start: "", end: "" }]);
  const [pointSelection, setPointSelection] = useState([]);
  
  // Filtering & Pagination Mock
  const [queryForm, setQueryForm] = useState({ category: "", page: 1, size: 5 });
  const [selected104Category, setselected104Category] = useState("");

  // Simulated Logs and Tags modals
  const [showLogModal, setShowLogModal] = useState(false);
  const [showTagModal, setShowTagModal] = useState(false);
  const [modalApp, setModalApp] = useState(null);
  const [appLogs, setAppLogs] = useState([]);
  const [appTags, setAppTags] = useState([]);
  const [newTagInput, setNewTagInput] = useState("");

  // Caching simulator states
  const [isForwardingActive, setIsForwardingActive] = useState(true);
  const [localCacheSize, setLocalCacheSize] = useState(12.4);
  const [localRecords, setLocalRecords] = useState(0);

  // Sync state to local storage
  useEffect(() => {
    localStorage.setItem("aiotec_forwarding_apps", JSON.stringify(apps));
  }, [apps]);

  // SQLite cache background fluctuation simulation
  useEffect(() => {
    const interval = setInterval(() => {
      if (!isForwardingActive) {
        setLocalRecords(r => r + Math.floor(2 + Math.random() * 2));
        setLocalCacheSize(s => parseFloat((s + 0.08).toFixed(2)));
      } else {
        setLocalRecords(r => {
          if (r > 0) return Math.max(0, r - Math.floor(8 + Math.random() * 4));
          return 0;
        });
        setLocalCacheSize(s => {
          if (s > 12.4) return Math.max(12.4, parseFloat((s - 0.16).toFixed(2)));
          return 12.4;
        });
      }
    }, 2000);
    return () => clearInterval(interval);
  }, [isForwardingActive]);

  // Main list operations
  const addData = () => {
    setIsAddMode(true);
    setAddForm({ apply_name: "", apply_type: 1 });
    setAddVisible(true);
  };

  const editData = (item, e) => {
    e.stopPropagation();
    setIsAddMode(false);
    setAddForm({ ...item });
    setAddVisible(true);
  };

  const submitForm = (e) => {
    e.preventDefault();
    if (!addForm.apply_name) return;

    if (isAddMode) {
      // Create new application
      const defaultConfigs = {
        1: {
          server_config: { address: "192.168.1.200", port: 1883, client_id: "edge_client_" + Math.floor(Math.random()*1000), keepalive: 60, qos: 0 },
          notice_config: { notice_topic: "conn/topic", notice_msg: "Online", dyingwords_topic: "will/topic", dyingwords_qos: 0, dyingwords_retain: 2, dyingwords_msg: "Offline" },
          report_config: { report_type: 1, report_cycle: 10 },
          topic_config: []
        },
        2: {
          report_config: { timeout: 30, upgrade_interval: 60 },
          http_config: []
        },
        3: {
          server_config: { gateway_name: addForm.apply_name + "_cloud", address: "192.168.1.250/api", token: "", heart_duration: 30 }
        },
        4: {
          port: 2404,
          max_low_prio_size: 100,
          max_high_prio_size: 100,
          data: []
        }
      };

      const newApp = {
        id: "app-" + Date.now(),
        apply_name: addForm.apply_name,
        apply_type: parseInt(addForm.apply_type, 10),
        apply_status: 2, // Disabled by default
        apply_config: JSON.stringify(defaultConfigs[addForm.apply_type] || {})
      };
      setApps(prev => [...prev, newApp]);
    } else {
      // Edit existing application
      setApps(prev => prev.map(a => a.id === addForm.id ? { ...a, apply_name: addForm.apply_name, apply_type: parseInt(addForm.apply_type, 10) } : a));
    }

    setAddVisible(false);
  };

  const delData = (item, e) => {
    e.stopPropagation();
    if (window.confirm(`提示：是否删除数据上报 “${item.apply_name}”？`)) {
      setApps(prev => prev.filter(a => a.id !== item.id));
      if (configInfo && configInfo.id === item.id) {
        setPageShow(true);
        setConfigInfo(null);
      }
    }
  };

  const changeState = (item) => {
    const nextStatus = item.apply_status === 1 ? 2 : 1;
    setApps(prev => prev.map(a => a.id === item.id ? { ...a, apply_status: nextStatus } : a));
  };

  const configData = (item, e) => {
    e.stopPropagation();
    setLoading(true);
    setTimeout(() => {
      setConfigInfo(item);
      const parsedConfig = JSON.parse(item.apply_config || "{}");
      setConfigForm({
        server_config: parsedConfig.server_config || {},
        notice_config: parsedConfig.notice_config || {},
        report_config: parsedConfig.report_config || {},
        topic_config: parsedConfig.topic_config || [],
        http_config: parsedConfig.http_config || [],
        port: parsedConfig.port || 2404,
        max_low_prio_size: parsedConfig.max_low_prio_size || 100,
        max_high_prio_size: parsedConfig.max_high_prio_size || 100,
        data: parsedConfig.data || []
      });
      setActiveName("1");
      setselected104Category("");
      setPageShow(false);
      setLoading(false);
    }, 300);
  };

  // Dialog configurations triggers
  const openLogs = (item, e) => {
    e.stopPropagation();
    setModalApp(item);
    setAppLogs([
      `${new Date().toLocaleDateString()} 21:10:05 [Init] Uplink connection handshakes started.`,
      `${new Date().toLocaleDateString()} 21:10:06 [Socket] Dynamic socket channel established on host interface.`,
      `${new Date().toLocaleDateString()} 21:10:08 [Broker] Subscribed and bound successfully. Heartbeats initialized.`
    ]);
    setShowLogModal(true);
  };

  const openTags = (item, e) => {
    e.stopPropagation();
    setModalApp(item);
    // Extract labels or tags associated
    setAppTags(["工业互联", "边缘计算", "实时上报", item.apply_type === 1 ? "MQTT网关" : item.apply_type === 2 ? "HTTP代理" : item.apply_type === 3 ? "私有云" : "电力104从站"]);
    setShowTagModal(true);
  };

  const addTagItem = () => {
    if (!newTagInput.trim()) return;
    setAppTags(prev => [...prev, newTagInput.trim()]);
    setNewTagInput("");
  };

  const deleteTagItem = (index) => {
    setAppTags(prev => prev.filter((_, i) => i !== index));
  };

  // Submit dynamic configs inside Detail panel
  const saveFullConfig = (updatedForm) => {
    const updatedJSON = JSON.stringify(updatedForm);
    setApps(prev => prev.map(a => a.id === configInfo.id ? { ...a, apply_config: updatedJSON } : a));
    setConfigForm(updatedForm);
    alert("操作成功！数据配置已保存同步。");
  };

  // Sub-theme Dialog operations for MQTT/HTTP
  const addTheme = () => {
    setThemeIndex(-1);
    setAddThemeTitle("新增");
    if (configInfo.apply_type === 1) {
      setThemeForm({ topic_name: "", topic_type: 100, script_id: 0 });
    } else if (configInfo.apply_type === 2) {
      setThemeForm({ configuration_name: "", report_type: 100, host_head: "http", request_address: "", request_body: "", script_id: 0 });
      setRequestHeadersList([]);
      setRequestParamsList([]);
    } else if (configInfo.apply_type === 4) {
      setThemeForm({ address: "", category: 2, identifier: "", desc: "" });
    }
    setAddThemeVisible(true);
  };

  const editTheme = (row, index) => {
    setThemeIndex(index);
    setAddThemeTitle("编辑");
    setThemeForm({ ...row });
    if (configInfo.apply_type === 2) {
      setRequestHeadersList(row.request_header || []);
      setRequestParamsList(row.request_parameters || []);
    }
    setAddThemeVisible(true);
  };

  const delTheme = (index, configType) => {
    if (window.confirm("确定删除该配置项项吗？")) {
      const nextList = [...configForm[configType]];
      nextList.splice(index, 1);
      const nextForm = { ...configForm, [configType]: nextList };
      saveFullConfig(nextForm);
    }
  };

  const handleParamsChange = (type, index, field, value) => {
    if (type === "header") {
      const next = [...requestHeadersList];
      next[index] = { ...next[index], [field]: value };
      setRequestHeadersList(next);
    } else {
      const next = [...requestParamsList];
      next[index] = { ...next[index], [field]: value };
      setRequestParamsList(next);
    }
  };

  const addParamsItem = (type) => {
    if (type === "header") {
      setRequestHeadersList(prev => [...prev, { key: "", value: "" }]);
    } else {
      setRequestParamsList(prev => [...prev, { key: "", value: "" }]);
    }
  };

  const delParamsItem = (type, index) => {
    if (type === "header") {
      setRequestHeadersList(prev => prev.filter((_, i) => i !== index));
    } else {
      setRequestParamsList(prev => prev.filter((_, i) => i !== index));
    }
  };

  const submitThemeFormSubmit = (e) => {
    e.preventDefault();
    const configType = configInfo.apply_type === 1 ? "topic_config" : configInfo.apply_type === 2 ? "http_config" : "data";
    
    let processedForm = { ...themeForm };

    if (configInfo.apply_type === 2) {
      // Validate unique report type for HTTP
      if (themeIndex === -1 && configForm.http_config.some(h => h.report_type === parseInt(themeForm.report_type, 10))) {
        alert("错误：只允许添加一种上报属性类型！");
        return;
      }
      processedForm.request_header = requestHeadersList.filter(h => h.key);
      processedForm.request_parameters = requestParamsList.filter(p => p.key);
      processedForm.report_type = parseInt(processedForm.report_type, 10);
    }

    if (configInfo.apply_type === 4) {
      processedForm.category = parseInt(processedForm.category, 10);
    }

    const nextList = [...configForm[configType]];
    if (themeIndex === -1) {
      // Add
      if (configInfo.apply_type === 4) {
        processedForm.id = "pt-" + Date.now();
        processedForm.pro_id = 0;
      }
      nextList.push(processedForm);
    } else {
      // Edit
      nextList[themeIndex] = processedForm;
    }

    const nextForm = { ...configForm, [configType]: nextList };
    saveFullConfig(nextForm);
    setAddThemeVisible(false);
  };

  // 104 generator Point table dialog operations
  const generatePoints = () => {
    setTagList([{ name: "", category: 2, identifier: "9", start: "4001", end: "4005" }]);
    setPointVisible(true);
  };

  const addTagRow = () => {
    setTagList(prev => [...prev, { name: "", category: 2, identifier: "9", start: "", end: "" }]);
  };

  const delTagRow = (index) => {
    setTagList(prev => prev.filter((_, i) => i !== index));
  };

  const handleTagRowChange = (index, field, value) => {
    const next = [...tagList];
    next[index] = { ...next[index], [field]: value };
    setTagList(next);
  };

  const submitGeneratePoints = (e) => {
    e.preventDefault();
    const newGeneratedPoints = [];
    tagList.forEach((tag, idx) => {
      const startAddr = parseInt(tag.start, 10) || 1;
      const endAddr = parseInt(tag.end, 10) || 1;
      const cat = parseInt(tag.category, 10);
      const ident = tag.identifier || "9";
      
      for (let addr = startAddr; addr <= endAddr; addr++) {
        newGeneratedPoints.push({
          id: `pt-gen-${idx}-${addr}-${Date.now()}`,
          name: `${tag.name || '点位'}_0x${addr.toString(16).toUpperCase()}`,
          category: cat,
          identifier: ident,
          address: addr.toString(),
          desc: `自动批量生成的 ${pointTypeMap.get(cat)} 点位`,
          pro_id: 0
        });
      }
    });

    const nextForm = { ...configForm, data: [...configForm.data, ...newGeneratedPoints] };
    saveFullConfig(nextForm);
    setPointVisible(false);
  };

  // 104 Checkbox selections
  const handleSelectRow = (id) => {
    setPointSelection(prev => 
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleSelectAll = (checked) => {
    if (checked) {
      setPointSelection(configForm.data.map(p => p.id));
    } else {
      setPointSelection([]);
    }
  };

  const batchDelPoints = () => {
    if (pointSelection.length === 0) {
      alert("请先选择要删除的点位！");
      return;
    }
    if (window.confirm(`确定删除选中的 ${pointSelection.length} 个点位吗？`)) {
      const nextData = configForm.data.filter(p => !pointSelection.includes(p.id));
      const nextForm = { ...configForm, data: nextData };
      saveFullConfig(nextForm);
      setPointSelection([]);
    }
  };

  // Interactive 104 Source point binding logic
  const handleBindSource = (pointId, sourceId) => {
    const nextData = configForm.data.map(p => 
      p.id === pointId ? { ...p, pro_id: sourceId } : p
    );
    const nextForm = { ...configForm, data: nextData };
    saveFullConfig(nextForm);
  };

  const handleUnbindSource = (pointId) => {
    const nextData = configForm.data.map(p => 
      p.id === pointId ? { ...p, pro_id: 0 } : p
    );
    const nextForm = { ...configForm, data: nextData };
    saveFullConfig(nextForm);
  };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1.3fr 0.7fr", gap: "24px" }}>
      
      {/* Left Area: Applications Grid or Detail Panel */}
      <div style={{ display: "flex", flexDirection: "column", gap: "24px", height: "100%" }}>
        
        {pageShow ? (
          /* SECTION 1: MAIN CARD GRID */
          <div className="tech-card">
            <div className="card-header">
              <div className="card-title">
                <Server size={18} style={{ color: "var(--color-primary)" }} />
                <span>边缘数据转发转发应用管理 (Data Applications Grid)</span>
              </div>
            </div>
            
            <p style={{ color: "var(--text-secondary)", fontSize: "13px", margin: "8px 16px 20px" }}>
              管理边缘智能盒上安装的数据发布和转发通道。您可以创建 MQTT 代理推送、HTTP API 遥测、私有云链路或 IEC 60870-5-104 电力主从规约通讯实例。
            </p>

            <div style={{ 
              display: "grid", 
              gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", 
              gap: "20px",
              padding: "0 16px 24px"
            }}>
              
              {/* Dashed Add Card */}
              <div 
                onClick={addData}
                className="tech-card hover-glow"
                style={{ 
                  border: "2px dashed var(--border-light)", 
                  height: "170px", 
                  display: "flex", 
                  flexDirection: "column", 
                  alignItems: "center", 
                  justifyContent: "center",
                  cursor: "pointer",
                  backgroundColor: "rgba(2, 132, 199, 0.01)",
                  gap: "10px"
                }}
              >
                <Plus size={32} style={{ color: "var(--color-primary)" }} />
                <span style={{ fontWeight: "bold", fontSize: "14px", color: "var(--color-primary)" }}>新建转发应用</span>
              </div>

              {/* Application Cards */}
              {apps.map(app => {
                const config = JSON.parse(app.apply_config || "{}");
                return (
                  <div key={app.id} className="tech-card" style={{ height: "170px", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "16px" }}>
                    
                    {/* Header */}
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                      <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          <span style={{ fontWeight: "bold", fontSize: "14px", color: "var(--text-main)" }}>{app.apply_name}</span>
                          <button onClick={(e) => editData(app, e)} style={{ background: "none", border: "none", cursor: "pointer", padding: "2px", color: "var(--text-secondary)" }}>
                            <Edit size={12} />
                          </button>
                        </div>
                        <span style={{ 
                          fontSize: "10px", 
                          padding: "2px 6px", 
                          backgroundColor: "var(--bg-app)", 
                          color: "var(--text-secondary)", 
                          borderRadius: "4px", 
                          width: "fit-content",
                          fontWeight: "600"
                        }}>
                          {app.apply_type === 1 ? "mqtt转发" : app.apply_type === 2 ? "http转发" : app.apply_type === 3 ? "私有云服务" : "104协议"}
                        </span>
                      </div>

                      {/* Power switch */}
                      <label className="tech-switch" style={{ display: "inline-flex", cursor: "pointer" }}>
                        <input 
                          type="checkbox" 
                          checked={app.apply_status === 1}
                          onChange={() => changeState(app)}
                          style={{ display: "none" }}
                        />
                        <span style={{ 
                          width: "36px", 
                          height: "20px", 
                          backgroundColor: app.apply_status === 1 ? "var(--color-success)" : "var(--border-light)", 
                          borderRadius: "10px",
                          display: "inline-block",
                          position: "relative",
                          transition: "background-color 0.2s"
                        }}>
                          <span style={{ 
                            width: "16px", 
                            height: "16px", 
                            backgroundColor: "white", 
                            borderRadius: "50%", 
                            position: "absolute",
                            top: "2px",
                            left: app.apply_status === 1 ? "18px" : "2px",
                            transition: "left 0.2s"
                          }}></span>
                        </span>
                      </label>
                    </div>

                    {/* Telemetry info summary */}
                    <div style={{ fontSize: "11px", color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>
                      {app.apply_type === 1 && `地址: ${config.server_config?.address || "未配置"}:${config.server_config?.port || ""}`}
                      {app.apply_type === 2 && `接口配置: ${config.http_config?.length || 0} 个 URL 终端`}
                      {app.apply_type === 3 && `云端端点: ${config.server_config?.address || "未配置"}`}
                      {app.apply_type === 4 && `从站端口: ${config.port || 2404} | 点位: ${config.data?.length || 0} 个`}
                    </div>

                    {/* Action buttons */}
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid var(--border-light)", paddingTop: "10px" }}>
                      
                      <button 
                        onClick={(e) => configData(app, e)}
                        className="btn btn-secondary btn-sm" 
                        style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}
                      >
                        <RefreshCw size={12} />
                        <span>配置</span>
                      </button>

                      <div style={{ display: "flex", gap: "8px" }}>
                        <button 
                          onClick={(e) => openLogs(app, e)}
                          title="日志" 
                          style={{ background: "none", border: "none", padding: "4px", cursor: "pointer", color: "var(--text-secondary)" }}
                        >
                          <FileText size={14} />
                        </button>
                        
                        <button 
                          onClick={(e) => openTags(app, e)}
                          title="标签" 
                          style={{ background: "none", border: "none", padding: "4px", cursor: "pointer", color: "var(--text-secondary)" }}
                        >
                          <Tag size={14} />
                        </button>

                        <button 
                          onClick={(e) => delData(app, e)}
                          title="删除" 
                          style={{ background: "none", border: "none", padding: "4px", cursor: "pointer", color: "var(--color-danger)" }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>

                    </div>
                  </div>
                );
              })}

            </div>
          </div>
        ) : (
          /* SECTION 2: DETAIL CONFIGURATION PANEL */
          <div className="tech-card" style={{ padding: "20px" }}>
            
            {/* Header back bar */}
            <div style={{ display: "flex", alignItems: "center", gap: "12px", borderBottom: "1px solid var(--border-light)", paddingBottom: "16px", marginBottom: "20px" }}>
              <button 
                onClick={() => setPageShow(true)}
                className="btn btn-secondary btn-sm"
                style={{ padding: "4px 8px" }}
              >
                <ArrowLeft size={14} />
              </button>
              <h2 style={{ fontSize: "16px", fontWeight: "bold" }}>应用配置项: {configInfo.apply_name}</h2>
              <span style={{ fontSize: "10px", padding: "2px 6px", backgroundColor: "rgba(2,132,199,0.08)", color: "var(--color-primary)", borderRadius: "4px", fontWeight: "bold" }}>
                {configInfo.apply_type === 1 ? "MQTT 转发" : configInfo.apply_type === 2 ? "HTTP 转发" : configInfo.apply_type === 3 ? "私有云服务" : "104 从站规约"}
              </span>
            </div>

            {loading ? (
              <div style={{ textAlign: "center", padding: "40px", color: "var(--text-secondary)" }}>正在载入并解析配置字段...</div>
            ) : (
              <div>
                
                {/* 1. MQTT CONFIGURATION TABS AND FORMS */}
                {configInfo.apply_type === 1 && (
                  <div>
                    {/* Tabs navigation */}
                    <div className="tab-menu" style={{ display: "flex", gap: "8px", borderBottom: "1px solid var(--border-light)", marginBottom: "20px" }}>
                      {["服务器配置", "连接通知配置", "上报配置", "主题配置"].map((tabLabel, idx) => (
                        <button
                          key={idx}
                          onClick={() => setActiveName((idx + 1).toString())}
                          className={`tab-item ${activeName === (idx + 1).toString() ? "active" : ""}`}
                          style={{
                            padding: "8px 16px",
                            border: "none",
                            background: "none",
                            borderBottom: activeName === (idx + 1).toString() ? "2px solid var(--color-primary)" : "none",
                            fontWeight: activeName === (idx + 1).toString() ? "bold" : "normal",
                            cursor: "pointer"
                          }}
                        >
                          {tabLabel}
                        </button>
                      ))}
                    </div>

                    {/* Tab 1: Server Config */}
                    {activeName === "1" && (
                      <form onSubmit={(e) => {
                        e.preventDefault();
                        saveFullConfig(configForm);
                      }} style={{ maxWidth: "500px", display: "flex", flexDirection: "column", gap: "16px" }}>
                        <div className="form-group">
                          <span className="form-label">服务器地址 *</span>
                          <input 
                            type="text" 
                            className="form-input" 
                            value={configForm.server_config?.address || ""}
                            onChange={(e) => setConfigForm({
                              ...configForm,
                              server_config: { ...configForm.server_config, address: e.target.value }
                            })}
                            required
                          />
                        </div>
                        <div className="form-group">
                          <span className="form-label">端口号 *</span>
                          <input 
                            type="number" 
                            className="form-input" 
                            value={configForm.server_config?.port || ""}
                            onChange={(e) => setConfigForm({
                              ...configForm,
                              server_config: { ...configForm.server_config, port: parseInt(e.target.value, 10) }
                            })}
                            required
                          />
                        </div>
                        <div className="form-group">
                          <span className="form-label">Client ID</span>
                          <input 
                            type="text" 
                            className="form-input" 
                            value={configForm.server_config?.client_id || ""}
                            onChange={(e) => setConfigForm({
                              ...configForm,
                              server_config: { ...configForm.server_config, client_id: e.target.value }
                            })}
                          />
                        </div>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                          <div className="form-group">
                            <span className="form-label">用户名</span>
                            <input 
                              type="text" 
                              className="form-input" 
                              value={configForm.server_config?.user_name || ""}
                              onChange={(e) => setConfigForm({
                                ...configForm,
                                server_config: { ...configForm.server_config, user_name: e.target.value }
                              })}
                            />
                          </div>
                          <div className="form-group">
                            <span className="form-label">密码</span>
                            <input 
                              type="password" 
                              className="form-input" 
                              value={configForm.server_config?.user_pwd || ""}
                              onChange={(e) => setConfigForm({
                                ...configForm,
                                server_config: { ...configForm.server_config, user_pwd: e.target.value }
                              })}
                            />
                          </div>
                        </div>
                        <div className="form-group">
                          <span className="form-label">Keep Alive 心跳周期 (秒) *</span>
                          <input 
                            type="number" 
                            className="form-input" 
                            value={configForm.server_config?.keepalive || 60}
                            onChange={(e) => setConfigForm({
                              ...configForm,
                              server_config: { ...configForm.server_config, keepalive: parseInt(e.target.value, 10) }
                            })}
                            required
                          />
                        </div>
                        <div className="form-group">
                          <span className="form-label">发送 QoS *</span>
                          <div style={{ display: "flex", gap: "16px", marginTop: "6px" }}>
                            {[0, 1, 2].map(v => (
                              <label key={v} style={{ display: "flex", alignItems: "center", gap: "6px", cursor: "pointer" }}>
                                <input 
                                  type="radio" 
                                  name="qos" 
                                  checked={configForm.server_config?.qos === v}
                                  onChange={() => setConfigForm({
                                    ...configForm,
                                    server_config: { ...configForm.server_config, qos: v }
                                  })}
                                />
                                <span>{v}</span>
                              </label>
                            ))}
                          </div>
                        </div>
                        <button type="submit" className="btn btn-primary" style={{ width: "fit-content", marginTop: "10px" }}>保存服务器配置</button>
                      </form>
                    )}

                    {/* Tab 2: Connection Notice */}
                    {activeName === "2" && (
                      <form onSubmit={(e) => {
                        e.preventDefault();
                        saveFullConfig(configForm);
                      }} style={{ maxWidth: "500px", display: "flex", flexDirection: "column", gap: "16px" }}>
                        <h4 style={{ fontWeight: "bold", fontSize: "12px", borderBottom: "1px solid var(--border-light)", paddingBottom: "6px" }}>连接上线通知</h4>
                        <div className="form-group">
                          <span className="form-label">连接上线通知主题</span>
                          <input 
                            type="text" 
                            className="form-input" 
                            value={configForm.notice_config?.notice_topic || ""}
                            onChange={(e) => setConfigForm({
                              ...configForm,
                              notice_config: { ...configForm.notice_config, notice_topic: e.target.value }
                            })}
                          />
                        </div>
                        <div className="form-group">
                          <span className="form-label">连接上线消息内容</span>
                          <textarea 
                            className="form-input" 
                            rows="2"
                            value={configForm.notice_config?.notice_msg || ""}
                            onChange={(e) => setConfigForm({
                              ...configForm,
                              notice_config: { ...configForm.notice_config, notice_msg: e.target.value }
                            })}
                            style={{ resize: "none" }}
                          />
                        </div>

                        <h4 style={{ fontWeight: "bold", fontSize: "12px", borderBottom: "1px solid var(--border-light)", paddingBottom: "6px", marginTop: "10px" }}>MQTT 遗嘱消息 (Last Will)</h4>
                        <div className="form-group">
                          <span className="form-label">遗嘱消息主题</span>
                          <input 
                            type="text" 
                            className="form-input" 
                            value={configForm.notice_config?.dyingwords_topic || ""}
                            onChange={(e) => setConfigForm({
                              ...configForm,
                              notice_config: { ...configForm.notice_config, dyingwords_topic: e.target.value }
                            })}
                          />
                        </div>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                          <div className="form-group">
                            <span className="form-label">遗嘱消息 QoS</span>
                            <div style={{ display: "flex", gap: "12px", marginTop: "6px" }}>
                              {[0, 1, 2].map(v => (
                                <label key={v} style={{ display: "flex", alignItems: "center", gap: "4px", cursor: "pointer" }}>
                                  <input 
                                    type="radio" 
                                    name="dyingwords_qos" 
                                    checked={configForm.notice_config?.dyingwords_qos === v}
                                    onChange={() => setConfigForm({
                                      ...configForm,
                                      notice_config: { ...configForm.notice_config, dyingwords_qos: v }
                                    })}
                                  />
                                  <span>{v}</span>
                                </label>
                              ))}
                            </div>
                          </div>
                          <div className="form-group">
                            <span className="form-label">消息保留选项 (Retain)</span>
                            <label style={{ display: "flex", alignItems: "center", gap: "6px", marginTop: "6px", cursor: "pointer" }}>
                              <input 
                                type="checkbox" 
                                checked={configForm.notice_config?.dyingwords_retain === 1}
                                onChange={(e) => setConfigForm({
                                  ...configForm,
                                  notice_config: { ...configForm.notice_config, dyingwords_retain: e.target.checked ? 1 : 2 }
                                })}
                              />
                              <span>开启 Retain 挂载</span>
                            </label>
                          </div>
                        </div>
                        <div className="form-group">
                          <span className="form-label">遗嘱消息内容</span>
                          <textarea 
                            className="form-input" 
                            rows="2"
                            value={configForm.notice_config?.dyingwords_msg || ""}
                            onChange={(e) => setConfigForm({
                              ...configForm,
                              notice_config: { ...configForm.notice_config, dyingwords_msg: e.target.value }
                            })}
                            style={{ resize: "none" }}
                          />
                        </div>
                        <button type="submit" className="btn btn-primary" style={{ width: "fit-content", marginTop: "10px" }}>保存连接通知配置</button>
                      </form>
                    )}

                    {/* Tab 3: Report Config */}
                    {activeName === "3" && (
                      <form onSubmit={(e) => {
                        e.preventDefault();
                        saveFullConfig(configForm);
                      }} style={{ maxWidth: "500px", display: "flex", flexDirection: "column", gap: "16px" }}>
                        <div className="form-group">
                          <span className="form-label">上报触发类型 *</span>
                          <select 
                            className="form-select"
                            value={configForm.report_config?.report_type || 1}
                            onChange={(e) => setConfigForm({
                              ...configForm,
                              report_config: { ...configForm.report_config, report_type: parseInt(e.target.value, 10) }
                            })}
                          >
                            <option value={1}>立即上报 (实时触发)</option>
                            <option value={2}>周期上报 (定时发布)</option>
                          </select>
                        </div>
                        {configForm.report_config?.report_type === 2 && (
                          <div className="form-group">
                            <span className="form-label">上报周期间隔 (秒) *</span>
                            <input 
                              type="number" 
                              className="form-input" 
                              value={configForm.report_config?.report_cycle || 10}
                              onChange={(e) => setConfigForm({
                                ...configForm,
                                report_config: { ...configForm.report_config, report_cycle: parseInt(e.target.value, 10) }
                              })}
                              required
                            />
                          </div>
                        )}
                        <button type="submit" className="btn btn-primary" style={{ width: "fit-content", marginTop: "10px" }}>保存上报周期配置</button>
                      </form>
                    )}

                    {/* Tab 4: Topic Config */}
                    {activeName === "4" && (
                      <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <span style={{ fontWeight: "bold", fontSize: "13px" }}>上行转发主题规则</span>
                          <button onClick={addTheme} className="btn btn-primary btn-sm" style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                            <Plus size={12} />
                            <span>添加主题</span>
                          </button>
                        </div>

                        <table className="tech-table">
                          <thead>
                            <tr>
                              <th>序号</th>
                              <th>上报主题 (Topic Filters)</th>
                              <th>绑定的数据属性类别</th>
                              <th style={{ textAlign: "right" }}>操作</th>
                            </tr>
                          </thead>
                          <tbody>
                            {configForm.topic_config.map((t, idx) => (
                              <tr key={idx}>
                                <td style={{ fontFamily: "var(--font-mono)", fontSize: "11px" }}>{idx + 1}</td>
                                <td style={{ fontFamily: "var(--font-mono)", fontSize: "11px", fontWeight: "bold" }}>{t.topic_name}</td>
                                <td>{reportTypeListMap.get(t.topic_type) || "未知"}</td>
                                <td style={{ textAlign: "right" }}>
                                  <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
                                    <button onClick={() => editTheme(t, idx)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--color-primary)" }}>
                                      <Edit size={12} />
                                    </button>
                                    <button onClick={() => delTheme(idx, "topic_config")} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--color-danger)" }}>
                                      <Trash2 size={12} />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                            {configForm.topic_config.length === 0 && (
                              <tr>
                                <td colSpan="4" style={{ textAlign: "center", color: "var(--text-muted)", padding: "16px" }}>暂无主题，请点击右上角按钮添加。</td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {/* 2. HTTP CONFIGURATION TABS AND FORMS */}
                {configInfo.apply_type === 2 && (
                  <div>
                    {/* Tabs navigation */}
                    <div className="tab-menu" style={{ display: "flex", gap: "8px", borderBottom: "1px solid var(--border-light)", marginBottom: "20px" }}>
                      {["请求配置", "URL配置"].map((tabLabel, idx) => (
                        <button
                          key={idx}
                          onClick={() => setActiveName((idx + 1).toString())}
                          className={`tab-item ${activeName === (idx + 1).toString() ? "active" : ""}`}
                          style={{
                            padding: "8px 16px",
                            border: "none",
                            background: "none",
                            borderBottom: activeName === (idx + 1).toString() ? "2px solid var(--color-primary)" : "none",
                            fontWeight: activeName === (idx + 1).toString() ? "bold" : "normal",
                            cursor: "pointer"
                          }}
                        >
                          {tabLabel}
                        </button>
                      ))}
                    </div>

                    {/* Tab 1: Request Config */}
                    {activeName === "1" && (
                      <form onSubmit={(e) => {
                        e.preventDefault();
                        saveFullConfig(configForm);
                      }} style={{ maxWidth: "500px", display: "flex", flexDirection: "column", gap: "16px" }}>
                        <div className="form-group">
                          <span className="form-label">默认上报触发类型 *</span>
                          <select className="form-select" value={1} disabled>
                            <option value={1}>立即上报 (实时推流模式)</option>
                          </select>
                        </div>
                        <div className="form-group">
                          <span className="form-label">HTTP 请求超时时间 (秒) *</span>
                          <input 
                            type="number" 
                            className="form-input" 
                            min="10" 
                            max="60"
                            value={configForm.report_config?.timeout || 30}
                            onChange={(e) => setConfigForm({
                              ...configForm,
                              report_config: { ...configForm.report_config, timeout: parseInt(e.target.value, 10) }
                            })}
                            required
                          />
                        </div>
                        <div className="form-group">
                          <span className="form-label">断线挂载重试检测间隔 (秒) *</span>
                          <input 
                            type="number" 
                            className="form-input" 
                            min="60"
                            value={configForm.report_config?.upgrade_interval || 60}
                            onChange={(e) => setConfigForm({
                              ...configForm,
                              report_config: { ...configForm.report_config, upgrade_interval: parseInt(e.target.value, 10) }
                            })}
                            required
                          />
                        </div>
                        <button type="submit" className="btn btn-primary" style={{ width: "fit-content", marginTop: "10px" }}>保存请求配置</button>
                      </form>
                    )}

                    {/* Tab 2: URL Config */}
                    {activeName === "2" && (
                      <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <span style={{ fontWeight: "bold", fontSize: "13px" }}>Uplink HTTP API URLs 列表</span>
                          <button onClick={addTheme} className="btn btn-primary btn-sm" style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                            <Plus size={12} />
                            <span>添加配置</span>
                          </button>
                        </div>

                        <table className="tech-table">
                          <thead>
                            <tr>
                              <th>序号</th>
                              <th>名称</th>
                              <th>上报属性类型</th>
                              <th>请求端点 Endpoint URL</th>
                              <th style={{ textAlign: "right" }}>操作</th>
                            </tr>
                          </thead>
                          <tbody>
                            {configForm.http_config.map((h, idx) => (
                              <tr key={idx}>
                                <td style={{ fontFamily: "var(--font-mono)", fontSize: "11px" }}>{idx + 1}</td>
                                <td style={{ fontWeight: "bold" }}>{h.configuration_name}</td>
                                <td>{httpReportTypeListMap.get(h.report_type) || "未知"}</td>
                                <td style={{ fontFamily: "var(--font-mono)", fontSize: "11px" }}>{h.host_head}://{h.request_address}</td>
                                <td style={{ textAlign: "right" }}>
                                  <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
                                    <button onClick={() => editTheme(h, idx)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--color-primary)" }}>
                                      <Edit size={12} />
                                    </button>
                                    <button onClick={() => delTheme(idx, "http_config")} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--color-danger)" }}>
                                      <Trash2 size={12} />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                            {configForm.http_config.length === 0 && (
                              <tr>
                                <td colSpan="5" style={{ textAlign: "center", color: "var(--text-muted)", padding: "16px" }}>暂无接口配置，请点击右上角按钮添加。</td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {/* 3. PRIVATE CLOUD CONFIGURATION PANEL */}
                {configInfo.apply_type === 3 && (
                  <form onSubmit={(e) => {
                    e.preventDefault();
                    saveFullConfig(configForm);
                  }} style={{ maxWidth: "550px", display: "flex", flexDirection: "column", gap: "16px" }}>
                    <div className="form-group">
                      <span className="form-label">备注名称 *</span>
                      <input 
                        type="text" 
                        className="form-input" 
                        value={configForm.server_config?.gateway_name || ""}
                        onChange={(e) => setConfigForm({
                          ...configForm,
                          server_config: { ...configForm.server_config, gateway_name: e.target.value }
                        })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <span className="form-label">服务器 API 上传地址 *</span>
                      <input 
                        type="text" 
                        className="form-input" 
                        value={configForm.server_config?.address || ""}
                        placeholder="如: cloud.platform-service.com/api"
                        onChange={(e) => setConfigForm({
                          ...configForm,
                          server_config: { ...configForm.server_config, address: e.target.value }
                        })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <span className="form-label">云平台 JWT 鉴权令牌 (Token)</span>
                      <textarea 
                        className="form-input" 
                        rows="3"
                        placeholder="请输入 Base64 安全令牌"
                        value={configForm.server_config?.token || ""}
                        onChange={(e) => setConfigForm({
                          ...configForm,
                          server_config: { ...configForm.server_config, token: e.target.value }
                        })}
                        style={{ fontFamily: "var(--font-mono)", fontSize: "11px", resize: "none" }}
                      />
                    </div>
                    <div className="form-group">
                      <span className="form-label">心跳监测周期周期 (秒)</span>
                      <input 
                        type="number" 
                        className="form-input" 
                        value={configForm.server_config?.heart_duration || 30}
                        onChange={(e) => setConfigForm({
                          ...configForm,
                          server_config: { ...configForm.server_config, heart_duration: parseInt(e.target.value, 10) }
                        })}
                      />
                    </div>
                    <button type="submit" className="btn btn-primary" style={{ width: "fit-content", marginTop: "10px" }}>保存私有云平台配置</button>
                  </form>
                )}

                {/* 4. 104 PROTOCOL CONFIGURATION PANEL */}
                {configInfo.apply_type === 4 && (
                  <div>
                    {/* Tabs navigation */}
                    <div className="tab-menu" style={{ display: "flex", gap: "8px", borderBottom: "1px solid var(--border-light)", marginBottom: "20px" }}>
                      {["点位表", "点位绑定", "服务端"].map((tabLabel, idx) => (
                        <button
                          key={idx}
                          onClick={() => setActiveName((idx + 1).toString())}
                          className={`tab-item ${activeName === (idx + 1).toString() ? "active" : ""}`}
                          style={{
                            padding: "8px 16px",
                            border: "none",
                            background: "none",
                            borderBottom: activeName === (idx + 1).toString() ? "2px solid var(--color-primary)" : "none",
                            fontWeight: activeName === (idx + 1).toString() ? "bold" : "normal",
                            cursor: "pointer"
                          }}
                        >
                          {tabLabel}
                        </button>
                      ))}
                    </div>

                    {/* Tab 1: Point List */}
                    {activeName === "1" && (
                      <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          
                          <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                            <button onClick={generatePoints} className="btn btn-primary btn-sm">生成点位表</button>
                            <button onClick={addTheme} className="btn btn-secondary btn-sm" style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                              <Plus size={12} />
                              <span>新增点位</span>
                            </button>
                            <button onClick={batchDelPoints} className="btn btn-danger btn-sm" style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                              <Trash2 size={12} />
                              <span>批量删除</span>
                            </button>
                          </div>

                          <select 
                            className="form-select" 
                            style={{ width: "160px", height: "30px", fontSize: "12px", padding: "0 8px" }}
                            value={selected104Category}
                            onChange={(e) => setselected104Category(e.target.value)}
                          >
                            <option value="">所有属性类别</option>
                            <option value="1">遥信 (YX)</option>
                            <option value="2">遥测 (YC)</option>
                            <option value="3">遥控 (YK)</option>
                            <option value="4">遥调 (YT)</option>
                          </select>

                        </div>

                        <table className="tech-table">
                          <thead>
                            <tr>
                              <th style={{ width: "40px", textAlign: "center" }}>
                                <input 
                                  type="checkbox" 
                                  checked={pointSelection.length === configForm.data.length && configForm.data.length > 0}
                                  onChange={(e) => handleSelectAll(e.target.checked)}
                                />
                              </th>
                              <th>序号</th>
                              <th>物理寄存器地址</th>
                              <th>规约数据类别</th>
                              <th>104类型标识</th>
                              <th>点位功能描述</th>
                              <th style={{ textAlign: "right" }}>操作</th>
                            </tr>
                          </thead>
                          <tbody>
                            {configForm.data
                              .filter(p => !selected104Category || p.category === parseInt(selected104Category, 10))
                              .map((p, idx) => (
                                <tr key={p.id}>
                                  <td style={{ textAlign: "center" }}>
                                    <input 
                                      type="checkbox" 
                                      checked={pointSelection.includes(p.id)}
                                      onChange={() => handleSelectRow(p.id)}
                                    />
                                  </td>
                                  <td style={{ fontFamily: "var(--font-mono)", fontSize: "11px" }}>{idx + 1}</td>
                                  <td style={{ fontFamily: "var(--font-mono)", fontSize: "11px", fontWeight: "bold" }}>0x{parseInt(p.address, 10).toString(16).toUpperCase()} ({p.address})</td>
                                  <td>
                                    <span style={{ 
                                      fontSize: "10px", 
                                      padding: "2px 6px", 
                                      borderRadius: "4px",
                                      backgroundColor: p.category === 1 ? "rgba(16,185,129,0.08)" : p.category === 2 ? "rgba(59,130,246,0.08)" : "rgba(245,158,11,0.08)",
                                      color: p.category === 1 ? "var(--color-success)" : p.category === 2 ? "var(--color-primary)" : "var(--color-warning)"
                                    }}>
                                      {pointTypeMap.get(p.category)}
                                    </span>
                                  </td>
                                  <td style={{ fontFamily: "var(--font-mono)", fontSize: "11px" }}>0x{parseInt(p.identifier, 10).toString(16).toUpperCase()} ({p.identifier})</td>
                                  <td style={{ color: "var(--text-secondary)" }}>{p.desc}</td>
                                  <td style={{ textAlign: "right" }}>
                                    <button onClick={() => editTheme(p, configForm.data.indexOf(p))} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--color-primary)" }}>
                                      <Edit size={12} />
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            {configForm.data.length === 0 && (
                              <tr>
                                <td colSpan="7" style={{ textAlign: "center", color: "var(--text-muted)", padding: "16px" }}>104寄存器点位表为空，请使用“生成点位表”按钮批量生成。</td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {/* Tab 2: Point Bindings HMI mapping */}
                    {activeName === "2" && (
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px" }}>
                        
                        {/* Left column: environmental sensors source variables */}
                        <div className="tech-card" style={{ padding: "16px", backgroundColor: "rgba(2, 132, 199, 0.01)" }}>
                          <h4 style={{ fontWeight: "bold", fontSize: "13px", borderBottom: "1px solid var(--border-light)", paddingBottom: "8px", marginBottom: "12px", display: "flex", alignItems: "center", gap: "6px" }}>
                            <Cpu size={14} style={{ color: "var(--color-primary)" }} />
                            <span>机理传感器采集源数据 (Hardware Modbus Sources)</span>
                          </h4>
                          <p style={{ fontSize: "11px", color: "var(--text-secondary)", marginBottom: "12px" }}>
                            列表中显示通过串口 RTU / TCP 采集到的边缘点位。点击右边规约点位的“绑定”可将左边采集点映射上行转发。
                          </p>
                          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                            {availableSourcePoints.map(src => (
                              <div key={src.id} style={{ 
                                display: "flex", 
                                justifyContent: "space-between", 
                                alignItems: "center",
                                padding: "8px 12px", 
                                backgroundColor: "white", 
                                border: "1px solid var(--border-light)", 
                                borderRadius: "6px",
                                fontSize: "12px"
                              }}>
                                <span style={{ fontWeight: "bold" }}>{src.name}</span>
                                <span style={{ fontFamily: "var(--font-mono)", color: "var(--text-muted)", fontSize: "10px" }}>
                                  ({src.unit})
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Right column: 104 mapping with interactive click action */}
                        <div className="tech-card" style={{ padding: "16px" }}>
                          <h4 style={{ fontWeight: "bold", fontSize: "13px", borderBottom: "1px solid var(--border-light)", paddingBottom: "8px", marginBottom: "12px" }}>
                            <span>104规约转发地址影射表 (104 Registries Binding)</span>
                          </h4>
                          <div style={{ display: "flex", flexDirection: "column", gap: "10px", maxHeight: "400px", overflowY: "auto", paddingRight: "4px" }}>
                            {configForm.data.map(p => {
                              const boundSource = availableSourcePoints.find(s => s.id === p.pro_id);
                              return (
                                <div key={p.id} style={{ 
                                  padding: "10px", 
                                  backgroundColor: "var(--bg-app)", 
                                  border: "1px solid var(--border-light)", 
                                  borderRadius: "6px",
                                  fontSize: "12px"
                                }}>
                                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                                    <span style={{ fontWeight: "bold" }}>0x{parseInt(p.address, 10).toString(16).toUpperCase()} - {p.desc}</span>
                                    <span style={{ fontSize: "10px", color: "var(--text-muted)" }}>({pointTypeMap.get(p.category)})</span>
                                  </div>

                                  {boundSource ? (
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", backgroundColor: "rgba(16,185,129,0.04)", border: "1px solid rgba(16,185,129,0.2)", padding: "6px 8px", borderRadius: "4px" }}>
                                      <span style={{ color: "var(--color-success)", fontWeight: "bold" }}>
                                        🔗 Bound: {boundSource.name}
                                      </span>
                                      <button 
                                        onClick={() => handleUnbindSource(p.id)}
                                        className="btn btn-secondary btn-sm"
                                        style={{ padding: "2px 6px", height: "20px", fontSize: "10px", color: "var(--color-danger)" }}
                                      >
                                        解绑
                                      </button>
                                    </div>
                                  ) : (
                                    <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                                      <select 
                                        onChange={(e) => {
                                          if (e.target.value) handleBindSource(p.id, e.target.value);
                                        }}
                                        className="form-select"
                                        style={{ height: "24px", fontSize: "11px", padding: "0 4px", flex: 1 }}
                                        defaultValue=""
                                      >
                                        <option value="">-- 选择可绑定的源数据点 --</option>
                                        {availableSourcePoints.map(s => (
                                          <option key={s.id} value={s.id}>{s.name}</option>
                                        ))}
                                      </select>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                            {configForm.data.length === 0 && (
                              <div style={{ textAlign: "center", color: "var(--text-muted)", padding: "20px" }}>请先到“点位表”生成或添加点位。</div>
                            )}
                          </div>
                        </div>

                      </div>
                    )}

                    {/* Tab 3: Server port limits */}
                    {activeName === "3" && (
                      <form onSubmit={(e) => {
                        e.preventDefault();
                        saveFullConfig(configForm);
                      }} style={{ maxWidth: "450px", display: "flex", flexDirection: "column", gap: "16px" }}>
                        <div className="form-group">
                          <span className="form-label">以太网从站端口号 (Port) *</span>
                          <input 
                            type="number" 
                            className="form-input" 
                            value={configForm.port || 2404}
                            onChange={(e) => setConfigForm({
                              ...configForm,
                              port: parseInt(e.target.value, 10)
                            })}
                            required
                          />
                        </div>
                        <div className="form-group">
                          <span className="form-label">低优先级最大缓冲区队列 (Max Low-Prio Queue) *</span>
                          <input 
                            type="number" 
                            className="form-input" 
                            value={configForm.max_low_prio_size || 100}
                            onChange={(e) => setConfigForm({
                              ...configForm,
                              max_low_prio_size: parseInt(e.target.value, 10)
                            })}
                            required
                          />
                        </div>
                        <div className="form-group">
                          <span className="form-label">高优先级最大报警队列 (Max High-Prio Queue) *</span>
                          <input 
                            type="number" 
                            className="form-input" 
                            value={configForm.max_high_prio_size || 100}
                            onChange={(e) => setConfigForm({
                              ...configForm,
                              max_high_prio_size: parseInt(e.target.value, 10)
                            })}
                            required
                          />
                        </div>
                        <button type="submit" className="btn btn-primary" style={{ width: "fit-content", marginTop: "10px" }}>保存服务端参数</button>
                      </form>
                    )}
                  </div>
                )}

              </div>
            )}

          </div>
        )}

      </div>

      {/* Right Area: Caching and Unplug Line simulator widget */}
      <div style={{ display: "flex", flexDirection: "column", gap: "24px", height: "100%" }}>
        
        {/* Breakpoint cache database manager */}
        <div className="tech-card" style={{ flex: 1, display: "flex", flexDirection: "column" }}>
          <div className="card-header">
            <div className="card-title">
              <HardDrive size={16} style={{ color: "var(--color-primary)" }} />
              <span>弱网离线缓存</span>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "14px", padding: "16px", flex: 1 }}>
            <p style={{ color: "var(--text-secondary)", fontSize: "12px", lineHeight: "1.5" }}>
              边缘主控支持高等级的<b>弱网离线缓存</b>。当发生以太网或蜂窝网物理中断时，遥测采集点的数据将存盘入本地闪存，待链路重新上线后，高优先级异步续传补报。
            </p>

            <div style={{ 
              display: "flex", 
              justifyContent: "space-between", 
              alignItems: "center", 
              padding: "10px 14px", 
              backgroundColor: "rgba(2, 132, 199, 0.04)", 
              border: "1px dashed var(--color-primary)", 
              borderRadius: "8px" 
            }}>
              <div>
                <h4 style={{ fontSize: "12px", fontWeight: "bold" }}>物理层网络插拔模拟</h4>
                <p style={{ fontSize: "10px", color: "var(--text-muted)", marginTop: "2px" }}>点击手动切断边缘智算网关的上行链路</p>
              </div>
              <button 
                onClick={() => setIsForwardingActive(!isForwardingActive)}
                className={`btn ${isForwardingActive ? "btn-danger" : "btn-primary"} btn-sm`}
                style={{ display: "inline-flex", alignItems: "center", gap: "6px", minWidth: "96px", justifyContent: "center" }}
              >
                {isForwardingActive ? (
                  <>
                    <Link2Off size={12} />
                    <span>切断网络</span>
                  </>
                ) : (
                  <>
                    <Link size={12} />
                    <span>恢复连接</span>
                  </>
                )}
              </button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginTop: "4px" }}>
              
              <div style={{ padding: "10px", backgroundColor: "var(--bg-app)", borderRadius: "6px" }}>
                <span style={{ fontSize: "10px", color: "var(--text-muted)" }}>离线缓存占用</span>
                <div style={{ fontSize: "16px", fontWeight: "bold", marginTop: "4px" }}>{localCacheSize} MB</div>
                <div className="progress-bar-container" style={{ marginTop: "6px", height: "4px" }}>
                  <div className="progress-bar-fill warning" style={{ width: `${(localCacheSize / 500) * 100}%` }}></div>
                </div>
                <span style={{ fontSize: "8px", color: "var(--text-muted)", display: "block", marginTop: "4px" }}>配额上限: 500 MB</span>
              </div>

              <div style={{ padding: "10px", backgroundColor: "var(--bg-app)", borderRadius: "6px" }}>
                <span style={{ fontSize: "10px", color: "var(--text-muted)" }}>本地待续传数据</span>
                <div style={{ 
                  fontSize: "16px", 
                  fontWeight: "bold", 
                  marginTop: "4px", 
                  color: localRecords > 0 ? "var(--color-danger)" : "inherit" 
                }}>
                  {localRecords} 条记录
                </div>
                <button 
                  onClick={() => {
                    setLocalRecords(0);
                    setLocalCacheSize(12.4);
                  }}
                  disabled={localRecords === 0}
                  className="btn btn-secondary btn-sm"
                  style={{ width: "100%", height: "24px", fontSize: "10px", marginTop: "8px", padding: 0 }}
                >
                  清空本地队列
                </button>
              </div>

            </div>

            <div style={{ 
              display: "flex", 
              alignItems: "center", 
              gap: "8px", 
              fontSize: "11px", 
              fontWeight: "600",
              color: isForwardingActive ? "var(--color-success)" : "var(--color-danger)",
              marginTop: "4px" 
            }}>
              <span className={`indicator-dot ${isForwardingActive ? "online" : "alert"}`}></span>
              <span>主干链路通道状态: {isForwardingActive ? "正常连接 (在线上报)" : "网络阻塞 (本地落盘续传)"}</span>
            </div>

          </div>
        </div>

      </div>

      {/* POPUP 1: ADD / EDIT DIALOG FOR MAIN APPLICATIONS */}
      {addVisible && (
        <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(15,23,42,0.4)", display: "flex", alignItems: "center", justifyCenter: "center", zIndex: 100, backdropFilter: "blur(4px)" }}>
          <div className="tech-card" style={{ width: "420px", margin: "auto", backgroundColor: "white", padding: "20px" }}>
            
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--border-light)", paddingBottom: "12px", marginBottom: "16px" }}>
              <span style={{ fontWeight: "bold", fontSize: "15px" }}>{isAddMode ? "添加数据上报" : "编辑数据上报"}</span>
              <button onClick={() => setAddVisible(false)} style={{ background: "none", border: "none", cursor: "pointer" }}><X size={16} /></button>
            </div>

            <form onSubmit={submitForm} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div className="form-group">
                <span className="form-label">应用名称 *</span>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="如: 腾讯云平台" 
                  value={addForm.apply_name}
                  onChange={(e) => setAddForm({ ...addForm, apply_name: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <span className="form-label">应用类型 *</span>
                <select 
                  className="form-select"
                  value={addForm.apply_type}
                  onChange={(e) => setAddForm({ ...addForm, apply_type: parseInt(e.target.value, 10) })}
                  disabled={!isAddMode}
                >
                  <option value={1}>mqtt转发</option>
                  <option value={2}>http转发</option>
                  <option value={3}>私有云服务</option>
                  <option value={4}>104协议</option>
                </select>
              </div>

              <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end", marginTop: "10px" }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setAddVisible(false)}>取消</button>
                <button type="submit" className="btn btn-primary btn-sm">确定</button>
              </div>
            </form>

          </div>
        </div>
      )}

      {/* POPUP 2: ADD / EDIT DIALOG FOR MULTIPLE INNER THEMES (MQTT Topics or HTTP Configs or 104 points) */}
      {addThemeVisible && (
        <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(15,23,42,0.4)", display: "flex", alignItems: "center", justifyCenter: "center", zIndex: 100, backdropFilter: "blur(4px)" }}>
          <div className="tech-card" style={{ 
            width: configInfo.apply_type === 2 ? "680px" : "460px", 
            maxHeight: "90vh",
            overflowY: "auto",
            margin: "auto", 
            backgroundColor: "white", 
            padding: "20px" 
          }}>
            
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--border-light)", paddingBottom: "12px", marginBottom: "16px" }}>
              <span style={{ fontWeight: "bold", fontSize: "15px" }}>{addThemeTitle}{configInfo.apply_type === 1 ? "转发主题" : configInfo.apply_type === 2 ? "接口配置" : "从站规约点位"}</span>
              <button onClick={() => setAddThemeVisible(false)} style={{ background: "none", border: "none", cursor: "pointer" }}><X size={16} /></button>
            </div>

            <form onSubmit={submitThemeFormSubmit} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              
              {/* MQTT Topic Dialog Form */}
              {configInfo.apply_type === 1 && (
                <>
                  <div style={{ 
                    display: "flex", 
                    alignItems: "center", 
                    gap: "8px", 
                    padding: "10px", 
                    backgroundColor: "aliceblue", 
                    border: "1px solid #3aacf5",
                    borderRadius: "6px",
                    fontSize: "12px",
                    color: "#3aacf5"
                  }}>
                    <AlertTriangle size={16} />
                    <span>可用主题通配符: <b>{`\${tag:key}`}</b> - 代表环境采集源标签</span>
                  </div>

                  <div className="form-group">
                    <span className="form-label">发布主题 *</span>
                    <input 
                      type="text" 
                      className="form-input" 
                      placeholder="如: telemetry/${tag:key}"
                      value={themeForm.topic_name || ""}
                      onChange={(e) => setThemeForm({ ...themeForm, topic_name: e.target.value })}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <span className="form-label">上报数据属性类型 *</span>
                    <select 
                      className="form-select"
                      value={themeForm.topic_type || 100}
                      onChange={(e) => setThemeForm({ ...themeForm, topic_type: parseInt(e.target.value, 10) })}
                    >
                      <option value={1}>属性设置 (Downlink Controls)</option>
                      <option value={100}>属性上报 (Uplink Environmental)</option>
                      <option value={101}>分析报警 (Uplink YOLO Incident)</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <span className="form-label">绑定边缘解析脚本</span>
                    <select 
                      className="form-select"
                      value={themeForm.script_id || 0}
                      onChange={(e) => setThemeForm({ ...themeForm, script_id: e.target.value })}
                    >
                      <option value={0}>禁用脚本计算 (直通上报)</option>
                      {mockScripts.map(s => (
                        <option key={s.id} value={s.id}>{s.remarks} ({s.name}.py)</option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              {/* HTTP Request Dialog Form */}
              {configInfo.apply_type === 2 && (
                <>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                    <div className="form-group">
                      <span className="form-label">接口配置名称 *</span>
                      <input 
                        type="text" 
                        className="form-input" 
                        placeholder="如: 机房常规温度上报"
                        value={themeForm.configuration_name || ""}
                        onChange={(e) => setThemeForm({ ...themeForm, configuration_name: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <span className="form-label">上报属性类型选择 *</span>
                      <select 
                        className="form-select"
                        value={themeForm.report_type || 100}
                        onChange={(e) => setThemeForm({ ...themeForm, report_type: parseInt(e.target.value, 10) })}
                      >
                        <option value={100}>属性 (Uplink environmental)</option>
                        <option value={101}>分析报警 (YOLO alert payload)</option>
                        <option value={102}>报警视频 (CCTV clip metadata)</option>
                        <option value={103}>运行信息 (Gateway load logs)</option>
                        <option value={50}>软件升级 (FW update requests)</option>
                        <option value={104}>录像分析 (Offline analysis report)</option>
                      </select>
                    </div>
                  </div>

                  <div className="form-group">
                    <span className="form-label">请求 Endpoint API 接口地址 *</span>
                    <div style={{ display: "flex", gap: "6px" }}>
                      <select 
                        className="form-select" 
                        style={{ width: "90px" }}
                        value={themeForm.host_head || "http"}
                        onChange={(e) => setThemeForm({ ...themeForm, host_head: e.target.value })}
                      >
                        <option value="http">http://</option>
                        <option value="https">https://</option>
                      </select>
                      <input 
                        type="text" 
                        className="form-input" 
                        placeholder="192.168.1.100/api/v1/telemetry"
                        value={themeForm.request_address || ""}
                        onChange={(e) => setThemeForm({ ...themeForm, request_address: e.target.value })}
                        style={{ flex: 1 }}
                        required
                      />
                    </div>
                  </div>

                  {/* Headers dynamic lines */}
                  <div className="form-group">
                    <span className="form-label" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span>自定义 HTTP Headers 请求头</span>
                      <button type="button" onClick={() => addParamsItem("header")} className="btn btn-secondary btn-sm" style={{ padding: "2px 6px", fontSize: "10px" }}>+ 新增</button>
                    </span>
                    <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginTop: "6px" }}>
                      {requestHeadersList.map((header, hIdx) => (
                        <div key={hIdx} style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                          <input 
                            type="text" 
                            className="form-input" 
                            placeholder="键 (Key) e.g. Authorization" 
                            value={header.key || ""}
                            onChange={(e) => handleParamsChange("header", hIdx, "key", e.target.value)}
                            style={{ flex: 1, height: "28px", fontSize: "11px" }}
                          />
                          <input 
                            type="text" 
                            className="form-input" 
                            placeholder="值 (Value)" 
                            value={header.value || ""}
                            onChange={(e) => handleParamsChange("header", hIdx, "value", e.target.value)}
                            style={{ flex: 1.5, height: "28px", fontSize: "11px" }}
                          />
                          <button type="button" onClick={() => delParamsItem("header", hIdx)} className="btn btn-danger btn-sm" style={{ padding: "4px", height: "28px" }}><Trash2 size={12} /></button>
                        </div>
                      ))}
                      {requestHeadersList.length === 0 && (
                        <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>未添加 Headers (使用默认 Content-Type: application/json)</span>
                      )}
                    </div>
                  </div>

                  {/* Query Parameters dynamic lines */}
                  <div className="form-group">
                    <span className="form-label" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span>自定义 URL Query Parameters 请求参数</span>
                      <button type="button" onClick={() => addParamsItem("param")} className="btn btn-secondary btn-sm" style={{ padding: "2px 6px", fontSize: "10px" }}>+ 新增</button>
                    </span>
                    <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginTop: "6px" }}>
                      {requestParamsList.map((param, pIdx) => (
                        <div key={pIdx} style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                          <input 
                            type="text" 
                            className="form-input" 
                            placeholder="键 (Key) e.g. token" 
                            value={param.key || ""}
                            onChange={(e) => handleParamsChange("param", pIdx, "key", e.target.value)}
                            style={{ flex: 1, height: "28px", fontSize: "11px" }}
                          />
                          <input 
                            type="text" 
                            className="form-input" 
                            placeholder="值 (Value)" 
                            value={param.value || ""}
                            onChange={(e) => handleParamsChange("param", pIdx, "value", e.target.value)}
                            style={{ flex: 1.5, height: "28px", fontSize: "11px" }}
                          />
                          <button type="button" onClick={() => delParamsItem("param", pIdx)} className="btn btn-danger btn-sm" style={{ padding: "4px", height: "28px" }}><Trash2 size={12} /></button>
                        </div>
                      ))}
                      {requestParamsList.length === 0 && (
                        <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>未添加 URL Query 字段。</span>
                      )}
                    </div>
                  </div>

                  <div className="form-group">
                    <span className="form-label">HTTP 请求载荷 Payload 结构模板 (Request Body)</span>
                    <textarea 
                      className="form-input" 
                      rows="3"
                      value={themeForm.request_body || ""}
                      placeholder='请输入 JSON 结构, 如: { "sensor": "temp", "val": 25.4 }'
                      onChange={(e) => setThemeForm({ ...themeForm, request_body: e.target.value })}
                      style={{ fontFamily: "var(--font-mono)", fontSize: "11px", resize: "none" }}
                    />
                  </div>

                  <div className="form-group">
                    <span className="form-label">挂载边缘计算脚本</span>
                    <select 
                      className="form-select"
                      value={themeForm.script_id || 0}
                      onChange={(e) => setThemeForm({ ...themeForm, script_id: e.target.value })}
                    >
                      <option value={0}>禁用脚本计算 (直传)</option>
                      {mockScripts.map(s => (
                        <option key={s.id} value={s.id}>{s.remarks} ({s.name}.py)</option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              {/* 104 Single Point dialog form */}
              {configInfo.apply_type === 4 && (
                <>
                  <div className="form-group">
                    <span className="form-label">物理寄存器地址 *</span>
                    <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                      <span style={{ fontSize: "12px", fontFamily: "var(--font-mono)" }}>0x</span>
                      <input 
                        type="text" 
                        className="form-input" 
                        placeholder="如: 4001"
                        value={themeForm.address || ""}
                        onChange={(e) => setThemeForm({ ...themeForm, address: e.target.value })}
                        required
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <span className="form-label">规约遥测遥控分类 *</span>
                    <select 
                      className="form-select"
                      value={themeForm.category || 2}
                      onChange={(e) => setThemeForm({ ...themeForm, category: parseInt(e.target.value, 10) })}
                    >
                      <option value={1}>遥信 (YX - 遥信开合状态二进制输入)</option>
                      <option value={2}>遥测 (YC - 遥测传感器模拟量输入)</option>
                      <option value={3}>遥控 (YK - 遥控输出硬点联动)</option>
                      <option value={4}>遥调 (YT - 遥调设定属性联动)</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <span className="form-label">104 类型标识码 (ASDU Identifier) *</span>
                    <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                      <span style={{ fontSize: "12px", fontFamily: "var(--font-mono)" }}>0x</span>
                      <input 
                        type="text" 
                        className="form-input" 
                        placeholder="如: 9 代表 104 单点遥测"
                        value={themeForm.identifier || ""}
                        onChange={(e) => setThemeForm({ ...themeForm, identifier: e.target.value })}
                        required
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <span className="form-label">点位参数说明 *</span>
                    <input 
                      type="text" 
                      className="form-input" 
                      placeholder="如: 车间蒸汽管道压力监测"
                      value={themeForm.desc || ""}
                      onChange={(e) => setThemeForm({ ...themeForm, desc: e.target.value })}
                      required
                    />
                  </div>
                </>
              )}

              <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end", marginTop: "10px" }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setAddThemeVisible(false)}>取消</button>
                <button type="submit" className="btn btn-primary btn-sm">确定</button>
              </div>
            </form>

          </div>
        </div>
      )}

      {/* POPUP 3: BATCH GENERATE 104 POINT TABLE DIALOG */}
      {pointVisible && (
        <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(15,23,42,0.4)", display: "flex", alignItems: "center", justifyCenter: "center", zIndex: 100, backdropFilter: "blur(4px)" }}>
          <div className="tech-card" style={{ width: "720px", maxHeight: "90vh", overflowY: "auto", margin: "auto", backgroundColor: "white", padding: "20px" }}>
            
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--border-light)", paddingBottom: "12px", marginBottom: "16px" }}>
              <span style={{ fontWeight: "bold", fontSize: "15px" }}>规约点位表智能生成向导</span>
              <button onClick={() => setPointVisible(false)} style={{ background: "none", border: "none", cursor: "pointer" }}><X size={16} /></button>
            </div>

            <form onSubmit={submitGeneratePoints} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <p style={{ fontSize: "11px", color: "var(--text-secondary)" }}>
                配置您的生成区间规则，系统会根据开始和结束的十进制地址连续自动派发 104 从站属性映射项。
              </p>

              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {tagList.map((tag, idx) => (
                  <div key={idx} style={{ 
                    display: "grid", 
                    gridTemplateColumns: "1.2fr 1fr 0.8fr 0.8fr 0.8fr 40px", 
                    gap: "8px", 
                    alignItems: "center",
                    padding: "8px",
                    backgroundColor: "var(--bg-app)",
                    borderRadius: "4px"
                  }}>
                    <input 
                      type="text" 
                      className="form-input" 
                      placeholder="基础备注名,如: 锅炉温度"
                      value={tag.name}
                      onChange={(e) => handleTagRowChange(idx, "name", e.target.value)}
                      style={{ height: "30px", fontSize: "11px" }}
                      required
                    />

                    <select 
                      className="form-select"
                      value={tag.category}
                      onChange={(e) => handleTagRowChange(idx, "category", parseInt(e.target.value, 10))}
                      style={{ height: "30px", fontSize: "11px" }}
                    >
                      <option value={1}>遥信 (YX)</option>
                      <option value={2}>遥测 (YC)</option>
                      <option value={3}>遥控 (YK)</option>
                      <option value={4}>遥调 (YT)</option>
                    </select>

                    <div style={{ display: "flex", gap: "2px", alignItems: "center" }}>
                      <span style={{ fontSize: "10px", fontFamily: "var(--font-mono)" }}>0x</span>
                      <input 
                        type="text" 
                        className="form-input" 
                        placeholder="ASD码"
                        value={tag.identifier}
                        onChange={(e) => handleTagRowChange(idx, "identifier", e.target.value)}
                        style={{ height: "30px", fontSize: "11px" }}
                        required
                      />
                    </div>

                    <input 
                      type="number" 
                      className="form-input" 
                      placeholder="起始十进制"
                      value={tag.start}
                      onChange={(e) => handleTagRowChange(idx, "start", e.target.value)}
                      style={{ height: "30px", fontSize: "11px" }}
                      required
                    />

                    <input 
                      type="number" 
                      className="form-input" 
                      placeholder="终止十进制"
                      value={tag.end}
                      onChange={(e) => handleTagRowChange(idx, "end", e.target.value)}
                      style={{ height: "30px", fontSize: "11px" }}
                      required
                    />

                    <button 
                      type="button" 
                      onClick={() => delTagRow(idx)}
                      disabled={tagList.length === 1}
                      className="btn btn-danger btn-sm"
                      style={{ padding: "4px", height: "30px", width: "30px", display: "flex", alignItems: "center", justifyCenter: "center" }}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))}
              </div>

              <div 
                onClick={addTagRow}
                style={{ 
                  padding: "10px", 
                  textAlign: "center", 
                  border: "1px dashed var(--border-light)", 
                  borderRadius: "4px",
                  cursor: "pointer",
                  fontSize: "12px",
                  color: "var(--color-primary)",
                  backgroundColor: "rgba(2,132,199,0.01)"
                }}
              >
                <Plus size={14} style={{ display: "inline", marginRight: "4px", verticalAlign: "middle" }} />
                <span style={{ verticalAlign: "middle" }}>新增区间生成规则</span>
              </div>

              <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end", marginTop: "10px" }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setPointVisible(false)}>取消</button>
                <button type="submit" className="btn btn-primary btn-sm">生成导出</button>
              </div>
            </form>

          </div>
        </div>
      )}

      {/* POPUP 4: SIMULATED AUDIT LOGS MODAL */}
      {showLogModal && (
        <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(15,23,42,0.4)", display: "flex", alignItems: "center", justifyCenter: "center", zIndex: 100, backdropFilter: "blur(4px)" }}>
          <div className="tech-card" style={{ width: "550px", margin: "auto", backgroundColor: "white", padding: "20px" }}>
            
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--border-light)", paddingBottom: "12px", marginBottom: "16px" }}>
              <span style={{ fontWeight: "bold", fontSize: "14px" }}>数据转发日志监听器: {modalApp?.apply_name}</span>
              <button onClick={() => setShowLogModal(false)} style={{ background: "none", border: "none", cursor: "pointer" }}><X size={16} /></button>
            </div>

            <div className="tech-terminal" style={{ height: "260px", marginBottom: "16px" }}>
              {appLogs.map((log, i) => (
                <div key={i} className="terminal-line info" style={{ fontSize: "11px" }}>{log}</div>
              ))}
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button onClick={() => setShowLogModal(false)} className="btn btn-secondary btn-sm">关闭</button>
            </div>

          </div>
        </div>
      )}

      {/* POPUP 5: SIMULATED TAGS MANAGER MODAL */}
      {showTagModal && (
        <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(15,23,42,0.4)", display: "flex", alignItems: "center", justifyCenter: "center", zIndex: 100, backdropFilter: "blur(4px)" }}>
          <div className="tech-card" style={{ width: "420px", margin: "auto", backgroundColor: "white", padding: "20px" }}>
            
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--border-light)", paddingBottom: "12px", marginBottom: "16px" }}>
              <span style={{ fontWeight: "bold", fontSize: "14px" }}>标签分类管理: {modalApp?.apply_name}</span>
              <button onClick={() => setShowTagModal(false)} style={{ background: "none", border: "none", cursor: "pointer" }}><X size={16} /></button>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "20px" }}>
              {appTags.map((tagText, idx) => (
                <span key={idx} style={{ 
                  display: "inline-flex", 
                  alignItems: "center", 
                  gap: "6px", 
                  fontSize: "11px", 
                  padding: "4px 8px", 
                  backgroundColor: "var(--bg-app)", 
                  border: "1px solid var(--border-light)", 
                  borderRadius: "4px",
                  fontWeight: "500" 
                }}>
                  <span>{tagText}</span>
                  <button 
                    onClick={() => deleteTagItem(idx)}
                    style={{ background: "none", border: "none", cursor: "pointer", color: "var(--color-danger)", padding: 0 }}
                  >
                    <X size={10} />
                  </button>
                </span>
              ))}
              {appTags.length === 0 && (
                <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>该转发应用尚未绑定标签。</span>
              )}
            </div>

            <div style={{ display: "flex", gap: "8px", marginBottom: "12px" }}>
              <input 
                type="text" 
                className="form-input" 
                placeholder="请输入新标签名称" 
                value={newTagInput}
                onChange={(e) => setNewTagInput(e.target.value)}
                style={{ flex: 1, height: "30px", fontSize: "12px" }}
              />
              <button onClick={addTagItem} className="btn btn-primary btn-sm" style={{ height: "30px" }}>添加标签</button>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "16px" }}>
              <button onClick={() => setShowTagModal(false)} className="btn btn-secondary btn-sm">关闭</button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
