<template>
  <div class="ms-page">
    <div class="search-bar">
      <div class="search-wrap">
        <div class="search-filters">
        <div class="filter-select-wrap">
          <span class="filter-label">监控设备</span>
          <el-select
            v-model="selectedSource"
            class="filter-select-el"
            placeholder="请选择监控设备"
            popper-class="ms-topbar-select-dropdown"
            @change="handleFilterChange"
          >
            <el-option v-for="dev in deviceList" :key="dev.id" :label="dev.name" :value="dev.id" />
          </el-select>
        </div>
        <div class="filter-select-wrap">
          <span class="filter-label">报警时段</span>
          <el-date-picker
            v-model="dateRange"
            type="datetimerange"
            range-separator="至"
            start-placeholder="开始时间"
            end-placeholder="结束时间"
            value-format="YYYY-MM-DD HH:mm:ss"
            style="width: 380px"
          />
        </div>
        <div class="filter-select-wrap">
          <span class="filter-label">置信度筛选</span>
          <el-input-number
            v-model="minConfidence"
            class="filter-confidence-el"
            :min="0"
            :max="100"
            :precision="0"
            :controls="false"
            :value-on-clear="null"
            placeholder="请输入"
          />
          <span class="filter-suffix">%</span>
        </div>
        </div>
        <el-button
          class="batch-confirm-btn"
          type="success"
          :disabled="selectedIds.length === 0"
          :loading="batchConfirming"
          @click="handleBatchConfirm"
        >
          批量核销 ({{ selectedIds.length }})
        </el-button>
      </div>
    </div>

    <div class="data-content" v-loading="loading">
      <div v-if="recordsList.length > 0" class="ms-card-grid alarm-card-grid">
        <div
          v-for="item in recordsList"
          :key="item.id"
          class="ms-alarm-card"
          :class="{ 'ms-alarm-card--selected': selectedIds.includes(item.id) }"
        >
          <div class="alarm-card-body" @click="handleOpenDetail(item)">
          <div class="alarm-card-header">
            <div class="alarm-card-select" @click.stop>
              <el-checkbox
                :model-value="selectedIds.includes(item.id)"
                :disabled="item.isConfirmed"
                @change="(v) => toggleSelect(item.id, v)"
              />
            </div>
            <span class="alarm-card-title" :title="item.alertName">{{ item.alertName || '告警事件' }}</span>
            <span class="alarm-card-time">
              <el-icon :size="11"><Clock /></el-icon>
              {{ formatTime(item.time) }}
            </span>
          </div>
            <div v-if="getImageUrl(item)" class="alarm-card-preview">
            <AlarmSnapshot
              :src="getImageUrl(item)"
              alt="抓拍画面"
              :boxes="item.detectionBoxes"
              :min-confidence="minConfidence"
            />
          </div>
          <div v-else class="alarm-card-preview alarm-no-image">暂无抓拍图</div>
          <div v-if="item.isConfirmed" class="alarm-confirmed-tag">已核销</div>
          </div>
        </div>
      </div>

      <div v-else class="ms-empty">
        <el-icon :size="36"><Warning /></el-icon>
        <span>暂无符合条件的抓拍历史记录</span>
      </div>

      <div v-if="pagination.total > pagination.size" class="alarm-pagination">
        <el-pagination
          v-model:current-page="pagination.current"
          :page-size="pagination.size"
          :total="pagination.total"
          layout="total, prev, pager, next"
          background
          small
          @current-change="fetchAlarms"
        />
      </div>
    </div>

    <el-dialog
      v-model="dialogVisible"
      :title="`抓拍图像视觉核查 (${selectedForm?.id ?? ''})`"
      width="800px"
      destroy-on-close
    >
      <div v-loading="detailLoading">
      <template v-if="selectedForm">
        <div class="detail-grid">
          <div class="detail-preview">
            <AlarmSnapshot
              v-if="getImageUrl(selectedForm)"
              ref="snapshotRef"
              :src="getImageUrl(selectedForm)"
              alt="抓拍详情"
              :boxes="selectedForm.detectionBoxes"
              :min-confidence="minConfidence"
              zoomable
            />
            <div v-else class="alarm-no-image">暂无抓拍图</div>
          </div>

          <div class="detail-meta">
            <div class="detail-field">
              <span class="detail-label">事件名称:</span>
              <span class="detail-value detail-value--danger">{{ selectedForm.alertName || '告警事件' }}</span>
            </div>
            <div class="detail-field">
              <span class="detail-label">抓拍防区:</span>
              <span class="detail-value">{{ selectedForm.cameraName }}</span>
            </div>
            <div class="detail-field">
              <span class="detail-label">分析时间:</span>
              <span class="detail-value detail-value--mono">{{ selectedForm.time }}</span>
            </div>
            <div class="detail-field">
              <span class="detail-label">严重等级:</span>
              <span class="detail-value">{{ levelLabel(selectedForm.level) }}</span>
            </div>
            <!-- 算法标识 / 检测框坐标暂不展示 -->
            <template v-if="false">
            <div class="detail-field">
              <span class="detail-label">算法标识:</span>
              <span class="detail-value detail-value--mono">{{ selectedForm.algorithm || '--' }}</span>
            </div>
            <div v-if="selectedForm.detectionBoxes.length" class="detail-field">
              <span class="detail-label">检测框 ({{ selectedForm.detectionBoxes.length }}):</span>
              <span
                v-for="(box, index) in selectedForm.detectionBoxes"
                :key="index"
                class="detail-value detail-value--mono"
              >
                #{{ index + 1 }} X {{ box.x.toFixed(1) }}% · Y {{ box.y.toFixed(1) }}% ·
                W {{ box.w.toFixed(1) }}% · H {{ box.h.toFixed(1) }}%
              </span>
            </div>
            </template>
          </div>
        </div>
      </template>
      </div>

      <template #footer>
        <el-button
          v-if="selectedForm && getImageUrl(selectedForm)"
          :loading="downloading"
          @click="handleDownloadImage"
        >
          下载图片
        </el-button>
        <el-button @click="dialogVisible = false">关闭核查</el-button>
        <el-button
          v-if="selectedForm && !selectedForm.isConfirmed"
          type="primary"
          :loading="confirming"
          @click="handleConfirmSelected"
        >
          确认核销
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { Clock, Warning } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  getAlarmList,
  getCameraList,
  getAlarmDetail,
  confirmAlarm,
  batchConfirmAlarms,
} from '@/api/edgeNode'
import {
  toViewAlarm,
  parsePageData,
  toViewCameraTerminal,
  resolveAlarmSnapshot,
} from '@/api/edgeNode/adapters.js'
import { useEdgeNodeStore } from '@/composables/useEdgeNodeStore'
import AlarmSnapshot from '@/components/AlarmSnapshot.vue'

