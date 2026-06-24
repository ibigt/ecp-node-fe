/**
 * 边缘智算平台 Edge AI Platform - Complete Mock Data Service
 * Provides dynamic fluctuations & complete dataset for all 27 sub-pages.
 */

// Initial Hardware Stats for RK3588 NPU Edge Node
export const initialNodeStats = {
  npuModel: "Rockchip RK3588 (6 TOPS NPU)",
  systemUptime: "12d 4h 32m",
  firmwareVersion: "v1.4.2-build0602",
  cpuUsage: 35, // %
  gpuUsage: 22, // %
  npuUsage: 45, // % (TOPS usage)
  npuTopsUsed: 2.7, // TOPS
  ramTotal: 16.0, // GB
  ramUsage: 6.8, // GB
  tempCpu: 52, // °C
  tempNPU: 55, // °C
  netInSpeed: 1.2, // MB/s
  netOutSpeed: 2.4, // MB/s
  diskTotal: 128, // GB
  diskUsed: 42.4, // GB
  cpuSerial: "RK88NPU-2026-F9812A",
  macAddress: "E4:5F:01:DF:7B:3A",
  localTime: "2026-06-02 21:04:16"
};

// Initial Network Configuration Adapter Data
export const networkAdapters = [
  {
    id: "eth0",
    name: "以太网适配器 (eth0)",
    type: "wired",
    connected: true,
    ip: "192.168.1.120",
    subnet: "255.255.255.0",
    gateway: "192.168.1.1",
    dns1: "114.114.114.114",
    dns2: "8.8.8.8",
    mac: "E4:5F:01:DF:7B:3A",
    dhcp: true,
  },
  {
    id: "wlan0",
    name: "无线网卡 (wlan0)",
    type: "wireless",
    connected: true,
    ssid: "Industrial_IoT_5G",
    signal: 82, // %
    ip: "10.0.8.45",
    subnet: "255.255.255.0",
    gateway: "10.0.8.1",
    dns1: "223.5.5.5",
    dns2: "114.114.114.114",
    mac: "E4:5F:01:DF:7B:3B",
    dhcp: true,
  },
  {
    id: "ppp0",
    name: "蜂窝数据 4G/5G (ppp0)",
    type: "cellular",
    connected: false,
    operator: "中国联通",
    signal: 0,
    ip: "0.0.0.0",
    subnet: "0.0.0.0",
    gateway: "0.0.0.0",
    mac: "E4:5F:01:DF:7B:3C",
    dhcp: true,
  }
];

// DHCP Leases configuration
export const initialDhcpClients = [
  { ip: "192.168.1.130", mac: "00:1A:2B:3C:4D:5E", name: "Siemens_S7_PLC", leaseTime: "23h 42m" },
  { ip: "192.168.1.135", mac: "11:22:33:44:55:66", name: "OPCUA_Sensor_Gate", leaseTime: "11h 15m" },
  { ip: "192.168.1.140", mac: "AA:BB:CC:DD:EE:FF", name: "CCTV_Entrance_Cam", leaseTime: "Lease Permanent" }
];

// OpenVPN profile state
export const initialOpenVpnConfig = {
  enabled: false,
  serverIp: "vpn.platform-service.com:1194",
  protocol: "UDP",
  cipher: "AES-256-GCM",
  status: "disconnected", // connected, disconnected, connecting
  tunnelIp: "10.8.0.6",
  certName: "edge_rk3588_node01.ovpn",
  uploadedAt: "2026-05-15 14:20:00"
};

// ZigBee gateway parameters
export const initialZigbeeConfig = {
  panId: "0x4A2F",
  extPanId: "0xDD443322110055EE",
  channel: 15,
  nodesCount: 3,
  status: "online",
  nodes: [
    { id: "node-zb-01", name: "Zigbee温湿度变送器01", type: "end_device", value: "24.2 °C / 45%", signal: 78, parent: "coordinator" },
    { id: "node-zb-02", name: "Zigbee防泄漏气敏传感器", type: "end_device", value: "32 ppm (常规)", signal: 62, parent: "coordinator" },
    { id: "node-zb-03", name: "Zigbee消防水压感应器", type: "router", value: "0.45 MPa", signal: 90, parent: "coordinator" }
  ]
};

