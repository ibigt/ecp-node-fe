import React, { useState, useEffect } from "react";
import {
  Database,
  ChevronDown,
  ChevronRight,
  Cpu,
  Thermometer
} from "lucide-react";
import { getVisibleNavigationConfig } from "../navigationConfig";

export default function Layout({
  activeTab,
  setActiveTab,
  children,
  nodeStats,
  moduleVisibility
}) {
  const [timeStr, setTimeStr] = useState(new Date().toLocaleTimeString());
  
  // Track expanded parent menus
  const [expandedParents, setExpandedParents] = useState({
    network: true,
    collection: true,
    dataManagement: true,
    historicalRecords: true,
    AI: false,
    system: false
  });

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeStr(new Date().toLocaleTimeString());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const toggleParent = (parentId) => {
    setExpandedParents(prev => ({
      ...prev,
      [parentId]: !prev[parentId]
    }));
  };

  const visibleNavigationConfig = getVisibleNavigationConfig(moduleVisibility);

  // Helper to find active breadcrumb items
  const getBreadcrumbs = () => {
    const crumbs = [];
    if (activeTab === "collection_splitScreen") {
      crumbs.push({ name: "终端管理", id: null });
      crumbs.push({ name: "视频终端", id: "AI_sceneManagement" });
      crumbs.push({ name: "分屏展示", id: "collection_splitScreen" });
      return crumbs;
    }
    if (activeTab === "rulesEngine") {
      crumbs.push({ name: "终端管理", id: null });
      crumbs.push({ name: "采集终端", id: "collection_configuration" });
      crumbs.push({ name: "规则引擎", id: "rulesEngine" });
      return crumbs;
    }
    for (const item of visibleNavigationConfig) {
      if (item.id === activeTab) {
        crumbs.push({ name: item.name, id: item.id });
        return crumbs;
      }
      if (item.children) {
        const sub = item.children.find(c => c.id === activeTab);
        if (sub) {
          crumbs.push({ name: item.name, id: null });
          crumbs.push({ name: sub.name, id: sub.id });
          return crumbs;
        }
      }
    }
    return crumbs;
  };

  const activeCrumbs = getBreadcrumbs();
  const deviceTemperature = Math.max(nodeStats.tempCpu ?? 0, nodeStats.tempNPU ?? 0);

  return (
    <div className="app-layout">
      {/* Sidebar Navigation */}
      <aside className="app-sidebar" style={{ width: "230px", overflowY: "auto" }}>
        <div className="sidebar-logo">
          <div className="logo-icon">AI</div>
          <div className="logo-text">边缘智算平台</div>
        </div>

        <nav className="sidebar-menu" style={{ padding: "12px 8px" }}>
          {visibleNavigationConfig.map(menu => {
            const Icon = menu.icon;
            const hasChildren = !!menu.children;
            
            if (!hasChildren) {
              const isActive = activeTab === menu.id;
              return (
                <div
                  key={menu.id}
                  className={`menu-item ${isActive ? "active" : ""}`}
                  onClick={() => setActiveTab(menu.id)}
                  style={{ padding: "8px 12px", fontSize: "13px" }}
                >
                  <Icon className="menu-icon" size={16} />
                  <span>{menu.name}</span>
                </div>
              );
            }

            const hasVisibleChildren = menu.children.length > 0;
            const isExpanded = expandedParents[menu.id];
            // Check if any child of this menu is active
            const isChildActive = menu.children.some(c => c.id === activeTab);

            return (
              <div key={menu.id} style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                {/* Collapsible Heading */}
                <div
                  className={`menu-item ${isChildActive ? "active" : ""}`}
                  onClick={() => toggleParent(menu.id)}
                  style={{
                    padding: "8px 12px",
                    fontSize: "13px",
                    display: "flex",
                    justifyContent: "space-between",
                    backgroundColor: isChildActive ? "rgba(2, 132, 199, 0.04)" : "transparent",
                    cursor: hasVisibleChildren ? "pointer" : "default"
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    <Icon className="menu-icon" size={16} />
                    <span>{menu.name}</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    {!hasVisibleChildren && (
                      <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>暂无可用模块</span>
                    )}
                    {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  </div>
                </div>

                {/* Submenu Children */}
                {isExpanded && (
                  <div style={{
                    paddingLeft: "24px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "2px",
                    borderLeft: "1px dashed var(--border-light)",
                    marginLeft: "20px",
                    marginTop: "2px",
                    marginBottom: "4px"
                  }}>
                    {hasVisibleChildren ? menu.children.map(child => {
                      const isSubActive = activeTab === child.id;
                      return (
                        <div
                          key={child.id}
                          className={`menu-item ${isSubActive ? "active" : ""}`}
                          onClick={() => setActiveTab(child.id)}
                          style={{
                            padding: "6px 12px",
                            fontSize: "12px",
                            borderRadius: "6px"
                          }}
                        >
                          <span>{child.name}</span>
                        </div>
                      );
                    }) : (
                      <div style={{ padding: "6px 12px", fontSize: "11px", color: "var(--text-muted)" }}>
                        请在“管理模块”中重新开启
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

      </aside>

      {/* Main content body container */}
      <div className="app-container">
        {/* Top Header */}
        <header className="app-header">
          <div className="header-title-section">
          </div>

          <div className="header-actions">
            <div className="sys-stat-pill">
              <Cpu size={14} style={{ color: "var(--color-primary)" }} />
              <span>CPU: {nodeStats.cpuUsage}%</span>
            </div>
 
            <div className="sys-stat-pill">
              <Cpu size={14} style={{ color: "#10b981" }} />
              <span>GPU: {nodeStats.gpuUsage}%</span>
            </div>
 
            <div className="sys-stat-pill">
              <Database size={14} style={{ color: "#f59e0b" }} />
              <span>RAM: {Math.round((nodeStats.ramUsage / nodeStats.ramTotal) * 100)}%</span>
            </div>
 
            <div className="sys-stat-pill">
              <Thermometer size={14} style={{ color: "var(--color-purple)" }} />
              <span>温度: {deviceTemperature}°C</span>
            </div>

            <div className="sys-stat-pill" style={{ fontFamily: "var(--font-mono)", fontWeight: "bold" }}>
              {timeStr}
            </div>
            
            {/* User Dropdown Profile mock */}
            <div style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              paddingLeft: "12px",
              borderLeft: "1px solid var(--border-light)",
              cursor: "pointer"
            }}>
              <div style={{
                width: "28px",
                height: "28px",
                borderRadius: "50%",
                backgroundColor: "var(--color-primary)",
                color: "white",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: "bold",
                fontSize: "12px"
              }}>A</div>
              <span style={{ fontSize: "13px", fontWeight: "600" }}>admin</span>
            </div>
          </div>
        </header>

        {/* Content Viewport with Breadcrumbs */}
        <main className="app-content" style={{ display: "flex", flexDirection: "column", overflow: "hidden", padding: "0" }}>
          {/* Breadcrumb Indicator */}
          <div className="tech-card" style={{ padding: "10px 20px", flexShrink: 0, margin: "16px 20px 0", borderRadius: "8px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", color: "var(--text-secondary)" }}>
              {activeCrumbs.map((crumb, idx) => (
                <React.Fragment key={idx}>
                  <span 
                    onClick={() => {
                      if (crumb.id) {
                        setActiveTab(crumb.id);
                      }
                    }}
                    style={{ 
                      color: idx === activeCrumbs.length - 1 ? "var(--color-primary)" : "inherit",
                      fontWeight: idx === activeCrumbs.length - 1 ? "bold" : "normal",
                      cursor: crumb.id ? "pointer" : "default"
                    }}
                  >
                    {crumb.name}
                  </span>
                  {idx < activeCrumbs.length - 1 && <span>/</span>}
                </React.Fragment>
              ))}
            </div>
          </div>

          <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "16px 20px 20px" }}>
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
