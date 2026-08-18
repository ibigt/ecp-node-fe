import { useState, useEffect, useRef } from "react";
import Layout from "./components/Layout";
import {
  getDefaultModuleVisibility,
  moduleVisibilityStorageKey,
  normalizeModuleVisibility,
  resolveActiveTab
} from "./navigationConfig";

// Import modular pages
import Overview from "./pages/Overview";
import NetworkConfig from "./pages/Network";
import Devices from "./pages/Devices";
import Forwarding from "./pages/Forwarding";
import Rules from "./pages/Rules";
import AIVision from "./pages/AIVision";
import Topology from "./pages/Topology";
import Alarms from "./pages/Alarms";
import RealTimeData from "./pages/RealTimeData";
import VideoRecords from "./pages/VideoRecords";
import UserManagement from "./pages/UserManagement";
import System from "./pages/System";

// Import initial dataset states & mock controllers
import {
  initialNodeStats,
  initialIoTDevices,
  initialCameraStreams,
  initialAlarms,
  initialRelaySwitches,
  initialRules,
  initialAlgorithmBindings,
  algorithmCatalog,
  initialAudioColumnDevices,
  initialSoundLightAlarmDevices,
  fluctuateStats,
  fluctuateIoTDevices
} from "./mock/mockData";

const readModuleVisibility = () => {
  try {
    const saved = localStorage.getItem(moduleVisibilityStorageKey);
    return saved
      ? normalizeModuleVisibility(JSON.parse(saved))
      : getDefaultModuleVisibility();
  } catch {
    return getDefaultModuleVisibility();
  }
};