// Initial Relay Switches (RTU Controls)
export const initialRelaySwitches = [
  { id: "relay-1", name: "防汛水泵", pin: "DO-01", status: false, device: "控制箱继电器模块" },
  { id: "relay-2", name: "现场警铃", pin: "DO-02", status: false, device: "控制箱继电器模块" },
  { id: "relay-3", name: "自动喷淋阀门", pin: "DO-03", status: false, device: "消防水泵控制器" },
  { id: "relay-4", name: "排风扇", pin: "DO-04", status: true, device: "控制箱继电器模块" }
];

// Initial Rule Engine list
export const initialRules = [
  {
    id: "rule-01",
    name: "超温联动排风降温",
    enabled: true,
    triggerType: "telemetry",
    triggerSource: "dev-01", // 机房环境传感器01
    triggerMetric: "temperature",
    operator: ">",
    threshold: 30,
    actionType: "relay",
    actionTarget: "relay-4", // 排风扇
    actionValue: true, // open
    lastTriggered: "2026-06-02 18:24:12"
  },
  {
    id: "rule-02",
    name: "锅炉超压紧急排放",
    enabled: true,
    triggerType: "telemetry",
    triggerSource: "dev-02", // 2号锅炉压力
    triggerMetric: "pressure",
    operator: ">",
    threshold: 1.8,
    actionType: "relay",
    actionTarget: "relay-3", // 自动喷淋阀门
    actionValue: true, // open
    lastTriggered: "2026-06-02 11:15:43"
  },
  {
    id: "rule-03",
    name: "AI火焰视觉防灾报警",
    enabled: true,
    triggerType: "ai_event",
    triggerSource: "cam-02", // 炼油区监控
    triggerAlgorithm: "fire_smoke",
    operator: "detected",
    actionType: "relay",
    actionTarget: "relay-2", // 现场警铃
    actionValue: true,
    lastTriggered: "无"
  }
];

// AI Video Channels & Bounding Box Simulations
export const initialCameraStreams = [
  {
    id: "cam-01",
    name: "生产车间主出入口",
    rtspUrl: "rtsp://192.168.1.50/live/h264_stream01",
    status: "active",
    fps: 25,
    resolution: "1920x1080",
    algorithms: ["helmet_vest", "face_recognition"],
    roi: [
      { x: 10, y: 15, w: 80, h: 75 } // ROI box %
    ],
    detectedObjects: [
      { label: "安全帽: OK", score: 0.96, x: 25, y: 30, w: 12, h: 10, type: "success" },
      { label: "工作服: OK", score: 0.94, x: 23, y: 38, w: 16, h: 42, type: "success" },
      { label: "员工: 张伟", score: 0.98, x: 26, y: 32, w: 10, h: 12, type: "info" },
      { label: "未戴安全帽", score: 0.89, x: 65, y: 28, w: 11, h: 9, type: "danger" }
    ],
    sceneType: "factory_entrance",
  },
  {
    id: "cam-02",
    name: "锅炉与炼油储罐区",
    rtspUrl: "rtsp://192.168.1.51/live/h264_stream02",
    status: "active",
    fps: 24,
    resolution: "1920x1080",
    algorithms: ["fire_smoke"],
    roi: [
      { x: 5, y: 10, w: 90, h: 80 }
    ],
    detectedObjects: [
      { label: "2号蒸汽压力表", score: 0.92, x: 18, y: 40, w: 8, h: 10, type: "info" }
    ],
    sceneType: "refinery_tank",
  },
  {
    id: "cam-03",
    name: "仓库装卸泊位",
    rtspUrl: "rtsp://192.168.1.52/live/h264_stream03",
    status: "active",
    fps: 25,
    resolution: "1280x720",
    algorithms: ["license_plate", "fall_detection"],
    roi: [],
    detectedObjects: [
      { label: "川A·88888", score: 0.99, x: 45, y: 65, w: 20, h: 12, type: "success" },
      { label: "重型货车", score: 0.97, x: 30, y: 30, w: 50, h: 55, type: "info" }
    ],
    sceneType: "warehouse_loading",
  }
];

