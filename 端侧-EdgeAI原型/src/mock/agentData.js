export const agentConfigStorageKey = "aiotec_scada_configs";

export const initialAgentConfigs = [
  {
    id: 1,
    name: "机房冷却及排风智能体",
    craete_time: "2026-06-01 10:20:00",
    info: JSON.stringify({
      nodes: [
        { id: "node-in-temp", type: "input", name: "机房温度传感器", icon: "Thermometer", value: "24.5 °C", x: 15, y: 15, active: false },
        { id: "node-in-pressure", type: "input", name: "机房大气压变送器", icon: "Gauge", value: "1.01 MPa", x: 15, y: 48, active: false },
        { id: "node-logic-gate", type: "ai", name: "联动控制逻辑单元", icon: "Cpu", value: "稳定监测", x: 50, y: 30, active: false },
        { id: "node-out-fan", type: "output", name: "排风机继电器", icon: "Wind", value: "关闭 (DO-04)", x: 82, y: 30, active: false }
      ],
      lines: [
        { from: "node-in-temp", to: "node-logic-gate", type: "normal" },
        { from: "node-in-pressure", to: "node-logic-gate", type: "normal" },
        { from: "node-logic-gate", to: "node-out-fan", type: "flow" }
      ]
    })
  },
  {
    id: 2,
    name: "锅炉防爆压力联锁控制智能体",
    craete_time: "2026-06-02 15:45:00",
    info: JSON.stringify({
      nodes: [
        { id: "node-in-pressure", type: "input", name: "2号锅炉压力传感器", icon: "Gauge", value: "1.45 MPa", x: 12, y: 18, active: false },
        { id: "node-in-cam", type: "input", name: "防爆防明火摄像头", icon: "Video", value: "25 FPS", x: 12, y: 68, active: false },
        { id: "node-ai-fire", type: "ai", name: "明火烟雾视频识别芯片", icon: "Flame", value: "未检测到明火", x: 42, y: 68, active: false },
        { id: "node-logic-gate", type: "ai", name: "防爆压力联锁单元", icon: "Cpu", value: "运行稳定", x: 42, y: 18, active: false },
        { id: "node-out-sprink", type: "output", name: "自动喷淋电磁阀", icon: "Droplet", value: "关闭 (DO-03)", x: 80, y: 68, active: false },
        { id: "node-out-horn", type: "output", name: "防爆声光报警器", icon: "Bell", value: "熄灭 (DO-02)", x: 80, y: 18, active: false }
      ],
      lines: [
        { from: "node-in-pressure", to: "node-logic-gate", type: "normal" },
        { from: "node-in-cam", to: "node-ai-fire", type: "normal" },
        { from: "node-logic-gate", to: "node-out-horn", type: "flow" },
        { from: "node-ai-fire", to: "node-out-sprink", type: "flow" }
      ]
    })
  }
];

export const loadAgentConfigs = () => {
  if (typeof window === "undefined") return initialAgentConfigs;

  const saved = window.localStorage.getItem(agentConfigStorageKey);
  if (saved === null) return initialAgentConfigs;

  try {
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : initialAgentConfigs;
  } catch {
    return initialAgentConfigs;
  }
};

export const parseAgentGraph = (agent) => {
  if (!agent) return { nodes: [], lines: [] };

  try {
    const parsed = typeof agent.info === "string" ? JSON.parse(agent.info) : agent.info;
    return {
      nodes: Array.isArray(parsed?.nodes) ? parsed.nodes : [],
      lines: Array.isArray(parsed?.lines) ? parsed.lines : []
    };
  } catch {
    return { nodes: [], lines: [] };
  }
};
