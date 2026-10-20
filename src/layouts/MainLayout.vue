<template>
  <div class="cp-app">
    <header class="cp-header top-navbar">
      <div
        class="navbar-brand"
        :class="sidebarCollapsed ? 'navbar-brand--mc-sidebar-collapsed' : 'navbar-brand--mc-sidebar-expanded'"
      >
        <span class="brand-icon">
          <img :src="systemLogo" alt="logo" class="brand-logo-img" />
        </span>
        <span class="brand-name">{{ brandTitle }}</span>
        <button
          type="button"
          class="navbar-sidebar-fold"
          :class="{ 'is-collapsed': sidebarCollapsed }"
          :title="sidebarCollapsed ? '展开左侧菜单' : '收起左侧菜单'"
          :aria-label="sidebarCollapsed ? '展开左侧菜单' : '收起左侧菜单'"
          :aria-pressed="sidebarCollapsed"
          @click="toggleSidebar"
        >
          <svg
            class="navbar-sidebar-fold-icon"
            viewBox="0 0 1024 1024"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M9.6 65.6c-13.6 13.6-12 33.6 4.8 48.8C28 126.4 74.4 128 513.6 128c458.4 0 484.8-0.8 496.8-14.4 16-17.6 17.6-34.4 4-48-13.6-13.6-991.2-13.6-1004.8 0zM465.6 345.6c-14.4 14.4-11.2 44.8 5.6 54.4 23.2 12 522.4 11.2 535.2-1.6 12-12 12-40.8 0-52.8-13.6-13.6-527.2-13.6-540.8 0zM13.6 357.6c-3.2 2.4-5.6 72.8-5.6 156 0 132.8 1.6 151.2 12.8 156 8.8 3.2 69.6-22.4 160-68C298.4 543.2 328 524.8 328 512c0-12.8-29.6-30.4-144-88-140-70.4-159.2-77.6-170.4-66.4zM470.4 624.8c-16.8 9.6-19.2 39.2-4.8 53.6 13.6 13.6 527.2 13.6 540.8 0 12-12 12-40.8 0-52.8-12.8-12.8-515.2-13.6-536-0.8zM13.6 910.4c-16 17.6-17.6 34.4-4 48 13.6 13.6 991.2 13.6 1004.8 0 13.6-13.6 12-33.6-4.8-48.8-13.6-12-60-13.6-499.2-13.6-458.4 0-484.8 0.8-496.8 14.4z" />
          </svg>
        </button>
      </div>
      <div class="cp-header-stats">
        <div class="sys-stat-pill">
          <el-icon class="sys-stat-icon sys-stat-icon--cpu"><Cpu /></el-icon>
          <span>CPU: {{ nodeStats.cpuUsage ?? 0 }}%</span>
        </div>
        <div class="sys-stat-pill">
          <el-icon class="sys-stat-icon sys-stat-icon--gpu"><Cpu /></el-icon>
          <span>GPU: {{ nodeStats.gpuUsage ?? 0 }}%</span>
        </div>
        <div class="sys-stat-pill">
          <el-icon class="sys-stat-icon sys-stat-icon--ram"><Coin /></el-icon>
          <span>RAM: {{ nodeStats.ramUsage ?? 0 }}%</span>
        </div>
        <div class="sys-stat-pill">
          <svg class="sys-stat-icon sys-stat-icon--temp" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M14 14.76V5a2 2 0 1 0-4 0v9.76a4 4 0 1 0 4 0Z"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
          <span>温度: {{ deviceTemperature }}</span>
        </div>
        <div class="sys-stat-pill sys-stat-pill--clock">
          <el-icon class="sys-stat-icon sys-stat-icon--clock"><Clock /></el-icon>
          <span>{{ timeStr }}</span>
        </div>
      </div>
      <div class="cp-header-right navbar-right">
        <ThemeToggle />
        <div
          class="navbar-user"
          ref="navbarUserRef"
          @click="userMenuOpen = !userMenuOpen"
        >
          <HeaderUserMenu :open="userMenuOpen" @logout="handleLogout" @close="userMenuOpen = false" />
          <img
            class="navbar-user-avatar-img"
            :src="defaultAvatar"
            alt="avatar"
            loading="lazy"
            decoding="async"
          />
        </div>
      </div>
    </header>

    <div class="cp-root">
      <aside class="cp-sidebar app-sidebar" :class="{ 'is-collapsed': sidebarCollapsed }">
        <div class="sidebar-menus-container">
          <el-menu
            :default-active="activeMenuPath"
            class="sidebar-el-menu"
            background-color="transparent"
            text-color="var(--sidebar-menu-text)"
            active-text-color="var(--sidebar-menu-active-text)"
            @select="onMenuSelect"
          >
            <template v-for="menu in displayMenus" :key="menu.id">
              <div v-if="menu.children && menu.children.length > 0" class="sidebar-menu-group">
                <div class="sidebar-menu-group-title">
                  <span>{{ menu.customName || menu.name }}</span>
                </div>
                <el-menu-item
                  v-for="child in menu.children"
                  :key="child.id"
                  :index="child.path"
                >
                  <el-tooltip
                    :content="child.customName || child.name"
                    placement="right"
                    effect="light"
                    :disabled="!sidebarCollapsed"
                    :show-after="280"
                  >
                    <span class="sidebar-menu-item-hit">
                      <el-icon v-if="resolveMenuIcon(child)" class="menu-icon">
                        <component :is="resolveMenuIcon(child)" />
                      </el-icon>
                    </span>
                  </el-tooltip>
                  <span v-show="!sidebarCollapsed">{{ child.customName || child.name }}</span>
                </el-menu-item>
              </div>

              <el-menu-item v-else :index="menu.path">
                <el-tooltip
                  :content="menu.customName || menu.name"
                  placement="right"
                  effect="light"
                  :disabled="!sidebarCollapsed"
                  :show-after="280"
                >
                  <span class="sidebar-menu-item-hit">
                    <el-icon v-if="resolveMenuIcon(menu)" class="menu-icon">
                      <component :is="resolveMenuIcon(menu)" />
                    </el-icon>
                  </span>
                </el-tooltip>
                <template #title>
                  <span v-show="!sidebarCollapsed">{{ menu.customName || menu.name }}</span>
                </template>
              </el-menu-item>
            </template>
          </el-menu>
        </div>
      </aside>

      <div class="cp-main">
        <div class="mc-content-shell">
          <div class="mc-breadcrumb-row">
            <el-breadcrumb separator="/" class="mc-breadcrumb">
              <template v-for="(crumb, idx) in displayedCrumbs" :key="idx">
                <el-breadcrumb-item
                  :to="crumb.path"
                  :class="{ 'is-last': idx === displayedCrumbs.length - 1 }"
                >
                  {{ crumb.label }}
                </el-breadcrumb-item>
              </template>
            </el-breadcrumb>
          </div>

          <div class="cp-page">
            <router-view v-slot="{ Component }">
              <transition name="page-fade" mode="out-in">
                <component :is="Component" :key="route.fullPath" />
              </transition>
            </router-view>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, onMounted, onUnmounted, watch, markRaw } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import HeaderUserMenu from '@/components/HeaderUserMenu.vue'
