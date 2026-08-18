import React, { useState } from "react";
import { Workflow, Plus, Trash2, Cpu, CheckCircle2, Calendar, Clock, AlertTriangle, Volume2 } from "lucide-react";

export default function Rules({ 
  rules, 
  setRules, 
  iotDevices, 
  cameraStreams, 
  activeRelays 
}) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [successMsg, setSuccessMsg] = useState(false);

  // Form states
  const [ruleName, setRuleName] = useState("");
  const [ruleType, setRuleType] = useState("telemetry"); // telemetry or cron
  
  // Telemetry trigger states
  const [trigSource, setTrigSource] = useState("");
  const [trigMetric, setTrigMetric] = useState("");
  const [op, setOp] = useState(">");
  const [thresh, setThresh] = useState("");

  // Cron schedule builder states
  const [cronSec, setCronSec] = useState("*/5");
  const [cronMin, setCronMin] = useState("*");
  const [cronHour, setCronHour] = useState("*");
  const [cronDay, setCronDay] = useState("*");
  const [cronMonth, setCronMonth] = useState("*");
  const [cronWeek, setCronWeek] = useState("?");

  // Action states
  const [actTarget, setActTarget] = useState("");
  const [actValue, setActValue] = useState("true");
  const [isAudioWarn, setIsAudioWarn] = useState(false);
  const [selectedAudio, setSelectedAudio] = useState("未戴安全帽语音播报.mp3");
  const [delaySec, setDelaySec] = useState(0);

  const handleDeleteRule = (id) => {
    setRules(prev => prev.filter(r => r.id !== id));
  };

  const handleToggleRule = (id) => {
    setRules(prev => prev.map(r => {
      if (r.id === id) {
        return { ...r, enabled: !r.enabled };
      }
      return r;
    }));
  };

  const handleAddRuleSubmit = (e) => {
    e.preventDefault();
    if (!ruleName || (ruleType === "telemetry" && !trigSource) || !actTarget) return;

    let computedTriggerExpr = "";
    if (ruleType === "cron") {
      computedTriggerExpr = `Cron: ${cronSec} ${cronMin} ${cronHour} ${cronDay} ${cronMonth} ${cronWeek}`;
    } else {
      const devName = iotDevices.find(d => d.id === trigSource)?.name || trigSource;
      computedTriggerExpr = `IF ${devName}.${trigMetric} ${op} ${thresh}`;
    }

    const newRule = {
      id: `rule-${Date.now()}`,
      name: ruleName,
      enabled: true,
      triggerType: ruleType,
      triggerSource: ruleType === "cron" ? "timer" : trigSource,
      triggerMetric: ruleType === "cron" ? "cron_tick" : trigMetric,
      operator: ruleType === "cron" ? "schedule" : op,
      threshold: ruleType === "cron" ? computedTriggerExpr : Number(thresh),
      actionType: "relay",
      actionTarget: actTarget,
      actionValue: actValue === "true",
      isAudio: isAudioWarn,
      audioBind: selectedAudio,
      delay: Number(delaySec),
      lastTriggered: "无"
    };

    setRules(prev => [...prev, newRule]);
    setSuccessMsg(true);
    setTimeout(() => {
      setSuccessMsg(false);
      setShowAddForm(false);
      setRuleName("");
      setThresh("");
    }, 1200);
  };

  const getRuleIcon = (type) => {
    return type === "cron" ? <Clock size={16} style={{ color: "var(--color-purple)" }} /> : <Workflow size={16} style={{ color: "var(--color-primary)" }} />;
  };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1.2fr 0.8fr", gap: "24px", alignItems: "start" }}>
      {/* Left side: Rules table list */}
      <div className="tech-card" style={{ display: "flex", flexDirection: "column" }}>
        <div className="card-header">
          <div className="card-title">
            <Workflow size={16} style={{ color: "var(--color-primary)" }} />
            <span>网关规则引擎列表 ({rules.length} 条)</span>
          </div>
          <div className="card-actions">
            <button className="btn btn-primary btn-sm" onClick={() => setShowAddForm(true)}>
              <Plus size={14} />
              <span>新建联动规则</span>
            </button>
          </div>
        </div>

        <p style={{ color: "var(--text-secondary)", fontSize: "13px", marginBottom: "16px" }}>
          边缘智算平台 规则引擎包含<b>条件联动规则</b>与<b>定时 Cron 任务规则</b>。支持对数据采集点越限、AI视觉事件进行综合计算，控制继电器数字输出 (DO)，并可联动本地扬声器播报警报音频。
        </p>

        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          {rules.map(rule => (
            <div 
              key={rule.id} 
              className="tech-card" 
              style={{
                padding: "16px",
                backgroundColor: "var(--bg-input)",
                border: "1px solid var(--border-light)",
                display: "flex",
                flexDirection: "column",
                gap: "12px",
                opacity: rule.enabled ? 1 : 0.65
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  {getRuleIcon(rule.triggerType)}
                  <h3 style={{ fontSize: "14px", fontWeight: "600" }}>{rule.name}</h3>
                  <span style={{
                    fontSize: "10px",
                    padding: "2px 6px",
                    backgroundColor: rule.triggerType === "cron" ? "rgba(139, 92, 246, 0.08)" : "rgba(2, 132, 199, 0.08)",
                    color: rule.triggerType === "cron" ? "var(--color-purple)" : "var(--color-primary)",
                    borderRadius: "4px",
                    fontWeight: "bold"
                  }}>
                    {rule.triggerType === "cron" ? "定时规则 (Cron)" : "条件规则 (IF-THEN)"}
                  </span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                  <label className="switch-label">
                    <input type="checkbox" checked={rule.enabled} onChange={() => handleToggleRule(rule.id)} />
                    <span className="switch-control"></span>
                  </label>
                  <button onClick={() => handleDeleteRule(rule.id)} style={{ background: "transparent", border: "none", color: "var(--color-danger)", cursor: "pointer" }}>
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              {/* Graphic wiring path */}
              <div style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                backgroundColor: "#ffffff",
                padding: "10px 14px",
                borderRadius: "6px",
                border: "1px solid var(--border-light)",
                flexWrap: "wrap",
                fontSize: "12px"
              }}>
                <div style={{ padding: "2px 6px", backgroundColor: "rgba(2, 132, 199, 0.08)", color: "var(--color-primary)", borderRadius: "4px", fontWeight: "bold" }}>IF</div>
                <span style={{ fontFamily: "var(--font-mono)", fontWeight: "bold", color: "var(--color-danger)" }}>
                  {rule.triggerType === "cron" ? rule.threshold : `${rule.triggerMetric} ${rule.operator} ${rule.threshold}`}
                </span>

                <div style={{ width: "16px", height: "1px", backgroundColor: "var(--border-color)", position: "relative" }}>
                  <div style={{ position: "absolute", right: -4, top: -3, border: "4px solid transparent", borderLeftColor: "var(--border-color)" }}></div>
                </div>

                <div style={{ padding: "2px 6px", backgroundColor: "rgba(245, 158, 11, 0.08)", color: "var(--color-warning)", borderRadius: "4px", fontWeight: "bold" }}>THEN</div>
                <span style={{ fontWeight: "600", color: "var(--color-success)" }}>
                  联动继电器【{activeRelays.find(r => r.id === rule.actionTarget)?.name || rule.actionTarget}】
                </span>

                {rule.isAudio && (
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontSize: "11px", color: "var(--color-primary)" }}>
                    <Volume2 size={12} />
                    <span>播报:{rule.audioBind}</span>
                  </span>
                )}
                {rule.delay > 0 && <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>[延时 {rule.delay}s]</span>}
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "11px", color: "var(--text-muted)" }}>
                <span>最近触发时间: {rule.lastTriggered}</span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                  <span className={`indicator-dot ${rule.enabled ? "online" : "offline"}`}></span>
                  <span>{rule.enabled ? "规则就绪" : "配置禁用"}</span>
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right side: Rule composer with Cron Generator */}
      <div className="tech-card" style={{ display: "flex", flexDirection: "column" }}>
        <div className="card-header">
          <div className="card-title">
            <Plus size={16} style={{ color: "var(--color-success)" }} />
            <span>智能联动规则创建器</span>
          </div>
        </div>

        <form onSubmit={handleAddRuleSubmit} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <div className="form-group">
            <span className="form-label">规则命名</span>
            <input type="text" className="form-input" placeholder="如: 温度过高自动排气" value={ruleName} onChange={e => setRuleName(e.target.value)} required />
          </div>

          <div className="form-group">
            <span className="form-label">触发机制</span>
            <select className="form-select" value={ruleType} onChange={e => setRuleType(e.target.value)}>
              <option value="telemetry">条件联动机制 (Telemetry Threshold)</option>
              <option value="cron">Cron 定时器机制 (Time cron job)</option>
            </select>
          </div>

          {/* TELEMETRY CONFIGS */}
          {ruleType === "telemetry" && (
            <>
              <div className="form-group">
                <span className="form-label">选择采集源设备</span>
                <select className="form-select" value={trigSource} onChange={e => { setTrigSource(e.target.value); const dev = iotDevices.find(d => d.id === e.target.value); if(dev && dev.metrics.length > 0) setTrigMetric(dev.metrics[0].key); }} required>
                  <option value="">-- 请选择数据源 --</option>
                  {iotDevices.map(d => <option key={d.id} value={d.id}>{d.name} ({d.protocol})</option>)}
                </select>
              </div>

              {trigSource && (
                <div style={{ display: "grid", gridTemplateColumns: "1.2fr 0.8fr 1fr", gap: "10px" }}>
                  <div className="form-group">
                    <span className="form-label">监测属性</span>
                    <select className="form-select" value={trigMetric} onChange={e => setTrigMetric(e.target.value)}>
                      {iotDevices.find(d => d.id === trigSource)?.metrics.map(m => <option key={m.key} value={m.key}>{m.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <span className="form-label">比较符</span>
                    <select className="form-select" value={op} onChange={e => setOp(e.target.value)}>
                      <option value=">">大于 (&gt;)</option>
                      <option value="<">小于 (&lt;)</option>
                      <option value="=">等于 (=)</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <span className="form-label">限制数值</span>
                    <input type="text" className="form-input" placeholder="40" value={thresh} onChange={e => setThresh(e.target.value)} required />
                  </div>
                </div>
              )}
            </>
          )}

          {/* CRON EXPRESSION GENERATOR */}
          {ruleType === "cron" && (
            <div style={{ padding: "12px", backgroundColor: "var(--bg-app)", borderRadius: "8px", border: "1.5px dashed var(--color-purple)", display: "flex", flexDirection: "column", gap: "10px" }}>
              <div style={{ fontSize: "12px", fontWeight: "bold", color: "var(--color-purple)" }}>● Cron 表达式生成器 (Cron Generator)</div>
              
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "8px" }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <span className="form-label" style={{ fontSize: "11px" }}>秒 (Seconds)</span>
                  <select className="form-select" value={cronSec} onChange={e => setCronSec(e.target.value)} style={{ height: "30px", fontSize: "11px" }}>
                    <option value="*">每秒 (*)</option>
                    <option value="*/5">每5秒 (*/5)</option>
                    <option value="0">0秒 (整分)</option>
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <span className="form-label" style={{ fontSize: "11px" }}>分 (Minutes)</span>
                  <select className="form-select" value={cronMin} onChange={e => setCronMin(e.target.value)} style={{ height: "30px", fontSize: "11px" }}>
                    <option value="*">每分 (*)</option>
                    <option value="*/10">每10分 (*/10)</option>
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <span className="form-label" style={{ fontSize: "11px" }}>时 (Hours)</span>
                  <select className="form-select" value={cronHour} onChange={e => setCronHour(e.target.value)} style={{ height: "30px", fontSize: "11px" }}>
                    <option value="*">每小时 (*)</option>
                    <option value="0">整点 (0)</option>
                  </select>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "8px" }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <span className="form-label" style={{ fontSize: "11px" }}>日 (Day)</span>
                  <input type="text" className="form-input" value={cronDay} onChange={e => setCronDay(e.target.value)} style={{ height: "30px", fontSize: "11px", padding: "0 6px" }} />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <span className="form-label" style={{ fontSize: "11px" }}>月 (Month)</span>
                  <input type="text" className="form-input" value={cronMonth} onChange={e => setCronMonth(e.target.value)} style={{ height: "30px", fontSize: "11px", padding: "0 6px" }} />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <span className="form-label" style={{ fontSize: "11px" }}>周 (Week)</span>
                  <input type="text" className="form-input" value={cronWeek} onChange={e => setCronWeek(e.target.value)} style={{ height: "30px", fontSize: "11px", padding: "0 6px" }} />
                </div>
              </div>

              <div style={{ backgroundColor: "#ffffff", padding: "8px", borderRadius: "4px", fontSize: "12px", border: "1px solid var(--border-light)" }}>
                <span style={{ fontWeight: "600" }}>通配符表达式:</span>
                <code style={{ marginLeft: "8px", color: "var(--color-purple)", fontSize: "12px", fontWeight: "bold" }}>
                  {cronSec} {cronMin} {cronHour} {cronDay} {cronMonth} {cronWeek}
                </code>
              </div>
            </div>
          )}

          {/* ACTIONS (THEN) */}
          <hr style={{ border: "none", borderTop: "1px solid var(--border-light)" }} />

          <div className="form-group">
            <span className="form-label">联动目标继电器 DO</span>
            <select className="form-select" value={actTarget} onChange={e => setActTarget(e.target.value)} required>
              <option value="">-- 请选择动作继电器 --</option>
              {activeRelays.map(r => <option key={r.id} value={r.id}>DO: {r.name} ({r.pin})</option>)}
            </select>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <div className="form-group">
              <span className="form-label">继电器状态</span>
              <select className="form-select" value={actValue} onChange={e => setActValue(e.target.value)}>
                <option value="true">开启 (接通继电器)</option>
                <option value="false">关闭 (断开继电器)</option>
              </select>
            </div>
            <div className="form-group">
              <span className="form-label">联动执行延迟 (秒)</span>
              <input type="number" className="form-input" value={delaySec} onChange={e => setDelaySec(e.target.value)} min="0" />
            </div>
          </div>

          <div className="form-group">
            <label className="switch-label">
              <input type="checkbox" checked={isAudioWarn} onChange={e => setIsAudioWarn(e.target.checked)} />
              <span className="switch-control"></span>
              <span>同步联动扬声器声音警报 (声音告警)</span>
            </label>
          </div>

          {isAudioWarn && (
            <div className="form-group">
              <span className="form-label">选择警报播报音频</span>
              <select className="form-select" value={selectedAudio} onChange={e => setSelectedAudio(e.target.value)}>
                <option value="未戴安全帽语音播报.mp3">未戴安全帽语音播报.mp3</option>
                <option value="明火烟雾自动闭合.mp3">明火烟雾自动闭合.mp3</option>
              </select>
            </div>
          )}

          <button type="submit" className="btn btn-primary" style={{ width: "100%", marginTop: "8px" }}>添加并启用联动规则</button>

          {successMsg && (
            <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "var(--color-success)", justifyContent: "center", marginTop: "8px", fontWeight: "bold" }}>
              <CheckCircle2 size={14} />
              <span>逻辑联动规则创建成功！</span>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
