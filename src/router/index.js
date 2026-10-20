import { refreshPermissions, canWrite } from '@/utils/permissions'
import { createRouter, createWebHistory } from 'vue-router'

import { getToken } from '@/utils/userManager'

import MainLayout from '@/layouts/MainLayout.vue'

const DEFAULT_HOME = '/home'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/login/index.vue'),
    meta: { public: true, title: '登录' },
  },
  {
    path: '/',
    component: MainLayout,
    redirect: DEFAULT_HOME,
    children: [
      {
        path: 'home',
        name: 'Home',
        component: () => import('../views/edgeNode/home/index.vue'),
        meta: { title: '首页', breadcrumb: [{ label: '首页' }] },
      },
      {
        path: 'ai',
        redirect: '/ai/algorithms',
      },
      {
        path: 'ai/assistant',
        name: 'AiAssistant',
        component: () => import('../views/edgeNode/ai/AiAssistant.vue'),
        meta: { title: '智能助手', breadcrumb: [{ label: 'AI管理' }, { label: '智能助手' }] },
      },
      {
        path: 'ai/algorithms',
        name: 'AiAlgorithms',
        component: () => import('../views/edgeNode/ai/AiAlgorithms.vue'),
        meta: { title: '算法管理', breadcrumb: [{ label: 'AI管理' }, { label: '算法管理' }] },
      },
      {
        path: 'ai/models',
        name: 'AiModels',
        component: () => import('../views/edgeNode/ai/AiModels.vue'),
        meta: { title: '模型服务', breadcrumb: [{ label: 'AI管理' }, { label: '模型服务' }] },
      },
      {
        path: 'ai/analysis',
        name: 'AiManualAnalysis',
        component: () => import('../views/edgeNode/ai/AiManualAnalysis.vue'),
        meta: { requiresAdmin: true, title: '手动解析', breadcrumb: [{ label: 'AI管理' }, { label: '手动解析' }] },
      },
      {
        path: 'ai/face-libraries',
        name: 'FaceLibraries',
        component: () => import('../views/edgeNode/ai/FaceLibraries.vue'),
        meta: { title: '人脸库', breadcrumb: [{ label: 'AI管理' }, { label: '人脸库' }] },
      },
      {
        path: 'terminal',
        redirect: '/terminal/video',
      },
      {
        path: 'terminal/video',
        name: 'TerminalVideo',
        component: () => import('../views/edgeNode/terminal/VideoTerminal.vue'),
        meta: { title: '视频终端', breadcrumb: [{ label: '终端管理' }, { label: '视频终端' }] },
      },
      {
        path: 'terminal/video/split',
        name: 'TerminalVideoSplit',
        component: () => import('../views/edgeNode/terminal/SplitScreen.vue'),
        meta: { title: '分屏展示', breadcrumb: [{ label: '终端管理' }, { label: '视频终端' }, { label: '分屏展示' }] },
      },
      {
        path: 'alarm',
        redirect: '/alarm/video',
      },
      {
        path: 'alarm/video',
        name: 'AlarmVideo',
        component: () => import('../views/edgeNode/alarm/VideoAlarm.vue'),
        meta: { title: '视频告警', breadcrumb: [{ label: '告警记录' }, { label: '视频告警' }] },
      },
      {
        path: 'data',
        redirect: '/data/report',
      },
      {
        path: 'data/report',
        name: 'DataReport',
        component: () => import('../views/edgeNode/data/DataReport.vue'),
        meta: { title: '数据上报', breadcrumb: [{ label: '数据管理' }, { label: '数据上报' }] },
      },
      {
        path: 'data/recording',
        name: 'DataRecording',
        component: () => import('../views/edgeNode/data/VideoRecording.vue'),
        meta: { title: '视频录像', breadcrumb: [{ label: '数据管理' }, { label: '视频录像' }] },
      },
      {
        path: 'network',
        redirect: '/network/config',
      },
      {
        path: 'network/config',
        name: 'NetworkConfig',
        component: () => import('../views/edgeNode/network/NetworkConfig.vue'),
        meta: { title: '网络配置', breadcrumb: [{ label: '网络管理' }, { label: '网络配置' }] },
      },
      {
        path: 'settings',
        redirect: '/settings/info',
      },
      {
        path: 'settings/info',
        name: 'SystemInfo',
        component: () => import('../views/edgeNode/system/SystemInfo.vue'),
        meta: { title: '系统信息', breadcrumb: [{ label: '系统管理' }, { label: '系统信息' }] },
      },
      {
        path: 'settings/time',
        name: 'SystemTime',
        component: () => import('../views/edgeNode/system/SystemTime.vue'),
        meta: { title: '时间配置', breadcrumb: [{ label: '系统管理' }, { label: '时间配置' }] },
      },
      {
        path: 'settings/config',
        name: 'SystemConfig',
        component: () => import('../views/edgeNode/system/SystemConfig.vue'),
        meta: { title: '系统配置', breadcrumb: [{ label: '系统管理' }, { label: '系统配置' }] },
      },
      {
        path: 'settings/logs',
        name: 'SystemLogs',
        component: () => import('../views/edgeNode/system/SystemLogs.vue'),
        meta: { title: '运行日志', breadcrumb: [{ label: '系统管理' }, { label: '运行日志' }] },
      },
      {
        path: 'settings/user',
        name: 'UserManage',
        component: () => import('../views/systemManage/userManage/UserManageMain.vue'),
        meta: { title: '用户管理', breadcrumb: [{ label: '系统管理' }, { label: '用户管理' }] },
      },
    ],
  },
]

const router = createRouter({
  history: createWebHistory('/'),
  routes,
})

router.beforeEach(async (to, from, next) => {
  const token = getToken()
  const isPublic = to.meta.public === true

  if (isPublic) {
    if (token && to.path === '/login') {
      next(DEFAULT_HOME)
    } else {
      next()
    }
    return
  }

  if (!token) {
    next({
      path: '/login',
      query: to.fullPath !== '/' ? { redirect: to.fullPath } : undefined,
    })
    return
  }

  await refreshPermissions()
  if (!getToken()) { next({ path: '/login' }); return }
  if (to.meta.requiresAdmin && !canWrite()) { next('/ai/algorithms'); return }
  next()
})

export default router
