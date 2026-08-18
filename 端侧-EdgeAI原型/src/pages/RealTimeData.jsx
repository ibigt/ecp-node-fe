import React, { useState } from "react";
import { Database, AlertTriangle, Search, RotateCcw } from "lucide-react";
import { initialRealTimeRecords } from "../mock/mockData";

export default function RealTimeData() {
  const [activeTab, setActiveTab] = useState("1"); // "0" = 数据记录, "1" = 报警记录
  const [selectedDevice, setSelectedDevice] = useState("");
  const [beginTime, setBeginTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Available Modbus/IEC104 IoT Devices
  const deviceList = [
    { id: "dev-01", name: "机房环境传感器01" },
    { id: "dev-02", name: "2号锅炉压力变送器" },
    { id: "dev-03", name: "变压器运行监测器" },
    { id: "dev-04", name: "振动传感器04" }
  ];

  // Reset search filters
  const handleReset = () => {
    setSelectedDevice("");
    setBeginTime("");
    setEndTime("");
    setCurrentPage(1);
  };

  // Filter records based on selected tab, device, and dates
  const getFilteredRecords = () => {
    let filtered = initialRealTimeRecords.filter(
      r => r.alarm_status === parseInt(activeTab, 10)
    );
    
    if (selectedDevice) {
      filtered = filtered.filter(r => r.source_id === selectedDevice);
    }
    
    if (beginTime) {
      const start = new Date(beginTime).getTime();
      filtered = filtered.filter(r => new Date(r.time).getTime() >= start);
    }
    
    if (endTime) {
      const end = new Date(endTime).getTime();
      filtered = filtered.filter(r => new Date(r.time).getTime() <= end);
    }

    return filtered;
  };

  const filteredRecords = getFilteredRecords();

  // Pagination math
  const totalItems = filteredRecords.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedRecords = filteredRecords.slice(startIndex, startIndex + itemsPerPage);

  // Tab switch handler
  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    setCurrentPage(1); // Reset page on tab change
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      
      {/* 1. Inline Search Form (No leading labels to perfectly match original inline design) */}
      <div className="tech-card" style={{ padding: "14px 20px" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "center" }}>
          
          <div className="form-group" style={{ marginBottom: 0 }}>
            <select 
              className="form-select"
              value={selectedDevice}
              onChange={(e) => {
                setSelectedDevice(e.target.value);
                setCurrentPage(1);
              }}
              style={{ width: "180px", height: "34px", padding: "0 10px", fontSize: "13px" }}
            >
              <option value="">全部</option>
              {deviceList.map(dev => (
                <option key={dev.id} value={dev.id}>{dev.name}</option>
              ))}
            </select>
          </div>

          <div className="form-group" style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: 0 }}>
            <input 
              type="datetime-local" 
              className="form-input"
              value={beginTime}
              placeholder="开始日期"
              onChange={(e) => {
                setBeginTime(e.target.value);
                setCurrentPage(1);
              }}
              style={{ width: "180px", height: "34px", fontSize: "13px", padding: "0 10px" }}
            />
            <span style={{ color: "var(--text-muted)", fontSize: "13px" }}>至</span>
            <input 
              type="datetime-local" 
              className="form-input"
              value={endTime}
              placeholder="结束日期"
              onChange={(e) => {
                setEndTime(e.target.value);
                setCurrentPage(1);
              }}
              style={{ width: "180px", height: "34px", fontSize: "13px", padding: "0 10px" }}
            />
          </div>

          <div style={{ display: "flex", gap: "8px", marginLeft: "auto" }}>
            <button 
              type="button" 
              className="btn btn-primary btn-sm" 
              style={{ height: "34px", padding: "0 14px", display: "inline-flex", alignItems: "center", gap: "6px" }}
              onClick={() => setCurrentPage(1)}
            >
              <Search size={14} />
              <span>查询</span>
            </button>
            <button 
              type="button" 
              className="btn btn-secondary btn-sm" 
              style={{ height: "34px", padding: "0 14px", display: "inline-flex", alignItems: "center", gap: "6px" }}
              onClick={handleReset}
            >
              <RotateCcw size={14} />
              <span>重置</span>
            </button>
          </div>

        </div>
      </div>

      {/* 2. Main Tabbed Records Panel */}
      <div className="tech-card" style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "16px" }}>
        
        {/* Navigation tabs (strictly match Data Logs vs Alarm Logs structure) */}
        <div className="tech-tabs" style={{ display: "flex", borderBottom: "1px solid var(--border-color)", marginBottom: "8px" }}>
          <button
            onClick={() => handleTabChange("1")}
            className={`tech-tab-btn ${activeTab === "1" ? "active" : ""}`}
            style={{ display: "flex", alignItems: "center", gap: "6px" }}
          >
            <AlertTriangle size={14} style={{ color: activeTab === "1" ? "var(--color-danger)" : "inherit" }} />
            <span>报警记录</span>
          </button>
          <button
            onClick={() => handleTabChange("0")}
            className={`tech-tab-btn ${activeTab === "0" ? "active" : ""}`}
            style={{ display: "flex", alignItems: "center", gap: "6px" }}
          >
            <Database size={14} />
            <span>数据记录</span>
          </button>
        </div>

        {/* strictly replicated table (deleted index column, renamed headers exactly) */}
        <table className="tech-table">
          <thead>
            <tr>
              <th>终端名称</th>
              <th>标识符</th>
              <th style={{ width: "30%" }}>最新值</th>
              <th style={{ width: "30%" }}>
                {activeTab === "1" ? "报警时间" : "时间"}
              </th>
            </tr>
          </thead>
          <tbody>
            {paginatedRecords.map((rec) => {
              const devName = deviceList.find(d => d.id === rec.source_id)?.name || "未知终端";
              return (
                <tr key={rec.id}>
                  <td style={{ fontWeight: "bold", fontSize: "13px" }}>
                    {devName}
                  </td>
                  <td style={{ fontWeight: "600", fontFamily: "var(--font-mono)", fontSize: "13px" }}>
                    {rec.identifier}
                  </td>
                  <td style={{ 
                    fontWeight: "bold", 
                    fontFamily: "var(--font-mono)",
                    fontSize: "13px",
                    color: activeTab === "1" ? "var(--color-danger)" : "var(--color-primary)" 
                  }}>
                    {rec.value}
                  </td>
                  <td style={{ fontFamily: "var(--font-mono)", fontSize: "13px", color: "var(--text-secondary)" }}>
                    {rec.time}
                  </td>
                </tr>
              );
            })}
            {paginatedRecords.length === 0 && (
              <tr>
                <td colSpan="4" style={{ textAlign: "center", padding: "40px", color: "var(--text-muted)" }}>
                  暂无报文历史数据
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {/* Bottom Pagination controls */}
        {totalItems > 0 && (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "8px" }}>
            <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
              共 {totalItems} 条记录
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

    </div>
  );
}
