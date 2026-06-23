<template>
  <div class="ms-page">
    <div class="data-content" v-loading="adaptersLoading">
      <h3 class="ms-section-title">
        <el-icon :size="16" style="color: #2563eb"><Connection /></el-icon>
        <span>网口物理层适配器挂载列表 ({{ adapters.length }} 个)</span>
      </h3>

      <div v-if="!adapters.length && !adaptersLoading" class="empty-hint">暂无网口信息</div>

      <div class="adapter-grid ms-three-col">
        <div v-for="ad in adapters" :key="ad.id" class="ms-panel adapter-panel">
          <div class="adapter-icon">
            <el-icon :size="24">
              <Link v-if="ad.type === 'wireless'" />
              <Iphone v-else-if="ad.type === 'cellular'" />
              <Connection v-else />
            </el-icon>
          </div>
          <div class="adapter-info">
            <div class="adapter-head">
              <h3 class="adapter-name">{{ ad.name }}</h3>
              <span class="adapter-status" :class="ad.connected ? 'is-online' : 'is-offline'">
                <span class="status-dot" :class="ad.connected ? 'online' : 'offline'" />
                {{ ad.connected ? 'ONLINE' : 'OFFLINE' }}
              </span>
            </div>
            <div class="adapter-meta">
              <div>MAC 地址：{{ ad.mac || '--' }}</div>
              <div>IP 地址：{{ ad.connected ? ad.ip : '--' }}</div>
              <div>子网掩码：{{ ad.connected ? ad.netmask : '--' }}</div>
              <div>网关地址：{{ ad.connected ? ad.gateway : '--' }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { Connection, Link, Iphone } from '@element-plus/icons-vue'
import { getNetworkRealtime } from '@/api/edgeNode'
import { toViewNetworkRealtime } from '@/api/edgeNode/adapters.js'

const adapters = ref([])
const adaptersLoading = ref(false)

async function fetchAdapters() {
  adaptersLoading.value = true
  try {
    const res = await getNetworkRealtime()
    adapters.value = (res?.data ?? [])
      .filter((item) => !item.loopback)
      .map(toViewNetworkRealtime)
  } catch {
    /* request 拦截器已提示 */
  } finally {
    adaptersLoading.value = false
  }
}

onMounted(fetchAdapters)
</script>

<style scoped lang="scss">
.empty-hint {
  padding: 32px;
  text-align: center;
  color: #94a3b8;
  font-size: 13px;
}

/* 网格内卡片用 gap 排布，取消 ms-panel 相邻上边距，避免首卡与同行卡片高度不一致 */
.adapter-grid :deep(.ms-panel + .ms-panel) {
  margin-top: 0;
}

.adapter-panel {
  display: flex;
  gap: 16px;
  height: 100%;
  box-sizing: border-box;
  cursor: default;
  transition: box-shadow 0.2s, border-color 0.2s;

  &:hover {
    border-color: #2563eb;
    box-shadow: 0 2px 8px rgba(37, 99, 235, 0.12);
  }
}

.adapter-icon {
  width: 48px;
  height: 48px;
  border-radius: 8px;
  background: #eff6ff;
  color: #2563eb;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.adapter-info {
  flex: 1;
  min-width: 0;
}

.adapter-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.adapter-name {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: #1e293b;
}

.adapter-status {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  font-weight: 600;
  flex-shrink: 0;

  &.is-online {
    color: #22c55e;
  }

  &.is-offline {
    color: #94a3b8;
  }
}

.status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;

  &.online {
    background: #22c55e;
  }

  &.offline {
    background: #94a3b8;
  }
}

.adapter-meta {
  margin-top: 8px;
  font-size: 12px;
  color: #64748b;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
</style>
