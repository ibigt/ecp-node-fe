<template>
  <div class="ms-page">
    <div class="data-content" v-loading="adaptersLoading">
      <div v-if="!adapters.length && !adaptersLoading" class="empty-hint">暂无网口信息</div>

      <div class="adapter-grid ms-three-col">
        <div
          v-for="ad in adapters"
          :key="ad.id"
          class="adapter-card"
          :class="ad.isUp ? 'is-online' : 'is-offline'"
        >
          <span class="card-badge">{{ ad.isUp ? 'UP' : 'DOWN' }}</span>

          <div class="adapter-card-header">
            <div class="adapter-card-logo" :class="`adapter-card-logo--${ad.type}`">
              <el-icon :size="18">
                <Link v-if="ad.wireless" />
                <Iphone v-else-if="ad.type === 'cellular'" />
                <Connection v-else />
              </el-icon>
            </div>
            <div class="adapter-card-titles">
              <h3 class="adapter-card-name">{{ ad.name }}</h3>
              <span v-if="ad.interfaceName !== ad.name" class="adapter-card-sub">{{ ad.interfaceName }}</span>
            </div>
          </div>

          <div class="adapter-card-tags">
            <span
              class="adapter-tag"
              :class="ad.wireless ? 'adapter-tag--wireless' : 'adapter-tag--wired'"
            >{{ ad.wireless ? '无线网卡' : '有线网卡' }}</span>
            <span v-if="ad.ipv4Addresses.length" class="adapter-tag">IPv4</span>
            <span v-if="ad.ipv6Addresses.length" class="adapter-tag">IPv6</span>
          </div>

          <div class="adapter-card-meta">
            <div class="adapter-meta-row">
              <span class="adapter-meta-label">MAC 地址</span>
              <span class="adapter-meta-value">{{ ad.mac || '--' }}</span>
            </div>
            <div class="adapter-meta-row">
              <span class="adapter-meta-label">链路状态</span>
              <span class="adapter-meta-value">{{ ad.status || '--' }}</span>
            </div>
            <div class="adapter-meta-row">
              <span class="adapter-meta-label">MTU</span>
              <span class="adapter-meta-value">{{ ad.mtu ?? '--' }}</span>
            </div>
            <div class="adapter-meta-row">
              <span class="adapter-meta-label">IPv4 地址</span>
              <span class="adapter-meta-value">{{ ad.ipv4Addresses.length ? ad.ipv4Addresses.join(', ') : '--' }}</span>
            </div>
            <div v-if="ad.ipv6Addresses.length" class="adapter-meta-row">
              <span class="adapter-meta-label">IPv6 地址</span>
              <span class="adapter-meta-value adapter-meta-value--wrap">{{ ad.ipv6Addresses.join(', ') }}</span>
            </div>
            <div v-if="ad.gateway" class="adapter-meta-row">
              <span class="adapter-meta-label">默认网关</span>
              <span class="adapter-meta-value">{{ ad.gateway }}</span>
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

.adapter-grid.ms-three-col {
  grid-template-columns: repeat(auto-fill, minmax(270px, 1fr));
  gap: 14px;
}

.adapter-card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 8px;
  box-sizing: border-box;
  min-height: 182px;
  padding: 14px 16px;
  background: radial-gradient(57.74% 53.78% at 0.59% 1.5%, #e8eafb, #fff), #fff;
  border: 1px solid #dee0e5;
  border-radius: 6px;
  overflow: hidden;
  cursor: pointer;
  transition: border-color 0.18s, box-shadow 0.18s, transform 0.18s;

  &.is-online {
    border-color: #d4d9f5;
  }

  &:hover,
  &.is-online:hover,
  &.is-offline:hover {
    border-color: #2563eb;
    box-shadow: 0 4px 14px rgba(37, 99, 235, 0.12);
    transform: translateY(-1px);
  }
}

.card-badge {
  position: absolute;
  top: 0;
  right: 0;
  padding: 0 4px 0 12px;
  min-width: 45px;
  height: 22px;
  font-size: 12px;
  font-weight: 400;
  letter-spacing: normal;
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  border-radius: 0;
  clip-path: polygon(12px 0, 100% 0, 100% 100%, 0 100%);
  color: #fff;
  pointer-events: none;
  z-index: 1;

  .is-online & {
    background: linear-gradient(2deg, #1fce3f00, #40c4584d);
    color: #16a34a;
  }

  .is-offline & {
    background: #94a3b8;
  }
}

.adapter-card-header {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding-right: 48px;
}

.adapter-card-logo {
  width: 40px;
  height: 40px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.85);
  border: 1px solid #dee0e5;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.06);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;

  &--wired {
    color: #2563eb;
  }

  &--wireless {
    color: #8b5cf6;
  }

  &--cellular {
    color: #22c55e;
  }
}

.adapter-card-titles {
  flex: 1;
  min-width: 0;
  padding-top: 1px;
}

.adapter-card-name {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
  color: #1e293b;
  line-height: 1.3;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.adapter-card-sub {
  display: block;
  margin-top: 2px;
  font-size: 12px;
  color: #94a3b8;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.adapter-card-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.adapter-tag {
  display: inline-flex;
  align-items: center;
  padding: 2px 7px;
  border-radius: 2px;
  font-size: 11px;
  font-weight: 500;
  color: #8a8f99;
  background: #f2f2f2;
  line-height: 1.45;

  &--wired {
    color: #005de8;
    background: #005de833;
  }
}

.adapter-card-meta {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.adapter-meta-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  font-size: 12px;
  line-height: 1.4;
}

.adapter-meta-label {
  flex-shrink: 0;
  color: #94a3b8;
}

.adapter-meta-value {
  min-width: 0;
  text-align: right;
  color: #475569;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  &--wrap {
    white-space: normal;
    word-break: break-all;
    line-height: 1.35;
  }
}
</style>
