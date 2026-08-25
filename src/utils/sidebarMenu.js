/**
 * 侧栏静态菜单（占位）
 */

export const sidebarStaticMenus = [
  {
    id: 'home',
    menuKey: 'home',
    name: '首页',
    path: '/home',
    type: 'menu',
    icon: 'HomeFilled',
  },
  {
    id: 'ai-mgmt',
    menuKey: 'ai-mgmt',
    name: 'AI管理',
    type: 'directory',
    children: [
      { id: 'ai-assistant', menuKey: 'ai-assistant', name: '智能助手', path: '/ai/assistant', type: 'menu', icon: 'ChatDotRound', hidden: true },
      { id: 'ai-algorithms', menuKey: 'ai-algorithms', name: '算法管理', path: '/ai/algorithms', type: 'menu', icon: 'SetUp' },
      { id: 'ai-models', menuKey: 'ai-models', name: '模型服务', path: '/ai/models', type: 'menu', icon: 'Cpu', hidden: true },
      { id: 'ai-analysis', menuKey: 'ai-analysis', name: '手动解析', path: '/ai/analysis', type: 'menu', icon: 'Picture' },
      { id: 'ai-face-libraries', menuKey: 'ai-face-libraries', name: '人脸库', path: '/ai/face-libraries', type: 'menu', icon: 'Collection' },
    ],
  },
  {
    id: 'terminal-mgmt',
    menuKey: 'terminal-mgmt',
    name: '终端管理',
    type: 'directory',
    children: [
      { id: 'terminal-video', menuKey: 'terminal-video', name: '视频终端', path: '/terminal/video', type: 'menu', icon: 'VideoCamera' },
    ],
  },
  {
    id: 'alarm-mgmt',
    menuKey: 'alarm-mgmt',
    name: '告警记录',
    type: 'directory',
    children: [
      { id: 'alarm-video', menuKey: 'alarm-video', name: '视频告警', path: '/alarm/video', type: 'menu', icon: 'Warning' },
    ],
  },
  {
    id: 'data-mgmt',
    menuKey: 'data-mgmt',
    name: '数据管理',
    type: 'directory',
    children: [
      { id: 'data-report', menuKey: 'data-report', name: '数据上报', path: '/data/report', type: 'menu', icon: 'Upload', hidden: true },
      { id: 'data-recording', menuKey: 'data-recording', name: '视频录像', path: '/data/recording', type: 'menu', icon: 'VideoPlay' },
    ],
  },
  {
    id: 'network-mgmt',
    menuKey: 'network-mgmt',
    name: '网络管理',
    type: 'directory',
    children: [
      { id: 'network-config', menuKey: 'network-config', name: '网络配置', path: '/network/config', type: 'menu', icon: 'Link' },
    ],
  },
  {
    id: 'system-mgmt',
    menuKey: 'system-mgmt',
    name: '系统管理',
    type: 'directory',
    children: [
      { id: 'system-info', menuKey: 'system-info', name: '系统信息', path: '/settings/info', type: 'menu', icon: 'Monitor', hidden: true },
      { id: 'system-time', menuKey: 'system-time', name: '时间配置', path: '/settings/time', type: 'menu', icon: 'Clock', hidden: true },
      { id: 'system-config', menuKey: 'system-config', name: '系统配置', path: '/settings/config', type: 'menu', icon: 'Setting', hidden: true },
      { id: 'system-logs', menuKey: 'system-logs', name: '运行日志', path: '/settings/logs', type: 'menu', icon: 'Document' },
      { id: 'user-mgmt', menuKey: 'user-mgmt', name: '用户管理', path: '/settings/user', type: 'menu', icon: 'User' },
    ],
  },
]