// Face recognition database B/W lists
export const initialFaceDatabase = [
  { id: "face-01", name: "张伟", role: "车间组长", type: "white", phone: "13800000001", image: "avatar1", registerTime: "2026-02-12" },
  { id: "face-02", name: "李娜", role: "高压电工", type: "white", phone: "13800000002", image: "avatar2", registerTime: "2026-03-24" },
  { id: "face-03", name: "王超", role: "外协施工员", type: "white", phone: "13800000003", image: "avatar3", registerTime: "2026-05-18" },
  { id: "face-04", name: "黑名单01", role: "限制入内人员", type: "black", phone: "无", image: "avatar4", registerTime: "2026-05-20" }
];

// Whitelist configuration
export const initialWhitelist = [
  { id: "wl-01", ip: "192.168.1.5", name: "中控室大屏SCADA终端" },
  { id: "wl-02", ip: "192.168.1.200", name: "智能云安全网关" }
];

// Audio warn playlists
export const initialAudioList = [
  { id: "au-01", name: "未戴安全帽语音播报.mp3", duration: "8s", size: "124 KB", uploader: "system" },
  { id: "au-02", name: "明火隐雾闭合警告.mp3", duration: "12s", size: "235 KB", uploader: "admin" },
  { id: "au-03", name: "离线高空作业警戒.mp3", duration: "10s", size: "185 KB", uploader: "admin" }
];

// System kernel and process logs scroll mock
export const initialSystemLogs = [
  "2026-06-02 21:00:01 [info] 边缘智算平台 core client daemon v1.4.2 started successfully",
  "2026-06-02 21:00:02 [info] Rockchip NPU driver loaded. 3 NPU cores active.",
  "2026-06-02 21:00:03 [success] Modbus Serial poll COM1 (/dev/ttyS1) bound at 9600 bps",
  "2026-06-02 21:00:05 [info] Loading deep learning algorithms module...",
  "2026-06-02 21:00:07 [success] YOLOv8s helmet_vest rknn weights loaded on core 0 in 1.4s",
  "2026-06-02 21:00:08 [success] YOLOv8s fire_smoke rknn weights loaded on core 1 in 1.1s",
  "2026-06-02 21:00:10 [info] GB28181 stream proxy service bound on UDP :5060",
  "2026-06-02 21:00:12 [success] Data forwarding uplink connected to mqtt.platform-service.com:1883",
  "2026-06-02 21:01:24 [warning] DHCP lease pool: IP 192.168.1.130 leased to Siemens_S7_PLC"
];

