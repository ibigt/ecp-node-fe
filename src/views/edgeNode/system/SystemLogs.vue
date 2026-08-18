<template>
  <div class="ms-page">
    <div class="search-bar">
      <div class="search-wrap">
        <div class="filter-select-wrap">
          <span class="filter-label">日志类型</span>
          <el-select
            v-model="logCategory"
            class="filter-select-el"
            placeholder="日志类型"
            popper-class="ms-topbar-select-dropdown"
            @change="handleFilterChange"
          >
            <el-option
              v-for="option in LOG_CATEGORY_OPTIONS"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
          </el-select>
        </div>
        <div class="filter-select-wrap">
          <span class="filter-label">起始时间</span>
          <el-date-picker
            v-model="logStartTime"
            type="datetime"
            placeholder="起始时间"
            value-format="YYYY-MM-DD HH:mm:ss"
            class="filter-datetime"
            popper-class="ms-topbar-select-dropdown"
            @change="handleFilterChange"
          />
        </div>
        <div class="filter-select-wrap">
          <span class="filter-label">终止时间</span>
          <el-date-picker
            v-model="logEndTime"
            type="datetime"
            placeholder="终止时间"
            value-format="YYYY-MM-DD HH:mm:ss"
            class="filter-datetime"
            popper-class="ms-topbar-select-dropdown"
            @change="handleFilterChange"
          />
        </div>
      </div>
      <div class="header-actions">
        <el-button :icon="Refresh" @click="resetLogFilters">重置筛选</el-button>
        <el-button
          type="primary"
          :icon="Download"
          :loading="exporting"
          :disabled="hasInvalidLogTimeRange"
          @click="handleExportLogs"
        >
          {{ selectedLogIds.length > 0 ? `批量导出 (${selectedLogIds.length})` : '导出日志' }}
        </el-button>
      </div>
    </div>

    <el-alert
      v-if="selectedLogTimeError"
      type="error"
      :closable="false"
      show-icon
      class="page-alert"
      :title="selectedLogTimeError"
    />

    <div v-loading="listLoading" class="ms-panel log-panel">
      <div class="system-log-list">
        <div class="system-log-list-header">
          <label class="system-log-select-all">
            <el-checkbox
              :model-value="isAllFilteredLogsSelected"
              :indeterminate="isFilteredLogsIndeterminate"
              :disabled="systemLogs.length === 0"
              @change="toggleAllFilteredLogs"
            >
              全选当前结果
            </el-checkbox>
          </label>
          <span>{{ selectedFilteredLogs.length }} / {{ systemLogs.length }} 条已选</span>
        </div>

        <div
          v-for="log in systemLogs"
          :key="log.id"
          class="system-log-row"
          :class="log.level"
          @click="toggleLogSelection(log.id)"
        >
          <div class="system-log-check" @click.stop>
            <el-checkbox
              :model-value="selectedLogIds.includes(log.id)"
              @change="() => toggleLogSelection(log.id)"
            />
          </div>
          <span class="system-log-time">{{ log.time }}</span>
          <span class="system-log-category" :class="log.category">{{ log.categoryLabel }}</span>
          <span class="system-log-level" :class="log.level">{{ LOG_LEVEL_LABELS[log.level] }}</span>
          <span class="system-log-message">{{ log.message }}</span>
        </div>

        <div v-if="!listLoading && systemLogs.length === 0" class="system-log-empty">暂无匹配的运行日志</div>
      </div>
      <div v-if="pagination.total > pagination.size" class="custom-page">
        <el-pagination
          v-model:current-page="pagination.current"
          :page-size="pagination.size"
          :total="pagination.total"
          layout="total, prev, pager, next"
          background
          small
          @current-change="fetchLogs"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { Download, Refresh } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { getSystemLogList, exportSystemLogs } from '@/api/edgeNode'
import { parsePageData, toViewSystemLog } from '@/api/edgeNode/adapters.js'

const LOG_CATEGORY_OPTIONS = [
  { value: 'all', label: '全部日志' },
  { value: 'system', label: '系统日志' },
  { value: 'alarm', label: '告警日志' },
  { value: 'operation', label: '操作日志' },
  { value: 'login', label: '登录日志' },
]

const LOG_LEVEL_LABELS = {
  info: '信息',
  success: '成功',
  warning: '警告',
  error: '错误',
}

