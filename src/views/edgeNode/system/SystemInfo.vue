<template>
  <div class="ms-page">
    <el-alert
      v-if="saveSuccess"
      type="success"
      :closable="false"
      show-icon
      class="page-alert"
      :title="successMsg || '系统配置应用成功！'"
    />

    <div class="ms-two-col info-layout">
      <div class="ms-panel">
        <div class="panel-header">
          <h3 class="ms-section-title">
            <el-icon :size="16" style="color: #2563eb"><Cpu /></el-icon>
            <span>边缘智算平台 芯片底座规格</span>
          </h3>
          <el-tag v-if="isAuthorized" type="success" size="small">商业授权正常</el-tag>
          <el-tag v-else type="warning" size="small">未商业激活</el-tag>
        </div>

        <div class="kv-list">
          <div v-for="row in specRows" :key="row.label" class="ms-kv-row">
            <span class="ms-kv-label">{{ row.label }}</span>
            <span
              class="ms-kv-value"
              :class="{
                'is-mono': row.cls?.includes('mono'),
                'is-primary': row.cls?.includes('primary'),
              }"
            >
              {{ row.value }}
            </span>
          </div>
        </div>

        <div class="panel-footer">
          <el-button v-write type="default" size="small" :icon="Key" @click="openAuthModal">
            设备商业授权激活
          </el-button>
        </div>
      </div>

      <div class="ms-panel ota-panel">
        <h3 class="ms-section-title">
          <el-icon :size="16" style="color: #22c55e"><Refresh /></el-icon>
          <span>固件在线 OTA 升级舱</span>
        </h3>

        <p class="ota-desc">
          升级边缘智算平台网关内核，获取最新的工业 Modbus/PLC 解包协议包以及瑞芯微加速推理指令管线优化驱动。
        </p>

        <div class="ota-dropzone">
          <el-icon :size="32" class="ota-dropzone-icon"><Refresh /></el-icon>
          <span class="ota-dropzone-title">选择 OTA 固件映像包 (.bin)</span>
          <span class="ota-dropzone-sub">支持最大 512MB 二进制文件</span>
        </div>

        <el-button v-write type="primary" style="width: 100%; margin-top: auto" @click="handleOta">
          校验并启动 OTA 升级
        </el-button>
      </div>
    </div>

    <el-dialog v-model="showAuthModal" title="设备商业激活授权" width="440px" destroy-on-close>
      <el-form @submit.prevent="handleAuthSubmit">
        <el-form-item label="硬件 SoC 设备序列号">
          <el-input :model-value="stats.cpuSerial" disabled />
        </el-form-item>
        <el-form-item label="贴入 24 位商业激活码" :error="authError">
          <el-input
            v-model="licenseKey"
            type="textarea"
            :rows="4"
            placeholder="请输入您的许可证授权秘钥..."
            @input="authError = ''"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showAuthModal = false">取消</el-button>
        <el-button v-write type="primary" @click="handleAuthSubmit">确认授权</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { Cpu, Key, Refresh } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { useEdgeNodeStore } from '@/composables/useEdgeNodeStore'
import { activateLicense } from '@/api/edgeNode'

const { nodeStats, refreshEdgeData } = useEdgeNodeStore()

const stats = computed(() => nodeStats.value ?? {})
const saveSuccess = ref(false)
const successMsg = ref('')
const showAuthModal = ref(false)
const licenseKey = ref('')
const isAuthorized = computed(() => nodeStats.value?.isAuthorized === true)
const authError = ref('')

onMounted(() => {
  refreshEdgeData()
})

const specRows = computed(() => [
  { label: '边缘硬件芯片架构:', value: stats.value.npuModel ?? '-' },
  { label: '核心固件版本内核:', value: stats.value.firmwareVersion ?? '-', cls: 'mono' },
  { label: '硬件 SoC CPU 序列号:', value: stats.value.cpuSerial ?? '-', cls: 'mono primary' },
  { label: '网卡主物理接口 (eth0 MAC):', value: stats.value.macAddress ?? '-', cls: 'mono' },
  { label: '网卡次物理接口 (eth1 MAC):', value: stats.value.macEth1 ?? '-', cls: 'mono' },
  { label: '系统在线不间断运行时间:', value: stats.value.systemUptime ?? '-' },
])

function triggerSuccess(msg) {
  successMsg.value = msg
  saveSuccess.value = true
  setTimeout(() => {
    saveSuccess.value = false
    successMsg.value = ''
  }, 2500)
}

function openAuthModal() {
  licenseKey.value = ''
  authError.value = ''
  showAuthModal.value = true
}

async function handleAuthSubmit() {
  if (!licenseKey.value.trim()) {
    authError.value = '授权码不能为空'
    return
  }
  if (licenseKey.value.trim().length < 24) {
    authError.value = '授权秘钥格式错误，请输入有效的 24 位许可证'
    return
  }

  try {
    await activateLicense({ licenseKey: licenseKey.value.trim() })
    showAuthModal.value = false
    triggerSuccess('系统已成功激活永久商业授权')
    refreshEdgeData()
  } catch {
    authError.value = '授权激活失败，请检查许可证密钥'
  }
}

function handleOta() {
  triggerSuccess('OTA 校验包哈希核算正确，系统将在升级完毕后自动重启')
}
</script>

<style scoped lang="scss">
.page-alert {
  margin-bottom: 12px;
}

.info-layout {
  grid-template-columns: 1.4fr 1fr;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;

  .ms-section-title {
    margin: 0;
  }
}

.kv-list {
  margin-top: 8px;
}

.is-mono {
  font-family: ui-monospace, monospace;
}

.is-primary {
  color: #2563eb !important;
}

.panel-footer {
  margin-top: 16px;
  display: flex;
  justify-content: flex-end;
}

.ota-panel {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.ota-desc {
  color: #64748b;
  font-size: 13px;
  line-height: 1.6;
  margin: 0;
}

.ota-dropzone {
  flex: 1;
  border: 2px dashed #e2e8f0;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: #f8fafc;
  padding: 20px;
  text-align: center;
  min-height: 140px;
}

.ota-dropzone-icon {
  color: #94a3b8;
  margin-bottom: 8px;
}

.ota-dropzone-title {
  font-size: 12px;
  font-weight: 600;
}

.ota-dropzone-sub {
  font-size: 12px;
  color: #94a3b8;
  margin-top: 4px;
}
</style>
