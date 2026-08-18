import React, { useState, useEffect } from "react";
import { 
  Network, 
  Wifi, 
  Globe, 
  Terminal, 
  Play, 
  Server, 
  Key, 
  Boxes,
  ArrowLeft,
  RotateCw
} from "lucide-react";
import { 
  networkAdapters, 
  simulatePingCommand, 
  initialDhcpClients, 
  initialOpenVpnConfig
} from "../mock/mockData";

export default function NetworkConfig({ subRoute }) {
  // Master adapter states
  const [adapters, setAdapters] = useState([
    {
      id: "eth0",
      interface: "eth0",
      name: "以太网卡 (eth0)",
      type: "wired",
      connected: true,
      mac: "E4:5F:01:DF:7B:3A",
      ip: "192.168.1.120",
      netmask: "255.255.255.0",
      gateway: "192.168.1.1",
      net_type: 1, // 0 = dhcp, 1 = 静态
      is_default: 1,
      is_nat: 1,
      dns1: "114.114.114.114",
      dns2: "8.8.8.8",
      isWireless: false
    },
    {
      id: "wlan0",
      interface: "wlan0",
      name: "无线AP适配器 (wlan0)",
      type: "wireless",
      connected: true,
      mac: "E4:5F:01:DF:7B:3B",
      ip: "192.168.10.1",
      netmask: "255.255.255.0",
      gateway: "0.0.0.0",
      net_type: 1,
      is_default: 0,
      is_nat: 0,
      dns1: "223.5.5.5",
      dns2: "114.114.114.114",
      isWireless: true,
      is_ap: 1, // 1 = AP mode, 2 = client mode
      ap_band: 1, // 1 = 2.4G, 2 = 5G
      enc_method: 1, // 1 = WPA/WPA2-PSK, 2 = WPA2-EAP, 3 = WPA3-SAE
      ssid: "Smart_Edge_AP",
      sskey: "edgeai123456"
    },
    {
      id: "ppp0",
      interface: "ppp0",
      name: "4G/5G 适配器 (ppp0)",
      type: "cellular",
      connected: false,
      mac: "E4:5F:01:DF:7B:3C",
      ip: "0.0.0.0",
      netmask: "0.0.0.0",
      gateway: "0.0.0.0",
      net_type: 0,
      is_default: 0,
      is_nat: 0,
      dns1: "",
      dns2: "",
      isWireless: false
    }
  ]);

  const [configPage, setConfigPage] = useState(false); // List / configure adapter detail
  const [interfaceInfo, setInterfaceInfo] = useState(null);
  const [ruleForm, setRuleForm] = useState({});
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  // Diagnostics Terminal
  const [pingTarget, setPingTarget] = useState("114.114.114.114");
  const [terminalLines, setTerminalLines] = useState([
    { type: "info", text: "边缘智算平台 Network Kernel Terminal v1.4 - 物理链路诊断已就绪。" },
    { type: "info", text: "请选择物理网口并输入目标主机，点击“发送Ping”进行连通性测算。" }
  ]);
  const [isDiagnosing, setIsDiagnosing] = useState(false);

  // DHCP config state
  const [dhcpInterface, setDhcpInterface] = useState("eth0");
  const [dhcpStart, setDhcpStart] = useState("192.168.1.100");
  const [dhcpEnd, setDhcpEnd] = useState("192.168.1.250");
  const [dhcpLease, setDhcpLease] = useState("24");
  const [dhcpClients, setDhcpClients] = useState(initialDhcpClients);

  // OpenVPN Config State (Tabbed)
  const [vpnActiveTab, setVpnActiveTab] = useState("1"); // "1" = 参数配置, "2" = 证书管理, "3" = 连接状态
  const [vpnForm, setVpnForm] = useState({
    id: "vpn-cfg-01",
    status: 2, // 1 = 启用, 2 = 禁用
    is_connected: 2, // 1 = 已连接, 2 = 断开
    local_ipv4: "10.8.0.6",
    local_mask: "255.255.255.0",
    config_info: {
      dev_type: "tun",
      proto: "udp",
      port: 1194,
      address: "vpn.platform-service.com",
      user: "edge_node_01",
      pwd: "password123",
      mtu: 1500,
      cipher: "AES-256-GCM",
      comp_lzo: true,
      ca: "-----BEGIN CERTIFICATE-----\nMIIB9TCCAVsCAQAwDQYJKoZIhvcNAQEEBQAwRDELMAkGA1UEBhMCQ04xDzANBgNV\nBAgTBkh1YmVpMQ4wDAYDVQQHEwVXdWhhbjEVMBMGA1UEChMMUExBVEZPUk0gT1BW\n-----END CERTIFICATE-----",
      cert: "-----BEGIN CERTIFICATE-----\nMIIDQjCCAiqgAwIBAgIBAzANBgkqhkiG9w0BAQsFADBLMQswCQYDVQQGEwJDTjEP\nMA0GA1UECBMGSHViZWkxDjAMBgNVBAcTBVd1aGFuMRUwEwYDVQQKEwxQTEFURk9STQ==\n-----END CERTIFICATE-----",
      key: "-----BEGIN PRIVATE KEY-----\nMIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgwggSkAgEAAoIBAQDAyJ2v+GspuY1w\n9vJ6y6l08G1F6N1b1xG3uW1V6n9j1t2rQ1X8F5mDk1Z8v+9D2l6m7A==\n-----END PRIVATE KEY-----"
    }
  });

  const [vpnTerminalLines, setVpnTerminalLines] = useState([
    "OpenVPN 2.5.1 aarch64-debian-linux [SSL (OpenSSL)] [LZO] [EPOLL] [MH/PKTINFO] [AEAD]",
    "library versions: OpenSSL 1.1.1n  15 Mar 2022, LZO 2.10",
    "OpenVPN Core link daemon initialized on RK3588."
  ]);

  // OpenVPN cipher algorithms list matching chunk 245
  const openvpnAlgorithms = [
    "BF-CBC", "BF-CFB", "BF-OFB", "DES-CFB", "DES-CBC", "RC2-CBC", "RC2-CFB", "RC2-OFB",
    "DES-EDE-CBC", "DES-EDE3-CBC", "DES-OFB", "DES-EDE-CFB", "DES-EDE3-CFB", "DES-EDE-OFB",
    "DES-EDE3-OFB", "DESX-CBC", "RC2-40-CBC", "CAST5-CBC", "CAST5-CFB", "CAST5-OFB", "RC2-64-CBC",
    "AES-128-CBC", "AES-128-OFB", "AES-128-CFB", "AES-192-CBC", "AES-192-OFB", "AES-192-CFB",
    "AES-256-CBC", "AES-256-OFB", "AES-256-CFB", "AES-128-CFB1", "AES-192-CFB1", "AES-256-CFB1",
    "AES-128-CFB8", "AES-192-CFB8", "AES-256-CFB8", "AES-256-GCM", "DES-CFB1", "DES-CFB8",
    "DES-EDE3-CFB1", "DES-EDE3-CFB8", "SEED-CBC", "SEED-OFB", "SEED-CFB", "none"
  ];

  const goPage = (adapter) => {
    setInterfaceInfo(adapter);
    setRuleForm({ ...adapter });
    setConfigPage(true);
  };

  const goBack = () => {
    setConfigPage(false);
    setInterfaceInfo(null);
  };

  // IP/Mask validators helper
  const isIPValid = (ip) => {
    const r = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
    return r.test(ip);
  };

  const isNetmaskValid = (mask) => {
    const r = /^(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]\d|\d)(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]\d|\d)){3}$/;
    return r.test(mask);
  };

  // Submit physical adapter configuration form
  const handleAdapterSave = (e) => {
    e.preventDefault();

    if (ruleForm.net_type === 1) { // Static check
      if (!isIPValid(ruleForm.ip)) {
        alert("请输入有效的 IPv4 地址格式！");
        return;
      }
      if (!isNetmaskValid(ruleForm.netmask)) {
        alert("请输入有效的子网掩码格式！");
        return;
      }
      if (ruleForm.gateway && !isIPValid(ruleForm.gateway)) {
        alert("请输入有效的默认网关格式！");
        return;
      }
    }

    setLoading(true);
    setTimeout(() => {
      setAdapters(prev => prev.map(a => {
        if (a.id === ruleForm.id) {
          return { ...a, ...ruleForm };
        }
        return a;
      }));
      setLoading(false);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2000);
    }, 800);
  };

  // Ping Diagnostic Terminal
  const runDiagnostics = () => {
    if (!pingTarget.trim() || isDiagnosing) return;
    setIsDiagnosing(true);
    
    const activePort = interfaceInfo ? interfaceInfo.interface : "eth0";
    setTerminalLines([{ type: "command", text: `ping ${pingTarget.trim()} -I ${activePort}` }]);

    const lines = simulatePingCommand(pingTarget.trim(), activePort);
    let index = 1;

    const interval = setInterval(() => {
      if (index < lines.length) {
        setTerminalLines(prev => [...prev, lines[index]]);
        index++;
      } else {
        clearInterval(interval);
        setIsDiagnosing(false);
      }
    }, 450);
  };

  // Save DHCP Configuration
  const handleDhcpSave = (e) => {
    e.preventDefault();
    if (!isIPValid(dhcpStart) || !isIPValid(dhcpEnd)) {
      alert("请输入有效的分配段 IP 地址结构！");
      return;
    }
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2000);
    }, 600);
  };

  // Save OpenVPN Config Form (Parameter & Certificate Tabs)
  const handleVpnSave = (e) => {
    e.preventDefault();
    setLoading(true);
    
    // Simulating handshakes logs if enabled
    setTimeout(() => {
      setLoading(false);
      setSaveSuccess(true);
      
      if (vpnForm.status === 1) { // Enabled
        setVpnForm(prev => ({ ...prev, is_connected: 1 }));
        setVpnTerminalLines([
          "openvpn --config client.ovpn",
          "TCP/UDP: Preserving local port, binding to [AF_INET][null]:0",
          `UDP link remote: [AF_INET]${vpnForm.config_info.address}:${vpnForm.config_info.port}`,
          "TLS: Initial handshakes complete.",
          "VERIFY OK: depth=1, CN=ca-root",
          "TUN/TAP device tun0 opened.",
          `/sbin/ip addr add ${vpnForm.local_ipv4}/24 dev tun0`,
          "Initialization Sequence Completed. Tunnel is up."
        ]);
      } else { // Disabled
        setVpnForm(prev => ({ ...prev, is_connected: 2 }));
        setVpnTerminalLines([
          "SIGTERM[hard,] received, process exiting...",
          "/sbin/ip addr del 10.8.0.6/24 dev tun0",
          "TUN/TAP device tun0 closed.",
          "OpenVPN Core link daemon shutdown."
        ]);
      }

      setTimeout(() => setSaveSuccess(false), 2000);
    }, 800);
  };

  // Refresh Connection status
  const refreshVpnStatus = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
    }, 500);
  };

  // ----------------------------------------------------
  // SUBROUTE: network_dhcpList (DHCP配置)
  // ----------------------------------------------------
  if (subRoute === "network_dhcpList") {
    return (
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px", alignItems: "start" }}>
        
        {/* DHCP server configuration */}
        <div className="tech-card">
          <div className="card-header" style={{ borderBottom: "1px solid var(--border-light)", paddingBottom: "12px", marginBottom: "16px" }}>
            <div className="card-title" style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <Server size={16} style={{ color: "var(--color-primary)" }} />
              <span style={{ fontWeight: "bold" }}>网口网关 DHCP 地址池配置</span>
            </div>
          </div>

          <form onSubmit={handleDhcpSave} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div className="form-group">
              <span className="form-label">绑定物理网口设备</span>
              <select 
                className="form-select"
                value={dhcpInterface}
                onChange={e => setDhcpInterface(e.target.value)}
              >
                {adapters.map(a => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
              <div className="form-group">
                <span className="form-label">起始 IP 分配地址</span>
                <input 
                  type="text" 
                  className="form-input" 
                  value={dhcpStart} 
                  onChange={e => setDhcpStart(e.target.value)}
                  required 
                />
              </div>
              <div className="form-group">
                <span className="form-label">结束 IP 分配地址</span>
                <input 
                  type="text" 
                  className="form-input" 
                  value={dhcpEnd} 
                  onChange={e => setDhcpEnd(e.target.value)}
                  required 
                />
              </div>
            </div>

            <div className="form-group">
              <span className="form-label">分配 IP 租约有效期时长 (小时)</span>
              <input 
                type="number" 
                className="form-input" 
                min="1"
                max="72"
                value={dhcpLease} 
                onChange={e => setDhcpLease(e.target.value)}
                required 
              />
            </div>

            <div style={{ display: "flex", gap: "12px", alignItems: "center", marginTop: "12px" }}>
              <button type="submit" disabled={loading} className="btn btn-primary" style={{ padding: "8px 20px" }}>
                <span>保存 DHCP 地址池</span>
              </button>
              {saveSuccess && <span style={{ color: "var(--color-success)", fontSize: "12px", fontWeight: "bold" }}>设置保存成功！</span>}
            </div>
          </form>
        </div>

        {/* DHCP active clients list */}
        <div className="tech-card">
          <div className="card-header" style={{ borderBottom: "1px solid var(--border-light)", paddingBottom: "12px", marginBottom: "16px" }}>
            <div className="card-title" style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <Boxes size={16} style={{ color: "var(--color-purple)" }} />
              <span style={{ fontWeight: "bold" }}>局域网在线租约分配列表</span>
            </div>
          </div>

          <div className="table-container" style={{ border: "1px solid var(--border-light)", borderRadius: "8px", overflow: "hidden" }}>
            <table className="tech-table" style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px", textAlign: "left" }}>
              <thead>
                <tr style={{ backgroundColor: "var(--bg-input)", borderBottom: "1px solid var(--border-light)" }}>
                  <th style={{ padding: "10px 14px" }}>分配 IP 地址</th>
                  <th style={{ padding: "10px 14px" }}>设备主机名称</th>
                  <th style={{ padding: "10px 14px" }}>物理 MAC 硬件地址</th>
                  <th style={{ padding: "10px 14px", textAlign: "right" }}>剩余租期时间</th>
                </tr>
              </thead>
              <tbody>
                {dhcpClients.map((c, i) => (
                  <tr key={i} style={{ borderBottom: "1px solid var(--border-light)", backgroundColor: i % 2 === 1 ? "var(--bg-input)" : "transparent" }}>
                    <td style={{ padding: "10px 14px", fontFamily: "monospace", fontWeight: "bold", color: "var(--text-primary)" }}>{c.ip}</td>
                    <td style={{ padding: "10px 14px" }}>{c.name}</td>
                    <td style={{ padding: "10px 14px", fontFamily: "monospace", fontSize: "11px", color: "var(--text-muted)" }}>{c.mac}</td>
                    <td style={{ padding: "10px 14px", textAlign: "right", color: "var(--color-primary)", fontWeight: "600" }}>{c.leaseTime}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    );
  }

  // ----------------------------------------------------
  // SUBROUTE: network_OpenVPN (OpenVPN安全通道)
  // ----------------------------------------------------
  if (subRoute === "network_OpenVPN") {
    const isConnected = vpnForm.is_connected === 1;

    return (
      <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "24px", alignItems: "start" }}>
        
        {/* OpenVPN configuration forms */}
        <div className="tech-card">
          <div className="card-header" style={{ borderBottom: "1px solid var(--border-light)", paddingBottom: "12px", marginBottom: "16px" }}>
            <div className="card-title" style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <Key size={16} style={{ color: "var(--color-primary)" }} />
              <span style={{ fontWeight: "bold" }}>OpenVPN 安全网络通道配置</span>
            </div>
          </div>

          {/* Tab buttons matching original chunk 245 */}
          <div className="tech-tabs" style={{ display: "flex", gap: "8px", borderBottom: "1px solid var(--border-light)", paddingBottom: "6px", marginBottom: "16px" }}>
            {[
              { id: "1", label: "参数配置" },
              { id: "2", label: "证书管理" },
              { id: "3", label: "连接状态" }
            ].map(tab => (
              <button
                key={tab.id}
                className={`tech-tab-btn ${vpnActiveTab === tab.id ? "active" : ""}`}
                onClick={() => setVpnActiveTab(tab.id)}
                style={{
                  padding: "6px 16px",
                  fontSize: "12px",
                  border: "none",
                  background: vpnActiveTab === tab.id ? "rgba(2, 132, 199, 0.08)" : "transparent",
                  color: vpnActiveTab === tab.id ? "var(--color-primary)" : "var(--text-secondary)",
                  fontWeight: vpnActiveTab === tab.id ? "bold" : "normal",
                  borderRadius: "6px",
                  cursor: "pointer"
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleVpnSave} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            
            {/* TAB 1: Parameters */}
            {vpnActiveTab === "1" && (
              <>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                  <div className="form-group">
                    <span className="form-label">启用 VPN 守护进程</span>
                    <select 
                      className="form-select"
                      value={vpnForm.status}
                      onChange={e => setVpnForm(prev => ({ ...prev, status: Number(e.target.value) }))}
                    >
                      <option value={1}>是 (Enable)</option>
                      <option value={2}>否 (Disable)</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <span className="form-label">最大传输单元 (MTU)</span>
                    <input 
                      type="number" 
                      className="form-input" 
                      value={vpnForm.config_info.mtu}
                      onChange={e => setVpnForm(prev => ({ ...prev, config_info: { ...prev.config_info, mtu: Number(e.target.value) } }))}
                    />
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "12px" }}>
                  <div className="form-group">
                    <span className="form-label">物理通道协议</span>
                    <select 
                      className="form-select"
                      value={vpnForm.config_info.proto}
                      onChange={e => setVpnForm(prev => ({ ...prev, config_info: { ...prev.config_info, proto: e.target.value } }))}
                    >
                      <option value="udp">UDP 报文通信</option>
                      <option value="tcp">TCP 流式链接</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <span className="form-label">虚拟设备层级</span>
                    <select 
                      className="form-select"
                      value={vpnForm.config_info.dev_type}
                      onChange={e => setVpnForm(prev => ({ ...prev, config_info: { ...prev.config_info, dev_type: e.target.value } }))}
                    >
                      <option value="tun">TUN 三层隧道网卡</option>
                      <option value="tap">TAP 二层桥接网卡</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <span className="form-label">加密算法套件</span>
                    <select 
                      className="form-select"
                      value={vpnForm.config_info.cipher}
                      onChange={e => setVpnForm(prev => ({ ...prev, config_info: { ...prev.config_info, cipher: e.target.value } }))}
                    >
                      {openvpnAlgorithms.map(algo => (
                        <option key={algo} value={algo}>{algo}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "2.5fr 1fr", gap: "12px" }}>
                  <div className="form-group">
                    <span className="form-label">远程 VPN 服务器地址</span>
                    <input 
                      type="text" 
                      className="form-input" 
                      value={vpnForm.config_info.address}
                      onChange={e => setVpnForm(prev => ({ ...prev, config_info: { ...prev.config_info, address: e.target.value } }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <span className="form-label">服务端口</span>
                    <input 
                      type="number" 
                      className="form-input" 
                      value={vpnForm.config_info.port}
                      onChange={e => setVpnForm(prev => ({ ...prev, config_info: { ...prev.config_info, port: Number(e.target.value) } }))}
                      required
                    />
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                  <div className="form-group">
                    <span className="form-label">VPN 安全账户名</span>
                    <input 
                      type="text" 
                      className="form-input" 
                      value={vpnForm.config_info.user}
                      onChange={e => setVpnForm(prev => ({ ...prev, config_info: { ...prev.config_info, user: e.target.value } }))}
                    />
                  </div>
                  <div className="form-group">
                    <span className="form-label">安全密码密钥</span>
                    <input 
                      type="password" 
                      className="form-input" 
                      value={vpnForm.config_info.pwd}
                      onChange={e => setVpnForm(prev => ({ ...prev, config_info: { ...prev.config_info, pwd: e.target.value } }))}
                    />
                  </div>
                </div>

                <div className="form-group" style={{ display: "flex", gap: "20px", height: "30px", alignItems: "center" }}>
                  <label className="switch-label">
                    <input 
                      type="checkbox" 
                      checked={vpnForm.config_info.comp_lzo}
                      onChange={e => setVpnForm(prev => ({ ...prev, config_info: { ...prev.config_info, comp_lzo: e.target.checked } }))}
                    />
                    <span className="switch-control"></span>
                    <span style={{ fontSize: "12px" }}>开启 LZO 高压缩网络层帧复用</span>
                  </label>
                </div>

                <div className="form-group">
                  <span className="form-label">CA 根证书 (PEM Base64)</span>
                  <textarea 
                    className="form-input" 
                    rows="3"
                    value={vpnForm.config_info.ca}
                    onChange={e => setVpnForm(prev => ({ ...prev, config_info: { ...prev.config_info, ca: e.target.value } }))}
                    style={{ fontFamily: "monospace", fontSize: "11px" }}
                  />
                </div>
              </>
            )}

            {/* TAB 2: Certificates */}
            {vpnActiveTab === "2" && (
              <>
                <div className="form-group">
                  <span className="form-label">客户端证书 (Cert PEM Block)</span>
                  <textarea 
                    className="form-input" 
                    rows="5"
                    value={vpnForm.config_info.cert}
                    onChange={e => setVpnForm(prev => ({ ...prev, config_info: { ...prev.config_info, cert: e.target.value } }))}
                    style={{ fontFamily: "monospace", fontSize: "11px" }}
                  />
                </div>

                <div className="form-group">
                  <span className="form-label">客户端私钥密匙 (Private Key PEM Block)</span>
                  <textarea 
                    className="form-input" 
                    rows="5"
                    value={vpnForm.config_info.key}
                    onChange={e => setVpnForm(prev => ({ ...prev, config_info: { ...prev.config_info, key: e.target.value } }))}
                    style={{ fontFamily: "monospace", fontSize: "11px" }}
                  />
                </div>
              </>
            )}

            {/* TAB 3: Connection Status */}
            {vpnActiveTab === "3" && (
              <div style={{ display: "flex", flexDirection: "column", gap: "12px", padding: "16px", backgroundColor: "var(--bg-input)", border: "1px solid var(--border-light)", borderRadius: "8px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px dashed var(--border-light)", paddingBottom: "8px" }}>
                  <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>虚拟网卡接口</span>
                  <span style={{ fontSize: "12px", fontWeight: "bold", fontFamily: "monospace" }}>tun0</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px dashed var(--border-light)", paddingBottom: "8px" }}>
                  <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>隧道链路状态</span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "12px", fontWeight: "bold", color: isConnected ? "var(--color-success)" : "var(--text-muted)" }}>
                    <span className={`indicator-dot ${isConnected ? "online" : "offline"}`} />
                    <span>{isConnected ? "已接通 (CONNECTED)" : "断开 (DISCONNECTED)"}</span>
                  </span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px dashed var(--border-light)", paddingBottom: "8px" }}>
                  <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>本地分配 IPv4</span>
                  <span style={{ fontSize: "12px", fontWeight: "bold", fontFamily: "monospace" }}>
                    {isConnected ? vpnForm.local_ipv4 : "--"}
                  </span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>安全子网掩码</span>
                  <span style={{ fontSize: "12px", fontWeight: "bold", fontFamily: "monospace" }}>
                    {isConnected ? vpnForm.local_mask : "--"}
                  </span>
                </div>
              </div>
            )}

            {/* Button handlers */}
            <div style={{ display: "flex", gap: "10px", marginTop: "12px", borderTop: "1px solid var(--border-light)", paddingTop: "12px" }}>
              {vpnActiveTab !== "3" ? (
                <button type="submit" disabled={loading} className="btn btn-primary" style={{ padding: "8px 24px" }}>
                  <span>保存并应用参数</span>
                </button>
              ) : (
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={refreshVpnStatus} 
                  disabled={loading}
                  style={{ display: "flex", alignItems: "center", gap: "6px", padding: "8px 20px" }}
                >
                  <RotateCw size={12} className={loading ? "animate-spin" : ""} />
                  <span>刷新隧道遥测</span>
                </button>
              )}
            </div>
          </form>
        </div>

        {/* VPN connection logs */}
        <div className="tech-card" style={{ display: "flex", flexDirection: "column", height: "100%" }}>
          <div className="card-header" style={{ borderBottom: "1px solid var(--border-light)", paddingBottom: "12px", marginBottom: "16px" }}>
            <div className="card-title" style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <Terminal size={16} />
              <span>OpenVPN 内核进程诊断终端</span>
            </div>
          </div>

          <div className="tech-terminal" style={{ flex: 1, minHeight: "300px", padding: "12px", fontFamily: "monospace", fontSize: "11px", backgroundColor: "#020617", color: "#10b981", borderRadius: "8px", overflowY: "auto" }}>
            {vpnTerminalLines.map((line, idx) => (
              <div key={idx} style={{ padding: "3px 0", borderBottom: "1px solid rgba(255,255,255,0.02)", wordBreak: "break-all" }}>
                <span style={{ color: "#38bdf8", marginRight: "6px" }}>[SYS-KERN]</span>
                <span>{line}</span>
              </div>
            ))}
          </div>
        </div>

      </div>
    );
  }

  // ----------------------------------------------------
  // DEFAULT ROUTE: network_config (网络配置 - Interfaces List)
  // ----------------------------------------------------
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      
      {/* Style injection for seamless high light tech grids */}
      <style dangerouslySetInnerHTML={{__html: `
        .net-adapter-grid-card {
          border: 1px solid var(--border-light);
          background-color: var(--bg-input, #f8fafc);
          transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .net-adapter-grid-card:hover {
          border-color: var(--color-primary);
          background-color: aliceblue;
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(2, 132, 199, 0.1);
        }
        .ping-logs-terminal {
          font-family: monospace;
          font-size: 11px;
          background-color: #020617;
          color: #10b981;
        }
      `}} />

      {/* Main Adapter Grid (when configPage === false) */}
      {!configPage ? (
        <div className="tech-card">
          <div className="card-header" style={{ borderBottom: "1px solid var(--border-light)", paddingBottom: "12px", marginBottom: "16px" }}>
            <div className="card-title" style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <Network size={16} style={{ color: "var(--color-primary)" }} />
              <span style={{ fontWeight: "bold" }}>网口物理层适配器挂载列表 ({adapters.length} 个)</span>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "20px" }}>
            {adapters.map(ad => {
              const isCellular = ad.type === "cellular";
              const isWireless = ad.type === "wireless";

              return (
                <div 
                  key={ad.id}
                  onClick={() => goPage(ad)}
                  className="tech-card net-adapter-grid-card"
                  style={{
                    padding: "20px",
                    cursor: "pointer",
                    borderRadius: "10px",
                    display: "flex",
                    gap: "16px"
                  }}
                >
                  {/* Left big icon */}
                  <div style={{
                    width: "48px",
                    height: "48px",
                    borderRadius: "8px",
                    backgroundColor: "rgba(2, 132, 199, 0.08)",
                    color: "var(--color-primary)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center"
                  }}>
                    {isWireless ? <Wifi size={24} /> : isCellular ? <Globe size={24} /> : <Network size={24} />}
                  </div>

                  {/* Right description */}
                  <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "4px" }}>
                    <h3 style={{ fontSize: "14px", fontWeight: "bold", color: "var(--text-primary)" }}>
                      {ad.name}
                    </h3>
                    <div style={{ fontSize: "11px", color: "var(--text-muted)", display: "flex", flexDirection: "column", gap: "2px", marginTop: "4px" }}>
                      <div>IP地址：{ad.connected ? ad.ip : "--"}</div>
                      <div>子网掩码：{ad.connected ? ad.netmask : "--"}</div>
                      <div>网关地址：{ad.connected ? ad.gateway : "--"}</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        
        /* Single Adapter Detailed Config Panel (when configPage === true) */
        <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "24px", alignItems: "start" }}>
          
          {/* Adapter Config Form */}
          <div className="tech-card">
            
            {/* Form Title & Page Header */}
            <div style={{ display: "flex", alignItems: "center", gap: "10px", borderBottom: "1px solid var(--border-light)", paddingBottom: "12px", marginBottom: "16px" }}>
              <button 
                className="btn btn-secondary btn-sm" 
                onClick={goBack}
                style={{ display: "flex", alignItems: "center", gap: "4px", padding: "4px 8px" }}
              >
                <ArrowLeft size={12} />
                <span>返回</span>
              </button>
              <h2 style={{ fontSize: "14px", fontWeight: "bold" }}>接口配置 - {interfaceInfo.interface}</h2>
            </div>

            <form onSubmit={handleAdapterSave} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", backgroundColor: "var(--bg-input)", padding: "10px 14px", borderRadius: "8px", border: "1px solid var(--border-light)" }}>
                <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>通信状态</span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "12px", fontWeight: "bold", color: interfaceInfo.connected ? "var(--color-success)" : "var(--text-muted)" }}>
                  <span className={`indicator-dot ${interfaceInfo.connected ? "online" : "offline"}`} />
                  <span>{interfaceInfo.connected ? "已绑定插口 (ONLINE)" : "未挂载 (OFFLINE)"}</span>
                </span>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div className="form-group">
                  <span className="form-label">物理网口 MAC 地址</span>
                  <input type="text" className="form-input" value={ruleForm.mac || ""} disabled style={{ fontFamily: "monospace" }} />
                </div>

                <div className="form-group">
                  <span className="form-label">网络寻址类型 (Network Type)</span>
                  <select 
                    className="form-select"
                    value={ruleForm.net_type || 1}
                    onChange={e => setRuleForm({ ...ruleForm, net_type: Number(e.target.value) })}
                  >
                    <option value={0}>开启 DHCP 自动寻址</option>
                    <option value={1}>静态分配固定地址 (Static IP)</option>
                  </select>
                </div>
              </div>

              {/* IP / Mask / Gateway fields */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "12px" }}>
                <div className="form-group">
                  <span className="form-label">IPv4 地址</span>
                  <input 
                    type="text" 
                    className="form-input" 
                    value={ruleForm.ip || ""} 
                    disabled={ruleForm.net_type === 0}
                    onChange={e => setRuleForm({ ...ruleForm, ip: e.target.value })}
                    required
                    style={{ fontFamily: "monospace" }}
                  />
                </div>
                <div className="form-group">
                  <span className="form-label">子网掩码 (Netmask)</span>
                  <input 
                    type="text" 
                    className="form-input" 
                    value={ruleForm.netmask || ""} 
                    disabled={ruleForm.net_type === 0}
                    onChange={e => setRuleForm({ ...ruleForm, netmask: e.target.value })}
                    required
                    style={{ fontFamily: "monospace" }}
                  />
                </div>
                <div className="form-group">
                  <span className="form-label">默认网关 (Gateway)</span>
                  <input 
                    type="text" 
                    className="form-input" 
                    value={ruleForm.gateway || ""} 
                    disabled={ruleForm.net_type === 0}
                    onChange={e => setRuleForm({ ...ruleForm, gateway: e.target.value })}
                    style={{ fontFamily: "monospace" }}
                  />
                </div>
              </div>

              {/* Default router and NAT settings */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", padding: "10px 0" }}>
                <label className="switch-label" style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer" }}>
                  <input 
                    type="checkbox" 
                    checked={ruleForm.is_default === 1}
                    onChange={e => setRuleForm({ ...ruleForm, is_default: e.target.checked ? 1 : 0 })}
                  />
                  <span className="switch-control"></span>
                  <span style={{ fontSize: "12px" }}>设为默认路由网关</span>
                </label>

                <label className="switch-label" style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer" }}>
                  <input 
                    type="checkbox" 
                    checked={ruleForm.is_nat === 1}
                    onChange={e => setRuleForm({ ...ruleForm, is_nat: e.target.checked ? 1 : 0 })}
                  />
                  <span className="switch-control"></span>
                  <span style={{ fontSize: "12px" }}>开启 NAT 路由网络代理地址转换</span>
                </label>
              </div>

              {/* DNS settings */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div className="form-group">
                  <span className="form-label">首选 DNS 服务器 (1)</span>
                  <input 
                    type="text" 
                    className="form-input" 
                    value={ruleForm.dns1 || ""} 
                    onChange={e => setRuleForm({ ...ruleForm, dns1: e.target.value })}
                    style={{ fontFamily: "monospace" }}
                  />
                </div>
                <div className="form-group">
                  <span className="form-label">备用 DNS 服务器 (2)</span>
                  <input 
                    type="text" 
                    className="form-input" 
                    value={ruleForm.dns2 || ""} 
                    onChange={e => setRuleForm({ ...ruleForm, dns2: e.target.value })}
                    style={{ fontFamily: "monospace" }}
                  />
                </div>
              </div>

              {/* Wireless AP fields if active */}
              {interfaceInfo.isWireless && (
                <div style={{ padding: "14px", backgroundColor: "var(--bg-input)", border: "1px solid var(--border-light)", borderRadius: "8px", display: "flex", flexDirection: "column", gap: "12px" }}>
                  <span style={{ fontSize: "11px", fontWeight: "bold", borderBottom: "1px solid var(--border-light)", paddingBottom: "4px", color: "var(--text-secondary)" }}>
                    无线射频 Wi-Fi 芯片工作模式与加密设定
                  </span>
                  
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "12px" }}>
                    <div className="form-group">
                      <span className="form-label">AP 热点工作模式</span>
                      <select 
                        className="form-select"
                        value={ruleForm.is_ap || 2}
                        onChange={e => setRuleForm({ ...ruleForm, is_ap: Number(e.target.value) })}
                      >
                        <option value={1}>开启 AP 热点模式</option>
                        <option value={2}>客户端模式 (连接外置网)</option>
                      </select>
                    </div>

                    {ruleForm.is_ap === 1 && (
                      <>
                        <div className="form-group">
                          <span className="form-label">AP 无线射频频段</span>
                          <select 
                            className="form-select"
                            value={ruleForm.ap_band || 1}
                            onChange={e => setRuleForm({ ...ruleForm, ap_band: Number(e.target.value) })}
                          >
                            <option value={1}>2.4 GHz 频段 (穿透好)</option>
                            <option value={2}>5.0 GHz 频段 (高速低延)</option>
                          </select>
                        </div>

                        <div className="form-group">
                          <span className="form-label">无线身份加密算法</span>
                          <select 
                            className="form-select"
                            value={ruleForm.enc_method || 1}
                            onChange={e => setRuleForm({ ...ruleForm, enc_method: Number(e.target.value) })}
                          >
                            <option value={1}>WPA/WPA2-PSK (最兼容)</option>
                            <option value={2}>WPA2-EAP (企业级验证)</option>
                            <option value={3}>WPA3-SAE (安全防御)</option>
                          </select>
                        </div>
                      </>
                    )}
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "12px" }}>
                    <div className="form-group">
                      <span className="form-label">无线网络名 (SSID)</span>
                      <input 
                        type="text" 
                        className="form-input" 
                        value={ruleForm.ssid || ""} 
                        onChange={e => setRuleForm({ ...ruleForm, ssid: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <span className="form-label">无线网络访问密钥密码</span>
                      <input 
                        type="password" 
                        className="form-input" 
                        value={ruleForm.sskey || ""} 
                        onChange={e => setRuleForm({ ...ruleForm, sskey: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Submit Buttons */}
              <div style={{ display: "flex", gap: "12px", alignItems: "center", borderTop: "1px solid var(--border-light)", paddingTop: "12px", marginTop: "4px" }}>
                <button type="submit" disabled={loading} className="btn btn-primary" style={{ padding: "8px 24px" }}>
                  <span>保存物理配置</span>
                </button>
                {saveSuccess && <span style={{ color: "var(--color-success)", fontSize: "12px", fontWeight: "bold" }}>物理层网卡参数配置更新成功！</span>}
              </div>
            </form>
          </div>

          {/* Diagnostic Console */}
          <div className="tech-card" style={{ display: "flex", flexDirection: "column", height: "100%" }}>
            <div className="card-header" style={{ borderBottom: "1px solid var(--border-light)", paddingBottom: "12px", marginBottom: "16px" }}>
              <div className="card-title" style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Terminal size={16} />
                <span>物理通道 Ping 测试诊断终端</span>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "14px", flex: 1 }}>
              <p style={{ color: "var(--text-secondary)", fontSize: "12px" }}>
                利用本地适配器网卡发出 ICMP 诊断报文，诊断与局域网工业设备或中央主站的连通状况。
              </p>
              
              <div style={{ display: "flex", gap: "10px" }}>
                <input 
                  type="text" 
                  className="form-input" 
                  value={pingTarget} 
                  onChange={e => setPingTarget(e.target.value)} 
                  disabled={isDiagnosing} 
                  required
                />
                <button 
                  className="btn btn-secondary" 
                  onClick={runDiagnostics} 
                  disabled={isDiagnosing}
                  style={{ display: "flex", alignItems: "center", gap: "6px", minWidth: "90px" }}
                >
                  <Play size={12} />
                  <span>诊断</span>
                </button>
              </div>

              <div style={{ flex: 1, minHeight: "220px", display: "flex", flexDirection: "column" }}>
                <div className="tech-terminal ping-logs-terminal" style={{ flex: 1, padding: "12px", borderRadius: "8px", overflowY: "auto", minHeight: "200px" }}>
                  {terminalLines.map((line, idx) => (
                    <div key={idx} className={`terminal-line ${line.type}`} style={{ padding: "2px 0" }}>
                      {line.text}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

        </div>
      )}

    </div>
  );
}