import ThemeToggle from '@/components/ThemeToggle.vue'
import defaultAvatar from '@/assets/default_handsome.jpg'
import systemLogo from '@/assets/logo.png'
import {
  ChatDotRound,
  Clock,
  Coin,
  Collection,
  Cpu,
  Document,
  HomeFilled,
  Link,
  Monitor,
  Picture,
  SetUp,
  Setting,
  Upload,
  User,
  VideoCamera,
  VideoPlay,
  Warning,
} from '@element-plus/icons-vue'
import { useEdgeNodeStore } from '@/composables/useEdgeNodeStore'
import { mergeBreadcrumbWithSidebarHead, resolveSidebarMenuLeaf } from '@/utils/sidebarBreadcrumb'
import { resolveDisplayMenus } from '@/utils/resolveDisplayMenus'
import { accountRole, canWrite } from '@/utils/permissions'
import {
  clearUserData,
  logout,
} from '@/utils/userManager'

const menuIconMap = {
  HomeFilled: markRaw(HomeFilled),
  ChatDotRound: markRaw(ChatDotRound),
  Cpu: markRaw(Cpu),
  Collection: markRaw(Collection),
  Picture: markRaw(Picture),
  SetUp: markRaw(SetUp),
  VideoCamera: markRaw(VideoCamera),
  Warning: markRaw(Warning),
  Upload: markRaw(Upload),
  VideoPlay: markRaw(VideoPlay),
  Link: markRaw(Link),
  Monitor: markRaw(Monitor),
  Clock: markRaw(Clock),
  Setting: markRaw(Setting),
  Document: markRaw(Document),
  User: markRaw(User),
}

function resolveMenuIcon(menu) {
  if (!menu?.icon) return null
  return menuIconMap[menu.icon] || null
}