// Initial Alarm incident database (Mock history) — 字段对齐 /api/alarms/list
export const initialAlarms = [
  {
    id: "alarm-101",
    cameraId: "cam-01",
    cameraName: "生产车间主出入口",
    algorithm: "helmet_vest",
    alertName: "人员违规：未穿安全工作服",
    level: "warning",
    time: "2026-06-02 19:34:12",
    snapshotPath: null,
    snapshotData: "",
    yoloBoxJson: JSON.stringify({ roiX: 30, roiY: 25, roiW: 20, roiH: 50 }),
    confirmed: 0,
  },
  {
    id: "alarm-102",
    cameraId: "cam-01",
    cameraName: "生产车间主出入口",
    algorithm: "helmet_vest",
    alertName: "安全警报：人员违规未戴安全帽",
    level: "critical",
    time: "2026-06-02 19:28:45",
    snapshotPath: null,
    snapshotData: "",
    yoloBoxJson: JSON.stringify({ roiX: 65, roiY: 28, roiW: 11, roiH: 9 }),
    confirmed: 0,
  },
  {
    id: "alarm-103",
    cameraId: "cam-02",
    cameraName: "锅炉与炼油储罐区",
    algorithm: "fire_smoke",
    alertName: "最高级别告警：检测到局部明火/浓烟",
    level: "fatal",
    time: "2026-06-02 18:15:02",
    snapshotPath: null,
    snapshotData: "",
    yoloBoxJson: JSON.stringify({ roiX: 40, roiY: 35, roiW: 25, roiH: 30 }),
    confirmed: 1,
  },
  {
    id: "alarm-104",
    cameraId: "cam-03",
    cameraName: "仓库装卸泊位",
    algorithm: "fall_detection",
    alertName: "安全警报：检测到人员摔倒事件",
    level: "critical",
    time: "2026-06-02 15:40:22",
    snapshotPath: null,
    snapshotData: "",
    yoloBoxJson: JSON.stringify({ roiX: 50, roiY: 60, roiW: 30, roiH: 20 }),
    confirmed: 1,
  },
];

// Topology Configuration Nodes (for Visual HMI组态)
export const initialTopologyNodes = [
  // Inputs
  { id: "node-in-temp", type: "input", name: "机房温度", icon: "Thermometer", value: "24.5 °C", x: 60, y: 80, active: false },
  { id: "node-in-pressure", type: "input", name: "锅炉蒸汽压力", icon: "Gauge", value: "1.45 MPa", x: 60, y: 200, active: false },
  { id: "node-in-cam", type: "input", name: "储罐防区视频", icon: "Video", value: "24 FPS", x: 60, y: 320, active: false },
  
  // AI Detectors
  { id: "node-ai-fire", type: "ai", name: "明火烟雾识别", icon: "Flame", value: "未触发", x: 260, y: 320, active: false },
  
  // Logical links logic
  { id: "node-logic-gate", type: "ai", name: "规则引擎逻辑", icon: "Cpu", value: "常规监控", x: 260, y: 140, active: false },
  
  // Outputs
  { id: "node-out-fan", type: "output", name: "排风扇继电器", icon: "Wind", value: "开启 (AUTO)", x: 480, y: 80, active: true },
  { id: "node-out-horn", type: "output", name: "声光报警警铃", icon: "Bell", value: "熄灭", x: 480, y: 230, active: false },
  { id: "node-out-sprink", type: "output", name: "消防喷淋阀", icon: "Droplet", value: "关闭", x: 480, y: 380, active: false }
];

// Topology Lines connecting nodes [FromNode, ToNode, styleType]
export const topologyLines = [
  { from: "node-in-temp", to: "node-logic-gate", type: "normal" },
  { from: "node-in-pressure", to: "node-logic-gate", type: "normal" },
  { from: "node-logic-gate", to: "node-out-fan", type: "flow" },
  { from: "node-in-cam", to: "node-ai-fire", type: "normal" },
  { from: "node-ai-fire", to: "node-out-horn", type: "flow" },
  { from: "node-ai-fire", to: "node-out-sprink", type: "flow" },
];

/**
 * Simulates small data fluctuations over time to create a "live" feeling.
 */