const { refreshEdgeData } = useEdgeNodeStore()

const LEVEL_LABELS = {
  warning: '一般 (warning)',
  critical: '严重 (critical)',
  fatal: '致命 (fatal)',
}

function getImageUrl(item) {
  return item?.snapshotUrl || resolveAlarmSnapshot(item) || ''
}

function triggerBlobDownload(blob, filename) {
  const objectUrl = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = objectUrl
  link.download = filename
  link.rel = 'noopener'
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(objectUrl)
}

async function handleDownloadImage() {
  const item = selectedForm.value
  if (!getImageUrl(item)) {
    ElMessage.warning('暂无抓拍图可下载')
    return
  }

  downloading.value = true
  try {
    const exporter = snapshotRef.value
    if (!exporter?.exportAnnotatedBlob) {
      throw new Error('snapshot not ready')
    }
    const blob = await exporter.exportAnnotatedBlob()
    triggerBlobDownload(blob, `alarm-${item?.id || 'snapshot'}.png`)
  } catch {
    ElMessage.error('图片下载失败')
  } finally {
    downloading.value = false
  }
}

function levelLabel(level) {
  return LEVEL_LABELS[level] || level || '--'
}

const deviceList = ref([])
const recordsList = ref([])
const selectedSource = ref('')
const dateRange = ref(null)
const minConfidence = ref(null)
const dialogVisible = ref(false)
const selectedForm = ref(null)
const snapshotRef = ref(null)
const loading = ref(false)
const detailLoading = ref(false)
const confirming = ref(false)
const downloading = ref(false)
const batchConfirming = ref(false)
const selectedIds = ref([])
const pagination = ref({ current: 1, size: 12, total: 0, pages: 0 })

function formatTime(time) {
  if (!time) return '--'
  const parts = String(time).split(' ')
  return parts.length > 1 ? parts[1] : time
}

async function loadDeviceList() {
  try {
    const res = await getCameraList({ current: 1, size: 100, keyword: '' })
    const { records } = parsePageData(res)
    const cams = records.map(toViewCameraTerminal)
    deviceList.value = cams.map((c) => ({ id: c.id, name: c.name }))
  } catch {
    deviceList.value = []
  }
}

function handleFilterChange() {
  pagination.value.current = 1
  selectedIds.value = []
  fetchAlarms()
}

async function fetchAlarms() {
  loading.value = true
  try {
    const { current, size } = pagination.value
    const params = {
      current,
      size,
      keyword: '',
      cameraId: selectedSource.value || '',
      startTime: dateRange.value?.[0] ?? '',
      endTime: dateRange.value?.[1] ?? '',
    }
    const res = await getAlarmList(params)
    const page = parsePageData(res)
    recordsList.value = page.records.map(toViewAlarm)
    pagination.value = {
      current: page.current,
      size: page.size,
      total: page.total,
      pages: page.pages,
    }
  } catch {
    /* request 拦截器已提示 */
  } finally {
    loading.value = false
  }
}

