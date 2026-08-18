import { useState } from "react";
import { 
  Database, 
  Plus, 
  Trash2, 
  Settings, 
  Search, 
  Tag, 
  Play, 
  Edit3, 
  AlertTriangle,
  ArrowLeft,
  X,
  Sliders
} from "lucide-react";
import VideoTerminalManager from "../components/VideoTerminalManager";
import SplitScreenPanel from "../components/SplitScreenPanel";

export default function Devices({ 
  subRoute,
  setActiveTab,
  iotDevices, 
  setIotDevices, 
  cameraStreams,
  setCameraStreams,
  algorithmBindings,
  algorithmCatalog
}) {
  // Protocol definitions matching original 边缘智算平台 source_type Map
  const sourceTypes = {
    1: { name: "Onvif", type: "Onvif" },
    2: { name: "GB28181", type: "GB28181" },
    3: { name: "Modbus", type: "Modbus" },
    4: { name: "硬件接口", type: "customize" },
    5: { name: "智能家居", type: "smarthome" },
    6: { name: "油田 zigbee", type: "zigbee" },
    7: { name: "西门子PLC-S7", type: "plc" },
    8: { name: "OPC UA", type: "OPCUA" }
  };

  const dataTypes = {
    1: "int8",
    2: "int16",
    3: "int32",
    4: "float",
    5: "double",
    6: "bool",
    7: "string",
    8: "bits"
  };

  const decimalPoints = {
    1: "自适应",
    2: "默认个数",
    3: "指定个数"
  };

  const reportMethods = {
    1: "按时上报",
    2: "变更上报"
  };

  const operationTypes = {
    1: "输入 (只读)",
    2: "输出 (可读写)"
  };

  const comparisonOperators = [
    { value: 1, label: ">" },
    { value: 2, label: ">=" },
    { value: 3, label: "<" },
    { value: 4, label: "<=" },
    { value: 5, label: "==" },
    { value: 6, label: "!=" }
  ];

  // Filters and main layouts
  const [showPage, setShowPage] = useState(true); // true = List, false = Steps config mode
  const [selectedSourceIndex, setSelectedSourceIndex] = useState(0);
  const [searchKeyword, setSearchKeyword] = useState("");
  const [filterProtocol, setFilterProtocol] = useState("all");

  // Pagination for main tables
  const [dataSourcePage, setDataSourcePage] = useState(1);
  const [attributePage, setAttributePage] = useState(1);
  const itemsPerPage = 4;
  const attributesPerPage = 6;

  // Dialog visibilities
  const [dataSourceVisible, setDataSourceVisible] = useState(false);
  const [attributeVisible, setAttributeVisible] = useState(false);
  const [attributeVisibleTitle, setAttributeVisibleTitle] = useState("添加数据属性");
  const [writeVisible, setWriteVisible] = useState(false);
  const [alarmVisible, setAlarmVisible] = useState(false);
  const [tagVisible, setTagVisible] = useState(false);

  // Forms
  const [newSourceName, setNewSourceName] = useState("");
  const [newDriverProtocol, setNewDriverProtocol] = useState(3); // Default Modbus
  const [attributeForm, setAttributeForm] = useState({
    identifier: "",
    describe: "",
    protocol_config: {
      data_type: 4,
      operation_type: 1,
      register_address: 30001,
      swap_high_low: 2,
      base_value: 0,
      scale_factor: 1.0,
      decimal_point: 1,
      decimal_point_num: 1,
      interval_time: 1000,
      report_method: 2
    }
  });
  const [writeForm, setWriteForm] = useState({
    key: "",
    describe: "",
    dataType: "float",
    value: ""
  });
  const [alramForm, setAlramForm] = useState({
    key: "",
    describe: "",
    compare_mode_first: 1,
    cond_value_first: "",
    logical_operation: 0, // 0 = 无, 1 = 与, 2 = 或
    compare_mode_second: 1,
    cond_value_second: ""
  });
  const [activeTags, setActiveTags] = useState([]);
  const [currentTagInput, setCurrentTagInput] = useState("");
  const [tagDevice, setTagDevice] = useState(null);

  // Configuration Setup Mode states (2 Steps)
  const [configureDevice, setConfigureDevice] = useState(null);
  const [setupStep, setSetupStep] = useState(0); // 0 or 1
  const [channelForm, setChannelForm] = useState({});
  const [protocolForm, setProtocolForm] = useState({});

  // Filter devices by protocol type (excluding video camera devices for Config page)
  const nonVideoDevices = iotDevices.filter(d => d.driver_protocol !== 1);
  const filteredSources = filterProtocol === "all"
    ? nonVideoDevices
    : nonVideoDevices.filter(d => d.driver_protocol === Number(filterProtocol));

  const totalSources = filteredSources.length;
  const paginatedSources = filteredSources.slice(
    (dataSourcePage - 1) * itemsPerPage,
    dataSourcePage * itemsPerPage
  );

  const activeSource = filteredSources[selectedSourceIndex] || filteredSources[0] || null;

  // Selected device properties/attributes
  const activeMetrics = activeSource ? activeSource.metrics || [] : [];
  const filteredMetrics = activeMetrics.filter(m => 
    (m.describe || "").toLowerCase().includes(searchKeyword.toLowerCase()) ||
    (m.identifier || m.key || "").toLowerCase().includes(searchKeyword.toLowerCase())
  );

  const totalAttributes = filteredMetrics.length;
  const paginatedAttributes = filteredMetrics.slice(
    (attributePage - 1) * attributesPerPage,
    attributePage * attributesPerPage
  );

  // Add Data Source Form submit
  const handleAddDataSourceSubmit = (e) => {
    e.preventDefault();
    if (!newSourceName) return;

    const newDev = {
      id: `dev-${Date.now()}`,
      name: newSourceName,
      protocol: sourceTypes[newDriverProtocol].name,
      driver_protocol: Number(newDriverProtocol),
      address: newDriverProtocol === 3 ? "192.168.1.100:502" : "Internal",
      status: 1, // On
      channel_config: newDriverProtocol === 3 ? {
        transport_mode: 1, // tcp
        transport_protocol: 1, // modbus TCP
        working_mode: 2,
        address: "192.168.1.100",
        port: 502
      } : { address: "Internal", port: 80 },
      protocol_config: newDriverProtocol === 3 ? {
        slaveId: 1,
        pollingTime: 2000,
        timeout: 10000,
        interval: 2000,
        mode: 1,
        collectCount: 1,
        reportMode: 1
      } : { interval: 5000 },
      metrics: []
    };

    setIotDevices(prev => [...prev, newDev]);
    setNewSourceName("");
    setDataSourceVisible(false);
  };

  // Delete Data Source
  const handleDeleteSource = (sourceId, index) => {
    if (window.confirm("确定要彻底删除该数据源及所有绑定的属性映射吗？")) {
      setIotDevices(prev => prev.filter(d => d.id !== sourceId));
      if (selectedSourceIndex >= index && selectedSourceIndex > 0) {
        setSelectedSourceIndex(prev => prev - 1);
      }
    }
  };

  // Toggle device state switch
  const toggleDeviceSwitch = (device) => {
    setIotDevices(prev => prev.map(d => {
      if (d.id === device.id) {
        return { ...d, status: d.status === 1 ? 2 : 1 };
      }
      return d;
    }));
  };

  // Trigger Configure Parameters step setup
  const configureDeviceParameters = (device) => {
    setConfigureDevice(device);
    setChannelForm({ ...device.channel_config });
    setProtocolForm({ ...device.protocol_config });
    setSetupStep(0);
    setShowPage(false);
  };

  // Save Step 0
  const handleChannelSubmit = (e) => {
    e.preventDefault();
    setSetupStep(1);
  };

  // Save Step 1 & submit full config
  const handleProtocolSubmit = (e) => {
    e.preventDefault();
    setIotDevices(prev => prev.map(d => {
      if (d.id === configureDevice.id) {
        return {
          ...d,
          channel_config: channelForm,
          protocol_config: protocolForm,
          // Sync simplified UI address
          address: channelForm.transport_mode === 2 
            ? `${channelForm.serial_ports} (${channelForm.baud_rate}bps)` 
            : `${channelForm.address || 'Internal'}:${channelForm.port || 0}`
        };
      }
      return d;
    }));
    setShowPage(true);
    setConfigureDevice(null);
  };

  // Attributes mappings CRUD
  const handleAddAttribute = () => {
    setAttributeVisibleTitle("添加数据属性");
    setAttributeForm({
      identifier: "",
      describe: "",
      unit: "",
      protocol_config: {
        data_type: 4,
        operation_type: 1,
        register_address: 30001 + (activeMetrics.length * 2),
        swap_high_low: 2,
        base_value: 0,
        scale_factor: 1,
        decimal_point: 1,
        decimal_point_num: 1,
        interval_time: 1000,
        report_method: 2
      }
    });
    setAttributeVisible(true);
  };

  const handleEditAttribute = (metric) => {
    setAttributeVisibleTitle("编辑数据属性");
    setAttributeForm({
      ...metric,
      protocol_config: metric.protocol_config ? { ...metric.protocol_config } : {
        data_type: 4,
        operation_type: 1,
        register_address: 30001,
        swap_high_low: 2,
        base_value: 0,
        scale_factor: 1,
        decimal_point: 1,
        decimal_point_num: 1,
        interval_time: 1000,
        report_method: 2
      }
    });
    setAttributeVisible(true);
  };

  // Submit attribute add/edit
  const handleAttributeFormSubmit = (e) => {
    e.preventDefault();
    if (!attributeForm.identifier || !attributeForm.describe) return;

    setIotDevices(prev => prev.map(d => {
      if (d.id === activeSource.id) {
        let updatedMetrics;
        const exists = d.metrics.some(m => m.key === attributeForm.key || m.identifier === attributeForm.identifier);
        
        if (exists) {
          // Edit
          updatedMetrics = d.metrics.map(m => {
            if (m.identifier === attributeForm.identifier || m.key === attributeForm.key) {
              return {
                ...m,
                ...attributeForm,
                // keep telemetry value
                value: m.value
              };
            }
            return m;
          });
        } else {
          // Add
          const newMetric = {
            key: attributeForm.identifier,
            name: attributeForm.describe,
            value: attributeForm.protocol_config.data_type === 6 ? 0 : 0.0,
            unit: attributeForm.unit || "",
            registry: String(attributeForm.protocol_config.register_address),
            multiplier: Number(attributeForm.protocol_config.scale_factor),
            ...attributeForm
          };
          updatedMetrics = [...d.metrics, newMetric];
        }

        return { ...d, metrics: updatedMetrics };
      }
      return d;
    }));
    setAttributeVisible(false);
  };

  // Delete attribute
  const handleDeleteAttribute = (metric) => {
    if (window.confirm(`确定要删除属性映射 [${metric.describe} (${metric.identifier})] 吗？`)) {
      setIotDevices(prev => prev.map(d => {
        if (d.id === activeSource.id) {
          return {
            ...d,
            metrics: d.metrics.filter(m => (m.identifier || m.key) !== (metric.identifier || metric.key))
          };
        }
        return d;
      }));
    }
  };

  // Write register value modal
  const openWriteModal = (metric) => {
    setWriteForm({
      key: metric.identifier || metric.key,
      describe: metric.describe || metric.name,
      dataType: dataTypes[metric.protocol_config?.data_type] || "float",
      value: metric.value || ""
    });
    setWriteVisible(true);
  };

  const handleWriteSubmit = (e) => {
    e.preventDefault();
    setIotDevices(prev => prev.map(d => {
      if (d.id === activeSource.id) {
        return {
          ...d,
          metrics: d.metrics.map(m => {
            if ((m.identifier || m.key) === writeForm.key) {
              const numericVal = Number(writeForm.value);
              return {
                ...m,
                value: isNaN(numericVal) ? writeForm.value : numericVal,
                latest_value: writeForm.value,
                time: new Date().toLocaleTimeString()
              };
            }
            return m;
          })
        };
      }
      return d;
    }));
    setWriteVisible(false);
  };

  // Alarm config modal
  const openAlarmModal = (metric) => {
    setAlramForm({
      key: metric.identifier || metric.key,
      describe: metric.describe || metric.name,
      compare_mode_first: metric.alarm_config?.compare_mode_first || 1,
      cond_value_first: metric.alarm_config?.cond_value_first || "",
      logical_operation: metric.alarm_config?.logical_operation || 0,
      compare_mode_second: metric.alarm_config?.compare_mode_second || 1,
      cond_value_second: metric.alarm_config?.cond_value_second || ""
    });
    setAlarmVisible(true);
  };

  const handleAlarmSubmit = (e) => {
    e.preventDefault();
    setIotDevices(prev => prev.map(d => {
      if (d.id === activeSource.id) {
        return {
          ...d,
          metrics: d.metrics.map(m => {
            if ((m.identifier || m.key) === alramForm.key) {
              return {
                ...m,
                alarm_config: { ...alramForm }
              };
            }
            return m;
          })
        };
      }
      return d;
    }));
    setAlarmVisible(false);
    alert("属性阈值告警逻辑下发成功！已经联动边缘网络引擎进行部署。");
  };

  // Tag Manager Modal
  const openTagModal = (device) => {
    setTagDevice(device);
    setActiveTags(device.tags || ["车间工段", "高防潮型", "ModbusRTU01"]);
    setTagVisible(true);
  };

  const addTagItem = () => {
    if (!currentTagInput.trim()) return;
    if (activeTags.includes(currentTagInput.trim())) return;
    setActiveTags(prev => [...prev, currentTagInput.trim()]);
    setCurrentTagInput("");
  };

  const removeTagItem = (tagText) => {
    setActiveTags(prev => prev.filter(t => t !== tagText));
  };

  const saveTags = () => {
    setIotDevices(prev => prev.map(d => {
      if (d.id === tagDevice.id) {
        return { ...d, tags: activeTags };
      }
      return d;
    }));
    setTagVisible(false);
  };

  if (subRoute === "AI_sceneManagement") {
    return (
      <VideoTerminalManager
        cameraStreams={cameraStreams}
        setCameraStreams={setCameraStreams}
        iotDevices={iotDevices}
        setIotDevices={setIotDevices}
        algorithmBindings={algorithmBindings}
        algorithmCatalog={algorithmCatalog}
      />
    );
  }

  // ----------------------------------------------------
  // SUBROUTE RENDER SPLIT SCREEN SURVEILLANCE WALL (compatibility route)
  // ----------------------------------------------------
  if (subRoute === "collection_splitScreen") {
    return <SplitScreenPanel iotDevices={iotDevices} cameraStreams={cameraStreams} />;
  }

  // ----------------------------------------------------
  // SUBROUTE RENDER COLLECTION CONFIGURATION (showPage === false)
  // 2-Steps Setup Form Panel
  // ----------------------------------------------------
  if (!showPage && configureDevice) {
    return (
      <div className="tech-card" style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "24px" }}>
        {/* Back and Page Header */}
        <div style={{ display: "flex", alignItems: "center", gap: "12px", borderBottom: "1px solid var(--border-light)", paddingBottom: "16px" }}>
          <button 
            className="btn btn-secondary btn-sm" 
            onClick={() => { setShowPage(true); setConfigureDevice(null); }}
            style={{ display: "flex", alignItems: "center", gap: "6px", padding: "6px 12px" }}
          >
            <ArrowLeft size={14} />
            <span>返回列表</span>
          </button>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <h2 style={{ fontSize: "15px", fontWeight: "bold" }}>数据源参数配置 - {configureDevice.name}</h2>
            <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>修改底层驱动通道寻址与协议轮询间隔参数</span>
          </div>
        </div>

        {/* Steps Bar indicator */}
        <div style={{ display: "flex", justifyContent: "center", margin: "10px 0" }}>
          <div style={{ display: "flex", width: "60%", alignItems: "center", justifyContent: "space-between", position: "relative" }}>
            <div style={{ position: "absolute", top: "50%", left: 0, right: 0, height: "2px", backgroundColor: "#e2e8f0", zIndex: 1 }} />
            <div style={{ position: "absolute", top: "50%", left: 0, width: setupStep === 0 ? "0%" : "100%", height: "2px", backgroundColor: "var(--color-primary)", zIndex: 2, transition: "width 0.3s ease" }} />
            
            {/* Step 0 indicator */}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "6px", zIndex: 3 }}>
              <div style={{
                width: "28px",
                height: "28px",
                borderRadius: "50%",
                backgroundColor: setupStep >= 0 ? "var(--color-primary)" : "#cbd5e1",
                color: "white",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: "bold",
                fontSize: "12px"
              }}>1</div>
              <span style={{ fontSize: "11px", fontWeight: setupStep === 0 ? "bold" : "normal", color: setupStep === 0 ? "var(--color-primary)" : "var(--text-muted)" }}>配置通道参数</span>
            </div>

            {/* Step 1 indicator */}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "6px", zIndex: 3 }}>
              <div style={{
                width: "28px",
                height: "28px",
                borderRadius: "50%",
                backgroundColor: setupStep >= 1 ? "var(--color-primary)" : "#cbd5e1",
                color: "white",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: "bold",
                fontSize: "12px"
              }}>2</div>
              <span style={{ fontSize: "11px", fontWeight: setupStep === 1 ? "bold" : "normal", color: setupStep === 1 ? "var(--color-primary)" : "var(--text-muted)" }}>配置协议参数</span>
            </div>
          </div>
        </div>

        {/* STEP 0: Configure Channel Parameters */}
        {setupStep === 0 && (
          <form onSubmit={handleChannelSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px", maxWidth: "600px", margin: "0 auto", width: "100%" }}>
            <div className="form-group">
              <span className="form-label">传输模式 (Transport Mode)</span>
              <select 
                className="form-select"
                value={channelForm.transport_mode || 1}
                onChange={e => setChannelForm(prev => ({ ...prev, transport_mode: Number(e.target.value) }))}
              >
                <option value={1}>TCP 协议网卡网络联接</option>
                <option value={2}>RTU 串口线总线联接</option>
              </select>
            </div>

            <div className="form-group">
              <span className="form-label">传输协议 (Protocol Type)</span>
              <select 
                className="form-select"
                value={channelForm.transport_protocol || 1}
                onChange={e => setChannelForm(prev => ({ ...prev, transport_protocol: Number(e.target.value) }))}
              >
                <option value={1}>Modbus TCP 帧封装协议</option>
                <option value={2}>Modbus RTU 串口规约</option>
              </select>
            </div>

            <div className="form-group">
              <span className="form-label">工作模式 (Working Mode)</span>
              <select 
                className="form-select"
                value={channelForm.working_mode || 2}
                onChange={e => setChannelForm(prev => ({ ...prev, working_mode: Number(e.target.value) }))}
              >
                <option value={1}>边缘网关作为：服务端 (Server/Slave)</option>
                <option value={2}>边缘网关作为：客户端 (Client/Master)</option>
              </select>
            </div>

            {/* If serial RTU selected */}
            {channelForm.transport_mode === 2 ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "16px", padding: "16px", backgroundColor: "var(--bg-input)", borderRadius: "8px", border: "1px solid var(--border-light)" }}>
                <span style={{ fontSize: "12px", fontWeight: "bold", borderBottom: "1px solid var(--border-light)", paddingBottom: "6px" }}>板载物理串口参数配置</span>
                
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                  <div className="form-group">
                    <span className="form-label">选择板载串口 (COM Port)</span>
                    <select 
                      className="form-select"
                      value={channelForm.serial_ports || "/dev/ttyS1"}
                      onChange={e => setChannelForm(prev => ({ ...prev, serial_ports: e.target.value }))}
                    >
                      <option value="/dev/ttyS0">/dev/ttyS0 (主板串口0)</option>
                      <option value="/dev/ttyS1">/dev/ttyS1 (COM1)</option>
                      <option value="/dev/ttyS2">/dev/ttyS2 (COM2)</option>
                      <option value="/dev/ttyS3">/dev/ttyS3 (扩展RS485)</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <span className="form-label">波特率 (Baud Rate)</span>
                    <select 
                      className="form-select"
                      value={channelForm.baud_rate || 9600}
                      onChange={e => setChannelForm(prev => ({ ...prev, baud_rate: Number(e.target.value) }))}
                    >
                      {[9600, 14400, 19200, 38400, 57600, 115200].map(rate => (
                        <option key={rate} value={rate}>{rate} bps</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "12px" }}>
                  <div className="form-group">
                    <span className="form-label">数据位 (Data Bits)</span>
                    <select 
                      className="form-select"
                      value={channelForm.data_bit || 8}
                      onChange={e => setChannelForm(prev => ({ ...prev, data_bit: Number(e.target.value) }))}
                    >
                      {[5, 6, 7, 8].map(bit => (
                        <option key={bit} value={bit}>{bit} 位</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <span className="form-label">停止位 (Stop Bits)</span>
                    <select 
                      className="form-select"
                      value={channelForm.stop_bit || 1}
                      onChange={e => setChannelForm(prev => ({ ...prev, stop_bit: Number(e.target.value) }))}
                    >
                      <option value={1}>1 停止位</option>
                      <option value={2}>2 停止位</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <span className="form-label">奇偶校验 (Parity Check)</span>
                    <select 
                      className="form-select"
                      value={channelForm.check_bit || 0}
                      onChange={e => setChannelForm(prev => ({ ...prev, check_bit: Number(e.target.value) }))}
                    >
                      <option value={0}>无校验 (None)</option>
                      <option value={1}>奇校验 (Odd)</option>
                      <option value={2}>偶校验 (Even)</option>
                    </select>
                  </div>
                </div>
              </div>
            ) : (
              /* If TCP selected */
              <div style={{ display: "flex", flexDirection: "column", gap: "16px", padding: "16px", backgroundColor: "var(--bg-input)", borderRadius: "8px", border: "1px solid var(--border-light)" }}>
                <span style={{ fontSize: "12px", fontWeight: "bold", borderBottom: "1px solid var(--border-light)", paddingBottom: "6px" }}>网络寻址参数</span>
                
                {channelForm.working_mode === 2 ? (
                  <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "12px" }}>
                    <div className="form-group">
                      <span className="form-label">从站设备 IP 地址</span>
                      <input 
                        type="text" 
                        className="form-input" 
                        placeholder="如 192.168.1.185" 
                        value={channelForm.address || ""} 
                        onChange={e => setChannelForm(prev => ({ ...prev, address: e.target.value }))}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <span className="form-label">端口</span>
                      <input 
                        type="number" 
                        className="form-input" 
                        value={channelForm.port || 502} 
                        onChange={e => setChannelForm(prev => ({ ...prev, port: Number(e.target.value) }))}
                        required
                      />
                    </div>
                  </div>
                ) : (
                  <div className="form-group">
                    <span className="form-label">边缘网关本地监听端口</span>
                    <input 
                      type="number" 
                      className="form-input" 
                      value={channelForm.port || 502} 
                      onChange={e => setChannelForm(prev => ({ ...prev, port: Number(e.target.value) }))}
                      required
                    />
                  </div>
                )}
              </div>
            )}

            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "12px" }}>
              <button type="submit" className="btn btn-primary" style={{ padding: "8px 24px" }}>下一步</button>
            </div>
          </form>
        )}

        {/* STEP 1: Configure Protocol Parameters */}
        {setupStep === 1 && (
          <form onSubmit={handleProtocolSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px", maxWidth: "600px", margin: "0 auto", width: "100%" }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
              <div className="form-group">
                <span className="form-label">从站标识号 (Slave ID / Address)</span>
                <input 
                  type="number" 
                  className="form-input" 
                  min="0"
                  max="255"
                  value={protocolForm.slaveId || 1} 
                  onChange={e => setProtocolForm(prev => ({ ...prev, slaveId: Number(e.target.value) }))}
                  required
                />
              </div>

              <div className="form-group">
                <span className="form-label">数据上报模式 (Report Mode)</span>
                <div style={{ display: "flex", gap: "16px", height: "38px", alignItems: "center" }}>
                  <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", cursor: "pointer" }}>
                    <input 
                      type="radio" 
                      name="reportMode" 
                      checked={protocolForm.reportMode === 1} 
                      onChange={() => setProtocolForm(prev => ({ ...prev, reportMode: 1 }))}
                    />
                    <span>全部采集完成上报</span>
                  </label>
                  <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", cursor: "pointer" }}>
                    <input 
                      type="radio" 
                      name="reportMode" 
                      checked={protocolForm.reportMode === 2} 
                      onChange={() => setProtocolForm(prev => ({ ...prev, reportMode: 2 }))}
                    />
                    <span>立即上报</span>
                  </label>
                </div>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
              <div className="form-group">
                <span className="form-label">轮询周期时间 (毫秒, min: 1000)</span>
                <input 
                  type="number" 
                  className="form-input" 
                  min="1000"
                  value={protocolForm.pollingTime || 2000} 
                  onChange={e => setProtocolForm(prev => ({ ...prev, pollingTime: Number(e.target.value) }))}
                  required
                />
              </div>

              <div className="form-group">
                <span className="form-label">超时等待时间 (毫秒, min: 1000)</span>
                <input 
                  type="number" 
                  className="form-input" 
                  min="1000"
                  value={protocolForm.timeout || 10000} 
                  onChange={e => setProtocolForm(prev => ({ ...prev, timeout: Number(e.target.value) }))}
                  required
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
              <div className="form-group">
                <span className="form-label">写命令间隔时间 (毫秒, min: 1000)</span>
                <input 
                  type="number" 
                  className="form-input" 
                  min="1000"
                  value={protocolForm.interval || 2000} 
                  onChange={e => setProtocolForm(prev => ({ ...prev, interval: Number(e.target.value) }))}
                  required
                />
              </div>

              <div className="form-group">
                <span className="form-label">单包寄存器采集数量 (min: 1)</span>
                <input 
                  type="number" 
                  className="form-input" 
                  min="1"
                  value={protocolForm.collectCount || 1} 
                  onChange={e => setProtocolForm(prev => ({ ...prev, collectCount: Number(e.target.value) }))}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <span className="form-label">请求控制模式</span>
              <div style={{ display: "flex", gap: "20px", height: "38px", alignItems: "center" }}>
                <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", cursor: "pointer" }}>
                  <input 
                    type="radio" 
                    name="requestMode" 
                    checked={protocolForm.mode === 1} 
                    onChange={() => setProtocolForm(prev => ({ ...prev, mode: 1 }))}
                  />
                  <span>请求应答模式 (网关发起 Poll)</span>
                </label>
                <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", cursor: "pointer" }}>
                  <input 
                    type="radio" 
                    name="requestMode" 
                    checked={protocolForm.mode === 2} 
                    onChange={() => setProtocolForm(prev => ({ ...prev, mode: 2 }))}
                  />
                  <span>被动监听模式 (接收设备自主 Push)</span>
                </label>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", marginTop: "12px" }}>
              <button type="button" className="btn btn-secondary" onClick={() => setSetupStep(0)} style={{ padding: "8px 24px" }}>上一步</button>
              <button type="submit" className="btn btn-primary" style={{ padding: "8px 24px" }}>确认并提交</button>
            </div>
          </form>
        )}
      </div>
    );
  }

  // ----------------------------------------------------
  // SUBROUTE RENDER COLLECTION CONFIGURATION (showPage === true)
  // Default Dashboard & attribute mappings lists
  // ----------------------------------------------------
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      
      {/* Upper Panel: Data Sources List */}
      <div className="tech-card">
        <div className="card-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--border-light)", paddingBottom: "12px", marginBottom: "12px" }}>
          <div className="card-title" style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <Database size={16} style={{ color: "var(--color-primary)" }} />
            <span style={{ fontWeight: "bold", fontSize: "14px" }}>工业数据采集源网关列表 ({totalSources} 个)</span>
          </div>

          <div style={{ display: "flex", gap: "10px" }}>
            <button 
              className="btn btn-secondary btn-sm" 
              onClick={() => {
                if (setActiveTab) setActiveTab("rulesEngine");
              }}
            >
              <span>规则引擎</span>
            </button>
            <button className="btn btn-primary btn-sm" onClick={() => setDataSourceVisible(true)}>
              <Plus size={14} />
              <span>接入数据源</span>
            </button>
          </div>
        </div>

        {/* Tab Filters */}
        <div className="tech-tabs" style={{ display: "flex", gap: "8px", borderBottom: "1px solid var(--border-light)", paddingBottom: "6px", marginBottom: "12px" }}>
          {["all", "3", "4", "7", "8"].map(proto => {
            const label = proto === "all" ? "全部驱动" 
                        : proto === "3" ? "Modbus" 
                        : proto === "4" ? "硬件GPIO"
                        : proto === "7" ? "西门子S7"
                        : "OPC UA";
            return (
              <button
                key={proto}
                className={`tech-tab-btn ${filterProtocol === proto ? "active" : ""}`}
                onClick={() => {
                  setFilterProtocol(proto);
                  setSelectedSourceIndex(0);
                  setDataSourcePage(1);
                }}
                style={{
                  padding: "6px 16px",
                  fontSize: "12px",
                  border: "none",
                  background: filterProtocol === proto ? "rgba(2, 132, 199, 0.08)" : "transparent",
                  color: filterProtocol === proto ? "var(--color-primary)" : "var(--text-secondary)",
                  fontWeight: filterProtocol === proto ? "bold" : "normal",
                  borderRadius: "6px",
                  cursor: "pointer"
                }}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Sources Cards Grid Layout */}
        {totalSources > 0 ? (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: "16px" }}>
            {paginatedSources.map((dev, idx) => {
              const globalIndex = (dataSourcePage - 1) * itemsPerPage + idx;
              const isSelected = selectedSourceIndex === globalIndex;
              const isOnline = dev.status === 1;

              return (
                <div
                  key={dev.id}
                  onClick={() => setSelectedSourceIndex(globalIndex)}
                  className="tech-card"
                  style={{
                    padding: "16px",
                    cursor: "pointer",
                    backgroundColor: isSelected ? "aliceblue" : "var(--bg-input, #f8fafc)",
                    borderColor: isSelected ? "var(--color-primary)" : "var(--border-light)",
                    borderWidth: "1px",
                    borderStyle: "solid",
                    boxShadow: isSelected ? "0 0 10px rgba(2, 132, 199, 0.15)" : "none",
                    borderRadius: "10px",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    gap: "12px",
                    position: "relative",
                    transition: "all 0.2s ease"
                  }}
                >
                  {/* Status Indicator & Title Header */}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                      <span className={`indicator-dot ${isOnline ? "online" : "offline"}`} style={{
                        width: "8px",
                        height: "8px",
                        borderRadius: "50%",
                        backgroundColor: isOnline ? "var(--color-success)" : "var(--text-muted)"
                      }}></span>
                      <h3 style={{ fontSize: "13px", fontWeight: "bold", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "120px" }} title={dev.name}>
                        {dev.name}
                      </h3>
                    </div>

                    {/* Quick Config Icons */}
                    <div style={{ display: "flex", gap: "8px", color: "var(--text-muted)" }} onClick={e => e.stopPropagation()}>
                      <button 
                        onClick={() => configureDeviceParameters(dev)}
                        style={{ border: "none", background: "none", cursor: "pointer", color: "var(--text-secondary)" }} 
                        title="通道与协议配置"
                      >
                        <Settings size={13} />
                      </button>
                      <button 
                        onClick={() => openTagModal(dev)}
                        style={{ border: "none", background: "none", cursor: "pointer", color: "var(--text-secondary)" }} 
                        title="设备标签属性"
                      >
                        <Tag size={13} />
                      </button>
                      <button 
                        onClick={() => handleDeleteSource(dev.id, globalIndex)}
                        style={{ border: "none", background: "none", cursor: "pointer", color: "var(--color-danger)" }} 
                        title="废弃删除"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  {/* Secondary info details */}
                  <div style={{ fontSize: "11px", color: "var(--text-muted)", fontFamily: "monospace" }}>
                    <div>寻址: {dev.address}</div>
                    <div style={{ marginTop: "4px" }}>
                      驱动: <span style={{ color: "var(--color-primary)", fontWeight: "bold" }}>
                        {dev.protocol}
                      </span>
                    </div>
                  </div>

                  {/* Switch and status footer */}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px dashed var(--border-light)", paddingTop: "8px", marginTop: "2px" }} onClick={e => e.stopPropagation()}>
                    <span style={{ fontSize: "10px", color: "var(--text-muted)" }}>
                      轮询: {dev.protocol_config?.pollingTime ? `${dev.protocol_config.pollingTime}ms` : "常规间隔"}
                    </span>
                    <label className="switch-label">
                      <input 
                        type="checkbox" 
                        checked={isOnline} 
                        onChange={() => toggleDeviceSwitch(dev)}
                      />
                      <span className="switch-control"></span>
                    </label>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "40px 0", color: "var(--text-muted)" }}>
            <Database size={24} style={{ marginBottom: "10px", opacity: 0.5 }} />
            <span style={{ fontSize: "12px" }}>暂无此类数据采集源，请点击右上角接入新数据源</span>
          </div>
        )}

        {/* Data Source Pagination */}
        {totalSources > itemsPerPage && (
          <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "16px" }}>
            <button 
              className="btn btn-secondary btn-sm"
              disabled={dataSourcePage === 1}
              onClick={() => setDataSourcePage(prev => Math.max(1, prev - 1))}
            >
              上一页
            </button>
            <span style={{ fontSize: "12px", display: "flex", alignItems: "center", color: "var(--text-secondary)" }}>
              页码 {dataSourcePage} / {Math.ceil(totalSources / itemsPerPage)}
            </span>
            <button 
              className="btn btn-secondary btn-sm"
              disabled={dataSourcePage >= Math.ceil(totalSources / itemsPerPage)}
              onClick={() => setDataSourcePage(prev => prev + 1)}
            >
              下一页
            </button>
          </div>
        )}
      </div>

      {/* Lower Panel: Attributes Mappings List */}
      <div className="tech-card" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        
        {/* Attributes Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--border-light)", paddingBottom: "12px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <Sliders size={16} style={{ color: "var(--color-purple)" }} />
            <span style={{ fontWeight: "bold", fontSize: "14px" }}>
              采集映射属性列表 {activeSource ? `[${activeSource.name}]` : ""} ({totalAttributes} 个)
            </span>
          </div>

          <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
            {/* Search filter input */}
            <div style={{ position: "relative" }}>
              <input 
                type="text" 
                className="form-input" 
                placeholder="搜索属性标识/中文描述..." 
                value={searchKeyword}
                onChange={e => { setSearchKeyword(e.target.value); setAttributePage(1); }}
                style={{ height: "30px", width: "220px", paddingLeft: "30px", fontSize: "12px" }}
              />
              <Search size={12} style={{ position: "absolute", left: "10px", top: "9px", color: "var(--text-muted)" }} />
            </div>

            <button 
              className="btn btn-primary btn-sm" 
              disabled={!activeSource}
              onClick={handleAddAttribute}
            >
              <Plus size={14} />
              <span>添加映射属性</span>
            </button>
          </div>
        </div>

        {/* Attributes Tabs Grid */}
        <div className="table-container" style={{ border: "1px solid var(--border-light)", borderRadius: "8px", overflow: "hidden" }}>
          <table className="tech-table" style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "12px" }}>
            <thead>
              <tr style={{ backgroundColor: "var(--bg-input)", borderBottom: "1px solid var(--border-light)" }}>
                <th style={{ padding: "10px 14px" }}>属性标识</th>
                <th style={{ padding: "10px 14px" }}>描述说明</th>
                <th style={{ padding: "10px 14px" }}>寄存器地址</th>
                <th style={{ padding: "10px 14px" }}>数据类型</th>
                <th style={{ padding: "10px 14px" }}>操作属性</th>
                <th style={{ padding: "10px 14px" }}>交换高低</th>
                <th style={{ padding: "10px 14px" }}>缩放/基值</th>
                <th style={{ padding: "10px 14px", textAlign: "right" }}>最新遥测</th>
                <th style={{ padding: "10px 14px" }}>上报时间</th>
                <th style={{ padding: "10px 14px", textAlign: "center", width: "140px" }}>操作</th>
              </tr>
            </thead>
            <tbody>
              {totalAttributes > 0 ? (
                paginatedAttributes.map((metric, index) => {
                  const pConfig = metric.protocol_config || {};
                  const isWritable = pConfig.operation_type === 2; // Output/Holding is writable

                  return (
                    <tr 
                      key={metric.identifier || metric.key || index} 
                      style={{ borderBottom: "1px solid var(--border-light)", backgroundColor: index % 2 === 1 ? "var(--bg-input)" : "transparent" }}
                    >
                      <td style={{ padding: "10px 14px", fontWeight: "600", fontFamily: "monospace", color: "var(--text-primary)" }}>
                        {metric.identifier || metric.key}
                      </td>
                      <td style={{ padding: "10px 14px", color: "var(--text-secondary)" }}>
                        {metric.describe || metric.name}
                      </td>
                      <td style={{ padding: "10px 14px", fontFamily: "monospace", color: "var(--text-muted)" }}>
                        {metric.registry || pConfig.register_address || "--"}
                      </td>
                      <td style={{ padding: "10px 14px" }}>
                        <span style={{ fontSize: "10px", padding: "2px 6px", backgroundColor: "#f1f5f9", border: "1px solid #e2e8f0", borderRadius: "4px" }}>
                          {dataTypes[pConfig.data_type] || "float"}
                        </span>
                      </td>
                      <td style={{ padding: "10px 14px" }}>
                        <span style={{ color: pConfig.operation_type === 2 ? "var(--color-primary)" : "var(--text-muted)", fontWeight: "500" }}>
                          {pConfig.operation_type === 2 ? "读写" : "只读"}
                        </span>
                      </td>
                      <td style={{ padding: "10px 14px" }}>
                        {pConfig.swap_high_low === 1 ? "是" : "否"}
                      </td>
                      <td style={{ padding: "10px 14px", color: "var(--text-muted)" }}>
                        x{pConfig.scale_factor || 1} / {pConfig.base_value || 0}
                      </td>
                      <td style={{ padding: "10px 14px", textAlign: "right", fontFamily: "monospace", fontWeight: "bold", color: "var(--color-primary)", fontSize: "13px" }}>
                        {metric.value !== undefined ? metric.value : "--"} <span style={{ fontSize: "10px", fontWeight: "normal", color: "var(--text-muted)" }}>{metric.unit}</span>
                      </td>
                      <td style={{ padding: "10px 14px", color: "var(--text-muted)", fontSize: "11px" }}>
                        {metric.time || "实时等待"}
                      </td>
                      <td style={{ padding: "10px 14px", textAlign: "center" }}>
                        <div style={{ display: "flex", gap: "8px", justifyContent: "center" }}>
                          <button 
                            className="btn btn-secondary btn-sm"
                            disabled={!isWritable}
                            onClick={() => openWriteModal(metric)}
                            style={{ padding: "4px 8px", fontSize: "10px" }}
                            title="修改写入物理寄存器"
                          >
                            <Play size={10} style={{ marginRight: "2px" }} />
                            <span>写入</span>
                          </button>
                          <button 
                            onClick={() => handleEditAttribute(metric)}
                            style={{ background: "none", border: "none", cursor: "pointer", color: "var(--color-primary)" }}
                            title="配置映射属性参数"
                          >
                            <Edit3 size={13} />
                          </button>
                          <button 
                            onClick={() => openAlarmModal(metric)}
                            style={{ background: "none", border: "none", cursor: "pointer", color: "var(--color-purple)" }}
                            title="下发高低水位告警联动"
                          >
                            <AlertTriangle size={13} />
                          </button>
                          <button 
                            onClick={() => handleDeleteAttribute(metric)}
                            style={{ background: "none", border: "none", cursor: "pointer", color: "var(--color-danger)" }}
                            title="物理删除属性"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="10" style={{ padding: "30px 14px", textAlign: "center", color: "var(--text-muted)" }}>
                    {activeSource ? "暂无属性项，请点击右上角新增属性配置" : "请先从上方列表中选择一个数据采集源设备卡片"}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Attribute List Pagination */}
        {totalAttributes > attributesPerPage && (
          <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "4px" }}>
            <button 
              className="btn btn-secondary btn-sm"
              disabled={attributePage === 1}
              onClick={() => setAttributePage(prev => Math.max(1, prev - 1))}
            >
              上一页
            </button>
            <span style={{ fontSize: "11px", display: "flex", alignItems: "center", color: "var(--text-secondary)" }}>
              第 {attributePage} / {Math.ceil(totalAttributes / attributesPerPage)} 页
            </span>
            <button 
              className="btn btn-secondary btn-sm"
              disabled={attributePage >= Math.ceil(totalAttributes / attributesPerPage)}
              onClick={() => setAttributePage(prev => prev + 1)}
            >
              下一页
            </button>
          </div>
        )}
      </div>

      {/* ---------------------------------------------------- */}
      {/* DIALOGS MODALS */}
      {/* ---------------------------------------------------- */}

      {/* DIALOG 1: Add Data Source */}
      {dataSourceVisible && (
        <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(15, 23, 42, 0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, backdropFilter: "blur(4px)" }}>
          <div className="tech-card animate-fade-in" style={{ width: "420px", maxWidth: "90%", padding: "20px", backgroundColor: "#ffffff" }}>
            <div className="card-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--border-light)", paddingBottom: "10px", marginBottom: "16px" }}>
              <span style={{ fontWeight: "bold", fontSize: "14px" }}>添加工业通信数据源</span>
              <button onClick={() => setDataSourceVisible(false)} style={{ border: "none", background: "none", cursor: "pointer" }}><X size={16} /></button>
            </div>
            
            <form onSubmit={handleAddDataSourceSubmit} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div className="form-group">
                <span className="form-label">采集设备名称</span>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="如: 01号配电室智能电表" 
                  value={newSourceName} 
                  onChange={e => setNewSourceName(e.target.value)} 
                  required 
                />
              </div>

              <div className="form-group">
                <span className="form-label">设备驱动通信协议</span>
                <select 
                  className="form-select"
                  value={newDriverProtocol}
                  onChange={e => setNewDriverProtocol(Number(e.target.value))}
                >
                  <option value={3}>Modbus RTU/TCP 规约驱动</option>
                  <option value={4}>主板集成硬件GPIO口</option>
                  <option value={5}>智能家居 Zigbee</option>
                  <option value={6}>油田专网 Zigbee变送器</option>
                  <option value={7}>西门子 S7 工业以太网 PLC</option>
                  <option value={8}>工业标准统一架构 OPC UA</option>
                </select>
              </div>

              <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end", marginTop: "12px" }}>
                <button type="button" className="btn btn-secondary" onClick={() => setDataSourceVisible(false)}>取消</button>
                <button type="submit" className="btn btn-primary">接入通道</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DIALOG 2: Add/Edit Attribute Mapping */}
      {attributeVisible && (
        <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(15, 23, 42, 0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, backdropFilter: "blur(4px)" }}>
          <div className="tech-card animate-fade-in" style={{ width: "480px", maxWidth: "90%", padding: "20px", backgroundColor: "#ffffff", overflowY: "auto", maxHeight: "90vh" }}>
            <div className="card-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--border-light)", paddingBottom: "10px", marginBottom: "16px" }}>
              <span style={{ fontWeight: "bold", fontSize: "14px" }}>{attributeVisibleTitle}</span>
              <button onClick={() => setAttributeVisible(false)} style={{ border: "none", background: "none", cursor: "pointer" }}><X size={16} /></button>
            </div>

            <form onSubmit={handleAttributeFormSubmit} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div className="form-group">
                  <span className="form-label">唯一属性标识符</span>
                  <input 
                    type="text" 
                    className="form-input" 
                    placeholder="如: temp_register" 
                    value={attributeForm.identifier} 
                    onChange={e => setAttributeForm(prev => ({ ...prev, identifier: e.target.value }))} 
                    required 
                  />
                </div>
                <div className="form-group">
                  <span className="form-label">物理量中文描述</span>
                  <input 
                    type="text" 
                    className="form-input" 
                    placeholder="如: 锅炉主回路温度" 
                    value={attributeForm.describe} 
                    onChange={e => setAttributeForm(prev => ({ ...prev, describe: e.target.value }))} 
                    required 
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div className="form-group">
                  <span className="form-label">属性数据类型</span>
                  <select 
                    className="form-select"
                    value={attributeForm.protocol_config.data_type}
                    onChange={e => setAttributeForm(prev => ({ ...prev, protocol_config: { ...prev.protocol_config, data_type: Number(e.target.value) } }))}
                  >
                    {Object.entries(dataTypes).map(([k, v]) => (
                      <option key={k} value={k}>{v}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <span className="form-label">寄存器操作类型</span>
                  <select 
                    className="form-select"
                    value={attributeForm.protocol_config.operation_type}
                    onChange={e => setAttributeForm(prev => ({ ...prev, protocol_config: { ...prev.protocol_config, operation_type: Number(e.target.value) } }))}
                  >
                    {Object.entries(operationTypes).map(([k, v]) => (
                      <option key={k} value={k}>{v}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr", gap: "12px" }}>
                <div className="form-group">
                  <span className="form-label">寄存器绝对地址 (Address)</span>
                  <input 
                    type="number" 
                    className="form-input" 
                    value={attributeForm.protocol_config.register_address}
                    onChange={e => setAttributeForm(prev => ({ ...prev, protocol_config: { ...prev.protocol_config, register_address: Number(e.target.value) } }))}
                    required
                  />
                </div>

                <div className="form-group">
                  <span className="form-label">交换寄存器字节</span>
                  <select 
                    className="form-select"
                    value={attributeForm.protocol_config.swap_high_low}
                    onChange={e => setAttributeForm(prev => ({ ...prev, protocol_config: { ...prev.protocol_config, swap_high_low: Number(e.target.value) } }))}
                  >
                    <option value={1}>是 (High/Low Swap)</option>
                    <option value={2}>否 (Default)</option>
                  </select>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div className="form-group">
                  <span className="form-label">基础偏移值 (Base Value)</span>
                  <input 
                    type="number" 
                    className="form-input" 
                    value={attributeForm.protocol_config.base_value}
                    onChange={e => setAttributeForm(prev => ({ ...prev, protocol_config: { ...prev.protocol_config, base_value: Number(e.target.value) } }))}
                  />
                </div>

                <div className="form-group">
                  <span className="form-label">系数缩放因子 (Multiplier)</span>
                  <input 
                    type="number" 
                    step="0.001"
                    className="form-input" 
                    value={attributeForm.protocol_config.scale_factor}
                    onChange={e => setAttributeForm(prev => ({ ...prev, protocol_config: { ...prev.protocol_config, scale_factor: Number(e.target.value) } }))}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div className="form-group">
                  <span className="form-label">浮点小数保留规则</span>
                  <select 
                    className="form-select"
                    value={attributeForm.protocol_config.decimal_point}
                    onChange={e => setAttributeForm(prev => ({ ...prev, protocol_config: { ...prev.protocol_config, decimal_point: Number(e.target.value) } }))}
                  >
                    {Object.entries(decimalPoints).map(([k, v]) => (
                      <option key={k} value={k}>{v}</option>
                    ))}
                  </select>
                </div>

                {attributeForm.protocol_config.decimal_point === 3 && (
                  <div className="form-group">
                    <span className="form-label">指定小数位数 (位)</span>
                    <input 
                      type="number" 
                      min="0"
                      max="6"
                      className="form-input" 
                      value={attributeForm.protocol_config.decimal_point_num || 2}
                      onChange={e => setAttributeForm(prev => ({ ...prev, protocol_config: { ...prev.protocol_config, decimal_point_num: Number(e.target.value) } }))}
                    />
                  </div>
                )}
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "12px" }}>
                <div className="form-group">
                  <span className="form-label">属性上报方式 (Upload)</span>
                  <select 
                    className="form-select"
                    value={attributeForm.protocol_config.report_method}
                    onChange={e => setAttributeForm(prev => ({ ...prev, protocol_config: { ...prev.protocol_config, report_method: Number(e.target.value) } }))}
                  >
                    {Object.entries(reportMethods).map(([k, v]) => (
                      <option key={k} value={k}>{v}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <span className="form-label">物理量工程单位</span>
                  <input 
                    type="text" 
                    className="form-input" 
                    placeholder="如: V, MPa, °C" 
                    value={attributeForm.unit || ""} 
                    onChange={e => setAttributeForm(prev => ({ ...prev, unit: e.target.value }))} 
                  />
                </div>
              </div>

              <div className="form-group">
                <span className="form-label">属性轮询时间 (毫秒)</span>
                <input 
                  type="number" 
                  className="form-input" 
                  value={attributeForm.protocol_config.interval_time}
                  onChange={e => setAttributeForm(prev => ({ ...prev, protocol_config: { ...prev.protocol_config, interval_time: Number(e.target.value) } }))}
                />
              </div>

              <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end", marginTop: "12px" }}>
                <button type="button" className="btn btn-secondary" onClick={() => setAttributeVisible(false)}>取消</button>
                <button type="submit" className="btn btn-primary">提交配置</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DIALOG 3: Write Value */}
      {writeVisible && (
        <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(15, 23, 42, 0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, backdropFilter: "blur(4px)" }}>
          <div className="tech-card animate-fade-in" style={{ width: "400px", maxWidth: "90%", padding: "20px", backgroundColor: "#ffffff" }}>
            <div className="card-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--border-light)", paddingBottom: "10px", marginBottom: "16px" }}>
              <span style={{ fontWeight: "bold", fontSize: "14px" }}>数据值下发写入寄存器</span>
              <button onClick={() => setWriteVisible(false)} style={{ border: "none", background: "none", cursor: "pointer" }}><X size={16} /></button>
            </div>

            <form onSubmit={handleWriteSubmit} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div style={{ backgroundColor: "#f8fafc", padding: "10px", borderRadius: "6px", fontSize: "11px", border: "1px solid var(--border-light)" }}>
                <div>属性名称: <span style={{ fontWeight: "bold" }}>{writeForm.describe}</span></div>
                <div style={{ marginTop: "4px" }}>地址标识: <span style={{ fontFamily: "monospace" }}>{writeForm.key}</span></div>
                <div style={{ marginTop: "4px" }}>数据类型: <span style={{ color: "var(--color-primary)", fontWeight: "bold" }}>{writeForm.dataType}</span></div>
              </div>

              <div className="form-group">
                <span className="form-label">写入寄存器数值 (Value)</span>
                {writeForm.dataType === "bool" ? (
                  <select 
                    className="form-select"
                    value={writeForm.value}
                    onChange={e => setWriteForm(prev => ({ ...prev, value: e.target.value }))}
                  >
                    <option value={1}>1 (True / 通电)</option>
                    <option value={0}>0 (False / 断电)</option>
                  </select>
                ) : (
                  <input 
                    type="text" 
                    className="form-input" 
                    placeholder="请输入符合类型的数/字节" 
                    value={writeForm.value} 
                    onChange={e => setWriteForm(prev => ({ ...prev, value: e.target.value }))} 
                    required 
                  />
                )}
              </div>

              <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end", marginTop: "12px" }}>
                <button type="button" className="btn btn-secondary" onClick={() => setWriteVisible(false)}>取消</button>
                <button type="submit" className="btn btn-primary">确认下发写入</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DIALOG 4: Alarm Configuration Logic */}
      {alarmVisible && (
        <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(15, 23, 42, 0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, backdropFilter: "blur(4px)" }}>
          <div className="tech-card animate-fade-in" style={{ width: "480px", maxWidth: "90%", padding: "20px", backgroundColor: "#ffffff" }}>
            <div className="card-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--border-light)", paddingBottom: "10px", marginBottom: "16px" }}>
              <span style={{ fontWeight: "bold", fontSize: "14px" }}>数据源属性告警阈值配置</span>
              <button onClick={() => setAlarmVisible(false)} style={{ border: "none", background: "none", cursor: "pointer" }}><X size={16} /></button>
            </div>

            <form onSubmit={handleAlarmSubmit} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div style={{ backgroundColor: "#f8fafc", padding: "10px", borderRadius: "6px", fontSize: "11px", border: "1px solid var(--border-light)" }}>
                <div>联动阈值参数: <span style={{ fontWeight: "bold" }}>{alramForm.describe}</span> ({alramForm.key})</div>
              </div>

              {/* Condition 1 */}
              <div style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid var(--border-light)", padding: "12px", borderRadius: "8px" }}>
                <span style={{ fontSize: "11px", fontWeight: "bold", color: "var(--text-secondary)" }}>条件 1 (主控告警判定)</span>
                <div style={{ display: "grid", gridTemplateColumns: "1.2fr 2fr", gap: "12px" }}>
                  <div className="form-group">
                    <span className="form-label">比较操作符</span>
                    <select 
                      className="form-select"
                      value={alramForm.compare_mode_first}
                      onChange={e => setAlramForm(prev => ({ ...prev, compare_mode_first: Number(e.target.value) }))}
                    >
                      {comparisonOperators.map(op => (
                        <option key={op.value} value={op.value}>{op.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <span className="form-label">比较目标判定值</span>
                    <input 
                      type="number" 
                      step="0.001"
                      className="form-input" 
                      placeholder="判定限值" 
                      value={alramForm.cond_value_first} 
                      onChange={e => setAlramForm(prev => ({ ...prev, cond_value_first: e.target.value }))}
                      required 
                    />
                  </div>
                </div>
              </div>

              {/* Logical Relation */}
              <div className="form-group">
                <span className="form-label">逻辑关系逻辑阀门</span>
                <select 
                  className="form-select"
                  value={alramForm.logical_operation}
                  onChange={e => setAlramForm(prev => ({ ...prev, logical_operation: Number(e.target.value) }))}
                >
                  <option value={0}>单一规则触发 (无二级条件)</option>
                  <option value={1}>与关系 (Condition 1 AND 2 同时成立)</option>
                  <option value={2}>或关系 (Condition 1 OR 2 任意成立)</option>
                </select>
              </div>

              {/* Condition 2 */}
              {alramForm.logical_operation > 0 && (
                <div style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid var(--border-light)", padding: "12px", borderRadius: "8px" }}>
                  <span style={{ fontSize: "11px", fontWeight: "bold", color: "var(--text-secondary)" }}>条件 2 (二级联动条件)</span>
                  <div style={{ display: "grid", gridTemplateColumns: "1.2fr 2fr", gap: "12px" }}>
                    <div className="form-group">
                      <span className="form-label">比较操作符</span>
                      <select 
                        className="form-select"
                        value={alramForm.compare_mode_second}
                        onChange={e => setAlramForm(prev => ({ ...prev, compare_mode_second: Number(e.target.value) }))}
                      >
                        {comparisonOperators.map(op => (
                          <option key={op.value} value={op.value}>{op.label}</option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <span className="form-label">二级联动限值</span>
                      <input 
                        type="number" 
                        step="0.001"
                        className="form-input" 
                        placeholder="二级判定限值" 
                        value={alramForm.cond_value_second} 
                        onChange={e => setAlramForm(prev => ({ ...prev, cond_value_second: e.target.value }))}
                        required 
                      />
                    </div>
                  </div>
                </div>
              )}

              <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end", marginTop: "8px" }}>
                <button type="button" className="btn btn-secondary" onClick={() => setAlarmVisible(false)}>取消</button>
                <button type="submit" className="btn btn-primary">确认部署告警联动</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DIALOG 5: Device Tags Manager */}
      {tagVisible && (
        <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(15, 23, 42, 0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, backdropFilter: "blur(4px)" }}>
          <div className="tech-card animate-fade-in" style={{ width: "420px", maxWidth: "90%", padding: "20px", backgroundColor: "#ffffff" }}>
            <div className="card-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--border-light)", paddingBottom: "10px", marginBottom: "16px" }}>
              <span style={{ fontWeight: "bold", fontSize: "14px" }}>设备标签属性管理 - {tagDevice?.name}</span>
              <button onClick={() => setTagVisible(false)} style={{ border: "none", background: "none", cursor: "pointer" }}><X size={16} /></button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", minHeight: "60px", padding: "10px", border: "1px solid var(--border-light)", borderRadius: "8px", backgroundColor: "var(--bg-input)" }}>
                {activeTags.length > 0 ? (
                  activeTags.map(t => (
                    <span 
                      key={t} 
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "4px",
                        fontSize: "11px",
                        padding: "2px 8px",
                        backgroundColor: "rgba(2, 132, 199, 0.08)",
                        color: "var(--color-primary)",
                        borderRadius: "4px",
                        fontWeight: "600"
                      }}
                    >
                      <span>{t}</span>
                      <X size={10} style={{ cursor: "pointer" }} onClick={() => removeTagItem(t)} />
                    </span>
                  ))
                ) : (
                  <span style={{ fontSize: "11px", color: "var(--text-muted)", alignSelf: "center", width: "100%", textAlign: "center" }}>无标签，请输入下方输入框添加</span>
                )}
              </div>

              <div style={{ display: "flex", gap: "8px" }}>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="输入自定义标签名" 
                  value={currentTagInput}
                  onChange={e => setCurrentTagInput(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter") addTagItem(); }}
                />
                <button className="btn btn-secondary" onClick={addTagItem} style={{ whiteSpace: "nowrap" }}>添加</button>
              </div>

              <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end", marginTop: "12px" }}>
                <button type="button" className="btn btn-secondary" onClick={() => setTagVisible(false)}>取消</button>
                <button className="btn btn-primary" onClick={saveTags}>保存更改</button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