export function fluctuateStats(stats) {
  const next = { ...stats };
  // cpu fluctuates +/- 3%
  next.cpuUsage = Math.min(100, Math.max(5, next.cpuUsage + Math.floor(Math.random() * 7) - 3));
  // gpu fluctuates +/- 2%
  next.gpuUsage = Math.min(100, Math.max(2, next.gpuUsage + Math.floor(Math.random() * 5) - 2));
  // npu usage fluctuates based on camera visual processing +/- 1%
  next.npuUsage = Math.min(100, Math.max(10, next.npuUsage + Math.floor(Math.random() * 3) - 1));
  next.npuTopsUsed = parseFloat(((next.npuUsage / 100) * 6).toFixed(1));
  
  // temperature scales with usage
  next.tempCpu = Math.min(95, Math.max(40, Math.floor(45 + (next.cpuUsage * 0.2) + Math.random() * 2)));
  next.tempNPU = Math.min(95, Math.max(40, Math.floor(48 + (next.npuUsage * 0.15) + Math.random() * 2)));
  
  // network bandwidth
  next.netInSpeed = parseFloat((Math.max(0.1, 1.0 + Math.random() * 0.4)).toFixed(1));
  next.netOutSpeed = parseFloat((Math.max(0.5, 2.0 + Math.random() * 0.8)).toFixed(1));
  
  return next;
}

/**
 * Generates interactive Ping Terminal Output logs
 */
export function simulatePingCommand(host, adapterId) {
  const ip = host || "114.114.114.114";
  const output = [];
  output.push({ type: "command", text: `ping ${ip} -I ${adapterId}` });
  output.push({ type: "info", text: `PING ${ip} (${ip}) from ${adapterId}: 56(84) bytes of data.` });
  
  let totalTime = 0;
  for (let i = 1; i <= 4; i++) {
    const seq = i;
    const ttl = 64;
    const time = parseFloat((12 + Math.random() * 15).toFixed(1)); // 12-27ms
    totalTime += time;
    output.push({ type: "success", text: `64 bytes from ${ip}: icmp_seq=${seq} ttl=${ttl} time=${time} ms` });
  }
  
  const avg = (totalTime / 4).toFixed(1);
  output.push({ type: "info", text: `--- ${ip} ping statistics ---` });
  output.push({ type: "success", text: `4 packets transmitted, 4 received, 0% packet loss, time 3004ms` });
  output.push({ type: "info", text: `rtt min/avg/max/mdev = 12.1/${avg}/${(totalTime/3).toFixed(1)}/2.4 ms` });
  
  return output;
}

/**
 * Returns Qwen3-VL Simulated Stream Reasoning
 * This responds dynamically to user prompt queries about camera frames.
 */
export function getQwen3VLSimulatedStream(prompt, cameraName) {
  const responses = {
    "safety": {
      thoughts: [
        "正在加载多模态理解框架，解析摄像头【" + cameraName + "】画面关键要素...",
        "画面中包含安全作业区域通道，共有2名佩戴安全帽的工人和1位在通道右侧站立的人员。",
        "重点检测特征：头部防护装备、工作服反光条。发现右侧人员缺少橙色高可视反光背心，存在潜在违规行为。",
      ],
      final: "根据现场视觉分析：车间主出入口区域，画面左侧工人安全带与安全帽佩戴正确。然而，右侧工装通道的一名管理人员（或访客）未戴安全帽，已判定为违规，违规坐标已生成送入告警缓存。系统建议：通过现场高音喇叭播报语音警告，并自动下发劝离通知。"
    },
    "fire": {
      thoughts: [
        "启用超视觉炼油储罐区背景红外与火焰高敏感网络...",
        "分析红外热成像信息，锅炉管道外侧温度测算约为52°C，属于安全值。",
        "但在2号储罐法兰连接器附近检测到持续跳跃的明亮橙红色像素，烟雾体积在5秒内扩张22%，热源上升趋势确立...",
      ],
      final: "警报：锅炉与炼油储罐区发生疑似【局部微量可燃气体泄漏及微火】。画面中阀门下方法兰处出现高亮局部跳跃火苗，建议立即通知巡检人员携带灭火设备前往查验，并联动关闭防区2号气密阀（继电器 DO-03 已联动响应预备）。"
    },
    "default": {
      thoughts: [
        "解析自然语言指令: '" + prompt + "'",
        "获取视频流【" + cameraName + "】最新的帧缓存...",
        "提取全图对比度、人物肢体姿态、边缘轮廓结构...",
      ],
      final: "我已经仔细检查了监控【" + cameraName + "】的画面。现场设备正在稳定运转，IoT传感器通信正常，画面未检出其他跌倒、火灾或显著违规事件，整体运行指数良好。"
    }
  };

  // select response based on prompt keywords
  let res = responses.default;
  const p = prompt.toLowerCase();
  if (p.includes("火") || p.includes("烟") || p.includes("安全") && cameraName.includes("锅炉")) {
    res = responses.fire;
  } else if (p.includes("人") || p.includes("违规") || p.includes("帽") || p.includes("穿")) {
    res = responses.safety;
  }
  
  return res;
}

