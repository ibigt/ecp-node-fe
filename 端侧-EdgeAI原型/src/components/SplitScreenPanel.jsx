import { useEffect, useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  Maximize2,
  PlayCircle,
  Search,
  Sliders,
  Tv,
  Video,
  X
} from "lucide-react";

const getCameraId = (device, channel) => (
  channel?.cameraId
  || channel?.parentCameraId
  || device?.cameraId
  || device?.id?.replace("dev-camera-", "cam-")
  || null
);

const getChannelProtocolConfig = channel => channel?.protocol_config || {};

const getChannelRtsp = (channel, camera) => {
  const protocolConfig = getChannelProtocolConfig(channel);
  if (camera?.rtspUrl) return camera.rtspUrl;
  if (protocolConfig.rtspUrl) return protocolConfig.rtspUrl;
  if (protocolConfig.url) return protocolConfig.url;

  const endpoint = protocolConfig.ip || camera?.endpoint || "";
  const port = protocolConfig.port || camera?.port || "554";
  return endpoint ? `rtsp://${endpoint}:${port}/live/main` : "RTSP 原型流";
};

const getChannelPreview = channel => {
  const protocolConfig = getChannelProtocolConfig(channel);
  return protocolConfig.play_url || protocolConfig.preview_url || "/factory_surveillance.png";
};

const getConfidenceText = object => {
  const rawValue = object?.score ?? object?.confidence;
  if (rawValue === undefined || rawValue === null || rawValue === "") return "--";
  const value = Number(rawValue);
  if (Number.isNaN(value)) return "--";
  const normalizedValue = value > 1 ? value : value * 100;
  return `${Math.round(normalizedValue)}%`;
};

