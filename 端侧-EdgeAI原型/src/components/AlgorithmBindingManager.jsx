import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Bell,
  Camera,
  CheckCircle2,
  Clock3,
  Edit3,
  Info,
  Layers,
  Plus,
  Radio,
  RotateCcw,
  Save,
  Search,
  Settings2,
  Trash2,
  Volume2,
  X
} from "lucide-react";

const DEFAULT_TIMING = {
  confirmDurationSeconds: 3,
  repeatMode: "once",
  repeatIntervalValue: 1,
  repeatIntervalUnit: "hour",
  clearDurationSeconds: 15,
  confidence: 75,
  criticalBypassCooldown: true,
  criticalMinRepeatSeconds: 60
};

const DEFAULT_OUTPUTS = {
  audioColumn: {
    enabled: false,
    deviceId: "",
    audioId: ""
  },
  soundLight: {
    enabled: false,
    deviceId: ""
  }
};

const deepClone = (value) => JSON.parse(JSON.stringify(value));

const stripRemovedTimingFields = (timing = {}) => Object.fromEntries(
  Object.entries(timing || {}).filter(([key]) => key !== "direction")
);

const mergeOutputs = (base = DEFAULT_OUTPUTS, override = {}) => ({
  audioColumn: {
    ...DEFAULT_OUTPUTS.audioColumn,
    ...(base.audioColumn || {}),
    ...(override.audioColumn || {})
  },
  soundLight: {
    ...DEFAULT_OUTPUTS.soundLight,
    ...(base.soundLight || {}),
    ...(override.soundLight || {})
  }
});

const normalizeBinding = (binding = {}) => ({
  id: binding.id || "",
  name: binding.name || "",
  enabled: binding.enabled !== false,
  algorithmIds: Array.isArray(binding.algorithmIds) ? binding.algorithmIds : [],
  cameraIds: Array.isArray(binding.cameraIds) ? binding.cameraIds : [],
  timing: {
    ...DEFAULT_TIMING,
    ...stripRemovedTimingFields(binding.timing)
  },
  alarmOutputs: mergeOutputs(binding.alarmOutputs)
});

const createEmptyDraft = () => ({
  id: "",
  name: "",
  enabled: true,
  algorithmIds: [],
  cameraIds: [],
  timing: deepClone(DEFAULT_TIMING),
  alarmOutputs: deepClone(DEFAULT_OUTPUTS)
});

const getStatusLabel = (status) => {
  if (status === "online" || status === "active" || status === 1) return "在线";
  if (status === "offline" || status === "inactive" || status === 2) return "离线";
  return status || "未知";
};

const getStatusColor = (status) => (
  status === "online" || status === "active" || status === 1
    ? "var(--color-success)"
    : "var(--text-muted)"
);

const getBindingIssues = ({ binding, algorithmCatalog, cameraStreams, audioList, audioColumnDevices, soundLightAlarmDevices }) => {
  const normalized = normalizeBinding(binding);
  const issues = [];
  const warnings = [];

  if (normalized.algorithmIds.some(id => !algorithmCatalog.some(item => item.id === id))) {
    issues.push("存在已删除的算法");
  }
  if (normalized.cameraIds.some(id => !cameraStreams.some(item => item.id === id))) {
    issues.push("存在已删除的视频终端");
  }

  const audioColumn = normalized.alarmOutputs.audioColumn;
  if (audioColumn.enabled) {
    const device = audioColumnDevices.find(item => item.id === audioColumn.deviceId);
    const audio = audioList.find(item => item.id === audioColumn.audioId);
    if (!device) issues.push("音柱设备不可用");
    if (!audio) issues.push("音频文件不可用");
    if (device?.status === "offline") warnings.push("音柱当前离线");
  }

  const soundLight = normalized.alarmOutputs.soundLight;
  if (soundLight.enabled) {
    const device = soundLightAlarmDevices.find(item => item.id === soundLight.deviceId);
    if (!device) issues.push("声光报警器不可用");
    if (device?.status === "offline") warnings.push("声光报警器当前离线");
  }

  if (normalized.timing.repeatMode === "periodic" && Number(normalized.timing.repeatIntervalValue) < 1) {
    issues.push("周期提醒间隔无效");
  }

  return { issues, warnings };
};

const StatusDot = ({ status }) => (
  <span
    className={`indicator-dot ${status === "online" || status === "active" || status === 1 ? "online" : "offline"}`}
    style={{ width: "6px", height: "6px", boxShadow: "none" }}
  />
);

