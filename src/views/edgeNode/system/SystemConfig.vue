<template>
  <div class="ms-page">
    <el-alert
      v-if="saveSuccess"
      type="success"
      :closable="false"
      show-icon
      class="page-alert"
      :title="successMsg"
    />

    <div class="ms-two-col config-layout">
      <div class="ms-panel">
        <h3 class="ms-section-title">
          <el-icon :size="16" style="color: #2563eb"><Coin /></el-icon>
          <span>事件录象与存储编排配置</span>
        </h3>

        <el-form label-position="top" @submit.prevent="handleSaveSysSettings">
          <div class="switch-block">
            <div class="switch-block-text">
              <span class="switch-block-title">事件录像本地存储</span>
              <span class="switch-block-desc">开启后，AI告警触发的帧片段会自动保存为 mp4 录像</span>
            </div>
            <el-switch v-write :model-value="isRecord === 1" @change="(v) => (isRecord = v ? 1 : 0)" />
          </div>

          <div class="switch-block">
            <div class="switch-block-text">
              <span class="switch-block-title">断网续传机制</span>
              <span class="switch-block-desc">网络异常断开时，缓存分析结果，待网络恢复自动上报</span>
            </div>
            <el-switch v-write :model-value="isResumeTransfer === 1" @change="(v) => (isResumeTransfer = v ? 1 : 0)" />
          </div>

          <el-form-item label="事件录像本地存储时长 (天)">
            <div class="duration-row">
              <el-input-number v-model="saveDuration" :min="1" controls-position="right" style="width: 120px" />
              <span class="duration-hint">天（超限自动循环覆盖覆写）</span>
            </div>
          </el-form-item>

          <el-form-item>
            <el-button v-write type="primary" size="small" native-type="submit">保存存储配置</el-button>
          </el-form-item>
        </el-form>

        <el-divider />

        <div class="maint-section">
          <div class="maint-title">设备管理与备份维护</div>
          <div class="maint-grid">
            <el-button type="default" size="small" @click="handleBackup">备份 SQLite 数据库</el-button>
            <el-button v-write type="default" size="small" @click="handleRestore">恢复参数配置文件</el-button>
          </div>
          <div class="maint-actions">
            <el-button v-write type="danger" size="small" style="flex: 1" @click="handleReboot">重启网关设备</el-button>
            <el-button v-write type="danger" plain size="small" style="flex: 1" @click="handleFactoryReset">
              恢复出厂设置
            </el-button>
          </div>
        </div>
      </div>

      <div class="ms-panel">
        <h3 class="ms-section-title">
          <el-icon :size="16" style="color: #f59e0b"><Warning /></el-icon>
          <span>边缘网关健康运行诊断箱</span>
        </h3>

        <div class="kv-list">
          <div v-for="row in diagRows" :key="row.label" class="ms-kv-row">
            <span class="ms-kv-label">{{ row.label }}</span>
            <span
              class="ms-kv-value"
              :class="{
                'is-success': row.cls === 'success',
                'is-mono': row.cls === 'mono',
              }"
            >
              {{ row.value }}
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { Coin, Warning } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useEdgeNodeStore } from '@/composables/useEdgeNodeStore'
import {
  getSystemConfig,
  updateSystemConfig,
  backupDatabase,
  restoreDatabase,
  factoryReset,
} from '@/api/edgeNode'

const { nodeStats, refreshEdgeData } = useEdgeNodeStore()

const saveSuccess = ref(false)
const successMsg = ref('')
const isRecord = ref(1)
const isResumeTransfer = ref(1)
const saveDuration = ref(30)

const isAuthorized = computed(() => nodeStats.value?.isAuthorized === true)

const diagRows = computed(() => [
  {
    label: '授权状态:',
    value: isAuthorized.value ? '商业授权正常' : '未商业激活',
    cls: isAuthorized.value ? 'success' : '',
  },
  { label: '固件版本:', value: nodeStats.value?.firmwareVersion ?? '-', cls: 'mono' },
  { label: 'CPU 架构:', value: nodeStats.value?.npuModel ?? '-', cls: 'mono' },
  { label: '系统运行时间:', value: nodeStats.value?.systemUptime ?? '-' },
])

async function loadConfig() {
  try {
    const res = await getSystemConfig()
    const cfg = res?.data ?? {}
    isRecord.value = cfg.recordEventOnly ?? 1
    isResumeTransfer.value = cfg.breakpointResumeEnabled ?? 1
    saveDuration.value = cfg.videoRetentionDays ?? 30
  } catch {
    /* request 拦截器已提示 */
  }
}

async function handleSaveSysSettings() {
  try {
    const res = await getSystemConfig()
    const cfg = res?.data ?? {}
    await updateSystemConfig({
      ...cfg,
      recordEventOnly: isRecord.value,
      breakpointResumeEnabled: isResumeTransfer.value,
      videoRetentionDays: saveDuration.value,
    })
    triggerSuccess(
      `系统运行配置已保存 -> 事件录像天数: ${saveDuration.value}天, 断网续传: ${isResumeTransfer.value === 1 ? '开启' : '关闭'}`,
    )
    refreshEdgeData()
  } catch {
    /* request 拦截器已提示 */
  }
}

async function handleBackup() {
  try {
    await backupDatabase()
    triggerSuccess('数据库备份指令已下发')
  } catch {
    /* request 拦截器已提示 */
  }
}

async function handleRestore() {
  try {
    await restoreDatabase()
    triggerSuccess('系统参数配置文件已导入，网关加载完毕')
  } catch {
    /* request 拦截器已提示 */
  }
}

function triggerSuccess(msg) {
  successMsg.value = msg
  saveSuccess.value = true
  setTimeout(() => {
    saveSuccess.value = false
    successMsg.value = ''
  }, 2500)
}

async function handleReboot() {
  try {
    await ElMessageBox.confirm(
      '确定要下发 Reboot 指令，冷重启边缘计算盒子吗？',
      '重启确认',
      { type: 'warning' },
    )
    ElMessage.info('重启接口暂未开放，请联系管理员')
  } catch {
    /* cancelled */
  }
}

async function handleFactoryReset() {
  try {
    await ElMessageBox.confirm(
      '此操作将完全抹除本地参数设置，并恢复出厂默认值，确定？',
      '恢复出厂',
      { type: 'error' },
    )
    await factoryReset()
    triggerSuccess('恢复出厂数据库中... 系统自动冷重启')
  } catch {
    /* cancelled or error */
  }
}

onMounted(loadConfig)
</script>

<style scoped lang="scss">
.page-alert {
  margin-bottom: 12px;
}

.config-layout {
  grid-template-columns: 1.4fr 1fr;
}

.switch-block {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 12px;
  margin-bottom: 12px;
  border-bottom: 1px solid #e2e8f0;
}

.switch-block-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.switch-block-title {
  font-size: 13px;
  font-weight: 600;
  color: #1e293b;
}

.switch-block-desc {
  font-size: 12px;
  color: #64748b;
}

.duration-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.duration-hint {
  font-size: 12px;
  color: #64748b;
}

.maint-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.maint-title {
  font-size: 12px;
  font-weight: 600;
}

.maint-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.maint-actions {
  display: flex;
  gap: 10px;
}

.is-success {
  color: #22c55e !important;
}

.is-mono {
  font-family: ui-monospace, monospace;
}
</style>
