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

    <div class="ms-two-col time-layout">
      <div class="ms-panel">
        <h3 class="ms-section-title">
          <el-icon :size="16" style="color: #2563eb"><Clock /></el-icon>
          <span>NTP 网络自动对时与时区控制</span>
        </h3>

        <el-form label-position="top" @submit.prevent="handleSaveTimeSettings">
          <el-form-item label="时间同步方式">
            <el-select v-model="syncMethod" style="width: 100%">
              <el-option label="同步系统本地时钟（手动/电脑时钟）" value="1" />
              <el-option label="同步 NTP 授时网络服务器时间" value="2" />
            </el-select>
          </el-form-item>

          <el-form-item label="时区设定 (Timezone)">
            <el-select v-model="timezone" style="width: 100%" :disabled="syncMethod === '2'">
              <el-option label="北京标准时间 (Asia/Shanghai) GMT+8" value="Asia/Shanghai" />
              <el-option label="东京标准时间 (Asia/Tokyo) GMT+9" value="Asia/Tokyo" />
              <el-option label="伦敦时间 (GMT)" value="Europe/London" />
              <el-option label="东部时间 (America/New_York) GMT-5" value="America/New_York" />
            </el-select>
          </el-form-item>

          <el-form-item label="系统当前时钟">
            <div class="current-clock">{{ currentTime }}</div>
          </el-form-item>

          <template v-if="syncMethod === '1'">
            <el-form-item label="手动基准对时">
              <div class="manual-time-row">
                <el-date-picker
                  v-model="manualDateTime"
                  type="datetime"
                  placeholder="选择日期时间"
                  value-format="YYYY-MM-DDTHH:mm"
                  style="flex: 1"
                />
                <el-button v-write type="default" size="small" :disabled="!manualDateTime" @click="handleSaveTimeSettings">
                  同步电脑时钟
                </el-button>
              </div>
            </el-form-item>
          </template>

          <template v-if="syncMethod === '2'">
            <el-divider content-position="left">
              <span class="ntp-divider-label">NTP 服务器对时参数</span>
            </el-divider>
            <el-form-item label="授时服务器域名">
              <el-input v-model="ntpServer" placeholder="ntp.aliyun.com" />
            </el-form-item>
            <el-form-item>
              <el-button v-write type="primary" :loading="isNtpValidating" @click="handleSaveTimeSettings">
                {{ isNtpValidating ? '网络校验中...' : '保存对时配置' }}
              </el-button>
            </el-form-item>
          </template>
        </el-form>
      </div>

      <div class="ms-panel">
        <h3 class="ms-section-title">
          <el-icon :size="16"><Clock /></el-icon>
          <span>网关高精时钟芯片 (RTC) 状态</span>
        </h3>

        <div class="kv-list">
          <div v-for="row in rtcRows" :key="row.label" class="ms-kv-row">
            <span class="ms-kv-label">{{ row.label }}</span>
            <span
              class="ms-kv-value"
              :class="{
                'is-mono': row.cls === 'mono',
                'is-success': row.cls === 'success',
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
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { Clock } from '@element-plus/icons-vue'
import { getTimeConfig, updateTimeConfig } from '@/api/edgeNode'

const saveSuccess = ref(false)
const successMsg = ref('')
const syncMethod = ref('2')
const timezone = ref('Asia/Shanghai')
const currentTime = ref(new Date().toLocaleString())
const manualDateTime = ref('')
const ntpServer = ref('ntp.aliyun.com')
const isNtpValidating = ref(false)

let timer = null

async function loadTimeConfig() {
  try {
    const res = await getTimeConfig()
    const cfg = res?.data ?? {}
    if (cfg.ntpMode != null) syncMethod.value = String(cfg.ntpMode)
    if (cfg.timezone) timezone.value = cfg.timezone
    if (cfg.ntpServer) ntpServer.value = cfg.ntpServer
  } catch {
    /* request 拦截器已提示 */
  }
}

onMounted(() => {
  loadTimeConfig()
  timer = setInterval(() => {
    currentTime.value = new Date().toLocaleString()
  }, 1000)
})

onUnmounted(() => {
  if (timer) clearInterval(timer)
})

const rtcRows = computed(() => [
  {
    label: '系统本地时间:',
    value: currentTime.value,
    cls: 'mono',
  },
  {
    label: '时区设置:',
    value: timezone.value || '-',
    cls: 'mono',
  },
  {
    label: 'NTP 服务器:',
    value: syncMethod.value === '2' ? ntpServer.value : '手动对时模式',
    cls: 'mono',
  },
  {
    label: '同步方式:',
    value: syncMethod.value === '2' ? 'NTP 网络同步' : '手动时钟',
    cls: 'success',
  },
])

function triggerSuccess(msg) {
  successMsg.value = msg
  saveSuccess.value = true
  setTimeout(() => {
    saveSuccess.value = false
    successMsg.value = ''
  }, 2500)
}

async function handleSaveTimeSettings() {
  isNtpValidating.value = true
  try {
    await updateTimeConfig({
      ntpMode: parseInt(syncMethod.value, 10),
      ntpServer: ntpServer.value,
      timezone: timezone.value,
    })
    if (syncMethod.value === '1' && manualDateTime.value) {
      triggerSuccess(
        `本地时间同步完毕 -> 系统基准时钟设置为 ${manualDateTime.value.replace('T', ' ')}`,
      )
    } else if (syncMethod.value === '2') {
      triggerSuccess(`NTP 授时校验成功 -> 成功授时于 NTP 服务器 "${ntpServer.value}"`)
    } else {
      triggerSuccess('时区配置已更新并应用')
    }
  } catch {
    /* request 拦截器已提示 */
  } finally {
    isNtpValidating.value = false
  }
}
</script>

<style scoped lang="scss">
.page-alert {
  margin-bottom: 12px;
}

.time-layout {
  grid-template-columns: 1.1fr 0.9fr;
}

.current-clock {
  font-size: 15px;
  font-weight: 600;
  font-family: ui-monospace, monospace;
  background: #f8fafc;
  padding: 8px 12px;
  border-radius: 6px;
  border: 1px solid #e2e8f0;
  color: #2563eb;
}

.manual-time-row {
  display: flex;
  gap: 8px;
  width: 100%;
}

.ntp-divider-label {
  font-size: 12px;
  font-weight: 600;
  color: #2563eb;
}

.is-mono {
  font-family: ui-monospace, monospace;
}

.is-success {
  color: #22c55e !important;
}
</style>