const LOG_CATEGORY_LABELS = LOG_CATEGORY_OPTIONS.reduce((labels, option) => {
  if (option.value !== 'all') labels[option.value] = option.label
  return labels
}, {})

const logCategory = ref('all')
const logStartTime = ref('')
const logEndTime = ref('')
const selectedLogIds = ref([])
const systemLogs = ref([])
const listLoading = ref(false)
const exporting = ref(false)
const pagination = ref({ current: 1, size: 20, total: 0 })

const hasInvalidLogTimeRange = computed(() => Boolean(
  logStartTime.value && logEndTime.value && logStartTime.value > logEndTime.value,
))

const selectedLogTimeError = computed(() => (
  hasInvalidLogTimeRange.value ? '起始时间不能晚于终止时间' : ''
))

const selectedFilteredLogs = computed(() => (
  systemLogs.value.filter((log) => selectedLogIds.value.includes(log.id))
))

const isAllFilteredLogsSelected = computed(() => (
  systemLogs.value.length > 0
  && selectedFilteredLogs.value.length === systemLogs.value.length
))

const isFilteredLogsIndeterminate = computed(() => (
  selectedFilteredLogs.value.length > 0 && !isAllFilteredLogsSelected.value
))

function buildLogQuery() {
  return {
    current: pagination.value.current,
    size: pagination.value.size,
    keyword: '',
    category: logCategory.value === 'all' ? '' : logCategory.value,
    level: '',
    startTime: logStartTime.value || '',
    endTime: logEndTime.value || '',
  }
}

async function fetchLogs() {
  if (hasInvalidLogTimeRange.value) {
    systemLogs.value = []
    return
  }
  listLoading.value = true
  try {
    const res = await getSystemLogList(buildLogQuery())
    const page = parsePageData(res)
    systemLogs.value = page.records.map((item, index) => {
      const view = toViewSystemLog(item, index)
      return {
        ...view,
        categoryLabel: view.categoryLabel || LOG_CATEGORY_LABELS[view.category] || view.category,
      }
    })
    pagination.value.total = page.total
    pagination.value.current = page.current || pagination.value.current
    const visibleIds = new Set(systemLogs.value.map((log) => log.id))
    selectedLogIds.value = selectedLogIds.value.filter((id) => visibleIds.has(id))
  } catch {
    systemLogs.value = []
  } finally {
    listLoading.value = false
  }
}

function handleFilterChange() {
  pagination.value.current = 1
  selectedLogIds.value = []
  fetchLogs()
}

function resetLogFilters() {
  logCategory.value = 'all'
  logStartTime.value = ''
  logEndTime.value = ''
  selectedLogIds.value = []
  pagination.value.current = 1
  fetchLogs()
}

function toggleLogSelection(logId) {
  selectedLogIds.value = selectedLogIds.value.includes(logId)
    ? selectedLogIds.value.filter((id) => id !== logId)
    : [...selectedLogIds.value, logId]
}

function toggleAllFilteredLogs() {
  const filteredIds = systemLogs.value.map((log) => log.id)
  if (isAllFilteredLogsSelected.value) {
    selectedLogIds.value = selectedLogIds.value.filter((id) => !filteredIds.includes(id))
    return
  }
  selectedLogIds.value = Array.from(new Set([...selectedLogIds.value, ...filteredIds]))
}