const route = useRoute()
const router = useRouter()
const { nodeStats, refreshEdgeData } = useEdgeNodeStore()

const brandTitle = '边缘智算平台'
const userMenuOpen = ref(false)
const navbarUserRef = ref(null)
const timeStr = ref(new Date().toLocaleTimeString())

const deviceTemperature = computed(() => {
  const temps = [nodeStats.value?.tempCpu, nodeStats.value?.tempNPU].filter(
    (v) => v != null && v !== '' && Number.isFinite(Number(v)),
  )
  if (!temps.length) return '-'
  return `${Math.max(...temps.map(Number))}°C`
})

let clockTimer = null

const allMenus = ref(resolveDisplayMenus())
const displayMenus = computed(() => allMenus.value.map(menu => ({
  ...menu,
  ...(menu.children ? { children: menu.children.filter(child => child.path !== '/ai/analysis' || canWrite()) } : {}),
})).filter(menu => menu.path !== '/ai/analysis' || canWrite()))
watch(accountRole, () => {
  if (!canWrite() && route.path === '/ai/analysis') router.replace('/ai/algorithms')
})

const sidebarCollapsed = ref(localStorage.getItem('sidebarCollapsed') === 'true')

function toggleSidebar() {
  sidebarCollapsed.value = !sidebarCollapsed.value
  try {
    localStorage.setItem('sidebarCollapsed', String(sidebarCollapsed.value))
  } catch (_) {
    /* ignore */
  }
}

const sidebarCrumbCtx = computed(() => resolveSidebarMenuLeaf(route.path, displayMenus.value))

const displayedCrumbs = computed(() =>
  mergeBreadcrumbWithSidebarHead(route.meta?.breadcrumb || [], sidebarCrumbCtx.value),
)

const activeMenuPath = computed(() => route.path || '')

function onMenuSelect(index) {
  if (index && index.startsWith('/')) {
    router.push(index)
  }
}

function getFirstAvailableMenuPath() {
  const menus = displayMenus.value
  if (!menus?.length) return '/home'

  for (const menu of menus) {
    if (menu.children?.length) {
      const firstChild = menu.children.find((c) => c.path)
      if (firstChild?.path) return firstChild.path
    }
    if (menu.path) return menu.path
  }
  return '/home'
}

const SECTION_REDIRECTS = {
  '/ai': '/ai/algorithms',
  '/terminal': '/terminal/video',
  '/alarm': '/alarm/video',
  '/data': '/data/report',
  '/network': '/network/config',
  '/settings': '/settings/info',
}

watch(
  () => route.path,
  (newPath) => {
    if (newPath === '/') {
      const firstPath = getFirstAvailableMenuPath()
      if (firstPath && firstPath !== '/') {
        router.replace(firstPath)
      }
      return
    }

    const redirect = SECTION_REDIRECTS[newPath]
    if (redirect) {
      router.replace(redirect)
    }
  },
  { immediate: true },
)

async function handleLogout() {
  userMenuOpen.value = false
  try {
    await logout()
    clearUserData()
    router.replace('/login')
  } catch (error) {
    console.error('[MainLayout] logout failed:', error)
  }
}

function onDocMouseDown(e) {
  if (!userMenuOpen.value) return
  const el = navbarUserRef.value
  if (!el || el.contains(e.target)) return
  userMenuOpen.value = false
}

function refreshDisplayMenus() {
  allMenus.value = resolveDisplayMenus()
}

onMounted(() => {
  document.addEventListener('mousedown', onDocMouseDown)
  refreshDisplayMenus()
  refreshEdgeData()
  clockTimer = setInterval(() => {
    timeStr.value = new Date().toLocaleTimeString()
  }, 1000)
})

onUnmounted(() => {
  document.removeEventListener('mousedown', onDocMouseDown)
  if (clockTimer) clearInterval(clockTimer)
})
</script>

<style>
.cp-app {
  display: flex;
  flex-direction: column;
  height: 100vh;
  overflow: hidden;
  background: var(--cp-bg-page);
}

.cp-header {
  height: var(--cp-header-h);
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 10px;
  border-bottom: none;
  box-shadow: none;
  background: var(--cp-bg-navbar);
  --top-navbar-pad-x: 10px;
  --system-name-font-size: 18px;
  --mc-sidebar-expanded-w: 200px;
  --global-font-size-base: 14px;
}

.navbar-brand {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
  cursor: default;
  user-select: none;
  min-width: 0;
  width: auto;
  max-width: 280px;
}

.navbar-brand.navbar-brand--mc-sidebar-expanded {
  max-width: none;
}