watch(dateRange, () => {
  pagination.value.current = 1
  selectedIds.value = []
  fetchAlarms()
})

function toggleSelect(id, checked) {
  if (checked) {
    if (!selectedIds.value.includes(id)) {
      selectedIds.value = [...selectedIds.value, id]
    }
  } else {
    selectedIds.value = selectedIds.value.filter((x) => x !== id)
  }
}

async function handleConfirmSelected() {
  if (!selectedForm.value?.id) return
  confirming.value = true
  try {
    await confirmAlarm(selectedForm.value.id)
    ElMessage.success('告警已核销')
    dialogVisible.value = false
    selectedIds.value = selectedIds.value.filter((id) => id !== selectedForm.value.id)
    await fetchAlarms()
    refreshEdgeData()
  } catch {
    /* request 拦截器已提示 */
  } finally {
    confirming.value = false
  }
}

async function handleBatchConfirm() {
  if (selectedIds.value.length === 0) return
  try {
    await ElMessageBox.confirm(
      `确定批量核销选中的 ${selectedIds.value.length} 条告警？`,
      '批量核销',
      { type: 'warning' },
    )
  } catch {
    return
  }

  batchConfirming.value = true
  try {
    await batchConfirmAlarms([...selectedIds.value])
    ElMessage.success('批量核销成功')
    selectedIds.value = []
    await fetchAlarms()
    refreshEdgeData()
  } catch {
    /* request 拦截器已提示 */
  } finally {
    batchConfirming.value = false
  }
}

onMounted(async () => {
  await loadDeviceList()
  await fetchAlarms()
})

async function handleOpenDetail(item) {
  dialogVisible.value = true
  detailLoading.value = true
  selectedForm.value = null

  try {
    const res = await getAlarmDetail(item.id)
    selectedForm.value = toViewAlarm(res?.data ?? item)
  } catch {
    selectedForm.value = toViewAlarm(item)
  } finally {
    detailLoading.value = false
  }
}
</script>

<style scoped lang="scss">
.ms-card-grid.alarm-card-grid {
  grid-template-columns: repeat(auto-fill, minmax(max(320px, calc((100% - 48px) / 4)), 1fr));
}

.search-bar .search-wrap {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
  min-width: 0;
}

.search-filters {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  min-width: 0;
}

.batch-confirm-btn {
  margin-left: auto;
  flex-shrink: 0;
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
  min-width: 180px;
}

.filter-confidence-el {
  width: 88px;
}

.filter-confidence-el :deep(.el-input__wrapper) {
  min-height: 32px;
}

.filter-suffix {
  font-size: 14px;
  color: #1a2233;
  white-space: nowrap;
}

.filter-select-el :deep(.el-select__wrapper) {
  min-height: 32px;
}

.ms-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.ms-alarm-card {
  position: relative;
}

.ms-alarm-card--selected {
  outline: 2px solid #2563eb;
  outline-offset: 2px;
  border-radius: 8px;
}

.alarm-card-select {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  line-height: 1;
}

.alarm-card-body {
  cursor: pointer;
  position: relative;
}

.alarm-confirmed-tag {
  position: absolute;
  bottom: 8px;
  right: 8px;
  background: rgba(34, 197, 94, 0.9);
  color: #fff;
  font-size: 10px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 4px;
  z-index: 4;
}

.alarm-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  padding: 8px 12px 8px 10px;
  border-bottom: 1px solid #e2e8f0;
  background: #f8fafc;
}

.alarm-card-title {
  flex: 1;
  min-width: 0;
  font-size: 12px;
  font-weight: 600;
  color: #ef4444;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.alarm-card-time {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: #64748b;
}

.alarm-card-preview {
  position: relative;
  height: 170px;
  background: #0f172a;
  overflow: hidden;

}

.alarm-no-image {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #64748b;
  font-size: 12px;
}

.detail-grid {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.detail-preview {
  position: relative;
  width: 100%;
  height: 420px;
  background: #0f172a;
  border-radius: 6px;
  overflow: hidden;
}

.detail-meta {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px 24px;
  font-size: 13px;
}

.detail-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.detail-label {
  color: #64748b;
  font-size: 11px;
}

.detail-value {
  font-weight: 600;
  color: #1e293b;

  &--danger {
    color: #ef4444;
  }

  &--mono {
    font-family: ui-monospace, monospace;
    font-size: 12px;
  }
}

.alarm-pagination {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}
</style>