function getExportFileTimestamp() {
  const now = new Date()
  const pad = (value) => String(value).padStart(2, '0')
  return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`
}

function downloadBlob(blob, filename) {
  const downloadUrl = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = downloadUrl
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 0)
}

async function handleExportLogs() {
  if (hasInvalidLogTimeRange.value) return
  exporting.value = true
  try {
    const payload = {
      ids: selectedLogIds.value,
      category: logCategory.value === 'all' ? '' : logCategory.value,
      level: '',
      startTime: logStartTime.value || '',
      endTime: logEndTime.value || '',
      keyword: '',
    }
    const blob = await exportSystemLogs(payload)
    if (!(blob instanceof Blob)) {
      ElMessage.error('导出失败')
      return
    }
    if ((blob.type || '').includes('json')) {
      const text = await blob.text()
      try {
        const json = JSON.parse(text)
        ElMessage.error(json.msg || json.message || '导出失败')
      } catch {
        ElMessage.error('导出失败')
      }
      return
    }
    downloadBlob(blob, `运行日志_${getExportFileTimestamp()}.csv`)
    ElMessage.success(selectedLogIds.value.length ? `已导出 ${selectedLogIds.value.length} 条运行日志` : '日志已导出')
  } catch {
    /* request 拦截器已提示 */
  } finally {
    exporting.value = false
  }
}

onMounted(fetchLogs)
</script>

<style scoped lang="scss">
.search-bar .search-wrap {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
  min-width: 0;
  flex-wrap: wrap;
}

.filter-select-wrap {
  display: flex;
  align-items: center;
  gap: 6px;
}

.filter-label {
  font-size: 14px;
  color: #1a2233;
  white-space: nowrap;
}

.filter-select-el {
  min-width: 140px;
}

.filter-datetime {
  width: 196px;
}

.page-alert {
  margin-bottom: 12px;
}

.custom-page {
  display: flex;
  justify-content: flex-end;
  padding: 12px 16px;
}

.log-panel {
  display: flex;
  flex-direction: column;
  min-height: 0;
  flex: 1;
  border: none;
  padding: 0;
}

.system-log-list {
  display: flex;
  flex-direction: column;
  min-height: 260px;
  max-height: calc(100vh - 280px);
  overflow: auto;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  background: #fff;
}

.system-log-list-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex: 0 0 auto;
  padding: 9px 12px;
  border-bottom: 1px solid #e2e8f0;
  background: #f8fafc;
  color: #94a3b8;
  font-size: 12px;
}

.system-log-select-all {
  display: inline-flex;
  align-items: center;
  cursor: pointer;
}

.system-log-row {
  display: grid;
  grid-template-columns: 22px 155px 74px 55px minmax(0, 1fr);
  align-items: center;
  gap: 10px;
  min-height: 44px;
  padding: 9px 12px;
  border-bottom: 1px solid #e2e8f0;
  color: #1e293b;
  font-size: 12px;
  cursor: pointer;
  transition: background-color 0.15s ease;
}

.system-log-check {
  display: flex;
  align-items: center;
}

.system-log-row:last-child {
  border-bottom: 0;
}

.system-log-row:hover {
  background: #f8fafc;
}

.system-log-time {
  color: #64748b;
  font-family: ui-monospace, monospace;
  font-size: 12px;
  white-space: nowrap;
}

.system-log-category,
.system-log-level {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: fit-content;
  padding: 2px 5px;
  border-radius: 3px;
  font-size: 11px;
  font-weight: 700;
  line-height: 1.4;
  white-space: nowrap;
}

.system-log-category.system {
  background: rgba(2, 132, 199, 0.1);
  color: #0369a1;
}

.system-log-category.alarm {
  background: rgba(239, 68, 68, 0.1);
  color: #b91c1c;
}

.system-log-category.operation {
  background: rgba(124, 58, 237, 0.1);
  color: #6d28d9;
}

.system-log-category.login {
  background: rgba(5, 150, 105, 0.1);
  color: #047857;
}

.system-log-level {
  background: rgba(100, 116, 139, 0.1);
  color: #475569;
}

.system-log-level.success {
  background: rgba(22, 163, 74, 0.1);
  color: #15803d;
}

.system-log-level.warning {
  background: rgba(217, 119, 6, 0.12);
  color: #b45309;
}

.system-log-level.error {
  background: rgba(220, 38, 38, 0.1);
  color: #b91c1c;
}

.system-log-message {
  min-width: 0;
  overflow-wrap: anywhere;
  line-height: 1.5;
}

.system-log-empty {
  padding: 40px 12px;
  color: #94a3b8;
  text-align: center;
}

@media (max-width: 900px) {
  .system-log-row {
    grid-template-columns: 22px minmax(0, 1fr);
    align-items: start;
  }

  .system-log-row > .system-log-time,
  .system-log-row > .system-log-category,
  .system-log-row > .system-log-level,
  .system-log-row > .system-log-message {
    grid-column: 2;
  }

  .filter-select-wrap {
    width: 100%;
    justify-content: space-between;
  }

  .filter-select-el,
  .filter-datetime {
    flex: 1;
    width: auto;
    min-width: 0;
  }
}
</style>