export default function SplitScreenPanel({
  iotDevices = [],
  cameraStreams = [],
  compact = false,
  id
}) {
  const [playType, setPlayType] = useState(4);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [playList, setPlayList] = useState([]);
  const [expandedTreeNodes, setExpandedTreeNodes] = useState({});
  const [channelSearchKeyword, setChannelSearchKeyword] = useState("");
  const [aiVisualEnabled, setAiVisualEnabled] = useState(false);
  const [currentTimeStr, setCurrentTimeStr] = useState(new Date().toLocaleTimeString());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTimeStr(new Date().toLocaleTimeString());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const videoDevices = useMemo(
    () => iotDevices.filter(device => device.driver_protocol === 1),
    [iotDevices]
  );
  const availableChannelIds = useMemo(
    () => new Set(videoDevices.flatMap(device => (device.metrics || []).map(channel => channel.id))),
    [videoDevices]
  );
  const activePlayList = useMemo(
    () => playList.filter(item => availableChannelIds.has(item.id)),
    [availableChannelIds, playList]
  );
  const filteredVideoDevices = useMemo(() => {
    const normalizedKeyword = channelSearchKeyword.trim().toLowerCase();
    if (!normalizedKeyword) return videoDevices;

    return videoDevices.map(device => {
      const cameraId = getCameraId(device);
      const camera = cameraStreams.find(stream => stream.id === cameraId);
      const deviceText = [
        device.name,
        device.protocol,
        device.camera_access_protocol,
        device.address,
        camera?.accessProtocol,
        camera?.endpoint,
        camera?.streamProtocol
      ].filter(Boolean).join(" ").toLowerCase();
      const matchingMetrics = (device.metrics || []).filter(channel => [
        channel.describe,
        channel.identifier,
        channel.id,
        channel.protocol_config?.stream_protocol
      ].filter(Boolean).join(" ").toLowerCase().includes(normalizedKeyword));

      if (deviceText.includes(normalizedKeyword)) return device;
      if (matchingMetrics.length > 0) return { ...device, metrics: matchingMetrics };
      return null;
    }).filter(Boolean);
  }, [channelSearchKeyword, cameraStreams, videoDevices]);

  const handleChannelSearchChange = value => {
    setChannelSearchKeyword(value);
    const normalizedKeyword = value.trim().toLowerCase();
    if (!normalizedKeyword) return;

    setExpandedTreeNodes(previous => {
      const next = { ...previous };
      videoDevices.forEach(device => {
        const cameraId = getCameraId(device);
        const camera = cameraStreams.find(stream => stream.id === cameraId);
        const searchableText = [
          device.name,
          device.protocol,
          device.address,
          camera?.endpoint,
          camera?.streamProtocol,
          ...(device.metrics || []).flatMap(channel => [
            channel.describe,
            channel.identifier,
            channel.id
          ])
        ].filter(Boolean).join(" ").toLowerCase();
        if (searchableText.includes(normalizedKeyword)) next[device.id] = true;
      });
      return next;
    });
  };

  const toggleTreeNode = nodeId => {
    setExpandedTreeNodes(previous => ({
      ...previous,
      [nodeId]: !previous[nodeId]
    }));
  };

  const handleNodeClick = (channel, device) => {
    if (activePlayList.some(stream => stream.id === channel.id)) {
      alert("请勿重复添加此视频通道信号！");
      return;
    }
    if (activePlayList.length >= playType) {
      alert(`当前分屏模式为 ${playType} 分屏，播放通道已达最大上限！请先关闭其它画面。`);
      return;
    }

    const cameraId = getCameraId(device, channel);
    const camera = cameraStreams.find(stream => stream.id === cameraId);
    setPlayList(previous => [...previous, {
      id: channel.id,
      cameraId,
      name: channel.describe || channel.name || "未命名通道",
      rtsp: getChannelRtsp(channel, camera),
      src: getChannelPreview(channel)
    }]);
  };

  const setPlayLayout = size => {
    setPlayType(size);
    setPlayList(previous => previous.slice(0, size));
    if (size !== 1) setAiVisualEnabled(false);
  };

  const closeVideoItem = streamId => {
    setPlayList(previous => previous.filter(stream => stream.id !== streamId));
  };

  return (
    <div
      id={id}
      className={`split-screen-layout-container ${compact ? "split-screen-layout-compact" : ""}`}
      style={{
        display: "flex",
        ...(compact ? {} : { height: "calc(100vh - 180px)" }),
        gap: "16px",
        backgroundColor: "#030712",
        padding: compact ? "10px" : "16px",
        borderRadius: "12px",
        border: "1px solid #1e293b",
        color: "#e2e8f0",
        fontFamily: "var(--font-sans, sans-serif)",
        overflow: "hidden"
      }}
    >
      <div className="split-channel-tree" style={{
        width: compact ? "205px" : "250px",
        minWidth: compact ? "205px" : "250px",
        backgroundColor: "#090d16",
        borderRadius: "8px",
        padding: compact ? "10px" : "16px",
        border: "1px solid #1e293b",
        display: "flex",
        flexDirection: "column",
        gap: compact ? "8px" : "12px",
        overflowY: "auto"
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px", borderBottom: "1px solid #1e293b", paddingBottom: compact ? "8px" : "10px" }}>
          <Sliders size={15} style={{ color: "#38bdf8" }} />
          <span style={{ fontWeight: "bold", fontSize: compact ? "12px" : "14px", color: "#f8fafc" }}>视频流设备通道树</span>
        </div>

        <label className="split-channel-search">
          <Search size={13} />
          <input
            value={channelSearchKeyword}
            onChange={event => handleChannelSearchChange(event.target.value)}
            placeholder="搜索终端或视频通道"
            aria-label="搜索终端或视频通道"
          />
          {channelSearchKeyword && (
            <button type="button" onClick={() => setChannelSearchKeyword("")} title="清空搜索">
              <X size={12} />
            </button>
          )}
        </label>

        <div className="split-ai-toggle-row">
          <div>
            <strong>AI实时识别</strong>
            {playType === 1 && <small>单屏模式下实时叠加识别框</small>}
          </div>
          <label className={`switch-label ${playType !== 1 ? "is-disabled" : ""}`} title={playType === 1 ? "切换 AI 实时识别" : undefined}>
            <input
              type="checkbox"
              checked={aiVisualEnabled}
              disabled={playType !== 1}
              onChange={event => setAiVisualEnabled(event.target.checked)}
            />
            <span className="switch-control"></span>
          </label>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
          {filteredVideoDevices.map(device => {
            const isExpanded = !!expandedTreeNodes[device.id];
            return (
              <div key={device.id} style={{ display: "flex", flexDirection: "column" }}>
                <div
                  onClick={() => toggleTreeNode(device.id)}
                  className="tree-node-item"
                  style={{ fontWeight: "600", color: "#cbd5e1" }}
                >
                  {isExpanded ? <ChevronDown size={14} style={{ marginRight: "6px" }} /> : <ChevronRight size={14} style={{ marginRight: "6px" }} />}
                  <Video size={13} style={{ marginRight: "8px", color: "#0284c7" }} />
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{device.name}</span>
                </div>

                {isExpanded && (
                  <div style={{ paddingLeft: "20px", display: "flex", flexDirection: "column", gap: "2px", borderLeft: "1px dashed #334155", marginLeft: "16px", marginTop: "4px" }}>
                    {(device.metrics || []).map(channel => {
                      const channelWithCamera = {
                        ...channel,
                        cameraId: channel.cameraId || device.cameraId || device.id.replace("dev-camera-", "cam-")
                      };
                      const isPlayingThis = activePlayList.some(stream => stream.id === channel.id);
                      return (
                        <div
                          key={channel.id}
                          onClick={() => handleNodeClick(channelWithCamera, device)}
                          className={`tree-node-item ${isPlayingThis ? "active" : ""}`}
                          style={{ fontSize: "12px" }}
                        >
                          <PlayCircle size={12} style={{ marginRight: "6px" }} />
                          <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{channel.describe}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
          {filteredVideoDevices.length === 0 && <div className="split-tree-empty">没有匹配的终端或通道</div>}
        </div>
      </div>

      <div className={`video-wall-panel ${isFullscreen ? "fullscreen-video-wall" : ""}`} style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        gap: compact ? "8px" : "16px",
        height: "100%",
        minWidth: 0
      }}>
        <div className="split-screen-header" style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: compact ? "8px 10px" : "12px 18px",
          backgroundColor: "#090d16",
          border: "1px solid #1e293b",
          borderRadius: "8px",
          gap: "8px"
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", minWidth: 0 }}>
            <Tv size={16} style={{ color: "#38bdf8", flexShrink: 0 }} />
            <span style={{ fontWeight: "bold", fontSize: compact ? "12px" : "14px", color: "#f8fafc", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>流媒体分屏大屏诊断墙</span>
          </div>

          <div style={{ display: "flex", gap: "8px", alignItems: "center", flexShrink: 0 }}>
            <div style={{ display: "flex", gap: "2px", backgroundColor: "#020617", border: "1px solid #1e293b", padding: "2px", borderRadius: "6px" }}>
              {[1, 4, 6].map(size => (
                <button
                  key={size}
                  className={`btn ${playType === size ? "btn-primary" : "btn-secondary"}`}
                  onClick={() => setPlayLayout(size)}
                  style={{
                    padding: compact ? "3px 7px" : "4px 10px",
                    fontSize: "10px",
                    borderRadius: "4px",
                    border: "none",
                    backgroundColor: playType === size ? "#0284c7" : "transparent",
                    color: playType === size ? "white" : "#94a3b8",
                    cursor: "pointer"
                  }}
                >
                  {size === 1 ? "单屏" : size === 4 ? "四分屏" : "六分屏"}
                </button>
              ))}
            </div>

            <button
              className="btn btn-secondary"
              onClick={() => setIsFullscreen(previous => !previous)}
              style={{
                padding: compact ? "4px 7px" : "5px 12px",
                fontSize: "10px",
                display: "flex",
                alignItems: "center",
                gap: "5px",
                backgroundColor: "#1e293b",
                border: "1px solid #334155",
                color: "#cbd5e1",
                borderRadius: "6px",
                cursor: "pointer"
              }}
            >
              <Maximize2 size={12} />
              <span>{isFullscreen ? "退出全屏" : "全屏大幕"}</span>
            </button>
          </div>
        </div>

        <div className="split-video-grid" style={{
          flex: 1,
          display: "grid",
          gridTemplateColumns: playType === 1 ? "1fr" : playType === 4 ? "1fr 1fr" : "1fr 1fr 1fr",
          gridTemplateRows: playType <= 4 ? "auto" : "1fr 1fr",
          gap: compact ? "8px" : "12px",
          backgroundColor: "#020205",
          padding: compact ? "8px" : "12px",
          borderRadius: "10px",
          border: "1px solid #1e293b",
          overflow: "auto",
          minHeight: 0
        }}>
          {Array.from({ length: playType }).map((_, index) => {
            const stream = activePlayList[index];
            const cameraStream = stream?.cameraId ? cameraStreams.find(camera => camera.id === stream.cameraId) : null;
            const showAiOverlay = Boolean(stream && playType === 1 && aiVisualEnabled && cameraStream);
            const previewUrl = stream?.src || "/factory_surveillance.png";
            const isVideoPreview = previewUrl.includes(".mp4") || previewUrl.includes("preview");
            return (
              <div key={index} className={`video-cell ${stream ? "active-border" : ""}`}>
                <div className="scanning-lines-bg" />

                {stream ? (
                  <div style={{ width: "100%", height: "100%", position: "relative" }}>
                    {isVideoPreview ? (
                      <video
                        src={previewUrl}
                        autoPlay
                        muted
                        loop
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                      />
                    ) : (
                      <img
                        src={previewUrl}
                        alt={stream.name}
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                      />
                    )}

                    {showAiOverlay && (
                      <>
                        <div className="split-ai-status">AI实时识别 ON</div>
                        {(cameraStream.detectedObjects || []).map((object, objectIndex) => {
                          const objectColor = object.type === "danger" ? "#ef4444" : object.type === "info" ? "#38bdf8" : "#22c55e";
                          return (
                            <div
                              key={`${object.label}-${objectIndex}`}
                              className="split-detection-box"
                              style={{ left: `${object.x}%`, top: `${object.y}%`, width: `${object.w}%`, height: `${object.h}%`, borderColor: objectColor, color: objectColor }}
                            >
                              <span style={{ backgroundColor: objectColor }}>{object.label} {getConfidenceText(object)}</span>
                            </div>
                          );
                        })}
                        {(!cameraStream.detectedObjects || cameraStream.detectedObjects.length === 0) && <div className="split-ai-empty">当前画面未发现识别目标</div>}
                      </>
                    )}

                    <div style={{ position: "absolute", top: "10px", left: "10px", backgroundColor: "rgba(3, 7, 18, 0.75)", padding: "6px 10px", borderRadius: "6px", border: "1px solid #334155", fontSize: "10px", fontFamily: "monospace", color: "#38bdf8", backdropFilter: "blur(4px)" }}>
                      <div style={{ fontWeight: "bold", color: "#f8fafc", marginBottom: "2px" }}>CAM-{index + 1}: {stream.name}</div>
                      <div>{cameraStream?.streamProtocol || "RTSP"}: {stream.rtsp}</div>
                    </div>

                    <button
                      onClick={() => closeVideoItem(stream.id)}
                      style={{ position: "absolute", top: "10px", right: "10px", backgroundColor: "rgba(239, 68, 68, 0.8)", border: "none", color: "white", borderRadius: "4px", width: "22px", height: "22px", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
                      title="释放流"
                    >
                      <X size={12} />
                    </button>

                    <div style={{ position: "absolute", bottom: "8px", left: "10px", fontSize: "10px", fontFamily: "monospace", color: "#10b981", textShadow: "0 1px 2px black" }}>FPS: 25.0 | Bitrate: 2048 kbps</div>
                    <div style={{ position: "absolute", bottom: "8px", right: "10px", fontSize: "10px", fontFamily: "monospace", color: "#cbd5e1", textShadow: "0 1px 2px black" }}>{currentTimeStr}</div>
                  </div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "8px", color: "#475569" }}>
                    <Video size={24} style={{ color: "#334155" }} />
                    <span style={{ fontSize: "11px", letterSpacing: "1px" }}>等待通道信号载入...</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