// Initial Video/Image Analysis Incident Records
export const initialHistoricalAiRecords = [
  {
    id: "rec-ai-01",
    time: "2026-06-02 20:34:12",
    ai_file: "factory_entrance", // Mock thumbnail reference
    ai_value: JSON.stringify([
      {
        ai_name: "未戴安全帽事件",
        ai_class: [
          { name: "未戴安全帽", confidence: 0.89 },
          { name: "反光背心未穿", confidence: 0.82 }
        ]
      }
    ]),
    source_id: "cam-01",
    cameraName: "生产车间主出入口"
  },
  {
    id: "rec-ai-02",
    time: "2026-06-02 19:15:02",
    ai_file: "refinery_tank",
    ai_value: JSON.stringify([
      {
        ai_name: "明火烟雾报警",
        ai_class: [
          { name: "明火像素点位", confidence: 0.95 },
          { name: "浓烟覆盖率", confidence: 0.88 }
        ]
      }
    ]),
    source_id: "cam-02",
    cameraName: "锅炉与炼油储罐区"
  },
  {
    id: "rec-ai-03",
    time: "2026-06-02 18:40:22",
    ai_file: "warehouse_loading",
    ai_value: JSON.stringify([
      {
        ai_name: "疑似摔倒事件",
        ai_class: [
          { name: "人员摔倒判定", confidence: 0.91 }
        ]
      }
    ]),
    source_id: "cam-03",
    cameraName: "仓库装卸泊位"
  },
  {
    id: "rec-ai-04",
    time: "2026-06-02 15:10:05",
    ai_file: "factory_entrance",
    ai_value: JSON.stringify([
      {
        ai_name: "人员入侵事件",
        ai_class: [
          { name: "电子围栏翻越", confidence: 0.96 }
        ]
      }
    ]),
    source_id: "cam-01",
    cameraName: "生产车间主出入口"
  },
  {
    id: "rec-ai-05",
    time: "2026-06-02 11:22:43",
    ai_file: "refinery_tank",
    ai_value: JSON.stringify([
      {
        ai_name: "明火烟雾报警",
        ai_class: [
          { name: "明火像素点位", confidence: 0.92 }
        ]
      }
    ]),
    source_id: "cam-02",
    cameraName: "锅炉与炼油储罐区"
  }
];