const Switch = ({ checked, onChange, label, ariaLabel = "切换状态" }) => (
  <label className="switch-label" style={{ marginBottom: 0 }} title={ariaLabel}>
    <input type="checkbox" aria-label={ariaLabel} checked={checked} onChange={onChange} />
    <span className="switch-control" style={{ width: "36px", height: "19px" }} />
    {label && <span>{label}</span>}
  </label>
);

export default function AlgorithmBindingManager({
  algorithmCatalog = [],
  cameraStreams = [],
  iotDevices = [],
  audioList = [],
  audioColumnDevices = [],
  soundLightAlarmDevices = [],
  bindings = [],
  onChange,
  onPlayAudio
}) {
  const [searchKeyword, setSearchKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState("enabled");
  const [feedback, setFeedback] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [wizardStep, setWizardStep] = useState(0);
  const [draft, setDraft] = useState(createEmptyDraft);

  const normalizedBindings = useMemo(() => bindings.map(normalizeBinding), [bindings]);

  const getAlgorithm = (id) => algorithmCatalog.find(item => item.id === id);
  const getCamera = (id) => cameraStreams.find(item => item.id === id);
  const getAudio = (id) => audioList.find(item => item.id === id);
  const getAudioColumn = (id) => audioColumnDevices.find(item => item.id === id);
  const getSoundLight = (id) => soundLightAlarmDevices.find(item => item.id === id);

  const getBindingConflicts = (candidate, excludedId = "") => {
    if (!candidate.enabled) return [];
    const candidateKeys = new Set(
      candidate.algorithmIds.flatMap(algorithmId => candidate.cameraIds.map(cameraId => `${algorithmId}::${cameraId}`))
    );
    const conflicts = [];

    normalizedBindings.forEach(existing => {
      if (!existing.enabled || existing.id === excludedId) return;
      existing.algorithmIds.forEach(algorithmId => {
        existing.cameraIds.forEach(cameraId => {
          const key = `${algorithmId}::${cameraId}`;
          if (candidateKeys.has(key)) {
            conflicts.push({
              key,
              bindingName: existing.name,
              algorithmName: getAlgorithm(algorithmId)?.name || algorithmId,
              cameraName: getCamera(cameraId)?.name || cameraId
            });
          }
        });
      });
    });

    return conflicts;
  };

  const filteredBindings = normalizedBindings.filter(binding => {
    const keyword = searchKeyword.trim().toLowerCase();
    const algorithmText = binding.algorithmIds.map(id => getAlgorithm(id)?.name || id).join(" ");
    const cameraText = binding.cameraIds.map(id => getCamera(id)?.name || id).join(" ");
    const audioText = [
      getAudioColumn(binding.alarmOutputs.audioColumn.deviceId)?.name,
      getSoundLight(binding.alarmOutputs.soundLight.deviceId)?.name,
      getAudio(binding.alarmOutputs.audioColumn.audioId)?.name
    ].filter(Boolean).join(" ");
    const textMatches = !keyword || `${binding.name} ${algorithmText} ${cameraText} ${audioText}`.toLowerCase().includes(keyword);
    const statusMatches = statusFilter === "enabled"
      ? binding.enabled
      : statusFilter === "disabled"
        ? !binding.enabled
        : true;
    return textMatches && statusMatches;
  });

  const stats = useMemo(() => {
    const enabled = normalizedBindings.filter(binding => binding.enabled);
    const activeCombos = enabled.reduce((total, binding) => total + binding.algorithmIds.length * binding.cameraIds.length, 0);
    const coveredCameras = new Set(enabled.flatMap(binding => binding.cameraIds));
    const audioColumns = new Set();
    const soundLights = new Set();
    let issueCount = 0;

    normalizedBindings.forEach(binding => {
      const { issues, warnings } = getBindingIssues({ binding, algorithmCatalog, cameraStreams, audioList, audioColumnDevices, soundLightAlarmDevices });
      if (issues.length > 0 || warnings.length > 0) issueCount += 1;
      if (binding.enabled && binding.alarmOutputs.audioColumn.enabled && binding.alarmOutputs.audioColumn.deviceId) {
        audioColumns.add(binding.alarmOutputs.audioColumn.deviceId);
      }
      if (binding.enabled && binding.alarmOutputs.soundLight.enabled && binding.alarmOutputs.soundLight.deviceId) {
        soundLights.add(binding.alarmOutputs.soundLight.deviceId);
      }
    });

    return {
      total: normalizedBindings.length,
      enabled: enabled.length,
      activeCombos,
      coveredCameras: coveredCameras.size,
      audioColumns: audioColumns.size,
      soundLights: soundLights.size,
      issueCount
    };
  }, [normalizedBindings, algorithmCatalog, cameraStreams, audioList, audioColumnDevices, soundLightAlarmDevices]);

  const openCreateModal = () => {
    setDraft(createEmptyDraft());
    setWizardStep(0);
    setFeedback(null);
    setModalVisible(true);
  };

  const openEditModal = (binding) => {
    setDraft(deepClone(normalizeBinding(binding)));
    setWizardStep(0);
    setFeedback(null);
    setModalVisible(true);
  };

  const closeModal = () => {
    setModalVisible(false);
  };

  const updateDraft = (updater) => {
    setDraft(previous => {
      const next = typeof updater === "function" ? updater(previous) : updater;
      return normalizeBinding(next);
    });
  };

  const toggleSelection = (field, id) => {
    updateDraft(previous => {
      const current = previous[field] || [];
      const exists = current.includes(id);
      const next = exists ? current.filter(item => item !== id) : [...current, id];
      return { ...previous, [field]: next };
    });
  };

  const updateTiming = (field, value) => {
    updateDraft(previous => ({
      ...previous,
      timing: { ...previous.timing, [field]: value }
    }));
  };

  const updateOutput = (type, field, value) => {
    updateDraft(previous => ({
      ...previous,
      alarmOutputs: {
        ...previous.alarmOutputs,
        [type]: { ...previous.alarmOutputs[type], [field]: value }
      }
    }));
  };

  const validateDraft = (candidate) => {
    const normalized = normalizeBinding(candidate);
    const errors = [];
    const warnings = [];

    if (!normalized.name.trim()) errors.push("请填写绑定方案名称");
    if (normalized.algorithmIds.length === 0) errors.push("至少选择一个算法");
    if (normalized.cameraIds.length === 0) errors.push("至少选择一个视频终端");
    if (normalized.algorithmIds.some(id => !getAlgorithm(id))) errors.push("绑定方案包含已删除的算法，请重新选择");
    if (normalized.cameraIds.some(id => !getCamera(id))) errors.push("绑定方案包含已删除的视频终端，请重新选择");

    if (!Number.isFinite(Number(normalized.timing.confirmDurationSeconds)) || Number(normalized.timing.confirmDurationSeconds) < 0) {
      errors.push("连续满足时长必须是大于等于 0 的数字");
    }
    if (!Number.isFinite(Number(normalized.timing.clearDurationSeconds)) || Number(normalized.timing.clearDurationSeconds) < 1) {
      errors.push("事件解除确认必须至少为 1 秒");
    }
    if (!Number.isFinite(Number(normalized.timing.confidence)) || Number(normalized.timing.confidence) < 30 || Number(normalized.timing.confidence) > 95) {
      errors.push("置信度阈值必须在 30% 到 95% 之间");
    }
    if (normalized.timing.repeatMode === "periodic" && (!Number.isInteger(Number(normalized.timing.repeatIntervalValue)) || Number(normalized.timing.repeatIntervalValue) < 1)) {
      errors.push("周期提醒间隔必须是正整数");
    }

    const audioColumn = normalized.alarmOutputs.audioColumn;
    if (audioColumn.enabled) {
      const device = getAudioColumn(audioColumn.deviceId);
      const audio = getAudio(audioColumn.audioId);
      if (!device) errors.push("音柱联动已启用，请选择音柱设备");
      if (!audio) errors.push("音柱联动已启用，请选择音频文件");
      if (device?.status === "offline") warnings.push("当前音柱离线，保存后不会自动替换设备");
    }

    const soundLight = normalized.alarmOutputs.soundLight;
    if (soundLight.enabled) {
      const device = getSoundLight(soundLight.deviceId);
      if (!device) errors.push("声光报警器联动已启用，请选择设备");
      if (device?.status === "offline") warnings.push("当前声光报警器离线，保存后不会自动替换设备");
    }

    const conflicts = getBindingConflicts(normalized, normalized.id);
    if (conflicts.length > 0) {
      conflicts.slice(0, 3).forEach(conflict => {
        errors.push(`${conflict.algorithmName} × ${conflict.cameraName} 已在方案“${conflict.bindingName}”中启用`);
      });
      if (conflicts.length > 3) errors.push(`另有 ${conflicts.length - 3} 个重复组合未展开`);
    }

    return { errors, warnings };
  };

  const getStepErrors = () => {
    if (wizardStep === 0) {
      return [
        ...(draft.name.trim() ? [] : ["请先填写绑定方案名称"]),
        ...(draft.algorithmIds.length > 0 ? [] : ["至少选择一个算法"])
      ];
    }
    if (wizardStep === 1) {
      return draft.cameraIds.length > 0 ? [] : ["至少选择一个视频终端"];
    }
    return validateDraft(draft).errors;
  };

  const handleNext = () => {
    const errors = getStepErrors();
    if (errors.length > 0) {
      setFeedback({ type: "error", message: errors[0] });
      return;
    }
    setFeedback(null);
    setWizardStep(previous => Math.min(2, previous + 1));
  };

  const handleSave = () => {
    const result = validateDraft(draft);
    if (result.errors.length > 0) {
      setFeedback({ type: "error", message: result.errors[0] });
      return;
    }

    const savedBinding = normalizeBinding({
      ...draft,
      id: draft.id || `binding-${Date.now()}`,
      name: draft.name.trim(),
      timing: {
        ...draft.timing,
        confirmDurationSeconds: Number(draft.timing.confirmDurationSeconds),
        repeatIntervalValue: Number(draft.timing.repeatIntervalValue),
        clearDurationSeconds: Number(draft.timing.clearDurationSeconds),
        confidence: Number(draft.timing.confidence)
      }
    });

    onChange(previous => savedBinding.id && previous.some(item => item.id === savedBinding.id)
      ? previous.map(item => item.id === savedBinding.id ? savedBinding : item)
      : [savedBinding, ...previous]
    );
    setFeedback({
      type: result.warnings.length > 0 ? "warning" : "success",
      message: result.warnings.length > 0 ? `保存成功：${result.warnings[0]}` : "绑定方案已保存"
    });
    setModalVisible(false);
  };

  const toggleBinding = (binding) => {
    const nextBinding = { ...binding, enabled: !binding.enabled };
    if (nextBinding.enabled) {
      const conflicts = getBindingConflicts(nextBinding, binding.id);
      if (conflicts.length > 0) {
        setFeedback({ type: "error", message: `${conflicts[0].algorithmName} × ${conflicts[0].cameraName} 已被方案“${conflicts[0].bindingName}”占用，无法启用` });
        return;
      }
    }
    onChange(previous => previous.map(item => item.id === binding.id ? nextBinding : item));
    setFeedback({ type: "success", message: nextBinding.enabled ? "绑定方案已启用" : "绑定方案已停用" });
  };

  const deleteBinding = (binding) => {
    if (!window.confirm(`确定删除绑定方案“${binding.name}”吗？该方案包含 ${binding.algorithmIds.length * binding.cameraIds.length} 个算法×摄像头组合。`)) return;
    onChange(previous => previous.filter(item => item.id !== binding.id));
    setFeedback({ type: "success", message: "绑定方案已删除" });
  };

  const renderDeviceOption = (device) => (
    <option key={device.id} value={device.id}>
      {device.name} · {getStatusLabel(device.status)}
    </option>
  );

  const renderWizardStep = () => {
    if (wizardStep === 0) {
      return (
        <div className="algorithm-wizard-selection">
          <div className="form-group">
            <label className="form-label" htmlFor="algorithm-binding-name">绑定方案名称</label>
            <input
              id="algorithm-binding-name"
              className="form-input"
              value={draft.name}
              onChange={event => updateDraft(previous => ({ ...previous, name: event.target.value }))}
              placeholder="例如：主出入口人员安全防护"
              autoFocus
            />
          </div>

          <div className="algorithm-selection-card">
            <div className="algorithm-selection-header">
              <div>
                <div className="algorithm-section-title">选择算法</div>
                <div className="algorithm-helper-text">可以同时绑定多个算法，后续会为每个算法×摄像头生成独立配置组合。</div>
              </div>
              <span className="algorithm-count-badge">已选 {draft.algorithmIds.length} 个</span>
            </div>
            <div className="algorithm-option-grid">
              {algorithmCatalog.map(algorithm => {
                const checked = draft.algorithmIds.includes(algorithm.id);
                return (
                  <label key={algorithm.id} className={`algorithm-option ${checked ? "selected" : ""}`}>
                    <input type="checkbox" checked={checked} onChange={() => toggleSelection("algorithmIds", algorithm.id)} />
                    <span className="algorithm-option-check">{checked ? "✓" : ""}</span>
                    <span className="algorithm-option-body">
                      <span className="algorithm-option-name">{algorithm.name}</span>
                      <span className="algorithm-option-meta">{algorithm.type} · {algorithm.model}</span>
                    </span>
                    <span className={`algorithm-risk-badge ${algorithm.riskLevel}`}>{algorithm.riskLevel === "fatal" ? "高危" : algorithm.riskLevel === "critical" ? "重要" : "常规"}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="algorithm-info-banner">
            <Info size={15} />
            <span>算法能力来自当前已加载模型；绑定方案决定哪些算法在哪些视频终端上实际生效。</span>
          </div>
        </div>
      );
    }

    if (wizardStep === 1) {
      return (
        <div className="algorithm-wizard-selection">
          <div className="algorithm-selection-card">
            <div className="algorithm-selection-header">
              <div>
                <div className="algorithm-section-title">选择视频终端</div>
                <div className="algorithm-helper-text">摄像头选择使用视频终端数据；不会改变 RTSP 地址和视频终端原有配置。</div>
              </div>
              <span className="algorithm-count-badge">已选 {draft.cameraIds.length} 个</span>
            </div>
            {cameraStreams.length === 0 ? (
              <div className="algorithm-empty-state">暂无可绑定的视频终端，请先在视频终端页面添加摄像头。</div>
            ) : (
              <div className="algorithm-camera-option-list">
                {cameraStreams.map(camera => {
                  const checked = draft.cameraIds.includes(camera.id);
                  const selectedAlgorithms = draft.algorithmIds.filter(algorithmId => (camera.algorithms || []).includes(algorithmId));
                  return (
                    <label key={camera.id} className={`algorithm-camera-option ${checked ? "selected" : ""}`}>
                      <input type="checkbox" checked={checked} onChange={() => toggleSelection("cameraIds", camera.id)} />
                      <span className="algorithm-option-check">{checked ? "✓" : ""}</span>
                      <span className="algorithm-camera-main">
                        <span className="algorithm-camera-name"><StatusDot status={camera.status} />{camera.name}</span>
                        <span className="algorithm-option-meta">{camera.rtspUrl || "未配置 RTSP 地址"}</span>
                        <span className="algorithm-camera-capabilities">
                          {(camera.algorithms || []).map(algorithmId => (
                            <span key={algorithmId} className={`mini-tag ${selectedAlgorithms.includes(algorithmId) ? "active" : ""}`}>
                              {getAlgorithm(algorithmId)?.name || algorithmId}
                            </span>
                          ))}
                        </span>
                      </span>
                      <span className="algorithm-camera-status" style={{ color: getStatusColor(camera.status) }}>
                        {getStatusLabel(camera.status)}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          <div className="algorithm-combination-preview">
            <div className="algorithm-preview-number">{draft.algorithmIds.length * draft.cameraIds.length}</div>
            <div>
              <div className="algorithm-preview-title">预计生成绑定组合</div>
              <div className="algorithm-helper-text">{draft.algorithmIds.length} 个算法 × {draft.cameraIds.length} 个视频终端</div>
            </div>
          </div>
        </div>
      );
    }

    const timing = draft.timing;

    return (
      <div className="algorithm-wizard-policy">
        <div className="algorithm-policy-grid single-policy-grid">
          <div className="algorithm-policy-card">
            <div className="algorithm-policy-card-title"><Clock3 size={16} />告警时序</div>
            <div className="algorithm-form-grid two-columns">
              <div className="form-group">
                <label className="form-label">连续满足时长（秒）</label>
                <input type="number" className="form-input" min="0" value={timing.confirmDurationSeconds} onChange={event => updateTiming("confirmDurationSeconds", Number(event.target.value))} />
                <div className="algorithm-field-hint">目标持续满足条件达到此时长后，才建立一条告警事件。</div>
              </div>
              <div className="form-group">
                <label className="form-label">连续消失多久后解除（秒）</label>
                <input type="number" className="form-input" min="1" value={timing.clearDurationSeconds} onChange={event => updateTiming("clearDurationSeconds", Number(event.target.value))} />
                <div className="algorithm-field-hint">镜头转动造成短暂不可见时，不立即结束当前事件。</div>
              </div>
            </div>

            <div className="form-group">
              <span className="form-label">持续事件提醒方式</span>
              <div className="algorithm-radio-row">
                <label className={`algorithm-radio-card ${timing.repeatMode === "once" ? "selected" : ""}`}>
                  <input type="radio" name="repeatMode" checked={timing.repeatMode === "once"} onChange={() => updateTiming("repeatMode", "once")} />
                  <span><strong>仅首次报警</strong><small>确认后只联动一次，事件结束后重新武装。</small></span>
                </label>
                <label className={`algorithm-radio-card ${timing.repeatMode === "periodic" ? "selected" : ""}`}>
                  <input type="radio" name="repeatMode" checked={timing.repeatMode === "periodic"} onChange={() => updateTiming("repeatMode", "periodic")} />
                  <span><strong>按周期重复提醒</strong><small>同一持续事件按间隔提醒，不重复生成告警记录。</small></span>
                </label>
              </div>
            </div>

            {timing.repeatMode === "periodic" && (
              <div className="algorithm-period-row">
                <span className="form-label" style={{ marginBottom: 0 }}>重复提醒间隔</span>
                <input type="number" className="form-input" min="1" value={timing.repeatIntervalValue} onChange={event => updateTiming("repeatIntervalValue", Number(event.target.value))} />
                <select className="form-select" value={timing.repeatIntervalUnit} onChange={event => updateTiming("repeatIntervalUnit", event.target.value)}>
                  <option value="minute">分钟</option>
                  <option value="hour">小时</option>
                </select>
              </div>
            )}

            <div className="algorithm-form-grid single-field-grid">
              <div className="form-group">
                <label className="form-label">置信度阈值（{timing.confidence}%）</label>
                <input type="range" min="30" max="95" value={timing.confidence} onChange={event => updateTiming("confidence", Number(event.target.value))} style={{ width: "100%", marginTop: "11px" }} />
              </div>
            </div>
          </div>
        </div>

        <div className="algorithm-policy-grid output-grid">
          <div className={`algorithm-policy-card output-card ${draft.alarmOutputs.audioColumn.enabled ? "enabled" : ""}`}>
            <div className="algorithm-output-header">
              <div className="algorithm-policy-card-title"><Volume2 size={16} />音柱联动</div>
              <Switch checked={draft.alarmOutputs.audioColumn.enabled} onChange={event => updateOutput("audioColumn", "enabled", event.target.checked)} label={draft.alarmOutputs.audioColumn.enabled ? "已启用" : "未启用"} />
            </div>
            <div className="algorithm-form-grid two-columns">
              <div className="form-group">
                <label className="form-label">音柱设备</label>
                <select className="form-select" disabled={!draft.alarmOutputs.audioColumn.enabled} value={draft.alarmOutputs.audioColumn.deviceId} onChange={event => updateOutput("audioColumn", "deviceId", event.target.value)}>
                  <option value="">请选择音柱设备</option>
                  {audioColumnDevices.map(renderDeviceOption)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">音频文件</label>
                <select className="form-select" disabled={!draft.alarmOutputs.audioColumn.enabled} value={draft.alarmOutputs.audioColumn.audioId} onChange={event => updateOutput("audioColumn", "audioId", event.target.value)}>
                  <option value="">请选择音频文件</option>
                  {audioList.map(audio => <option key={audio.id} value={audio.id}>{audio.name} · {audio.duration}</option>)}
                </select>
              </div>
            </div>
            <div className="algorithm-output-footer">
              <span>支持手动选择设备和音频文件</span>
              <button type="button" className="btn btn-secondary btn-sm" disabled={!draft.alarmOutputs.audioColumn.audioId} onClick={() => onPlayAudio?.(draft.alarmOutputs.audioColumn.audioId)}><Volume2 size={13} />试听</button>
            </div>
          </div>

          <div className={`algorithm-policy-card output-card ${draft.alarmOutputs.soundLight.enabled ? "enabled danger" : ""}`}>
            <div className="algorithm-output-header">
              <div className="algorithm-policy-card-title"><Bell size={16} />声光报警器联动</div>
              <Switch checked={draft.alarmOutputs.soundLight.enabled} onChange={event => updateOutput("soundLight", "enabled", event.target.checked)} label={draft.alarmOutputs.soundLight.enabled ? "已启用" : "未启用"} />
            </div>
            <div className="form-group">
              <label className="form-label">声光报警器设备</label>
              <select className="form-select" disabled={!draft.alarmOutputs.soundLight.enabled} value={draft.alarmOutputs.soundLight.deviceId} onChange={event => updateOutput("soundLight", "deviceId", event.target.value)}>
                <option value="">请选择声光报警器</option>
                {soundLightAlarmDevices.map(renderDeviceOption)}
              </select>
            </div>
          </div>
        </div>

      </div>
    );
  };

  const hasActiveFilters = Boolean(searchKeyword.trim()) || statusFilter !== "enabled";
  const onlineIoTDevices = iotDevices.filter(device => device.status === 1 || device.status === "online" || device.status === "active").length;
  const overviewCards = [
    { label: "绑定方案", value: stats.total, note: `${stats.enabled} 个已启用`, tone: "neutral", Icon: Settings2 },
    { label: "生效组合", value: stats.activeCombos, note: "算法 × 视频终端", tone: "primary", Icon: Layers },
    { label: "覆盖摄像头", value: stats.coveredCameras, note: "当前启用方案", tone: "success", Icon: Camera },
    { label: "联动输出", value: stats.audioColumns + stats.soundLights, note: `${stats.audioColumns} 音柱 · ${stats.soundLights} 声光`, tone: "warning", Icon: Bell },
    { label: "物联终端", value: iotDevices.length, note: `${onlineIoTDevices} 个在线`, tone: "success", Icon: Radio }
  ];
  const renderFeedback = (extraClass = "") => feedback && (
    <div className={`algorithm-feedback ${feedback.type} ${extraClass}`.trim()} role="status">
      <span>{feedback.type === "success" ? <CheckCircle2 size={15} /> : feedback.type === "warning" ? <Info size={15} /> : <AlertTriangle size={15} />}</span>
      <span>{feedback.message}</span>
      <button type="button" aria-label="关闭提示" onClick={() => setFeedback(null)}><X size={13} /></button>
    </div>
  );

  return (
    <div className="algorithm-binding-manager">
      <div className="algorithm-overview-grid">
        {overviewCards.map(({ label, value, note, tone, Icon }) => (
          <div key={label} className={`algorithm-overview-card ${tone}`}>
            <div className="algorithm-overview-card-top">
              <span className="algorithm-overview-label">{label}</span>
              <span className="algorithm-overview-icon"><Icon size={14} /></span>
            </div>
            <strong>{value}</strong>
            <small>{note}</small>
          </div>
        ))}
      </div>

      {!modalVisible && renderFeedback()}

      <div className="tech-card algorithm-toolbar-card">
        <div className="algorithm-toolbar-heading">
          <div className="algorithm-toolbar-title-block">
            <div className="card-title"><Settings2 size={16} style={{ color: "var(--color-primary)" }} />绑定方案列表</div>
            <div className="algorithm-toolbar-description">按方案、算法、视频终端或联动设备快速定位配置。</div>
          </div>
          <div className="algorithm-toolbar-controls">
            <div className="algorithm-search-box"><Search size={14} /><input type="text" aria-label="搜索绑定方案" placeholder="搜索方案、算法、视频终端或设备" value={searchKeyword} onChange={event => setSearchKeyword(event.target.value)} /></div>
            <select className="form-select" aria-label="绑定方案状态筛选" value={statusFilter} onChange={event => setStatusFilter(event.target.value)}><option value="all">全部</option><option value="enabled">运行中</option><option value="disabled">已停用</option></select>
            <span className="algorithm-result-count">显示 {filteredBindings.length} / {normalizedBindings.length} 个方案</span>
          </div>
          <div className="algorithm-toolbar-actions">
            {hasActiveFilters && <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setSearchKeyword(""); setStatusFilter("enabled"); }}><RotateCcw size={13} />清除筛选</button>}
            <button type="button" className="btn btn-primary btn-sm" onClick={openCreateModal}><Plus size={14} />配置新绑定</button>
          </div>
        </div>
      </div>

      <div className="algorithm-binding-list">
        {filteredBindings.length === 0 ? (
          <div className="tech-card algorithm-empty-state large"><Settings2 size={34} /><strong>暂无匹配的绑定方案</strong><span>可以调整筛选条件，或创建一个新的算法绑定方案。</span></div>
        ) : filteredBindings.map((binding, index) => {
          const audioColumn = binding.alarmOutputs.audioColumn;
          const soundLight = binding.alarmOutputs.soundLight;
          return (
            <div key={binding.id} className={`tech-card algorithm-binding-card ${binding.enabled ? "active" : "disabled"}`}>
              <div className="algorithm-binding-index" aria-label={`第 ${index + 1} 个绑定方案`}>{String(index + 1).padStart(2, "0")}</div>
              <div className="algorithm-binding-card-header">
                <div className="algorithm-binding-title-group">
                  <Switch checked={binding.enabled} ariaLabel={`${binding.name || "绑定方案"}${binding.enabled ? "已启用" : "已停用"}，点击切换`} onChange={() => toggleBinding(binding)} />
                  <div className="algorithm-binding-name">{binding.name || "未命名绑定方案"}</div>
                </div>
                <div className="algorithm-binding-actions">
                  <span className={`algorithm-status-pill ${binding.enabled ? "active" : "disabled"}`}>{binding.enabled ? "运行中" : "已停用"}</span>
                  <button type="button" className="icon-btn" title="编辑" aria-label={`编辑${binding.name || "绑定方案"}`} onClick={() => openEditModal(binding)}><Edit3 size={15} /></button>
                  <button type="button" className="icon-btn danger" title="删除" aria-label={`删除${binding.name || "绑定方案"}`} onClick={() => deleteBinding(binding)}><Trash2 size={15} /></button>
                </div>
              </div>
              <div className="algorithm-binding-card-content">
                <div className="algorithm-binding-column">
                  <span className="algorithm-binding-column-label">绑定算法</span>
                  <div className="algorithm-tag-list">{binding.algorithmIds.map(id => <span key={id} className="binding-tag purple">{getAlgorithm(id)?.name || <>{id}（已删除）</>}</span>)}</div>
                  <small>共 {binding.algorithmIds.length} 个算法</small>
                </div>
                <div className="algorithm-binding-column">
                  <span className="algorithm-binding-column-label">视频终端</span>
                  <div className="algorithm-tag-list">{binding.cameraIds.map(id => <span key={id} className="binding-tag blue">{getCamera(id)?.name || <>{id}（已删除）</>}</span>)}</div>
                  <small>共 {binding.cameraIds.length} 个视频终端</small>
                </div>
                <div className="algorithm-binding-column">
                  <span className="algorithm-binding-column-label">默认阈值</span>
                  <strong>{binding.timing.confidence}%</strong>
                  <small>所有绑定组合统一使用该阈值</small>
                </div>
                <div className="algorithm-binding-column">
                  <span className="algorithm-binding-column-label">联动输出</span>
                  <div className="algorithm-output-summary">{audioColumn.enabled && <span><Volume2 size={12} />{getAudioColumn(audioColumn.deviceId)?.name || "音柱缺失"}</span>}{soundLight.enabled && <span><Bell size={12} />{getSoundLight(soundLight.deviceId)?.name || "声光设备缺失"}</span>}{!audioColumn.enabled && !soundLight.enabled && <span className="text-muted">仅记录，不联动</span>}</div>
                  {audioColumn.enabled && <small>{getAudio(audioColumn.audioId)?.name || "音频文件缺失"}</small>}
                  {soundLight.enabled && <small>{getSoundLight(soundLight.deviceId)?.builtInAudio || "设备内置音频不可用"}</small>}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {modalVisible && (
        <div className="algorithm-modal-overlay">
          <div className="algorithm-modal">
            <div className="algorithm-modal-header"><div><div className="algorithm-modal-title">{draft.id ? "编辑算法绑定方案" : "新建算法绑定方案"}</div><div className="algorithm-modal-subtitle">先选择算法和视频终端，再配置告警时序与现场联动输出。</div></div><button type="button" className="icon-btn" aria-label="关闭绑定方案编辑器" title="关闭" onClick={closeModal}><X size={17} /></button></div>
            <div className="algorithm-stepper">{["选择算法", "选择视频终端", "配置策略"].map((label, index) => <div key={label} className={`algorithm-step ${wizardStep === index ? "current" : wizardStep > index ? "completed" : ""}`}><span>{wizardStep > index ? "✓" : index + 1}</span><strong>{label}</strong>{index < 2 && <i />}</div>)}</div>
            {renderFeedback("algorithm-modal-feedback")}
            <div className="algorithm-modal-body">{renderWizardStep()}</div>
            <div className="algorithm-modal-footer"><button type="button" className="btn btn-secondary btn-sm" onClick={closeModal}>取消</button><div style={{ display: "flex", gap: "8px" }}>{wizardStep > 0 && <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setFeedback(null); setWizardStep(previous => previous - 1); }}>上一步</button>}{wizardStep < 2 ? <button type="button" className="btn btn-primary btn-sm" onClick={handleNext}>下一步<ChevronRightIcon /></button> : <button type="button" className="btn btn-primary btn-sm" onClick={handleSave}><Save size={13} />保存绑定方案</button>}</div></div>
          </div>
        </div>
      )}
    </div>
  );
}

const ChevronRightIcon = () => <span style={{ fontSize: "16px", lineHeight: 1 }}>›</span>;
