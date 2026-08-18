import { useEffect, useState, useRef } from "react";
import { 
  BrainCircuit, 
  Layers,
  Send, 
  Upload, 
  CheckCircle2, 
  AlertTriangle,
  FileImage,
  FileVideo,
  RefreshCw,
  Clock3
} from "lucide-react";
import { 
  getQwen3VLSimulatedStream, 
  initialAudioList,
  algorithmCatalog
} from "../mock/mockData";
import RealtimeMonitor from "../components/RealtimeMonitor";
import AlgorithmBindingManager from "../components/AlgorithmBindingManager";
import { loadAgentConfigs, parseAgentGraph } from "../mock/agentData";

const formatModelFileSize = (bytes) => {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const MANUAL_VIDEO_EXTENSIONS = [".mp4", ".avi", ".mov", ".mkv", ".webm"];
const MANUAL_IMAGE_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp", ".bmp"];

const MANUAL_DETECTION_LIBRARY = {
  helmet_vest: { label: "未戴安全帽", confidence: 0.89, x: 28, y: 20, w: 22, h: 46 },
  face_recognition: { label: "人员：张伟", confidence: 0.93, x: 58, y: 24, w: 14, h: 24 },
  fire_smoke: { label: "明火与浓烟", confidence: 0.95, x: 42, y: 30, w: 27, h: 30 },
  license_plate: { label: "车牌：川A·88888", confidence: 0.91, x: 45, y: 62, w: 22, h: 12 },
  fall_detection: { label: "疑似人员跌倒", confidence: 0.87, x: 34, y: 48, w: 30, h: 22 },
  loitering: { label: "人员滞留", confidence: 0.84, x: 62, y: 28, w: 18, h: 42 }
};

const MANUAL_SEVERITY_LABELS = {
  warning: "一般告警",
  critical: "重要告警",
  fatal: "高危告警"
};

const MANUAL_SEVERITY_COLORS = {
  warning: "var(--color-warning)",
  critical: "var(--color-danger)",
  fatal: "#991b1b"
};

const toLocalDateTime = (date = new Date()) => {
  const pad = value => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
};

const getManualMediaType = (fileName = "") => {
  const lowerName = fileName.toLowerCase();
  if (MANUAL_VIDEO_EXTENSIONS.some(extension => lowerName.endsWith(extension))) return "video";
  if (MANUAL_IMAGE_EXTENSIONS.some(extension => lowerName.endsWith(extension))) return "image";
  return null;
};

const buildManualAnalysisResult = ({ selectedAlgorithms, mediaType, durationSeconds }) => {
  const safeDuration = Math.max(1, Number(durationSeconds) || 12);
  const segmentSize = mediaType === "video"
    ? Math.max(1, Math.min(6, safeDuration / Math.max(1, selectedAlgorithms.length)))
    : 0;

  const detections = selectedAlgorithms.map((algorithm, index) => {
    const preset = MANUAL_DETECTION_LIBRARY[algorithm.id] || {
      label: `${algorithm.name}识别目标`,
      confidence: 0.82,
      x: 20 + (index * 13) % 55,
      y: 20 + (index * 11) % 45,
      w: 20,
      h: 25
    };
    const startSeconds = mediaType === "video"
      ? Math.min(Math.max(0, index * segmentSize), Math.max(0, safeDuration - segmentSize))
      : 0;
    const endSeconds = mediaType === "video" ? Math.min(safeDuration, startSeconds + segmentSize) : null;

    return {
      id: `manual-detection-${algorithm.id}-${index}`,
      algorithmId: algorithm.id,
      algorithmName: algorithm.name,
      label: preset.label,
      confidence: preset.confidence,
      severity: algorithm.riskLevel || "warning",
      x: preset.x,
      y: preset.y,
      w: preset.w,
      h: preset.h,
      startSeconds,
      endSeconds
    };
  });

  const alerts = detections.map((detection, index) => ({
    id: `manual-alert-${detection.algorithmId}-${index}`,
    title: `${detection.algorithmName}：${detection.label}`,
    level: detection.severity,
    message: `检测到${detection.label}，置信度 ${Math.round(detection.confidence * 100)}%。`,
    detectionId: detection.id
  }));

  return { detections, alerts };
};

export default function AIVision({
  subRoute,
  cameraStreams,
  iotDevices,
  algorithmBindings,
  setAlgorithmBindings,
  audioColumnDevices,
  soundLightAlarmDevices,
  onManualAnalysisComplete
}) {
  // Qwen3-VL chat states
  const [chatCamId, setChatCamId] = useState("cam-01");
  const [userPrompt, setUserPrompt] = useState("图中是否有人违规未戴安全帽？");
  const [chatMessages, setChatMessages] = useState([
    {
      sender: "bot",
      thoughts: ["已连接本地 Qwen3-VL 多模态引擎。", "RK3588 NPU 推理环境加载就绪。"],
      text: "您好！我是部署在边缘端 RK3588 的 Qwen3-VL 视觉大模型。请选择通道并发起中文自然语言询问！"
    }
  ]);
  const [isBotResponding, setIsBotResponding] = useState(false);
  const [botThoughts, setBotThoughts] = useState([]);
  const [typedBotResponse, setTypedBotResponse] = useState("");

  // 3. 模型管理 (models / model) States
  const [models] = useState([
    { id: "m-01", name: "YOLOv8s_Helmet_RK3588.rknn", type: "人员安全帽防具检测", version: "v1.4", size: "22.4 MB", active: true },
    { id: "m-02", name: "YOLOv8s_FireSmoke_RK3588.rknn", type: "红外火焰烟雾识别", version: "v2.0", size: "22.5 MB", active: true },
    { id: "m-03", name: "Qwen3-VL-3B-RKNN.rknn", type: "视觉多模态大模型", version: "v3.2", size: "1.85 GB", active: true }
  ]);
  const [selectedModelFile, setSelectedModelFile] = useState(null);
  const [modelFileError, setModelFileError] = useState("");
  const modelFileInputRef = useRef(null);

  // 4. 音频管理 (audio) States
  const [audioList] = useState(initialAudioList);

  // 6. 手动解析 (videoAnalysis) States
  const [manualMedia, setManualMedia] = useState(null);
  const [manualMediaError, setManualMediaError] = useState("");
  const [selectedAnalysisAlgorithms, setSelectedAnalysisAlgorithms] = useState([]);
  const [manualAnalysisStatus, setManualAnalysisStatus] = useState("idle");
  const [manualAnalysisProgress, setManualAnalysisProgress] = useState(0);
  const [manualAnalysisPhase, setManualAnalysisPhase] = useState("");
  const [manualAnalysisError, setManualAnalysisError] = useState("");
  const [manualAnalysisLogs, setManualAnalysisLogs] = useState([]);
  const [manualAnalysisResult, setManualAnalysisResult] = useState(null);
  const [manualPlaybackTime, setManualPlaybackTime] = useState(0);
  const [manualVideoDuration, setManualVideoDuration] = useState(0);
  const [modelDeploymentStatus, setModelDeploymentStatus] = useState("idle");
  const manualMediaInputRef = useRef(null);
  const manualMediaUrlRef = useRef(null);
  const manualAnalysisTimerRef = useRef(null);
  const modelDeploymentTimerRef = useRef(null);
  const [agentConfigs] = useState(loadAgentConfigs);
  const [selectedAgentId, setSelectedAgentId] = useState("");

  const handleModelFileChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (modelDeploymentTimerRef.current) {
      clearTimeout(modelDeploymentTimerRef.current);
      modelDeploymentTimerRef.current = null;
    }
    setModelDeploymentStatus("idle");

    if (!file.name.toLowerCase().endsWith(".rknn")) {
      setSelectedModelFile(null);
      setModelFileError("请选择 .rknn 格式的算法模型文件");
      event.target.value = "";
      return;
    }

    setSelectedModelFile({
      name: file.name,
      size: formatModelFileSize(file.size)
    });
    setModelFileError("");
  };

  const handleModelDeploy = () => {
    if (!selectedModelFile || modelDeploymentStatus === "deploying") return;

    setModelDeploymentStatus("deploying");
    modelDeploymentTimerRef.current = setTimeout(() => {
      setModelDeploymentStatus("deployed");
      modelDeploymentTimerRef.current = null;
    }, 1200);
  };

  const handleManualMediaChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const mediaType = getManualMediaType(file.name);
    if (!mediaType) {
      if (manualMediaUrlRef.current) {
        URL.revokeObjectURL(manualMediaUrlRef.current);
        manualMediaUrlRef.current = null;
      }
      setManualMedia(null);
      setManualMediaError("请选择支持的视频或图片格式（MP4、AVI、MOV、MKV、WEBM、JPG、PNG 等）");
      setManualAnalysisResult(null);
      setManualAnalysisStatus("idle");
      event.target.value = "";
      return;
    }

    if (manualMediaUrlRef.current) {
      URL.revokeObjectURL(manualMediaUrlRef.current);
    }

    const previewUrl = URL.createObjectURL(file);
    manualMediaUrlRef.current = previewUrl;
    setManualMedia({
      file,
      fileName: file.name,
      fileSize: formatModelFileSize(file.size),
      mediaType,
      previewUrl
    });
    setManualMediaError("");
    setManualAnalysisError("");
    setManualAnalysisStatus("idle");
    setManualAnalysisProgress(0);
    setManualAnalysisPhase("");
    setManualAnalysisLogs([]);
    setManualAnalysisResult(null);
    setManualPlaybackTime(0);
    setManualVideoDuration(0);
  };

  const toggleManualAlgorithm = (algorithmId) => {
    if (manualAnalysisStatus === "analyzing") return;
    setSelectedAnalysisAlgorithms(previous => previous.includes(algorithmId)
      ? previous.filter(id => id !== algorithmId)
      : [...previous, algorithmId]
    );
    setManualAnalysisError("");
  };

  const startManualAnalysis = () => {
    if (!manualMedia) {
      setManualAnalysisError("请先导入一个视频或图片文件");
      return;
    }
    if (selectedAnalysisAlgorithms.length === 0) {
      setManualAnalysisError("请至少选择一个解析算法");
      return;
    }
    if (manualAnalysisTimerRef.current) return;

    const selectedAlgorithms = selectedAnalysisAlgorithms
      .map(id => algorithmCatalog.find(algorithm => algorithm.id === id))
      .filter(Boolean);
    if (selectedAlgorithms.length === 0) {
      setManualAnalysisError("所选算法已不可用，请重新选择");
      return;
    }

    setManualAnalysisError("");
    setManualAnalysisStatus("analyzing");
    setManualAnalysisProgress(0);
    setManualAnalysisPhase("准备解析");
    setManualAnalysisResult(null);

    let logs = [];
    const appendLog = (level, message) => {
      const entry = { time: new Date().toLocaleTimeString(), level, message };
      logs = [...logs, entry];
      setManualAnalysisLogs(logs);
    };

    appendLog("info", `已导入${manualMedia.mediaType === "video" ? "视频" : "图片"}：${manualMedia.fileName}`);

    const phases = [
      { progress: 20, name: "读取媒体元信息", message: `文件大小 ${manualMedia.fileSize}，准备解码媒体内容` },
      { progress: 42, name: "初始化算法", message: `已加载 ${selectedAlgorithms.length} 个解析算法` },
      { progress: 68, name: "执行视觉推理", message: "正在按媒体帧/图片内容生成识别结果" },
      { progress: 86, name: "生成识别框", message: "识别框坐标和识别标签已生成" },
      { progress: 96, name: "汇总告警", message: "正在根据算法风险等级生成告警记录" }
    ];
    let phaseIndex = 0;

    manualAnalysisTimerRef.current = setInterval(() => {
      const phase = phases[phaseIndex];
      setManualAnalysisProgress(phase.progress);
      setManualAnalysisPhase(phase.name);
      appendLog(phaseIndex === phases.length - 1 ? "warning" : "info", phase.message);
      phaseIndex += 1;

      if (phaseIndex >= phases.length) {
        clearInterval(manualAnalysisTimerRef.current);
        manualAnalysisTimerRef.current = null;

        try {
          const generated = buildManualAnalysisResult({
            selectedAlgorithms,
            mediaType: manualMedia.mediaType,
            durationSeconds: manualVideoDuration
          });
          const analyzedAt = toLocalDateTime();
          appendLog("success", `分析完成：识别 ${generated.detections.length} 项目标，生成 ${generated.alerts.length} 条告警`);
          const result = {
            ...generated,
            analyzedAt,
            logs,
            selectedAlgorithms
          };
          setManualAnalysisProgress(100);
          setManualAnalysisPhase("分析完成");
          setManualAnalysisStatus("completed");
          setManualAnalysisResult(result);

          const aiValue = generated.alerts.map(alert => {
            const detection = generated.detections.find(item => item.id === alert.detectionId);
            return {
              ai_name: alert.title,
              ai_class: detection ? [{ name: detection.label, confidence: detection.confidence }] : []
            };
          });
          onManualAnalysisComplete?.({
            id: `manual-${Date.now()}`,
            time: analyzedAt,
            file: manualMedia.file,
            previewUrl: manualMedia.previewUrl,
            mediaType: manualMedia.mediaType,
            fileName: manualMedia.fileName,
            ai_file: "manual_import",
            cameraName: "手动解析",
            source_id: "manual-import",
            confirmed: false,
            eventStatus: "cleared",
            ai_value: JSON.stringify(aiValue),
            analysisLogs: logs,
            detections: generated.detections,
            alerts: generated.alerts,
            selectedAlgorithmIds: selectedAnalysisAlgorithms
          });
        } catch (error) {
          appendLog("error", `分析失败：${error.message || "无法生成解析结果"}`);
          setManualAnalysisStatus("error");
          setManualAnalysisPhase("分析异常");
        }
      }
    }, 500);
  };

  useEffect(() => () => {
    if (manualMediaUrlRef.current) URL.revokeObjectURL(manualMediaUrlRef.current);
    if (manualAnalysisTimerRef.current) clearInterval(manualAnalysisTimerRef.current);
    if (modelDeploymentTimerRef.current) clearTimeout(modelDeploymentTimerRef.current);
  }, []);

  const chatCam = cameraStreams.find(c => c.id === chatCamId) ?? cameraStreams[0] ?? { name: "暂无摄像头" };
  const selectedAgent = agentConfigs.find(agent => String(agent.id) === String(selectedAgentId)) ?? agentConfigs[0] ?? null;
  const selectedAgentGraph = parseAgentGraph(selectedAgent);
  const manualIsAnalyzing = manualAnalysisStatus === "analyzing";
  const activeManualDetections = (manualAnalysisResult?.detections || []).filter(detection => (
    manualMedia?.mediaType !== "video"
      || manualVideoDuration <= 0
      || (manualPlaybackTime >= detection.startSeconds && manualPlaybackTime <= detection.endSeconds)
  ));
  // Submit Qwen3-VL Prompt Chat
  const handleChatSubmit = (e) => {
    e.preventDefault();
    if (!userPrompt.trim() || isBotResponding) return;

    const userText = userPrompt.trim();
    setChatMessages(prev => [...prev, { sender: "user", text: userText }]);
    setUserPrompt("");
    setIsBotResponding(true);

    const mockResponse = getQwen3VLSimulatedStream(userText, chatCam.name);
    let thoughtIdx = 0;
    setBotThoughts([mockResponse.thoughts[0]]);
    setTypedBotResponse("");

    const thoughtInterval = setInterval(() => {
      thoughtIdx++;
      if (thoughtIdx < mockResponse.thoughts.length) {
        setBotThoughts(prev => [...prev, mockResponse.thoughts[thoughtIdx]]);
      } else {
        clearInterval(thoughtInterval);
        let charIdx = 0;
        const text = mockResponse.final;
        const textInterval = setInterval(() => {
          if (charIdx <= text.length) {
            setTypedBotResponse(text.slice(0, charIdx));
            charIdx++;
          } else {
            clearInterval(textInterval);
            setIsBotResponding(false);
            setChatMessages(prev => [...prev, {
              sender: "bot",
              thoughts: mockResponse.thoughts,
              text: mockResponse.final
            }]);
            setBotThoughts([]);
            setTypedBotResponse("");
          }
        }, 15);
      }
    }, 600);
  };

  const handlePlayAudio = () => {};

  // RENDER SECOND LEVEL SECONDARY AI VIEWS
  if (subRoute === "AI_qwenvl") {
    // Qwen3-VL Multimodality Vision Model Chat
    return (
      <div style={{ display: "grid", gridTemplateColumns: "1.1fr 0.9fr", gap: "24px" }}>
        {/* Left Side: Real-time monitor & NPU stats */}
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <RealtimeMonitor
            cameraStreams={cameraStreams}
            selectedCamId={chatCamId}
            onSelectedCamChange={setChatCamId}
          />

          {/* Edge agent information */}
          <div className="tech-card">
            <div className="card-header">
              <div className="card-title">
                <Layers size={16} style={{ color: "var(--color-purple)" }} />
                <span>智能体信息</span>
              </div>
            </div>
            {selectedAgent ? (
              <>
                <div style={{ display: "grid", gridTemplateColumns: "1.35fr 0.65fr", gap: "12px", alignItems: "end" }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <span className="form-label">选择边缘智能体</span>
                    <select
                      className="form-select"
                      aria-label="选择边缘智能体"
                      value={String(selectedAgent.id)}
                      onChange={event => setSelectedAgentId(event.target.value)}
                    >
                      {agentConfigs.map(agent => (
                        <option key={agent.id} value={String(agent.id)}>{agent.name}</option>
                      ))}
                    </select>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                    <span style={{ fontSize: "11px", color: "var(--text-secondary)" }}>运行状态</span>
                    <span style={{ fontSize: "13px", fontWeight: "700", color: "var(--color-success)" }}>● 运行中</span>
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1.4fr 0.8fr 0.8fr", gap: "12px", marginTop: "14px" }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                    <span style={{ fontSize: "11px", color: "var(--text-secondary)" }}>创建时间</span>
                    <span style={{ fontSize: "12px", fontFamily: "var(--font-mono)", color: "var(--text-primary)" }}>{selectedAgent.craete_time || selectedAgent.create_time || "暂无"}</span>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                    <span style={{ fontSize: "11px", color: "var(--text-secondary)" }}>编排节点</span>
                    <span style={{ fontSize: "13px", fontWeight: "700", color: "var(--color-purple)" }}>{selectedAgentGraph.nodes.length} 个</span>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                    <span style={{ fontSize: "11px", color: "var(--text-secondary)" }}>连接关系</span>
                    <span style={{ fontSize: "13px", fontWeight: "700", color: "var(--color-primary)" }}>{selectedAgentGraph.lines.length} 条</span>
                  </div>
                </div>

                <div style={{ marginTop: "14px", paddingTop: "10px", borderTop: "1px solid var(--border-light)" }}>
                  <span style={{ display: "block", fontSize: "11px", color: "var(--text-secondary)", marginBottom: "7px" }}>编排节点</span>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                    {selectedAgentGraph.nodes.slice(0, 6).map(node => (
                      <span key={node.id} className="mini-tag" title={node.name}>{node.name}</span>
                    ))}
                    {selectedAgentGraph.nodes.length > 6 && <span className="mini-tag">+{selectedAgentGraph.nodes.length - 6} 个</span>}
                  </div>
                </div>
              </>
            ) : (
              <div style={{ padding: "20px 0", color: "var(--text-muted)", fontSize: "12px", textAlign: "center" }}>
                暂无边缘智能体，请先在“智能体编排”中创建。
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Qwen-VL Chat Box */}
        <div className="tech-card" style={{ display: "flex", flexDirection: "column", height: "100%", minHeight: "580px", padding: "16px" }}>
          <div className="card-header" style={{ marginBottom: "12px", paddingBottom: "10px" }}>
            <div className="card-title">
              <BrainCircuit size={16} style={{ color: "var(--color-purple)" }} />
              <span>智能助手 视觉智能问答终端</span>
            </div>
          </div>

          {/* Messages client view */}
          <div className="ai-chat-box" style={{ flex: 1, display: "flex", flexDirection: "column", height: "auto" }}>
            <div className="ai-chat-messages" style={{ flex: 1, overflowY: "auto", padding: "12px", background: "var(--bg-input)", display: "flex", flexDirection: "column", gap: "12px" }}>
              {chatMessages.map((msg, index) => (
                <div key={index} className={`ai-msg ${msg.sender === "user" ? "user" : "bot"}`}>
                  <div className="ai-msg-avatar">
                    {msg.sender === "user" ? "U" : "AI"}
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "4px", maxWidth: "80%" }}>
                    {msg.thoughts && msg.thoughts.length > 0 && (
                      <div className="reasoning-panel" style={{ fontSize: "10px", lineHeight: "1.4" }}>
                        <div style={{ fontWeight: "700", marginBottom: "2px", fontSize: "9px" }}>[NPU 思考过程]</div>
                        {msg.thoughts.map((th, i) => (
                          <div key={i}>• {th}</div>
                        ))}
                      </div>
                    )}
                    <div className="ai-msg-bubble">
                      {msg.text}
                    </div>
                  </div>
                </div>
              ))}

              {/* Ticking / Bot thinking streams */}
              {isBotResponding && (
                <div className="ai-msg bot">
                  <div className="ai-msg-avatar">AI</div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "4px", maxWidth: "80%" }}>
                    {botThoughts.length > 0 && (
                      <div className="reasoning-panel" style={{ fontSize: "10px", lineHeight: "1.4" }}>
                        <div style={{ fontWeight: "700", marginBottom: "2px", fontSize: "9px" }}>[NPU 思考过程]</div>
                        {botThoughts.map((th, i) => (
                          <div key={i}>• {th}</div>
                        ))}
                      </div>
                    )}
                    <div className="ai-msg-bubble" style={{ fontStyle: "italic", color: "var(--text-secondary)" }}>
                      {typedBotResponse || "Qwen-VL 思考中..."}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Prompt input Form */}
            <form onSubmit={handleChatSubmit} className="ai-chat-input-area" style={{ display: "flex", gap: "8px", padding: "8px", borderTop: "1px solid var(--border-light)" }}>
              <input 
                type="text" 
                className="form-input" 
                placeholder="请用中文提问，例如：图中是否有明火？..." 
                value={userPrompt}
                onChange={(e) => setUserPrompt(e.target.value)}
                disabled={isBotResponding}
                style={{ flex: 1 }}
              />
              <button 
                type="submit" 
                className="btn btn-primary" 
                disabled={isBotResponding || !userPrompt.trim()}
                style={{ height: "38px", padding: "0 14px" }}
              >
                <Send size={14} />
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }
  if (subRoute === "AI_configuration") {
    // 2. 算法绑定方案管理

    return (
      <AlgorithmBindingManager
        algorithmCatalog={algorithmCatalog}
        cameraStreams={cameraStreams}
        iotDevices={iotDevices}
        audioList={audioList}
        audioColumnDevices={audioColumnDevices}
        soundLightAlarmDevices={soundLightAlarmDevices}
        bindings={algorithmBindings}
        onChange={setAlgorithmBindings}
        onPlayAudio={handlePlayAudio}
      />
    );
  }

  if (subRoute === "AI_model") {
    // 3. 模型管理 (models / model)
    return (
      <div style={{ display: "grid", gridTemplateColumns: "1.2fr 0.8fr", gap: "24px" }}>
        <div className="tech-card">
          <div className="card-header">
            <div className="card-title">
              <BrainCircuit size={16} style={{ color: "var(--color-primary)" }} />
              <span>算法模型</span>
            </div>
          </div>
          <table className="tech-table">
            <thead>
              <tr>
                <th>服务编号</th>
                <th>服务名称</th>
                <th>关联算法架构</th>
                <th>规格大小</th>
                <th>加载核心</th>
                <th style={{ textAlign: "right" }}>状态</th>
              </tr>
            </thead>
            <tbody>
              {models.map((m, i) => (
                <tr key={m.id}>
                  <td style={{ fontFamily: "var(--font-mono)", color: "var(--text-muted)" }}>S-{100 + i}</td>
                  <td style={{ fontWeight: "bold" }}>{m.name}</td>
                  <td>{m.type}</td>
                  <td style={{ fontFamily: "var(--font-mono)" }}>{m.size}</td>
                  <td>Core {i} (NPU)</td>
                  <td style={{ textAlign: "right", color: "var(--color-success)", fontWeight: "bold" }}>● 正常运行中</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="tech-card" style={{ display: "flex", flexDirection: "column" }}>
          <div className="card-header">
            <div className="card-title">
              <Upload size={16} />
              <span>选择本地算法模型文件</span>
            </div>
          </div>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "14px" }}>
            <input
              ref={modelFileInputRef}
              type="file"
              accept=".rknn,application/octet-stream"
              onClick={(event) => { event.currentTarget.value = ""; }}
              onChange={handleModelFileChange}
              style={{ display: "none" }}
            />
            <button
              type="button"
              onClick={() => modelFileInputRef.current?.click()}
              style={{
                flex: 1,
                minHeight: "180px",
                border: "2px dashed var(--border-color)",
                borderRadius: "8px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
                backgroundColor: "var(--bg-input)",
                padding: "20px",
                color: "var(--text-primary)",
                cursor: "pointer",
                fontFamily: "inherit"
              }}
            >
              <Upload size={32} style={{ color: "var(--text-muted)", marginBottom: "6px" }} />
              <span style={{ fontSize: "12px", fontWeight: "bold" }}>
                {selectedModelFile ? selectedModelFile.name : "点击选择本地模型文件"}
              </span>
              <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                {selectedModelFile ? `文件大小：${selectedModelFile.size} · 可重新选择` : "仅支持 .rknn 文件"}
              </span>
            </button>
            {modelFileError && (
              <span style={{ color: "var(--color-danger)", fontSize: "12px", fontWeight: "600", textAlign: "center" }}>
                {modelFileError}
              </span>
            )}
            <button
              type="button"
              className="btn btn-dark"
              onClick={handleModelDeploy}
              disabled={!selectedModelFile || modelDeploymentStatus === "deploying"}
              style={{ width: "100%" }}
            >
              {modelDeploymentStatus === "deploying"
                ? "部署中..."
                : modelDeploymentStatus === "deployed"
                  ? "重新部署模型"
                  : "部署模型"}
            </button>
            {modelDeploymentStatus === "deployed" && (
              <span style={{ color: "var(--color-success)", fontSize: "12px", fontWeight: "600", textAlign: "center" }}>
                <CheckCircle2 size={13} style={{ verticalAlign: "-2px", marginRight: "4px" }} />已完成部署（原型）
              </span>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (subRoute === "AI_videoAnalysis") {
    // 6. 手动解析 (video/image manual analysis)
    return (
      <div className="manual-analysis-page">
        <div className="manual-analysis-main-grid">
          <div className="tech-card manual-media-card">
            <div className="card-header">
              <div className="card-title">
                {manualMedia?.mediaType === "image" ? <FileImage size={16} style={{ color: "var(--color-purple)" }} /> : <FileVideo size={16} style={{ color: "var(--color-primary)" }} />}
                <span>媒体导入与预览</span>
              </div>
              {manualMedia && (
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => manualMediaInputRef.current?.click()} disabled={manualIsAnalyzing}>
                  <RefreshCw size={13} />重新选择
                </button>
              )}
            </div>

            <input
              ref={manualMediaInputRef}
              type="file"
              accept="video/*,image/*,.mp4,.avi,.mov,.mkv,.webm,.jpg,.jpeg,.png,.webp,.bmp"
              onClick={event => { event.currentTarget.value = ""; }}
              onChange={handleManualMediaChange}
              disabled={manualIsAnalyzing}
              style={{ display: "none" }}
            />

            {!manualMedia ? (
              <button type="button" className="manual-upload-zone" onClick={() => manualMediaInputRef.current?.click()} disabled={manualIsAnalyzing}>
                <Upload size={34} style={{ color: "var(--color-primary)", marginBottom: "8px" }} />
                <strong>点击导入视频或图片</strong>
                <span>支持 MP4、AVI、MOV、MKV、WEBM、JPG、PNG 等格式</span>
                <small>文件只在当前浏览器会话中使用，不会上传服务器</small>
              </button>
            ) : (
              <>
                <div className="manual-media-preview">
                  {manualMedia.mediaType === "video" ? (
                    <video
                      src={manualMedia.previewUrl}
                      controls
                      onTimeUpdate={event => setManualPlaybackTime(event.currentTarget.currentTime)}
                      onLoadedMetadata={event => setManualVideoDuration(event.currentTarget.duration || 0)}
                      style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                    />
                  ) : (
                    <img src={manualMedia.previewUrl} alt="待解析图片" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                  )}
                  <div className="manual-detection-overlay">
                    {activeManualDetections.map(detection => (
                      <div
                        key={detection.id}
                        className="manual-detection-box"
                        style={{
                          left: `${detection.x}%`,
                          top: `${detection.y}%`,
                          width: `${detection.w}%`,
                          height: `${detection.h}%`,
                          borderColor: MANUAL_SEVERITY_COLORS[detection.severity] || "var(--color-primary)"
                        }}
                      >
                        <span style={{ backgroundColor: MANUAL_SEVERITY_COLORS[detection.severity] || "var(--color-primary)" }}>
                          {detection.label} · {Math.round(detection.confidence * 100)}%
                        </span>
                      </div>
                    ))}
                  </div>
                  {manualMedia.mediaType === "video" && manualAnalysisResult && (
                    <span className="manual-playback-time">当前帧 {manualPlaybackTime.toFixed(1)}s</span>
                  )}
                  {manualAnalysisResult && activeManualDetections.length === 0 && (
                    <span className="manual-no-detection-overlay">当前帧未发现目标</span>
                  )}
                </div>
                <div className="manual-media-meta">
                  <span title={manualMedia.fileName}>{manualMedia.fileName}</span>
                  <small>{manualMedia.mediaType === "video" ? "视频" : "图片"} · {manualMedia.fileSize}</small>
                </div>
              </>
            )}
            {manualMediaError && <div className="manual-analysis-error"><AlertTriangle size={14} />{manualMediaError}</div>}
          </div>

          <div className="tech-card manual-algorithm-card">
            <div className="card-header">
              <div className="card-title"><Layers size={16} style={{ color: "var(--color-purple)" }} /><span>选择解析算法</span></div>
              <span className="manual-selected-count">已选 {selectedAnalysisAlgorithms.length} 个</span>
            </div>
            <div className="manual-algorithm-list">
              {algorithmCatalog.map(algorithm => {
                const checked = selectedAnalysisAlgorithms.includes(algorithm.id);
                return (
                  <label key={algorithm.id} className={`manual-algorithm-option ${checked ? "selected" : ""}`}>
                    <input type="checkbox" checked={checked} disabled={manualIsAnalyzing} onChange={() => toggleManualAlgorithm(algorithm.id)} />
                    <span className="manual-algorithm-option-main">
                      <strong>{algorithm.name}</strong>
                      <small>{algorithm.type} · {algorithm.model}</small>
                    </span>
                    <span className="manual-risk-tag" style={{ color: MANUAL_SEVERITY_COLORS[algorithm.riskLevel] || "var(--text-secondary)" }}>
                      {MANUAL_SEVERITY_LABELS[algorithm.riskLevel] || "一般告警"}
                    </span>
                  </label>
                );
              })}
            </div>
            <div className="manual-analysis-hint">解析结果为前端原型模拟，算法选择会决定识别框、日志和告警内容。</div>
            {manualIsAnalyzing && (
              <div className="manual-analysis-progress">
                <div><span>{manualAnalysisPhase}</span><strong>{manualAnalysisProgress}%</strong></div>
                <div className="progress-bar-container"><div className="progress-bar-fill success" style={{ width: `${manualAnalysisProgress}%` }} /></div>
              </div>
            )}
            {manualAnalysisError && <div className="manual-analysis-error"><AlertTriangle size={14} />{manualAnalysisError}</div>}
            <button type="button" className="btn btn-primary" onClick={startManualAnalysis} disabled={manualIsAnalyzing} style={{ width: "100%", marginTop: "auto" }}>
              {manualIsAnalyzing
                ? "正在手动解析..."
                : manualAnalysisStatus === "completed"
                  ? "再次解析"
                  : manualAnalysisStatus === "error"
                    ? "重试解析"
                    : "开始手动解析"}
            </button>
          </div>
        </div>

        <div className="manual-analysis-output-grid">
          <div className="tech-card manual-log-card">
            <div className="card-header">
              <div className="card-title"><Clock3 size={16} style={{ color: "var(--color-primary)" }} /><span>分析过程</span></div>
              {manualAnalysisPhase && <span className="manual-phase-label">{manualAnalysisPhase}</span>}
            </div>
            <div className="tech-terminal manual-analysis-terminal">
              {manualAnalysisLogs.length === 0 ? (
                <div className="terminal-line info">等待导入媒体并开始解析。</div>
              ) : manualAnalysisLogs.map((log, index) => (
                <div key={`${log.time}-${index}`} className={`terminal-line ${log.level}`}>
                  [{log.time}] {log.message}
                </div>
              ))}
            </div>
          </div>

          <div className="tech-card manual-result-card">
            <div className="card-header">
              <div className="card-title"><CheckCircle2 size={16} style={{ color: "var(--color-success)" }} /><span>分析结果</span></div>
              {manualAnalysisResult && <span className="manual-result-status">已完成</span>}
            </div>
            {!manualAnalysisResult ? (
              <div className="manual-result-empty">完成一次解析后，这里会展示识别结果和自动告警。</div>
            ) : (
              <>
                <div className="manual-result-summary">
                  <span><strong>{manualAnalysisResult.selectedAlgorithms.length}</strong> 个算法</span>
                  <span><strong>{manualAnalysisResult.detections.length}</strong> 项识别</span>
                  <span className="danger"><strong>{manualAnalysisResult.alerts.length}</strong> 条告警</span>
                </div>
                {manualAnalysisResult.detections.length === 0 ? (
                  <div className="manual-result-empty">未发现目标，未生成告警。</div>
                ) : (
                  <div className="manual-alert-list">
                    {manualAnalysisResult.alerts.map(alert => (
                      <div key={alert.id} className="manual-alert-item" style={{ borderLeftColor: MANUAL_SEVERITY_COLORS[alert.level] || "var(--color-warning)" }}>
                        <div>
                          <strong>{alert.title}</strong>
                          <span>{alert.message}</span>
                        </div>
                        <small>{MANUAL_SEVERITY_LABELS[alert.level] || "一般告警"}</small>
                      </div>
                    ))}
                  </div>
                )}
                <div className="manual-result-footnote">分析时间：{manualAnalysisResult.analyzedAt} · 已同步至视频告警</div>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  // DEFAULT
  return null;
}
