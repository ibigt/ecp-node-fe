<template>
  <div class="ms-page">
    <div class="data-content">
      <div class="ms-panel cache-panel">
        <div class="ms-section-title">
          <el-icon :size="16" style="color: #2563eb"><Coin /></el-icon>
          弱网离线缓存
        </div>

        <p class="cache-panel__desc">
          边缘主控支持高等级的<b>弱网离线缓存</b>。当发生以太网或蜂窝网物理中断时，遥测采集点的数据将存盘入本地闪存，待链路重新上线后，高优先级异步续传补报。
        </p>

        <div class="cache-panel__simulate">
          <div>
            <h4 class="cache-panel__simulate-title">物理层网络插拔模拟</h4>
            <p class="cache-panel__simulate-hint">点击手动切断边缘智算网关的上行链路</p>
            <el-tag v-if="offlineMode" size="small" type="warning" effect="plain" style="margin-top: 6px">
              离线缓存模式
            </el-tag>
          </div>
          <el-button v-write
            size="small"
            :type="linkConnected ? 'danger' : 'primary'"
            style="min-width: 96px"
            @click="toggleNetworkLink"
          >
            <el-icon style="margin-right: 4px"><component :is="linkConnected ? Close : Connection" /></el-icon>
            {{ linkConnected ? '切断网络' : '恢复连接' }}
          </el-button>
        </div>

        <div class="cache-panel__stats">
          <div class="cache-panel__stat-card">
            <span class="cache-panel__stat-label">离线缓存占用</span>
            <div class="cache-panel__stat-value">{{ localCacheSize }} MB</div>
            <el-progress
              :percentage="Math.min(100, maxCacheMb ? (localCacheSize / maxCacheMb) * 100 : 0)"
              :stroke-width="4"
              :show-text="false"
              color="#f59e0b"
            />
            <span class="cache-panel__stat-quota">配额上限: {{ maxCacheMb }} MB</span>
          </div>
          <div class="cache-panel__stat-card">
            <span class="cache-panel__stat-label">本地待续传数据</span>
            <div
              class="cache-panel__stat-value"
              :style="{ color: localRecords > 0 ? '#ef4444' : undefined }"
            >
              {{ localRecords }} 条记录
            </div>
            <el-button v-write size="small" style="width: 100%; margin-top: 8px" :disabled="localRecords === 0" @click="clearCacheQueue">
              清空本地队列
            </el-button>
          </div>
        </div>

        <div
          class="cache-panel__link-status"
          :style="{ color: linkConnected ? '#16a34a' : '#ef4444' }"
        >
          <span
            class="cache-panel__link-dot"
            :style="{ background: linkConnected ? '#22c55e' : '#ef4444' }"
          />
          <span>
            主干链路通道状态: {{ linkConnected ? '正常连接 (在线上报)' : '网络阻塞 (本地落盘续传)' }}
          </span>
        </div>
        <div class="cache-panel__link-meta">
          <span>中心节点: {{ centerHost }}</span>
          <span>链路延迟: {{ latencyLabel }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { Coin, Connection, Close } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import {
  getOfflineCacheStatus,
  getLinkStatus,
  disconnectOfflineCache,
  reconnectOfflineCache,
} from '@/api/edgeNode'
import { toViewOfflineCacheStatus, toViewLinkStatus } from '@/api/edgeNode/adapters.js'

const localCacheSize = ref(0)
const localRecords = ref(0)
const maxCacheMb = ref(500)
const offlineMode = ref(false)
const linkConnected = ref(false)
const centerHost = ref('-')
const latencyLabel = ref('—')

let cacheTimer = null

async function refreshCacheStatus() {
  try {
    const [statusRes, linkRes] = await Promise.allSettled([
      getOfflineCacheStatus(),
      getLinkStatus(),
    ])
    if (statusRes.status === 'fulfilled') {
      const cache = toViewOfflineCacheStatus(statusRes.value?.data)
      localRecords.value = cache.cachedCount
      localCacheSize.value = cache.cacheSizeMB
      maxCacheMb.value = cache.maxCacheMB
      offlineMode.value = cache.offlineMode
    }
    if (linkRes.status === 'fulfilled') {
      const link = toViewLinkStatus(linkRes.value?.data)
      linkConnected.value = link.connected
      centerHost.value = link.centerHost
      latencyLabel.value = link.latencyLabel
    }
  } catch {
    /* request 拦截器已提示 */
  }
}

onMounted(() => {
  refreshCacheStatus()
  cacheTimer = setInterval(refreshCacheStatus, 5000)
})

onUnmounted(() => {
  if (cacheTimer) clearInterval(cacheTimer)
})

async function toggleNetworkLink() {
  try {
    if (linkConnected.value) {
      await disconnectOfflineCache()
      ElMessage.warning('已切断上行链路，进入离线缓存模式')
    } else {
      await reconnectOfflineCache()
      ElMessage.success('网络已恢复，缓存数据续传中')
    }
    await refreshCacheStatus()
  } catch {
    /* request 拦截器已提示 */
  }
}

async function clearCacheQueue() {
  try {
    await reconnectOfflineCache()
    await refreshCacheStatus()
    ElMessage.success('离线缓存已清空并续传')
  } catch {
    /* request 拦截器已提示 */
  }
}
</script>

<style scoped lang="scss">
.cache-panel {
  max-width: 640px;
}

.cache-panel__desc {
  color: #64748b;
  font-size: 12px;
  line-height: 1.5;
  margin: 0 0 14px;
}

.cache-panel__simulate {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 14px;
  background: #eff6ff;
  border: 1px dashed #2563eb;
  border-radius: 8px;
  margin-bottom: 14px;
}

.cache-panel__simulate-title {
  font-size: 12px;
  font-weight: 700;
  margin: 0;
}

.cache-panel__simulate-hint {
  font-size: 10px;
  color: #94a3b8;
  margin: 2px 0 0;
}

.cache-panel__stats {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-bottom: 14px;
}

.cache-panel__stat-card {
  padding: 10px;
  background: #f8fafc;
  border-radius: 6px;
  border: 1px solid #e2e8f0;
}

.cache-panel__stat-label {
  font-size: 10px;
  color: #94a3b8;
}

.cache-panel__stat-value {
  font-size: 16px;
  font-weight: 700;
  margin-top: 4px;
}

.cache-panel__stat-quota {
  font-size: 8px;
  color: #94a3b8;
  display: block;
  margin-top: 4px;
}

.cache-panel__link-status {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 11px;
  font-weight: 600;
}

.cache-panel__link-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 20px;
  margin-top: 8px;
  font-size: 10px;
  color: #64748b;
  font-family: ui-monospace, monospace;
}

.cache-panel__link-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}
</style>