export default function App() {
  const [activeTab, setActiveTab] = useState("homePage");
  const [moduleVisibility, setModuleVisibility] = useState(readModuleVisibility);

  const resolvedActiveTab = resolveActiveTab(activeTab, moduleVisibility);

  useEffect(() => {
    try {
      localStorage.setItem(moduleVisibilityStorageKey, JSON.stringify(moduleVisibility));
    } catch {
      // Local storage is optional for the prototype; keep the in-memory state usable.
    }
  }, [moduleVisibility]);

  const handleSetActiveTab = (nextTab) => {
    setActiveTab(currentTab => {
      const requestedTab = typeof nextTab === "function"
        ? nextTab(currentTab)
        : nextTab;
      return resolveActiveTab(requestedTab, moduleVisibility);
    });
  };

  const handleModuleVisibilityChange = (moduleId, enabled) => {
    const nextVisibility = normalizeModuleVisibility({
      ...moduleVisibility,
      [moduleId]: enabled
    });
    setModuleVisibility(nextVisibility);

    const nextActiveTab = resolveActiveTab(activeTab, nextVisibility);
    if (nextActiveTab !== activeTab) {
      setActiveTab(nextActiveTab);
    }
  };

  const resetModuleVisibility = () => {
    const currentVisibleTab = resolveActiveTab(activeTab, moduleVisibility);
    setActiveTab(currentVisibleTab);
    setModuleVisibility(getDefaultModuleVisibility());
  };

  // Core application states
  const [nodeStats, setNodeStats] = useState(initialNodeStats);
  const [iotDevices, setIotDevices] = useState(initialIoTDevices);
  const [cameraStreams, setCameraStreams] = useState(initialCameraStreams);
  const [alarms, setAlarms] = useState(initialAlarms);
  const [activeRelays, setActiveRelays] = useState(initialRelaySwitches);
  const [rules, setRules] = useState(initialRules);
  const [algorithmBindings, setAlgorithmBindings] = useState(initialAlgorithmBindings);
  const [manualAnalysisRecords, setManualAnalysisRecords] = useState([]);
  const [alarmRecordUpdates, setAlarmRecordUpdates] = useState({});
  const manualAnalysisPreviewUrlsRef = useRef(new Set());

  useEffect(() => () => {
    manualAnalysisPreviewUrlsRef.current.forEach(url => URL.revokeObjectURL(url));
  }, []);

  // Real-time hex telemetry scrolling cache (for historicalRecords_realTime)
  const [, setHexLogs] = useState([
    "2026-06-02 21:03:00 [RX] COM1 <- 01 03 04 00 FA 01 F4 7B D9 (Temp: 25.0, Humid: 50.0)",
    "2026-06-02 21:03:01 [RX] ModbusTCP <- [192.168.1.185] 00 01 00 00 00 06 02 03 04 00 91 (Pressure: 1.45)",
    "2026-06-02 21:03:02 [RX] IEC104 <- [192.168.1.190] 68 0E 00 00 02 00 09 00 00 00 (Voltage: 220.4)"
  ]);

  // Global fluctuation timer (simulating real-time sensor streams)
  useEffect(() => {
    const timer = setInterval(() => {
      // 1. Fluctuate RK3588 resource metrics
      setNodeStats(prev => fluctuateStats(prev));

      // 2. Fluctuate environmental sensors
      setIotDevices(prev => fluctuateIoTDevices(prev));

      // 3. Inject dynamic scrolling Modbus hex telemetry logs
      setIotDevices(currentDevs => {
        const d1 = currentDevs.find(d => d.id === "dev-01");
        const d2 = currentDevs.find(d => d.id === "dev-02");
        if (d1 && d2) {
          const tVal = d1.metrics.find(m => m.key === "temperature")?.value || 24.5;
          const pVal = d2.metrics.find(m => m.key === "pressure")?.value || 1.45;
          setHexLogs(prev => {
            const next = [...prev.slice(1)];
            next.push(`${new Date().toLocaleTimeString()} [RX] ModbusRTU <- 01 03 02 ${Math.round(tVal * 10).toString(16).toUpperCase()} (Temperature: ${tVal}°C)`);
            next.push(`${new Date().toLocaleTimeString()} [RX] ModbusTCP <- [192.168.1.185] 00 02 00 00 ${Math.round(pVal * 100).toString(16).toUpperCase()} (Pressure: ${pVal}MPa)`);
            return next;
          });
        }
        return currentDevs;
      });

      // 4. Random alarm injection simulator (helmet detection alerts)
      if (Math.random() > 0.96) {
        setAlarms(prev => {
          const hasActiveEvent = prev.some(a => a.eventStatus === "active" && a.algorithm === "helmet_vest");
          if (!hasActiveEvent) {
            const newAlarm = {
              id: `alarm-${Date.now().toString().slice(-4)}`,
              eventKey: "cam-01::helmet_vest::roi-01",
              videoRecordId: "rec-ai-01",
              cameraName: "生产车间主出入口",
              algorithm: "helmet_vest",
              alertName: "安全警报：检测到人员进入区域未戴安全帽",
              level: "critical",
              time: new Date().toLocaleTimeString(),
              thumbnail: "factory_entrance",
              confirmed: false,
              eventStatus: "active",
              reminderCount: 0,
              lastTriggeredAt: new Date().toLocaleTimeString(),
              nextReminderAt: null,
              yoloBox: { x: 65, y: 28, w: 11, h: 9, text: "未戴安全帽 (90%)" }
            };
            return [newAlarm, ...prev];
          }
          return prev;
        });
      }

    }, 2000);

    return () => clearInterval(timer);
  }, []);

  const [focusedAlarmRecordId, setFocusedAlarmRecordId] = useState(null);

  const handleAlarmClick = (alarm) => {
    setFocusedAlarmRecordId(alarm?.id ?? alarm?.videoRecordId ?? null);
    handleSetActiveTab("historicalRecords_imageAnalysis");
  };

  const handleManualAnalysisComplete = (record) => {
    const { file, previewUrl: sourcePreviewUrl, ...recordWithoutFile } = record;
    const previewUrl = file ? URL.createObjectURL(file) : sourcePreviewUrl;
    if (previewUrl && file) manualAnalysisPreviewUrlsRef.current.add(previewUrl);

    setManualAnalysisRecords(previous => [
      { ...recordWithoutFile, previewUrl },
      ...previous.filter(item => item.id !== record.id)
    ]);
  };

  const handleAlarmRecordUpdate = (recordId, update) => {
    setAlarmRecordUpdates(previous => ({
      ...previous,
      [recordId]: {
        ...previous[recordId],
        ...update
      }
    }));
    setAlarms(previous => previous.map(alarm => (
      alarm.id === recordId ? { ...alarm, ...update } : alarm
    )));
  };

  const renderActivePage = () => {
    // Dynamic route dispatcher
    if (resolvedActiveTab === "homePage") {
      return (
        <Overview 
          nodeStats={nodeStats}
          cameraStreams={cameraStreams}
          iotDevices={iotDevices}
          alarms={alarms}
          setActiveTab={handleSetActiveTab}
          onAlarmClick={handleAlarmClick}
          activeRelays={activeRelays}
        />
      );
    }

    if (resolvedActiveTab.startsWith("network_")) {
      return <NetworkConfig subRoute={resolvedActiveTab} />;
    }

    if (resolvedActiveTab === "AI_sceneManagement") {
      return (
        <Devices
          subRoute={resolvedActiveTab}
          setActiveTab={handleSetActiveTab}
          iotDevices={iotDevices}
          setIotDevices={setIotDevices}
          cameraStreams={cameraStreams}
          setCameraStreams={setCameraStreams}
          algorithmBindings={algorithmBindings}
          algorithmCatalog={algorithmCatalog}
        />
      );
    }

    if (resolvedActiveTab.startsWith("collection_")) {
      return (
        <Devices 
          subRoute={resolvedActiveTab}
          setActiveTab={handleSetActiveTab}
          iotDevices={iotDevices}
          setIotDevices={setIotDevices}
          cameraStreams={cameraStreams}
          setCameraStreams={setCameraStreams}
          algorithmBindings={algorithmBindings}
          algorithmCatalog={algorithmCatalog}
        />
      );
    }

    if (resolvedActiveTab === "historicalRecords_imageAnalysis") {
      return (
        <Alarms
          focusRecordId={focusedAlarmRecordId}
          onFocusHandled={() => setFocusedAlarmRecordId(null)}
          additionalRecords={manualAnalysisRecords}
          realtimeRecords={alarms}
          recordUpdates={alarmRecordUpdates}
          onRecordUpdate={handleAlarmRecordUpdate}
          cameraStreams={cameraStreams}
          algorithmCatalog={algorithmCatalog}
          algorithmBindings={algorithmBindings}
        />
      );
    }

    if (resolvedActiveTab === "historicalRecords_realTime") {
      return <RealTimeData />;
    }

    if (resolvedActiveTab === "historicalRecords_video") {
      return (
        <VideoRecords
          cameraStreams={cameraStreams}
          iotDevices={iotDevices}
        />
      );
    }

    if (resolvedActiveTab === "dataApplication") {
      return <Forwarding />;
    }

    if (resolvedActiveTab === "rulesEngine") {
      return (
        <Rules 
          rules={rules}
          setRules={setRules}
          iotDevices={iotDevices}
          cameraStreams={cameraStreams}
          activeRelays={activeRelays}
        />
      );
    }

    if (resolvedActiveTab.startsWith("AI_")) {
      return (
        <AIVision 
          subRoute={resolvedActiveTab}
          cameraStreams={cameraStreams}
          iotDevices={iotDevices}
          algorithmBindings={algorithmBindings}
          setAlgorithmBindings={setAlgorithmBindings}
          audioColumnDevices={initialAudioColumnDevices}
          soundLightAlarmDevices={initialSoundLightAlarmDevices}
          onManualAnalysisComplete={handleManualAnalysisComplete}
        />
      );
    }

    if (resolvedActiveTab === "userManagement") {
      return <UserManagement />;
    }

    if (resolvedActiveTab === "configurationManagement") {
      return (
        <Topology 
          activeRelays={activeRelays}
          setActiveRelays={setActiveRelays}
        />
      );
    }

    if (resolvedActiveTab.startsWith("system_")) {
      return (
        <System
          subRoute={resolvedActiveTab}
          moduleVisibility={moduleVisibility}
          onModuleVisibilityChange={handleModuleVisibilityChange}
          onResetModuleVisibility={resetModuleVisibility}
        />
      );
    }

    return (
      <Overview 
        nodeStats={nodeStats}
        cameraStreams={cameraStreams}
        iotDevices={iotDevices}
        alarms={alarms}
        setActiveTab={handleSetActiveTab}
        onAlarmClick={handleAlarmClick}
        activeRelays={activeRelays}
      />
    );
  };

  return (
    <Layout 
      activeTab={resolvedActiveTab}
      setActiveTab={handleSetActiveTab}
      nodeStats={nodeStats}
      moduleVisibility={moduleVisibility}
    >
      {renderActivePage()}
    </Layout>
  );
}
