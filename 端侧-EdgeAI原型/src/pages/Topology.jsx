import React, { useState, useEffect } from "react";
import { 
  Layers, 
  Play, 
  Pause, 
  Thermometer, 
  Gauge, 
  Video, 
  Flame, 
  Wind, 
  Bell, 
  Droplet, 
  Cpu, 
  Sliders, 
  Plus, 
  Eye, 
  Trash2, 
  Edit, 
  Save, 
  ArrowLeft, 
  Search, 
  Settings, 
  Info, 
  X 
} from "lucide-react";
import { agentConfigStorageKey, initialAgentConfigs } from "../mock/agentData";

export default function Topology({ activeRelays, setActiveRelays }) {
  // Navigation & Data States
  const [viewMode, setViewMode] = useState("list"); // 'list' | 'design' | 'preview'
  const [searchQuery, setSearchQuery] = useState("");
  const [configs, setConfigs] = useState(() => {
    const saved = localStorage.getItem(agentConfigStorageKey);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return initialAgentConfigs;
      }
    }
    return initialAgentConfigs;
  });

  // Current active configuration states
  const [activeConfig, setActiveConfig] = useState(null);
  const [canvasNodes, setCanvasNodes] = useState([]);
  const [canvasLines, setCanvasLines] = useState([]);

  // Simulation physics states
  const [isSimulating, setIsSimulating] = useState(false);
  const [simTemp, setSimTemp] = useState(24.5);
  const [simPressure, setSimPressure] = useState(1.45);
  const [simFire, setSimFire] = useState(false);
  const [simLogs, setSimLogs] = useState([]);

  // Modals for CRUD operations
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [formName, setFormName] = useState("");
  const [editingConfigId, setEditingConfigId] = useState(null);
  const [formError, setFormError] = useState("");

  // Canvas interaction & Dragging parameters
  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const [draggedNodeId, setDraggedNodeId] = useState(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [connectionTargetId, setConnectionTargetId] = useState("");

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Persist configurations to localStorage
  useEffect(() => {
    localStorage.setItem(agentConfigStorageKey, JSON.stringify(configs));
  }, [configs]);

  // Load layout data when a config is set
  const loadConfig = (config, mode) => {
    setActiveConfig(config);
    try {
      const parsed = JSON.parse(config.info);
      setCanvasNodes(parsed.nodes || []);
      setCanvasLines(parsed.lines || []);
    } catch (e) {
      setCanvasNodes([]);
      setCanvasLines([]);
    }
    setSelectedNodeId(null);
    setIsSimulating(false);
    setViewMode(mode);

    // Write schema details to original localStorage bindings for cross-compatibility
    localStorage.setItem("schema", config.info);
    localStorage.setItem("Config", JSON.stringify({ id: config.id, name: config.name }));

    // Initialize simulation parameters
    setSimTemp(24.5);
    setSimPressure(1.45);
    setSimFire(false);
    setSimLogs([`[INFO] 载入画布 "${config.name}" - 初始化环境遥测`]);
  };

  // Node Icon Picker utility
  const renderNodeIcon = (iconName, size = 16) => {
    switch (iconName) {
      case "Thermometer": return <Thermometer size={size} />;
      case "Gauge": return <Gauge size={size} />;
      case "Video": return <Video size={size} />;
      case "Flame": return <Flame size={size} />;
      case "Wind": return <Wind size={size} />;
      case "Bell": return <Bell size={size} />;
      case "Droplet": return <Droplet size={size} />;
      default: return <Cpu size={size} />;
    }
  };

  // Drag and Drop implementation
  const handleNodeMouseDown = (e, id) => {
    e.stopPropagation();
    setSelectedNodeId(id);
    setDraggedNodeId(id);
    const node = canvasNodes.find(n => n.id === id);
    if (!node) return;

    const rect = e.currentTarget.getBoundingClientRect();
    setDragOffset({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    });
  };

  const handleCanvasMouseMove = (e) => {
    if (!draggedNodeId || viewMode !== "design") return;
    const canvas = document.getElementById("scada-canvas-designer");
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const newX = e.clientX - rect.left - dragOffset.x;
    const newY = e.clientY - rect.top - dragOffset.y;

    const pctX = Math.round(Math.max(1, Math.min(88, (newX / rect.width) * 100)));
    const pctY = Math.round(Math.max(1, Math.min(88, (newY / rect.height) * 100)));

    setCanvasNodes(prev => prev.map(n => {
      if (n.id === draggedNodeId) {
        return { ...n, x: pctX, y: pctY };
      }
      return n;
    }));
  };

  const handleCanvasMouseUp = () => {
    setDraggedNodeId(null);
  };

  // Simulation physics ticker
  useEffect(() => {
    if (!isSimulating) return;

    const interval = setInterval(() => {
      // Natural fluctuation logic
      setSimTemp(t => {
        const delta = Math.sin(Date.now() / 5000) * 0.4 + 0.15;
        const next = parseFloat((t + delta).toFixed(1));
        if (next > 45) return 22.0;
        return next;
      });

      setSimPressure(p => {
        const delta = Math.cos(Date.now() / 4000) * 0.03 + 0.01;
        const next = parseFloat((p + delta).toFixed(2));
        if (next > 2.8) return 1.1;
        return next;
      });
    }, 1500);

    return () => clearInterval(interval);
  }, [isSimulating]);

  // Physical linkage triggers & state propagation
  useEffect(() => {
    if (viewMode === "list" || !activeConfig) return;

    const isTempAlarm = simTemp > 30.0;
    const isPressureAlarm = simPressure > 1.8;
    const isFireAlarm = simFire;

    const logsList = [];

    // Trigger relay updates globally
    setActiveRelays(prev => prev.map(r => {
      if (r.id === "relay-4") {
        if (r.status !== isTempAlarm) {
          logsList.push(`[SYSTEM] 温度阈值触发 -> 排风继电器DO-04 状态变更为 ${isTempAlarm ? "ON" : "OFF"}`);
        }
        return { ...r, status: isTempAlarm };
      }
      if (r.id === "relay-2") {
        if (r.status !== isFireAlarm) {
          logsList.push(`[SYSTEM] 明火告警触发 -> 警报继电器DO-02 状态变更为 ${isFireAlarm ? "ON" : "OFF"}`);
        }
        return { ...r, status: isFireAlarm };
      }
      if (r.id === "relay-3") {
        const target = isFireAlarm || isPressureAlarm;
        if (r.status !== target) {
          logsList.push(`[SYSTEM] 联锁机制触发 -> 喷淋控制电磁阀DO-03 状态变更为 ${target ? "ON" : "OFF"}`);
        }
        return { ...r, status: target };
      }
      return r;
    }));

    // Update coordinates and values dynamically
    setCanvasNodes(prev => prev.map(n => {
      // Inputs
      if (n.icon === "Thermometer") {
        return { ...n, value: `${simTemp} °C`, active: isTempAlarm };
      }
      if (n.icon === "Gauge") {
        return { ...n, value: `${simPressure} MPa`, active: isPressureAlarm };
      }
      if (n.icon === "Video") {
        return { ...n, value: isFireAlarm ? "25 FPS (已触发)" : "25 FPS (稳定)", active: isFireAlarm };
      }
      // AI processors
      if (n.icon === "Flame") {
        return { ...n, value: isFireAlarm ? "检测到异常明火" : "未检测到明火", active: isFireAlarm };
      }
      if (n.id === "node-logic-gate" || n.icon === "Cpu") {
        const hasWarning = isTempAlarm || isPressureAlarm || isFireAlarm;
        return { ...n, value: hasWarning ? "执行安全联锁" : "稳定控制", active: hasWarning };
      }
      // Actuators
      if (n.icon === "Wind") {
        return { ...n, value: isTempAlarm ? "运行降温 (DO-04)" : "关闭 (DO-04)", active: isTempAlarm };
      }
      if (n.icon === "Bell") {
        return { ...n, value: isFireAlarm ? "声光警报触发 (DO-02)" : "熄灭 (DO-02)", active: isFireAlarm };
      }
      if (n.icon === "Droplet") {
        const val = (isFireAlarm || isPressureAlarm) ? "喷淋阀开启 (DO-03)" : "关闭 (DO-03)";
        return { ...n, value: val, active: isFireAlarm || isPressureAlarm };
      }
      return n;
    }));

    if (logsList.length > 0) {
      setSimLogs(prev => [...prev, ...logsList].slice(-40));
    }
  }, [simTemp, simPressure, simFire, viewMode]);

  // Save SCADA canvas data back into configurations list
  const handleSaveLayout = () => {
    if (!activeConfig) return;
    const updatedInfo = JSON.stringify({
      nodes: canvasNodes,
      lines: canvasLines
    });

    setConfigs(prev => prev.map(c => {
      if (c.id === activeConfig.id) {
        return { ...c, info: updatedInfo };
      }
      return c;
    }));

    // Update active Config pointer
    setActiveConfig(prev => ({ ...prev, info: updatedInfo }));
    localStorage.setItem("schema", updatedInfo);
    
    // Add saving transaction logs
    setSimLogs(prev => [...prev, `[INFO] 组态设计图保存成功 (${canvasNodes.length} 个节点, ${canvasLines.length} 条连线)`]);
  };

  // Add standard HMI element into the canvas
  const handleAddWidget = (widgetType, widgetName, widgetIcon) => {
    const newId = `node-${widgetType}-${Date.now().toString().slice(-4)}`;
    const newNode = {
      id: newId,
      type: widgetType,
      name: widgetName,
      icon: widgetIcon,
      value: "检测中",
      x: 35 + Math.round(Math.random() * 10),
      y: 35 + Math.round(Math.random() * 10),
      active: false
    };

    setCanvasNodes(prev => [...prev, newNode]);
    setSelectedNodeId(newId);
    setSimLogs(prev => [...prev, `[DESIGNER] 已添加节点 "${widgetName}" (${newId})`]);
  };

  // Add logical directed link wire
  const handleAddLine = () => {
    if (!selectedNodeId || !connectionTargetId) return;
    if (selectedNodeId === connectionTargetId) return;

    const exists = canvasLines.some(l => l.from === selectedNodeId && l.to === connectionTargetId);
    if (exists) return;

    const targetNode = canvasNodes.find(n => n.id === connectionTargetId);
    const sourceNode = canvasNodes.find(n => n.id === selectedNodeId);
    if (!targetNode || !sourceNode) return;

    setCanvasLines(prev => [...prev, {
      from: selectedNodeId,
      to: connectionTargetId,
      type: "normal"
    }]);

    setSimLogs(prev => [...prev, `[DESIGNER] 已连接管线 "${sourceNode.name}" -> "${targetNode.name}"`]);
    setConnectionTargetId("");
  };

  // Remove logical directed link wire
  const handleRemoveLine = (fromId, toId) => {
    setCanvasLines(prev => prev.filter(l => !(l.from === fromId && l.to === toId)));
    setSimLogs(prev => [...prev, `[DESIGNER] 已删除管网管线`]);
  };

  // Remove node and its linked connections
  const handleRemoveNode = (nodeId) => {
    setCanvasNodes(prev => prev.filter(n => n.id !== nodeId));
    setCanvasLines(prev => prev.filter(l => l.from !== nodeId && l.to !== nodeId));
    if (selectedNodeId === nodeId) {
      setSelectedNodeId(null);
    }
    setSimLogs(prev => [...prev, `[DESIGNER] 已移除节点 ${nodeId}`]);
  };

  // CRUD actions: ADD, EDIT, DELETE configuration rows
  const handleOpenAddModal = () => {
    setFormName("");
    setFormError("");
    setShowAddModal(true);
  };

  const handleAddSubmit = (e) => {
    e.preventDefault();
    if (!formName.trim()) {
      setFormError("组态名称不能为空");
      return;
    }

    const newConfig = {
      id: configs.length > 0 ? Math.max(...configs.map(c => c.id)) + 1 : 1,
      name: formName.trim(),
      craete_time: new Date().toISOString().replace("T", " ").slice(0, 19),
      info: JSON.stringify({
        nodes: [
          { id: "node-in-temp", type: "input", name: "机房温度", icon: "Thermometer", value: "24.5 °C", x: 20, y: 40, active: false },
          { id: "node-logic-gate", type: "ai", name: "中控网关", icon: "Cpu", value: "稳定运行", x: 50, y: 40, active: false },
          { id: "node-out-fan", type: "output", name: "机房排风机", icon: "Wind", value: "关闭", x: 80, y: 40, active: false }
        ],
        lines: [
          { from: "node-in-temp", to: "node-logic-gate", type: "normal" },
          { from: "node-logic-gate", to: "node-out-fan", type: "flow" }
        ]
      })
    };

    setConfigs(prev => [newConfig, ...prev]);
    setShowAddModal(false);
  };

  const handleOpenEditModal = (config) => {
    setEditingConfigId(config.id);
    setFormName(config.name);
    setFormError("");
    setShowEditModal(true);
  };

  const handleEditSubmit = (e) => {
    e.preventDefault();
    if (!formName.trim()) {
      setFormError("组态名称不能为空");
      return;
    }

    setConfigs(prev => prev.map(c => {
      if (c.id === editingConfigId) {
        return { ...c, name: formName.trim() };
      }
      return c;
    }));
    setShowEditModal(false);
  };

  const handleDeleteConfig = (config) => {
    const confirmDelete = window.confirm(`是否确定删除组态图 "${config.name}" ?`);
    if (!confirmDelete) return;

    setConfigs(prev => prev.filter(c => c.id !== config.id));
  };

  // Filtered configurations
  const filteredConfigs = configs.filter(c => 
    c.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Pagination bounds
  const totalItems = filteredConfigs.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedConfigs = filteredConfigs.slice(startIndex, startIndex + itemsPerPage);

  const customStyles = `
    .scada-dark-screen {
      background-color: #0b0f19;
      color: #cbd5e1;
      border-radius: 12px;
      border: 1px solid #1e293b;
      padding: 20px;
      min-height: 580px;
      position: relative;
      overflow: hidden;
      font-family: var(--font-sans);
    }
    .scada-grid-card {
      background: rgba(17, 24, 39, 0.7);
      border: 1px solid rgba(255, 255, 255, 0.08);
      backdrop-filter: blur(12px);
      border-radius: 8px;
      padding: 16px;
      box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1);
    }
    .scada-widget-btn {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 10px 14px;
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      cursor: pointer;
      font-size: 13px;
      font-weight: 500;
      transition: all 0.2s ease;
      color: var(--text-primary);
      width: 100%;
      text-align: left;
    }
    .scada-widget-btn:hover {
      border-color: var(--color-primary);
      background: rgba(2, 132, 199, 0.04);
      transform: translateY(-1px);
    }
    .modal-overlay {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(15, 23, 42, 0.4);
      backdrop-filter: blur(6px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 999;
    }
    .glass-modal {
      background: rgba(255, 255, 255, 0.9);
      backdrop-filter: blur(16px);
      border: 1px solid rgba(255, 255, 255, 0.5);
      box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
      border-radius: 12px;
      width: 400px;
      padding: 24px;
      animation: modal-fade 0.2s ease-out;
    }
    @keyframes modal-fade {
      from { opacity: 0; transform: scale(0.96); }
      to { opacity: 1; transform: scale(1); }
    }
    .canvas-dot-bg {
      background-image: radial-gradient(#cbd5e1 1.2px, transparent 1.2px);
      background-size: 16px 16px;
    }
    .canvas-dot-bg-dark {
      background-image: radial-gradient(rgba(255, 255, 255, 0.1) 1.2px, transparent 1.2px);
      background-size: 16px 16px;
    }
  `;

  // RENDERING ROUTER DECISION LOGS
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <style dangerouslySetInnerHTML={{ __html: customStyles }} />

      {/* VIEWMODE 1: CONFIGURATION LIST VIEW */}
      {viewMode === "list" && (
        <div className="tech-card">
          <div className="card-header">
            <div className="card-title">
              <Layers size={18} style={{ color: "var(--color-primary)" }} />
              <span>边缘智能体</span>
            </div>
            <div className="card-actions" style={{ gap: "12px" }}>
              <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                <Search size={14} style={{ position: "absolute", left: "10px", color: "var(--text-muted)" }} />
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="搜索组态名称..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{ paddingLeft: "30px", width: "200px" }}
                />
              </div>
              <button className="btn btn-primary btn-sm" onClick={handleOpenAddModal}>
                <Plus size={14} />
                <span>新增组态</span>
              </button>
            </div>
          </div>



          <table className="tech-table" style={{ width: "100%", marginBottom: "16px" }}>
            <thead>
              <tr>
                <th style={{ width: "80px", textAlign: "center" }}>序号</th>
                <th>智能体名称</th>
                <th>状态</th>
                <th>创建时间</th>
                <th style={{ width: "240px", textAlign: "center" }}>操作</th>
              </tr>
            </thead>
            <tbody>
              {paginatedConfigs.map((config, index) => (
                <tr key={config.id}>
                  <td style={{ textAlign: "center", color: "var(--text-secondary)", fontWeight: "500" }}>
                    {startIndex + index + 1}
                  </td>
                  <td style={{ fontWeight: "600", color: "var(--text-primary)" }}>
                    {config.name}
                  </td>
                  <td>
                    <span style={{ fontSize: "11px", fontWeight: "bold", color: "var(--color-success)" }}>
                      ● 运行中
                    </span>
                  </td>
                  <td style={{ fontFamily: "var(--font-mono)", color: "var(--text-secondary)", fontSize: "12px" }}>
                    {config.craete_time}
                  </td>
                  <td style={{ textAlign: "center" }}>
                    <div style={{ display: "flex", gap: "8px", justifyContent: "center" }}>
                      <button 
                        className="btn btn-secondary btn-sm" 
                        onClick={() => loadConfig(config, "design")}
                        title="设计画布智能体"
                        style={{ padding: "0 8px" }}
                      >
                        <Settings size={13} style={{ color: "var(--color-primary)" }} />
                        <span>设计</span>
                      </button>
                      <button 
                        className="btn btn-secondary btn-sm" 
                        onClick={() => loadConfig(config, "preview")}
                        title="启动大屏监测预览"
                        style={{ padding: "0 8px" }}
                      >
                        <Play size={13} style={{ color: "var(--color-success)" }} />
                        <span>运行</span>
                      </button>
                      <button 
                        className="btn btn-secondary btn-sm" 
                        onClick={() => handleOpenEditModal(config)}
                        title="编辑名称"
                        style={{ padding: "0 4px" }}
                      >
                        <Edit size={13} style={{ color: "var(--text-secondary)" }} />
                      </button>
                      <button 
                        className="btn btn-secondary btn-sm" 
                        onClick={() => handleDeleteConfig(config)}
                        title="删除智能体"
                        style={{ padding: "0 4px" }}
                      >
                        <Trash2 size={13} style={{ color: "var(--color-danger)" }} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {paginatedConfigs.length === 0 && (
                <tr>
                  <td colSpan={5} style={{ textAlign: "center", padding: "32px", color: "var(--text-muted)" }}>
                    未检索到符合条件的智能体记录
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          {/* Pagination */}
          {totalPages > 1 && (
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "12px" }}>
              <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
                显示第 {startIndex + 1} 到 {Math.min(startIndex + itemsPerPage, totalItems)} 条，共 {totalItems} 条数据
              </span>
              <div style={{ display: "flex", gap: "6px" }}>
                <button 
                  className="btn btn-secondary btn-sm"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                >
                  上一页
                </button>
                {Array.from({ length: totalPages }, (_, i) => (
                  <button
                    key={i}
                    className={`btn btn-sm ${currentPage === i + 1 ? "btn-primary" : "btn-secondary"}`}
                    onClick={() => setCurrentPage(i + 1)}
                    style={{ minWidth: "30px" }}
                  >
                    {i + 1}
                  </button>
                ))}
                <button 
                  className="btn btn-secondary btn-sm"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                >
                  下一页
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* VIEWMODE 2: INTERACTIVE CANVAS DESIGNER */}
      {viewMode === "design" && activeConfig && (
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div className="tech-card" style={{ padding: "14px 20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <button className="btn btn-secondary btn-sm" onClick={() => setViewMode("list")}>
                <ArrowLeft size={14} />
                <span>返回列表</span>
              </button>
              <div style={{ borderLeft: "1px solid var(--border-light)", paddingLeft: "12px" }}>
                <h2 style={{ fontSize: "14px", fontWeight: "600", display: "flex", alignItems: "center", gap: "6px" }}>
                  <Settings size={15} style={{ color: "var(--color-primary)" }} />
                  <span>组态画布设计器 - {activeConfig.name}</span>
                </h2>
              </div>
            </div>

            <div style={{ display: "flex", gap: "10px" }}>
              <button 
                className={`btn btn-sm ${isSimulating ? "btn-danger" : "btn-secondary"}`}
                onClick={() => setIsSimulating(!isSimulating)}
                style={{ width: "120px" }}
              >
                {isSimulating ? <Pause size={14} /> : <Play size={14} />}
                <span>{isSimulating ? "停止模拟" : "启动模拟"}</span>
              </button>
              <button className="btn btn-primary btn-sm" onClick={handleSaveLayout}>
                <Save size={14} />
                <span>保存设计</span>
              </button>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "230px 1fr 270px", gap: "20px", alignItems: "stretch" }}>
            {/* Design Sidebar - Left Palette */}
            <div className="tech-card" style={{ padding: "16px", display: "flex", flexDirection: "column", gap: "16px" }}>
              <div style={{ borderBottom: "1px solid var(--border-light)", paddingBottom: "8px" }}>
                <h3 style={{ fontSize: "13px", fontWeight: "700", color: "var(--text-primary)" }}>HMI 组态组件库</h3>
                <span style={{ fontSize: "10px", color: "var(--text-muted)" }}>点击一键拖入画布中</span>
              </div>

              {/* Sub 1: Inputs */}
              <div>
                <h4 style={{ fontSize: "11px", fontWeight: "700", color: "var(--color-primary)", marginBottom: "8px", textTransform: "uppercase" }}>
                  ● 采集设备输入
                </h4>
                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                  <button className="scada-widget-btn" onClick={() => handleAddWidget("input", "温度传感器", "Thermometer")}>
                    <Thermometer size={14} style={{ color: "var(--color-primary)" }} />
                    <span>温度传感器</span>
                  </button>
                  <button className="scada-widget-btn" onClick={() => handleAddWidget("input", "压力变送器", "Gauge")}>
                    <Gauge size={14} style={{ color: "var(--color-primary)" }} />
                    <span>压力变送器</span>
                  </button>
                  <button className="scada-widget-btn" onClick={() => handleAddWidget("input", "防爆视频摄像头", "Video")}>
                    <Video size={14} style={{ color: "var(--color-primary)" }} />
                    <span>网络摄像头</span>
                  </button>
                </div>
              </div>

              {/* Sub 2: AI Processors */}
              <div>
                <h4 style={{ fontSize: "11px", fontWeight: "700", color: "var(--color-purple)", marginBottom: "8px", textTransform: "uppercase" }}>
                  ● 智能算力核心
                </h4>
                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                  <button className="scada-widget-btn" onClick={() => handleAddWidget("ai", "明火烟雾处理器", "Flame")}>
                    <Flame size={14} style={{ color: "var(--color-purple)" }} />
                    <span>明火烟雾芯片</span>
                  </button>
                  <button className="scada-widget-btn" onClick={() => handleAddWidget("ai", "PLC 联动单元", "Cpu")}>
                    <Cpu size={14} style={{ color: "var(--color-purple)" }} />
                    <span>PLC控制芯片</span>
                  </button>
                </div>
              </div>

              {/* Sub 3: Actuators */}
              <div>
                <h4 style={{ fontSize: "11px", fontWeight: "700", color: "var(--color-warning)", marginBottom: "8px", textTransform: "uppercase" }}>
                  ● 控制执行输出
                </h4>
                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                  <button className="scada-widget-btn" onClick={() => handleAddWidget("output", "排风扇机组", "Wind")}>
                    <Wind size={14} style={{ color: "var(--color-warning)" }} />
                    <span>排风扇机组</span>
                  </button>
                  <button className="scada-widget-btn" onClick={() => handleAddWidget("output", "防爆声光警铃", "Bell")}>
                    <Bell size={14} style={{ color: "var(--color-warning)" }} />
                    <span>声光报警铃</span>
                  </button>
                  <button className="scada-widget-btn" onClick={() => handleAddWidget("output", "安全电磁喷淋阀", "Droplet")}>
                    <Droplet size={14} style={{ color: "var(--color-warning)" }} />
                    <span>电磁喷淋阀</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Design Center Canvas */}
            <div 
              id="scada-canvas-designer"
              className="topo-canvas canvas-dot-bg" 
              style={{ height: "560px", border: "1px solid var(--border-color)" }}
              onMouseMove={handleCanvasMouseMove}
              onMouseUp={handleCanvasMouseUp}
              onMouseLeave={handleCanvasMouseUp}
            >
              {/* SVG Link Layer */}
              <svg className="topo-svg-layer">
                {canvasLines.map((line, idx) => {
                  const fromNode = canvasNodes.find(n => n.id === line.from);
                  const toNode = canvasNodes.find(n => n.id === line.to);
                  if (!fromNode || !toNode) return null;

                  // Compute node connector locations
                  const fromX = `${fromNode.x + 8}%`;
                  const fromY = `${fromNode.y + 3.8}%`;
                  const toX = `${toNode.x}%`;
                  const toY = `${toNode.y + 3.8}%`;

                  const isWireActive = fromNode.active;

                  return (
                    <g key={idx}>
                      <line
                        x1={fromX}
                        y1={fromY}
                        x2={toX}
                        y2={toY}
                        stroke={isWireActive ? "var(--color-success)" : "var(--border-color)"}
                        strokeWidth={isWireActive ? "4" : "2.5"}
                        opacity={isWireActive ? "0.9" : "0.5"}
                        style={{
                          transition: "all 0.3s",
                          filter: isWireActive ? "drop-shadow(0 0 5px var(--color-success))" : "none"
                        }}
                      />
                      {isWireActive && (
                        <line
                          x1={fromX}
                          y1={fromY}
                          x2={toX}
                          y2={toY}
                          stroke="#ffffff"
                          strokeWidth="2.5"
                          strokeDasharray="6 14"
                          style={{ animation: "flow-right 2s linear infinite" }}
                        />
                      )}
                    </g>
                  );
                })}
              </svg>

              {/* Dynamic Drag Nodes */}
              {canvasNodes.map(n => (
                <div
                  key={n.id}
                  className={`topo-node ${n.type} ${n.active ? "active" : ""} ${selectedNodeId === n.id ? "selected" : ""}`}
                  style={{
                    left: `${n.x}%`,
                    top: `${n.y}%`,
                    borderWidth: selectedNodeId === n.id ? "2px" : "1px",
                    borderColor: selectedNodeId === n.id ? "var(--color-primary)" : "",
                    boxShadow: selectedNodeId === n.id ? "var(--shadow-glow)" : ""
                  }}
                  onMouseDown={(e) => handleNodeMouseDown(e, n.id)}
                >
                  <div className="topo-node-icon">
                    {renderNodeIcon(n.icon)}
                  </div>
                  <div className="topo-node-label">
                    <span className="topo-node-name">{n.name}</span>
                    <span className="topo-node-val" style={{
                      color: n.active ? "var(--color-danger)" : "var(--text-secondary)",
                      fontWeight: n.active ? "bold" : "normal"
                    }}>
                      {n.value}
                    </span>
                  </div>
                </div>
              ))}

              {/* Ticker Indicator logs inside canvas */}
              {isSimulating && (
                <div style={{
                  position: "absolute",
                  bottom: "12px",
                  left: "12px",
                  backgroundColor: "rgba(15, 23, 42, 0.8)",
                  color: "white",
                  padding: "8px 12px",
                  borderRadius: "6px",
                  fontSize: "11px",
                  fontFamily: "var(--font-mono)",
                  backdropFilter: "blur(4px)",
                  border: "1px solid rgba(255,255,255,0.1)",
                  zIndex: 10
                }}>
                  <div style={{ color: "var(--color-success)", fontWeight: "bold", display: "flex", alignItems: "center", gap: "6px" }}>
                    <span className="indicator-dot online" style={{ width: "6px", height: "6px" }}></span>
                    <span>智能体引擎已就绪</span>
                  </div>
                  <div style={{ marginTop: "4px" }}>Temp: {simTemp} °C | Press: {simPressure} MPa</div>
                </div>
              )}
            </div>

            {/* Design Sidebar - Right Properties */}
            <div className="tech-card" style={{ padding: "16px", display: "flex", flexDirection: "column", gap: "16px" }}>
              <div style={{ borderBottom: "1px solid var(--border-light)", paddingBottom: "8px" }}>
                <h3 style={{ fontSize: "13px", fontWeight: "700", color: "var(--text-primary)" }}>属性编辑器</h3>
                <span style={{ fontSize: "10px", color: "var(--text-muted)" }}>修改当前选中的节点细节</span>
              </div>

              {selectedNodeId ? (
                (() => {
                  const node = canvasNodes.find(n => n.id === selectedNodeId);
                  if (!node) return <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>节点不存在</span>;

                  // List available targets for links
                  const targetOptions = canvasNodes.filter(n => n.id !== selectedNodeId);

                  // Find link wires connected from this node
                  const sourceLines = canvasLines.filter(l => l.from === selectedNodeId);

                  return (
                    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                      <div className="form-group">
                        <label className="form-label">节点 ID</label>
                        <input type="text" className="form-input" value={node.id} disabled style={{ fontFamily: "var(--font-mono)" }} />
                      </div>

                      <div className="form-group">
                        <label className="form-label">组件名称</label>
                        <input 
                          type="text" 
                          className="form-input" 
                          value={node.name} 
                          onChange={(e) => {
                            const val = e.target.value;
                            setCanvasNodes(prev => prev.map(n => n.id === selectedNodeId ? { ...n, name: val } : n));
                          }}
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label">渲染图标</label>
                        <select 
                          className="form-select"
                          value={node.icon}
                          onChange={(e) => {
                            const val = e.target.value;
                            setCanvasNodes(prev => prev.map(n => n.id === selectedNodeId ? { ...n, icon: val } : n));
                          }}
                        >
                          <option value="Thermometer">温度计 (Thermometer)</option>
                          <option value="Gauge">压力表 (Gauge)</option>
                          <option value="Video">摄像头 (Video)</option>
                          <option value="Flame">火苗 (Flame)</option>
                          <option value="Wind">风扇 (Wind)</option>
                          <option value="Bell">警报铃 (Bell)</option>
                          <option value="Droplet">水滴 (Droplet)</option>
                          <option value="Cpu">核心单元 (Cpu)</option>
                        </select>
                      </div>

                      <div className="form-group">
                        <label className="form-label">手动初始遥测</label>
                        <input 
                          type="text" 
                          className="form-input" 
                          value={node.value} 
                          onChange={(e) => {
                            const val = e.target.value;
                            setCanvasNodes(prev => prev.map(n => n.id === selectedNodeId ? { ...n, value: val } : n));
                          }}
                        />
                      </div>

                      <div style={{ borderTop: "1px solid var(--border-light)", paddingTop: "10px", marginTop: "4px" }}>
                        <h4 style={{ fontSize: "11px", fontWeight: "700", color: "var(--text-secondary)", marginBottom: "8px" }}>
                          指向连线配置
                        </h4>
                        
                        <div style={{ display: "flex", gap: "6px" }}>
                          <select 
                            className="form-select"
                            style={{ height: "30px", fontSize: "11px", padding: "0 6px" }}
                            value={connectionTargetId}
                            onChange={(e) => setConnectionTargetId(e.target.value)}
                          >
                            <option value="">-- 选择目标节点 --</option>
                            {targetOptions.map(opt => (
                              <option key={opt.id} value={opt.id}>{opt.name}</option>
                            ))}
                          </select>
                          <button className="btn btn-primary btn-sm" onClick={handleAddLine} disabled={!connectionTargetId}>
                            连接
                          </button>
                        </div>

                        {sourceLines.length > 0 && (
                          <div style={{ marginTop: "10px", display: "flex", flexDirection: "column", gap: "4px" }}>
                            <span style={{ fontSize: "10px", color: "var(--text-muted)" }}>当前输出管线：</span>
                            {sourceLines.map((line, idx) => {
                              const destNode = canvasNodes.find(n => n.id === line.to);
                              return (
                                <div 
                                  key={idx} 
                                  style={{ 
                                    display: "flex", 
                                    justify: "space-between", 
                                    alignItems: "center", 
                                    fontSize: "11px", 
                                    background: "var(--bg-app)",
                                    padding: "4px 8px",
                                    borderRadius: "4px"
                                  }}
                                >
                                  <span>指向 ➜ {destNode ? destNode.name : line.to}</span>
                                  <button 
                                    onClick={() => handleRemoveLine(line.from, line.to)}
                                    style={{ background: "none", border: "none", color: "var(--color-danger)", cursor: "pointer" }}
                                    title="清除该连线"
                                  >
                                    <X size={12} />
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      <button 
                        className="btn btn-danger btn-sm" 
                        onClick={() => handleRemoveNode(node.id)}
                        style={{ marginTop: "12px", width: "100%" }}
                      >
                        <Trash2 size={13} />
                        <span>移除该节点</span>
                      </button>
                    </div>
                  );
                })()
              ) : (
                <div style={{ 
                  flex: 1, 
                  display: "flex", 
                  flexDirection: "column", 
                  alignItems: "center", 
                  justifyContent: "center", 
                  padding: "40px 10px", 
                  color: "var(--text-muted)",
                  textAlign: "center"
                }}>
                  <Info size={24} style={{ marginBottom: "8px", opacity: "0.5" }} />
                  <span style={{ fontSize: "12px" }}>请在画布中选中任一节点卡片进行属性配置</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* VIEWMODE 3: GRAND PREVIEW MONITOR PANEL */}
      {viewMode === "preview" && activeConfig && (
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {/* Header toolbar */}
          <div className="tech-card" style={{ padding: "14px 20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <button className="btn btn-secondary btn-sm" onClick={() => setViewMode("list")}>
                <ArrowLeft size={14} />
                <span>退出监控</span>
              </button>
              <div style={{ borderLeft: "1px solid var(--border-light)", paddingLeft: "12px" }}>
                <h2 style={{ fontSize: "14px", fontWeight: "600", display: "flex", alignItems: "center", gap: "6px" }}>
                  <Eye size={15} style={{ color: "var(--color-success)" }} />
                  <span>边缘智能体编排大屏 - {activeConfig.name}</span>
                </h2>
              </div>
            </div>

            <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "6px", marginRight: "10px" }}>
                <span className={`indicator-dot ${isSimulating ? "online" : "offline"}`}></span>
                <span style={{ fontSize: "12px", fontWeight: "600" }}>{isSimulating ? "联锁逻辑运行中" : "监控就绪"}</span>
              </div>
              <button 
                className={`btn btn-sm ${isSimulating ? "btn-danger" : "btn-primary"}`}
                onClick={() => setIsSimulating(!isSimulating)}
                style={{ width: "130px" }}
              >
                {isSimulating ? <Pause size={14} /> : <Play size={14} />}
                <span>{isSimulating ? "暂停联锁" : "启动监控"}</span>
              </button>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: "20px", alignItems: "stretch" }}>
            {/* Left Big dark SCADA Screen */}
            <div className="scada-dark-screen canvas-dot-bg-dark">
              <svg className="topo-svg-layer">
                {canvasLines.map((line, idx) => {
                  const fromNode = canvasNodes.find(n => n.id === line.from);
                  const toNode = canvasNodes.find(n => n.id === line.to);
                  if (!fromNode || !toNode) return null;

                  const fromX = `${fromNode.x + 8}%`;
                  const fromY = `${fromNode.y + 4.8}%`;
                  const toX = `${toNode.x}%`;
                  const toY = `${toNode.y + 4.8}%`;

                  const isWireActive = fromNode.active;

                  return (
                    <g key={idx}>
                      {/* Outer glowing pipeline */}
                      <line
                        x1={fromX}
                        y1={fromY}
                        x2={toX}
                        y2={toY}
                        stroke={isWireActive ? "rgba(16, 185, 129, 0.15)" : "rgba(148, 163, 184, 0.08)"}
                        strokeWidth="10"
                        strokeLinecap="round"
                      />
                      <line
                        x1={fromX}
                        y1={fromY}
                        x2={toX}
                        y2={toY}
                        stroke={isWireActive ? "var(--color-success)" : "#334155"}
                        strokeWidth={isWireActive ? "4" : "2.5"}
                        opacity="0.85"
                        style={{
                          transition: "all 0.3s",
                          filter: isWireActive ? "drop-shadow(0 0 6px var(--color-success))" : "none"
                        }}
                      />
                      {isWireActive && (
                        <line
                          x1={fromX}
                          y1={fromY}
                          x2={toX}
                          y2={toY}
                          stroke="#ffffff"
                          strokeWidth="2.5"
                          strokeDasharray="6 18"
                          style={{ animation: "flow-right 1.5s linear infinite" }}
                        />
                      )}
                    </g>
                  );
                })}
              </svg>

              {/* Node Presentation Blocks */}
              {canvasNodes.map(n => (
                <div
                  key={n.id}
                  className={`topo-node ${n.type} ${n.active ? "active" : ""}`}
                  style={{
                    left: `${n.x}%`,
                    top: `${n.y}%`,
                    cursor: "default",
                    background: "rgba(15, 23, 42, 0.9)",
                    border: n.active ? "1px solid var(--color-danger)" : "1px solid #334155",
                    color: "#f1f5f9",
                    boxShadow: n.active ? "0 0 14px rgba(239, 68, 68, 0.25)" : "none"
                  }}
                  onMouseDown={(e) => e.stopPropagation()} // Disable dragging in preview
                >
                  <div className="topo-node-icon" style={{
                    background: n.active ? "rgba(239, 68, 68, 0.15)" : "rgba(51, 65, 85, 0.4)",
                    color: n.active ? "var(--color-danger)" : "#94a3b8"
                  }}>
                    {renderNodeIcon(n.icon, 16)}
                  </div>
                  <div className="topo-node-label">
                    <span className="topo-node-name" style={{ color: "#f8fafc", fontSize: "11px" }}>{n.name}</span>
                    <span className="topo-node-val" style={{
                      color: n.active ? "var(--color-danger)" : "#38bdf8",
                      fontWeight: "bold",
                      fontSize: "11px"
                    }}>
                      {n.value}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Right Simulation logs & Override controls */}
            <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
              {/* override adjustments panel */}
              <div className="tech-card" style={{ padding: "16px" }}>
                <div style={{ borderBottom: "1px solid var(--border-light)", paddingBottom: "8px", marginBottom: "12px" }}>
                  <h3 style={{ fontSize: "12px", fontWeight: "700", color: "var(--text-primary)" }}>人工介入调试控制面板</h3>
                  <span style={{ fontSize: "10px", color: "var(--text-muted)" }}>拉拽滑块测试安全阀门动作极限</span>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                  <div className="form-group" style={{ marginBottom: "0" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                      <span style={{ fontSize: "11px", fontWeight: "600", color: "var(--text-secondary)" }}>温度传感器设定</span>
                      <span style={{ fontSize: "11px", fontFamily: "var(--font-mono)", fontWeight: "bold", color: simTemp > 30 ? "var(--color-danger)" : "var(--color-primary)" }}>
                        {simTemp} °C
                      </span>
                    </div>
                    <input 
                      type="range" 
                      min="15" 
                      max="48" 
                      step="0.5"
                      className="form-input" 
                      value={simTemp}
                      onChange={(e) => setSimTemp(parseFloat(e.target.value))}
                      style={{ height: "6px", padding: "0", cursor: "pointer", width: "100%" }}
                    />
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "9px", color: "var(--text-muted)", marginTop: "2px" }}>
                      <span>15°C</span>
                      <span style={{ color: "var(--color-danger)" }}>30°C 联锁点</span>
                      <span>48°C</span>
                    </div>
                  </div>

                  <div className="form-group" style={{ marginBottom: "0" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                      <span style={{ fontSize: "11px", fontWeight: "600", color: "var(--text-secondary)" }}>锅炉压力变送器</span>
                      <span style={{ fontSize: "11px", fontFamily: "var(--font-mono)", fontWeight: "bold", color: simPressure > 1.8 ? "var(--color-danger)" : "var(--color-primary)" }}>
                        {simPressure} MPa
                      </span>
                    </div>
                    <input 
                      type="range" 
                      min="0.5" 
                      max="3.0" 
                      step="0.05"
                      className="form-input" 
                      value={simPressure}
                      onChange={(e) => setSimPressure(parseFloat(e.target.value))}
                      style={{ height: "6px", padding: "0", cursor: "pointer", width: "100%" }}
                    />
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "9px", color: "var(--text-muted)", marginTop: "2px" }}>
                      <span>0.5 MPa</span>
                      <span style={{ color: "var(--color-danger)" }}>1.8 MPa 联锁点</span>
                      <span>3.0 MPa</span>
                    </div>
                  </div>

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid var(--border-light)", paddingTop: "10px" }}>
                    <div style={{ display: "flex", flexDirection: "column" }}>
                      <span style={{ fontSize: "11px", fontWeight: "600", color: "var(--text-secondary)" }}>AI 烟雾明火识别触发</span>
                      <span style={{ fontSize: "9px", color: "var(--text-muted)" }}>模拟摄像头画面注入火情</span>
                    </div>
                    <label className="switch-label">
                      <input 
                        type="checkbox" 
                        checked={simFire}
                        onChange={(e) => setSimFire(e.target.checked)}
                      />
                      <span className="switch-control"></span>
                    </label>
                  </div>
                </div>
              </div>

              {/* simulated logs panel */}
              <div className="tech-card" style={{ padding: "16px", flex: 1, display: "flex", flexDirection: "column" }}>
                <div style={{ borderBottom: "1px solid var(--border-light)", paddingBottom: "8px", marginBottom: "8px" }}>
                  <h3 style={{ fontSize: "12px", fontWeight: "700", color: "var(--text-primary)" }}>现场联锁状态监测日志</h3>
                </div>

                <div className="tech-terminal" style={{ flex: 1, height: "230px" }}>
                  {simLogs.slice().reverse().map((log, idx) => {
                    let levelClass = "info";
                    if (log.includes("告警") || log.includes("触发") || log.includes("阈值")) {
                      levelClass = "error";
                    } else if (log.includes("保存") || log.includes("成功") || log.includes("ON")) {
                      levelClass = "success";
                    }
                    return (
                      <div key={idx} className={`terminal-line ${levelClass}`}>
                        {log}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CRUD MODAL 1: ADD CONFIG */}
      {showAddModal && (
        <div className="modal-overlay">
          <div className="glass-modal">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <h3 style={{ fontSize: "14px", fontWeight: "700", color: "var(--text-primary)" }}>新增组态设计图</h3>
              <button 
                onClick={() => setShowAddModal(false)}
                style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer" }}
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleAddSubmit}>
              <div className="form-group" style={{ marginBottom: "20px" }}>
                <label className="form-label">智能体名称</label>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="例如: 3号锅炉液位智能体"
                  value={formName}
                  onChange={(e) => {
                    setFormName(e.target.value);
                    if (e.target.value.trim()) setFormError("");
                  }}
                  autoFocus
                />
                {formError && (
                  <span style={{ fontSize: "11px", color: "var(--color-danger)", display: "block", marginTop: "4px" }}>
                    {formError}
                  </span>
                )}
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowAddModal(false)}>
                  取消
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  确认新增
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CRUD MODAL 2: EDIT CONFIG NAME */}
      {showEditModal && (
        <div className="modal-overlay">
          <div className="glass-modal">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <h3 style={{ fontSize: "14px", fontWeight: "700", color: "var(--text-primary)" }}>编辑智能体名称</h3>
              <button 
                onClick={() => setShowEditModal(false)}
                style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer" }}
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="form-group" style={{ marginBottom: "20px" }}>
                <label className="form-label">智能体名称</label>
                <input 
                  type="text" 
                  className="form-input" 
                  value={formName}
                  onChange={(e) => {
                    setFormName(e.target.value);
                    if (e.target.value.trim()) setFormError("");
                  }}
                  autoFocus
                />
                {formError && (
                  <span style={{ fontSize: "11px", color: "var(--color-danger)", display: "block", marginTop: "4px" }}>
                    {formError}
                  </span>
                )}
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowEditModal(false)}>
                  取消
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  保存修改
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
