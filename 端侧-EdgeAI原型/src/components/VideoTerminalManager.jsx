import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  Filter,
  Info,
  Plus,
  Radio,
  Search,
  Trash2,
  Video,
  X
} from "lucide-react";
import {
  VIDEO_ACCESS_PROTOCOLS,
  createVideoDeviceMirror,
  getAccessProtocolLabel,
  getCameraChannel,
  getCameraDevice,
  getCameraEndpoint,
  getCameraPort,
  getCameraChannelName,
  getRunningAlgorithmIds,
  getStreamProtocolLabel,
  getVideoStatusLabel,
  normalizeAccessProtocol,
  normalizeVideoStatus,
  parseRtspEndpoint
} from "../utils/videoTerminal";
import { createNvrRecordingSource } from "../utils/nvrPlayback";

const createProtocolDefaults = (protocol) => {
  switch (protocol) {
    case "onvif":
      return { endpoint: "", port: 80, username: "", password: "", channelName: "" };
    case "gb28181":
      return { deviceId: "", channelId: "", sipServer: "", sipPort: 5060, password: "", transport: "UDP" };
    case "hikvision_sdk":
      return { endpoint: "", sdkPort: 8000, username: "", password: "", channelNo: "", streamMode: "主码流" };
    case "dahua_sdk":
      return { endpoint: "", sdkPort: 37777, username: "", password: "", channelNo: "", streamMode: "主码流" };
    case "dji_sdk":
      return { deviceSerial: "", sdkServer: "", channelNo: "", token: "" };
    case "rtsp":
    default:
      return { rtspUrl: "", port: 554, username: "", password: "" };
  }
};

const createEmptyForm = () => ({
  name: "",
  accessProtocol: "rtsp",
  remark: "",
  config: createProtocolDefaults("rtsp")
});

const getProtocolPlaceholder = (protocol) => {
  if (protocol === "rtsp") return "rtsp://192.168.1.60/live/stream01";
  if (protocol === "dji_sdk") return "https://edge-gateway.local:9443";
  return "192.168.1.60 或设备域名";
};

const getProtocolStream = (protocol) => (
  VIDEO_ACCESS_PROTOCOLS.find(item => item.value === protocol)?.streamProtocol || "RTSP"
);

const getConfigSearchText = (camera, device, channel) => [
  camera.name,
  camera.endpoint,
  camera.rtspUrl,
  camera.accessConfig?.channelName,
  camera.accessConfig?.channelId,
  camera.accessConfig?.deviceId,
  camera.accessConfig?.sipServer,
  camera.accessConfig?.sdkServer,
  camera.port,
  device?.address,
  channel?.describe,
  channel?.identifier,
  getAccessProtocolLabel(camera.accessProtocol || camera.protocol),
  getStreamProtocolLabel(camera)
].filter(Boolean).join(" ").toLowerCase();

const maskSecret = (value) => value ? "••••••••" : "未配置";

function ConfigField({ label, value, onChange, type = "text", placeholder, required = false, min, max, step }) {
  return (
    <label className="video-terminal-form-field">
      <span className="form-label">{label}{required && <em>*</em>}</span>
      <input
        className="form-input"
        type={type}
        value={value ?? ""}
        onChange={event => onChange(event.target.value)}
        placeholder={placeholder}
        required={required}
        min={min}
        max={max}
        step={step}
      />
    </label>
  );
}