// Initial Real-time Telemetry Data & Alarm Registers Logs
export const initialRealTimeRecords = [
  // 0: 数据记录
  { id: "rt-01", source_id: "dev-01", identifier: "30001 (温度)", value: "24.5 °C", time: "2026-06-02 21:30:00", alarm_status: 0 },
  { id: "rt-02", source_id: "dev-01", identifier: "30002 (湿度)", value: "48.2 %RH", time: "2026-06-02 21:30:02", alarm_status: 0 },
  { id: "rt-03", source_id: "dev-02", identifier: "40001 (蒸汽压力)", value: "1.45 MPa", time: "2026-06-02 21:30:05", alarm_status: 0 },
  { id: "rt-04", source_id: "dev-02", identifier: "40003 (蒸汽流量)", value: "45.2 t/h", time: "2026-06-02 21:30:06", alarm_status: 0 },
  { id: "rt-05", source_id: "dev-03", identifier: "16385 (A相电压)", value: "220.4 V", time: "2026-06-02 21:30:10", alarm_status: 0 },
  { id: "rt-06", source_id: "dev-03", identifier: "16386 (A相电流)", value: "145.2 A", time: "2026-06-02 21:30:12", alarm_status: 0 },
  { id: "rt-07", source_id: "dev-04", identifier: "payload.vibration (振动烈度)", value: "3.2 mm/s", time: "2026-06-02 21:30:15", alarm_status: 0 },

  // 1: 报警记录
  { id: "rt-al-01", source_id: "dev-01", identifier: "30001 (温度过高告警)", value: "31.2 °C (> 30°C)", time: "2026-06-02 18:24:12", alarm_status: 1 },
  { id: "rt-al-02", source_id: "dev-02", identifier: "40001 (锅炉超压告警)", value: "1.85 MPa (> 1.8 MPa)", time: "2026-06-02 11:15:43", alarm_status: 1 },
  { id: "rt-al-03", source_id: "dev-01", identifier: "30001 (温度过高告警)", value: "30.8 °C (> 30°C)", time: "2026-06-02 09:12:00", alarm_status: 1 }
];

// Initial Video Recording Files List (CCTV Records)
export const initialVideoRecords = [
  {
    id: "vid-01",
    source_id: "cam-01",
    source_name: "生产车间主出入口",
    describe: "01号摄像头通道",
    file_name: "REC_entrance_20260602_190000.mp4",
    video_record_type: 1, // 全天录制
    file_size: 157286400, // 150 MB
    time_len: 3600.0, // 3600s
    analyse_status: 2, // 已分析
    file_path: "https://assets.mixkit.co/videos/preview/mixkit-mechanical-arm-in-industrial-manufacture-40915-large.mp4" // Standard public test video
  },
  {
    id: "vid-02",
    source_id: "cam-01",
    source_name: "生产车间主出入口",
    describe: "01号摄像头通道",
    file_name: "ALARM_entrance_unhelmet_192845.mp4",
    video_record_type: 2, // 报警录制
    file_size: 15728640, // 15 MB
    time_len: 30.0, // 30s
    analyse_status: 2, // 已分析
    file_path: "https://assets.mixkit.co/videos/preview/mixkit-work-in-a-semiconductor-manufacturing-facility-40925-large.mp4"
  },
  {
    id: "vid-03",
    source_id: "cam-02",
    source_name: "锅炉与炼油储罐区",
    describe: "02号摄像头通道",
    file_name: "REC_refinery_20260602_180000.mp4",
    video_record_type: 1,
    file_size: 167772160, // 160 MB
    time_len: 3600.0,
    analyse_status: 1, // 未分析
    file_path: "https://assets.mixkit.co/videos/preview/mixkit-highly-automated-robotic-arm-in-action-40916-large.mp4"
  },
  {
    id: "vid-04",
    source_id: "cam-02",
    source_name: "锅炉与炼油储罐区",
    describe: "02号摄像头通道",
    file_name: "ALARM_refinery_fire_181502.mp4",
    video_record_type: 2,
    file_size: 20971520, // 20 MB
    time_len: 45.0,
    analyse_status: 2, // 已分析
    file_path: "https://assets.mixkit.co/videos/preview/mixkit-highly-automated-robotic-arm-in-action-40916-large.mp4"
  },
  {
    id: "vid-05",
    source_id: "cam-03",
    source_name: "仓库装卸泊位",
    describe: "03号摄像头通道",
    file_name: "REC_warehouse_20260602_150000.mp4",
    video_record_type: 1,
    file_size: 146800640,
    time_len: 3600.0,
    analyse_status: 1, // 未分析
    file_path: "https://assets.mixkit.co/videos/preview/mixkit-man-working-in-factory-warehouse-40947-large.mp4"
  }
];