.navbar-brand.navbar-brand--mc-sidebar-expanded .brand-name {
  max-width: calc(
    var(--mc-sidebar-expanded-w, 200px) - var(--top-navbar-pad-x, 10px) - 24px - 8px
  );
  padding-right: 6px;
  box-sizing: border-box;
  overflow-wrap: anywhere;
}

.navbar-brand.navbar-brand--mc-sidebar-collapsed .brand-name {
  display: none;
}

.navbar-brand.navbar-brand--mc-sidebar-collapsed .brand-icon {
  margin-left: calc(56px / 2 - 24px / 2 - 10px);
}

.navbar-sidebar-fold {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  margin: 0 0 0 4px;
  padding: 0;
  border: none;
  border-radius: 6px;
  background: transparent;
  cursor: pointer;
  flex-shrink: 0;
  color: var(--text-primary, #1e293b);
}

.navbar-sidebar-fold:hover {
  background: var(--bg-page, rgba(15, 23, 42, 0.06));
}

.navbar-sidebar-fold:focus-visible {
  outline: 2px solid var(--cp-primary, #2563eb);
  outline-offset: 2px;
}

.navbar-sidebar-fold-icon {
  width: 18px;
  height: 18px;
  display: block;
  flex-shrink: 0;
  opacity: 0.88;
  transform: rotate(180deg);
  transition: transform 0.22s ease;
}

.navbar-sidebar-fold.is-collapsed .navbar-sidebar-fold-icon {
  transform: rotate(0deg);
}

.brand-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 28px;
  flex-shrink: 0;
  overflow: hidden;
}

.brand-logo-img {
  display: block;
  width: 100%;
  height: 100%;
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  object-position: center;
}

.brand-name {
  padding-right: 10px;
  font-size: var(--system-name-font-size);
  font-weight: 700;
  color: var(--text-primary);
  letter-spacing: 0.5px;
  line-height: 1.25;
  white-space: normal;
  word-break: break-all;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  min-width: 0;
}

.cp-header-stats {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1;
  min-width: 0;
  justify-content: flex-end;
  padding: 0 12px;
  overflow: hidden;
}

.sys-stat-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 500;
  color: var(--text-secondary, #475569);
  background: var(--bg-page, rgba(15, 23, 42, 0.06));
  white-space: nowrap;
  flex-shrink: 0;
}

.sys-stat-icon {
  font-size: 14px;
}

.sys-stat-icon--cpu {
  color: var(--cp-primary, #0284c7);
}

.sys-stat-icon--gpu {
  color: #10b981;
}

.sys-stat-icon--ram {
  color: #f59e0b;
}

.sys-stat-icon--temp {
  width: 14px;
  height: 14px;
  color: #8b5cf6;
}

.sys-stat-pill--clock {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-weight: 700;
}

.sys-stat-icon--clock {
  color: #64748b;
}

.cp-header-right {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
}

.navbar-right {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
}

.navbar-user {
  display: flex;
  align-items: center;
  gap: 0;
  flex-shrink: 0;
  cursor: pointer;
}

.navbar-user :deep(.user-menu) {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  border-radius: 8px;
}

.navbar-user:hover :deep(.user-menu) {
  background: var(--bg-page);
}

.navbar-user-avatar-img {
  width: 28px;
  height: 28px;
  border-radius: 9999px;
  object-fit: cover;
  flex-shrink: 0;
}

.cp-root {
  display: flex;
  flex: 1;
  min-height: 0;
  background: var(--cp-bg-page);
}

.cp-sidebar {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--cp-bg-sidebar);
  transition: width 0.22s cubic-bezier(0.4, 0, 0.2, 1);
}

.cp-sidebar.is-collapsed {
  width: 56px;
  overflow: visible;
}

.cp-sidebar.is-collapsed .sidebar-menu-group-title {
  display: none;
}

.cp-sidebar.is-collapsed .sidebar-el-menu > .el-menu-item,
.cp-sidebar.is-collapsed .sidebar-el-menu .el-menu-item {
  display: flex !important;
  align-items: center;
  justify-content: center;
  padding-left: 0 !important;
  padding-right: 0 !important;
}

.cp-sidebar.is-collapsed .sidebar-el-menu .el-menu-item .menu-icon {
  margin-right: 0 !important;
}

.cp-sidebar.is-collapsed .sidebar-menu-item-hit {
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.cp-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.cp-page {
  flex: 1;
  min-height: 0;
  overflow: auto;
  display: flex;
  flex-direction: column;
  padding: 0;
}
</style>