function ConfigSelect({ label, value, onChange, options }) {
  return (
    <label className="video-terminal-form-field">
      <span className="form-label">{label}</span>
      <select className="form-select" value={value} onChange={event => onChange(event.target.value)}>
        {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </label>
  );
}

export default function VideoTerminalManager({
  cameraStreams = [],
  setCameraStreams,
  iotDevices = [],
  setIotDevices,
  algorithmBindings = [],
  algorithmCatalog = []
}) {
  const [keyword, setKeyword] = useState("");
  const [protocolFilter, setProtocolFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedCamera, setSelectedCamera] = useState(null);
  const [form, setForm] = useState(createEmptyForm);
  const [formError, setFormError] = useState("");

  const filteredCameras = useMemo(() => cameraStreams.filter(camera => {
    const device = getCameraDevice(camera, iotDevices);
    const channel = getCameraChannel(camera, iotDevices);
    const normalizedProtocol = normalizeAccessProtocol(camera.accessProtocol || camera.protocol);
    const normalizedStatus = normalizeVideoStatus(camera.status ?? device?.status);
    const searchMatches = !keyword.trim() || getConfigSearchText(camera, device, channel).includes(keyword.trim().toLowerCase());
    const protocolMatches = protocolFilter === "all" || normalizedProtocol === protocolFilter;
    const statusMatches = statusFilter === "all" || normalizedStatus === statusFilter;
    return searchMatches && protocolMatches && statusMatches;
  }), [cameraStreams, iotDevices, keyword, protocolFilter, statusFilter]);

  const updateConfig = (key, value) => {
    setForm(previous => ({ ...previous, config: { ...previous.config, [key]: value } }));
    setFormError("");
  };

  const openCreateModal = () => {
    setForm(createEmptyForm());
    setFormError("");
    setShowCreateModal(true);
  };

  const changeAccessProtocol = (nextProtocol) => {
    setForm(previous => ({
      ...previous,
      accessProtocol: nextProtocol,
      config: createProtocolDefaults(nextProtocol)
    }));
    setFormError("");
  };

  const validateForm = () => {
    const name = form.name.trim();
    if (!name) return "请填写视频终端名称";
    if (cameraStreams.some(camera => camera.name.trim().toLowerCase() === name.toLowerCase())) {
      return "视频终端名称已存在，请使用其他名称";
    }

    const config = form.config;
    const checkPort = (value, label) => {
      const port = Number(value);
      if (!Number.isInteger(port) || port < 1 || port > 65535) return `${label}必须为 1–65535 的整数`;
      return "";
    };

    switch (form.accessProtocol) {
      case "rtsp":
        if (!config.rtspUrl?.trim()) return "请填写 RTSP 流地址";
        if (!config.rtspUrl.trim().toLowerCase().startsWith("rtsp://")) return "RTSP 流地址必须以 rtsp:// 开头";
        if (checkPort(config.port, "RTSP 端口")) return checkPort(config.port, "RTSP 端口");
        break;
      case "onvif":
        if (!config.endpoint?.trim()) return "请填写 ONVIF 设备地址";
        if (checkPort(config.port, "ONVIF 服务端口")) return checkPort(config.port, "ONVIF 服务端口");
        if (!config.username?.trim() || !config.password) return "ONVIF 用户名和密码均为必填";
        break;
      case "gb28181":
        if (!config.deviceId?.trim() || !config.channelId?.trim()) return "请填写 GB28181 设备编号和通道编号";
        if (!config.sipServer?.trim()) return "请填写 SIP 服务地址";
        if (checkPort(config.sipPort, "SIP 服务端口")) return checkPort(config.sipPort, "SIP 服务端口");
        if (!config.password) return "请填写 GB28181 设备密码";
        break;
      case "hikvision_sdk":
      case "dahua_sdk":
        if (!config.endpoint?.trim()) return "请填写设备地址";
        if (checkPort(config.sdkPort, "SDK 端口")) return checkPort(config.sdkPort, "SDK 端口");
        if (!config.username?.trim() || !config.password) return "SDK 用户名和密码均为必填";
        if (!config.channelNo?.trim()) return "请填写通道号";
        break;
      case "dji_sdk":
        if (!config.deviceSerial?.trim()) return "请填写设备序列号";
        if (!config.sdkServer?.trim()) return "请填写 SDK 服务地址";
        if (!config.channelNo?.trim()) return "请填写通道/载荷编号";
        if (!config.token?.trim()) return "请填写访问令牌";
        break;
      default:
        return "请选择接入方式";
    }
    return "";
  };

  const handleCreateSubmit = (event) => {
    event.preventDefault();
    const error = validateForm();
    if (error) {
      setFormError(error);
      return;
    }

    const { name, accessProtocol, remark, config } = form;
    const id = `cam-${Date.now()}`;
    const protocolMeta = VIDEO_ACCESS_PROTOCOLS.find(item => item.value === accessProtocol);
    const rtspEndpoint = accessProtocol === "rtsp" ? parseRtspEndpoint(config.rtspUrl) : null;
    const endpoint = accessProtocol === "rtsp" ? rtspEndpoint.endpoint : (config.endpoint || config.sipServer || config.sdkServer || "");
    const port = accessProtocol === "rtsp"
      ? Number(config.port || rtspEndpoint.port || 554)
      : Number(config.port || config.sipPort || config.sdkPort || 554);
    const channelId = config.channelId || config.channelNo || "channel-01";
    const channelName = config.channelName || `${name}主码流`;
    const streamUrl = config.rtspUrl || (
      accessProtocol === "gb28181"
        ? `gb28181://${config.deviceId}/${config.channelId}`
        : accessProtocol === "dji_sdk"
          ? `dji://${config.deviceSerial}/${config.channelNo}`
          : `sdk://${endpoint}:${port}/${channelId}`
    );
    const camera = {
      id,
      name,
      accessProtocol,
      streamProtocol: protocolMeta?.streamProtocol || getProtocolStream(accessProtocol),
      status: "pending",
      endpoint,
      port,
      accessConfig: { ...config, remark },
      recordingSource: createNvrRecordingSource({
        accessProtocol,
        cameraId: id,
        cameraName: name,
        endpoint,
        port
      }),
      rtspUrl: streamUrl,
      cameraDeviceId: `dev-${id}`,
      channelName,
      resolution: "1920x1080",
      fps: 25,
      algorithms: [],
      roi: [],
      detectedObjects: [],
      sceneType: "custom",
      remark
    };
    const mirror = createVideoDeviceMirror({
      camera,
      channelId,
      channelName,
      playUrl: "/factory_surveillance.png",
      accessProtocol,
      endpoint,
      port,
      accessConfig: config
    });

    setCameraStreams?.(previous => [...previous, camera]);
    setIotDevices?.(previous => [...previous, mirror]);
    setForm(createEmptyForm());
    setFormError("");
    setShowCreateModal(false);
  };

  const handleDelete = (camera) => {
    if (!window.confirm(`确定删除视频终端“${camera.name}”吗？删除后不会自动移除算法绑定方案。`)) return;
    setCameraStreams?.(previous => previous.filter(item => item.id !== camera.id));
    setIotDevices?.(previous => previous.filter(device => (
      device.cameraId !== camera.id
      && device.id !== camera.cameraDeviceId
      && device.id !== `dev-${camera.id}`
    )));
    if (selectedCamera?.id === camera.id) {
      setSelectedCamera(null);
      setShowDetailModal(false);
    }
  };

  const openDetails = (camera) => {
    setSelectedCamera(camera);
    setShowDetailModal(true);
  };

  const clearFilters = () => {
    setKeyword("");
    setProtocolFilter("all");
    setStatusFilter("all");
  };

  const renderProtocolFields = () => {
    const config = form.config;
    if (form.accessProtocol === "rtsp") {
      return (
        <div className="video-terminal-form-grid">
          <ConfigField label="RTSP 流地址" value={config.rtspUrl} onChange={value => updateConfig("rtspUrl", value)} placeholder={getProtocolPlaceholder(form.accessProtocol)} required />
          <ConfigField label="端口" type="number" min="1" max="65535" value={config.port} onChange={value => updateConfig("port", value)} placeholder="默认 554" required />
          <ConfigField label="用户名" value={config.username} onChange={value => updateConfig("username", value)} placeholder="可选" />
          <ConfigField label="密码" type="password" value={config.password} onChange={value => updateConfig("password", value)} placeholder="可选" />
        </div>
      );
    }
    if (form.accessProtocol === "onvif") {
      return (
        <div className="video-terminal-form-grid">
          <ConfigField label="设备地址" value={config.endpoint} onChange={value => updateConfig("endpoint", value)} placeholder={getProtocolPlaceholder(form.accessProtocol)} required />
          <ConfigField label="服务端口" type="number" min="1" max="65535" value={config.port} onChange={value => updateConfig("port", value)} required />
          <ConfigField label="用户名" value={config.username} onChange={value => updateConfig("username", value)} required />
          <ConfigField label="密码" type="password" value={config.password} onChange={value => updateConfig("password", value)} required />
          <ConfigField label="通道/配置名称" value={config.channelName} onChange={value => updateConfig("channelName", value)} placeholder="可选，如 Profile_01" />
        </div>
      );
    }
    if (form.accessProtocol === "gb28181") {
      return (
        <div className="video-terminal-form-grid">
          <ConfigField label="设备编号" value={config.deviceId} onChange={value => updateConfig("deviceId", value)} required />
          <ConfigField label="通道编号" value={config.channelId} onChange={value => updateConfig("channelId", value)} required />
          <ConfigField label="SIP 服务地址" value={config.sipServer} onChange={value => updateConfig("sipServer", value)} required />
          <ConfigField label="SIP 端口" type="number" min="1" max="65535" value={config.sipPort} onChange={value => updateConfig("sipPort", value)} required />
          <ConfigField label="设备密码" type="password" value={config.password} onChange={value => updateConfig("password", value)} required />
          <ConfigSelect label="传输方式" value={config.transport} onChange={value => updateConfig("transport", value)} options={[{ value: "UDP", label: "UDP" }, { value: "TCP", label: "TCP" }]} />
        </div>
      );
    }
    if (form.accessProtocol === "hikvision_sdk" || form.accessProtocol === "dahua_sdk") {
      const isHikvision = form.accessProtocol === "hikvision_sdk";
      return (
        <div className="video-terminal-form-grid">
          <ConfigField label="设备地址" value={config.endpoint} onChange={value => updateConfig("endpoint", value)} placeholder={getProtocolPlaceholder(form.accessProtocol)} required />
          <ConfigField label="SDK 端口" type="number" min="1" max="65535" value={config.sdkPort} onChange={value => updateConfig("sdkPort", value)} required />
          <ConfigField label="用户名" value={config.username} onChange={value => updateConfig("username", value)} required />
          <ConfigField label="密码" type="password" value={config.password} onChange={value => updateConfig("password", value)} required />
          <ConfigField label="通道号" value={config.channelNo} onChange={value => updateConfig("channelNo", value)} placeholder={isHikvision ? "如 1" : "如 0"} required />
          <ConfigSelect label="码流类型" value={config.streamMode} onChange={value => updateConfig("streamMode", value)} options={[{ value: "主码流", label: "主码流" }, { value: "子码流", label: "子码流" }]} />
        </div>
      );
    }
    return (
      <div className="video-terminal-form-grid">
        <ConfigField label="设备序列号" value={config.deviceSerial} onChange={value => updateConfig("deviceSerial", value)} required />
        <ConfigField label="SDK 服务地址" value={config.sdkServer} onChange={value => updateConfig("sdkServer", value)} placeholder={getProtocolPlaceholder(form.accessProtocol)} required />
        <ConfigField label="通道/载荷编号" value={config.channelNo} onChange={value => updateConfig("channelNo", value)} required />
        <ConfigField label="访问令牌" type="password" value={config.token} onChange={value => updateConfig("token", value)} required />
      </div>
    );
  };

  const renderDetailRow = (label, value, className = "") => (
    <div className={`video-terminal-detail-row ${className}`} key={label}>
      <span>{label}</span>
      <strong>{value || "未配置"}</strong>
    </div>
  );

  const selectedDevice = selectedCamera ? getCameraDevice(selectedCamera, iotDevices) : null;
  const selectedChannel = selectedCamera ? getCameraChannel(selectedCamera, iotDevices) : null;
  const selectedAlgorithmIds = selectedCamera ? getRunningAlgorithmIds(selectedCamera.id, algorithmBindings) : [];
  const selectedAlgorithms = selectedAlgorithmIds
    .map(id => algorithmCatalog.find(algorithm => algorithm.id === id))
    .filter(Boolean);

  return (
    <div className="video-terminal-manager">
      <div className="video-terminal-filter-card tech-card">
        <div className="video-terminal-filter-heading"><Filter size={15} /><span>筛选视频终端</span><small>{filteredCameras.length} / {cameraStreams.length} 个终端</small></div>
        <div className="video-terminal-filter-controls">
          <label className="video-terminal-search"><Search size={14} /><input value={keyword} onChange={event => setKeyword(event.target.value)} placeholder="搜索终端名称、地址、协议或通道" /></label>
          <label className="video-terminal-filter-select"><span>接入协议</span><select value={protocolFilter} onChange={event => setProtocolFilter(event.target.value)}><option value="all">全部协议</option>{VIDEO_ACCESS_PROTOCOLS.map(protocol => <option key={protocol.value} value={protocol.value}>{protocol.label}</option>)}</select></label>
          <label className="video-terminal-filter-select"><span>状态</span><select value={statusFilter} onChange={event => setStatusFilter(event.target.value)}><option value="all">全部状态</option><option value="online">在线</option><option value="offline">离线</option><option value="pending">待验证</option></select></label>
          {(keyword || protocolFilter !== "all" || statusFilter !== "all") && <button className="btn btn-secondary btn-sm" onClick={clearFilters}>清除筛选</button>}
        </div>
        <div className="video-terminal-header-actions">
          <button className="btn btn-primary btn-sm" onClick={openCreateModal}>
            <Plus size={14} /> 新增视频终端
          </button>
        </div>
      </div>

      <div className="tech-card video-terminal-list-card">
        <div className="card-header">
          <div className="card-title"><Video size={16} style={{ color: "var(--color-primary)" }} /><span>视频终端列表</span></div>
          <span className="video-terminal-list-note"><Info size={13} /> 算法个数按运行中的算法绑定方案去重统计</span>
        </div>
        {filteredCameras.length > 0 ? (
          <div className="video-terminal-table-wrap">
            <table className="tech-table video-terminal-table">
              <thead><tr><th>序号</th><th>视频终端名称</th><th>视频流协议</th><th>分辨率</th><th>算法个数</th><th>状态</th><th style={{ textAlign: "right" }}>操作</th></tr></thead>
              <tbody>
                {filteredCameras.map((camera, index) => {
                  const device = getCameraDevice(camera, iotDevices);
                  const normalizedStatus = normalizeVideoStatus(camera.status ?? device?.status);
                  const algorithmCount = getRunningAlgorithmIds(camera.id, algorithmBindings).length;
                  return (
                    <tr key={camera.id}>
                      <td className="video-terminal-index">{String(index + 1).padStart(2, "0")}</td>
                      <td><div className="video-terminal-name-cell"><strong>{camera.name}</strong><small>{camera.endpoint || device?.address || "地址待配置"}</small></div></td>
                      <td><span className="protocol-tag">{getStreamProtocolLabel(camera)}</span></td>
                      <td>{camera.resolution || "--"}</td>
                      <td><strong className="video-terminal-algorithm-count">{algorithmCount}</strong><span className="video-terminal-unit">个</span></td>
                      <td><span className={`video-terminal-status ${normalizedStatus}`}>{getVideoStatusLabel(normalizedStatus)}</span></td>
                      <td><div className="video-terminal-actions"><button className="btn btn-secondary btn-sm" onClick={() => openDetails(camera)}><Eye size={13} /> 详情</button><button className="icon-button danger" title="删除视频终端" onClick={() => handleDelete(camera)}><Trash2 size={15} /></button></div></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="video-terminal-empty"><Video size={26} /><strong>没有匹配的视频终端</strong><span>请调整筛选条件，或新增一个视频终端。</span>{(keyword || protocolFilter !== "all" || statusFilter !== "all") && <button className="btn btn-secondary btn-sm" onClick={clearFilters}>清除筛选</button>}</div>
        )}
      </div>

      {showCreateModal && (
        <div className="video-terminal-modal-overlay" role="presentation">
          <div className="tech-card video-terminal-modal" role="dialog" aria-modal="true" aria-label="新增视频终端">
            <div className="video-terminal-modal-header"><div><h3>新增视频终端</h3><p>先选择接入方式，再填写该协议的最小必填字段。</p></div><button className="icon-button" onClick={() => setShowCreateModal(false)} title="关闭"><X size={17} /></button></div>
            {formError && <div className="video-terminal-form-error"><AlertTriangle size={14} />{formError}</div>}
            <form onSubmit={handleCreateSubmit} className="video-terminal-form" noValidate>
              <div className="video-terminal-form-grid common">
                <ConfigField label="视频终端名称" value={form.name} onChange={value => { setForm(previous => ({ ...previous, name: value })); setFormError(""); }} placeholder="例如：3号仓库作业区" required />
                <label className="video-terminal-form-field"><span className="form-label">接入方式<em>*</em></span><select className="form-select" value={form.accessProtocol} onChange={event => changeAccessProtocol(event.target.value)}>{VIDEO_ACCESS_PROTOCOLS.map(protocol => <option key={protocol.value} value={protocol.value}>{protocol.label}</option>)}</select></label>
                <ConfigField label="备注说明" value={form.remark} onChange={value => setForm(previous => ({ ...previous, remark: value }))} placeholder="可选" />
              </div>
              <div className="video-terminal-protocol-panel"><div className="video-terminal-protocol-title"><span>{getAccessProtocolLabel(form.accessProtocol)} 接入配置</span><small>视频流协议：{getProtocolStream(form.accessProtocol)}</small></div>{renderProtocolFields()}</div>
              <div className="video-terminal-modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>取消</button><button type="submit" className="btn btn-primary"><Plus size={14} /> 保存视频终端</button></div>
            </form>
          </div>
        </div>
      )}

      {showDetailModal && selectedCamera && (
        <div className="video-terminal-modal-overlay" role="presentation">
          <div className="tech-card video-terminal-modal video-terminal-detail-modal" role="dialog" aria-modal="true" aria-label="视频终端详情">
            <div className="video-terminal-modal-header"><div><h3>{selectedCamera.name}</h3><p>视频终端详情 / 只读信息</p></div><button className="icon-button" onClick={() => setShowDetailModal(false)} title="关闭"><X size={17} /></button></div>
            <div className="video-terminal-detail-body">
              <section className="video-terminal-detail-section"><div className="video-terminal-detail-section-title"><Info size={14} /> 基础信息</div><div className="video-terminal-detail-grid">{renderDetailRow("视频终端名称", selectedCamera.name)}{renderDetailRow("当前状态", getVideoStatusLabel(selectedCamera.status ?? selectedDevice?.status))}{renderDetailRow("接入方式", getAccessProtocolLabel(selectedCamera.accessProtocol || selectedCamera.protocol))}{renderDetailRow("视频流协议", getStreamProtocolLabel(selectedCamera))}{renderDetailRow("分辨率", selectedCamera.resolution)}{renderDetailRow("FPS", selectedCamera.fps ? `${selectedCamera.fps} FPS` : "--")}</div><div className="video-terminal-prototype-note"><CheckCircle2 size={13} /> 当前为前端原型状态，不代表真实设备已连通。</div></section>
              <section className="video-terminal-detail-section"><div className="video-terminal-detail-section-title"><Radio size={14} /> 接入配置</div><div className="video-terminal-detail-grid">{renderDetailRow("地址 / 服务", getCameraEndpoint(selectedCamera, selectedDevice, selectedChannel))}{renderDetailRow("服务端口", getCameraPort(selectedCamera, selectedDevice, selectedChannel))}{renderDetailRow("用户名", selectedCamera.accessConfig?.username || "未配置")}{renderDetailRow("密码", maskSecret(selectedCamera.accessConfig?.password || selectedCamera.accessConfig?.token))}{renderDetailRow("流地址 / SDK 地址", selectedCamera.rtspUrl)}{renderDetailRow("备注", selectedCamera.remark || selectedCamera.accessConfig?.remark || "无")}</div></section>
              <section className="video-terminal-detail-section"><div className="video-terminal-detail-section-title"><Video size={14} /> 视频通道</div><div className="video-terminal-detail-grid">{renderDetailRow("通道名称", getCameraChannelName(selectedCamera, selectedDevice, selectedChannel))}{renderDetailRow("通道编号", selectedCamera.accessConfig?.channelId || selectedCamera.accessConfig?.channelNo || selectedChannel?.identifier)}{renderDetailRow("通道状态", selectedDevice?.protocol_config?.status === "ON" ? "已登记" : "待验证")}{renderDetailRow("码流类型", selectedCamera.accessConfig?.streamMode || "主码流")}</div></section>
              <section className="video-terminal-detail-section"><div className="video-terminal-detail-section-title"><CheckCircle2 size={14} /> 已加载算法 <span className="video-terminal-detail-count">{selectedAlgorithms.length} 个</span></div>{selectedAlgorithms.length > 0 ? <div className="video-terminal-algorithm-list">{selectedAlgorithms.map(algorithm => <div className="video-terminal-algorithm-item" key={algorithm.id}><div><strong>{algorithm.name}</strong><small>{algorithm.type} · {algorithm.model}</small></div><span className={`video-terminal-risk ${algorithm.riskLevel}`}>{algorithm.riskLevel === "fatal" ? "高危" : algorithm.riskLevel === "critical" ? "重要" : "一般"}</span></div>)}</div> : <div className="video-terminal-no-algorithm">暂无运行中的算法绑定<br /><small>请前往算法管理配置绑定方案</small></div>}</section>
            </div>
            <div className="video-terminal-modal-footer"><button className="btn btn-secondary" onClick={() => setShowDetailModal(false)}>关闭</button></div>
          </div>
        </div>
      )}
    </div>
  );
}
