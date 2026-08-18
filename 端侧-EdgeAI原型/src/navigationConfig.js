import {
  LayoutDashboard,
  Network,
  Database,
  History,
  Share2,
  BrainCircuit,
  Settings
} from "lucide-react";

export const moduleVisibilityStorageKey = "edgeai_module_visibility_v1";

export const navigationConfig = [
  { id: "homePage", name: "首页", icon: LayoutDashboard },
  {
    id: "AI",
    name: "AI管理",
    icon: BrainCircuit,
    children: [
      { id: "AI_qwenvl", name: "智能助手" },
      { id: "AI_configuration", name: "算法管理" },
      { id: "AI_model", name: "模型服务" },
      { id: "AI_videoAnalysis", name: "手动解析" },
      { id: "configurationManagement", name: "智能体编排" }
    ]
  },
  {
    id: "collection",
    name: "终端管理",
    icon: Database,
    children: [
      { id: "collection_configuration", name: "采集终端" },
      { id: "AI_sceneManagement", name: "视频终端" }
    ]
  },
  {
    id: "historicalRecords",
    name: "告警记录",
    icon: History,
    children: [
      { id: "historicalRecords_imageAnalysis", name: "视频告警" },
      { id: "historicalRecords_realTime", name: "采集告警" }
    ]
  },
  {
    id: "dataManagement",
    name: "数据管理",
    icon: Share2,
    children: [
      { id: "dataApplication", name: "数据上报" },
      { id: "historicalRecords_video", name: "视频录像" }
    ]
  },
  {
    id: "network",
    name: "网络管理",
    icon: Network,
    children: [
      { id: "network_config", name: "网络配置" },
      { id: "network_dhcpList", name: "DHCP配置" },
      { id: "network_OpenVPN", name: "OpenVPN" }
    ]
  },
  {
    id: "system",
    name: "系统管理",
    icon: Settings,
    children: [
      { id: "system_information", name: "系统信息" },
      { id: "system_moduleManagement", name: "管理模块", locked: true },
      { id: "system_systemManagement", name: "系统配置" },
      { id: "system_whitelist", name: "系统白名单" },
      { id: "system_systemlog", name: "系统日志" },
      { id: "system_ping", name: "PING测试" },
      { id: "userManagement", name: "用户管理" }
    ]
  }
];

export const getModuleEntries = () => navigationConfig.flatMap(menu => (
  menu.children
    ? menu.children.map(child => ({
      ...child,
      parentId: menu.id,
      parentName: menu.name
    }))
    : []
));

export const getDefaultModuleVisibility = () => (
  getModuleEntries().reduce((visibility, module) => {
    visibility[module.id] = true;
    return visibility;
  }, {})
);

export const normalizeModuleVisibility = (candidate) => {
  const defaults = getDefaultModuleVisibility();
  const safeCandidate = candidate && typeof candidate === "object" && !Array.isArray(candidate)
    ? candidate
    : {};

  getModuleEntries().forEach(module => {
    if (!module.locked && typeof safeCandidate[module.id] === "boolean") {
      defaults[module.id] = safeCandidate[module.id];
    }
  });

  return defaults;
};

export const getVisibleNavigationConfig = (moduleVisibility = {}) => (
  navigationConfig.map(menu => (
    menu.children
      ? {
        ...menu,
        children: menu.children.filter(child => (
          child.locked || moduleVisibility[child.id] !== false
        ))
      }
      : menu
  ))
);

export const resolveActiveTab = (activeTab, moduleVisibility = {}) => {
  const legacyRoute = activeTab === "system_time"
    ? "system_moduleManagement"
    : activeTab === "historicalRecords_alarmEvents"
      ? "historicalRecords_imageAnalysis"
      : activeTab;
  const module = getModuleEntries().find(item => item.id === legacyRoute);

  if (!module || module.locked || moduleVisibility[module.id] !== false) {
    return legacyRoute;
  }

  const parent = navigationConfig.find(item => item.id === module.parentId);
  const fallback = parent?.children?.find(child => (
    child.locked || moduleVisibility[child.id] !== false
  ));

  return fallback?.id || "homePage";
};
