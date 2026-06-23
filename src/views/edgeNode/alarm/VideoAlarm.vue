<template>
  <div class="ms-page">
    <div class="search-bar">
      <div class="search-wrap">
        <div class="filter-select-wrap">
          <span class="filter-label">监控设备</span>
          <el-select
            v-model="selectedSource"
            class="filter-select-el"
            placeholder="全部"
            clearable
            popper-class="ms-topbar-select-dropdown"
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
        <el-button type="primary" @click="handleQuery">查询</el-button>
        <el-button @click="handleReset">重置</el-button>
        <el-button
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
      <div v-if="recordsList.length > 0" class="ms-card-grid">
        <div
          v-for="item in recordsList"
          :key="item.id"
          class="ms-alarm-card"
          :class="{ 'ms-alarm-card--selected': selectedIds.includes(item.id) }"
        >
          <div class="alarm-card-select" @click.stop>
            <el-checkbox
              :model-value="selectedIds.includes(item.id)"
              :disabled="item.confirmed === 1"
              @change="(v) => toggleSelect(item.id, v)"
            />
          </div>
          <div class="alarm-card-body" @click="handleOpenDetail(item)">
          <div class="alarm-card-header">
            <span class="alarm-card-title" :title="getAiName(item)">{{ getAiName(item) }}</span>
            <span class="alarm-card-time">
              <el-icon :size="11"><Clock /></el-icon>
              {{ formatTime(item.time) }}
            </span>
          </div>
            <div v-if="getImageUrl(item)" class="alarm-card-preview">
            <img
              :src="getImageUrl(item)"
              alt="抓拍画面"
              referrerpolicy="no-referrer"
            />
            <div class="ai-bbox alarm-bbox">
              <span class="ai-bbox-label">YOLOv8 DETECTED</span>
            </div>
          </div>
          <div v-else class="alarm-card-preview alarm-no-image">暂无抓拍图</div>
          <div v-if="item.confirmed === 1" class="alarm-confirmed-tag">已核销</div>
          </div>
        </div>
      </div>

      <div v-else class="ms-empty">
        <el-icon :size="36"><Warning /></el-icon>
        <span>暂无符合条件的抓拍历史记录</span>
      </div>
    </div>

    <el-dialog
      v-model="dialogVisible"
      :title="`抓拍图像视觉核查 (${selectedForm?.id ?? ''})`"
      width="620px"
      destroy-on-close
    >
      <div v-loading="detailLoading">
      <template v-if="selectedForm">
        <div class="detail-grid">
          <div class="detail-preview">
            <img
              v-if="getImageUrl(selectedForm)"
              :src="getImageUrl(selectedForm)"
              alt="抓拍详情"
              referrerpolicy="no-referrer"
            />
            <div v-else class="alarm-no-image">暂无抓拍图</div>
            <div class="ai-bbox alarm-bbox">
              <span class="ai-bbox-label">{{ selectedForm.aiName }}</span>
            </div>
          </div>

          <div class="detail-meta">
            <div class="detail-field">
              <span class="detail-label">事件名称:</span>
              <span class="detail-value detail-value--danger">{{ selectedForm.alertName || selectedForm.aiName }}</span>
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
              <span class="detail-value">{{ selectedForm.level }}</span>
            </div>
          </div>
        </div>

        <div v-if="selectedForm.ai_value_parsed?.length" class="detail-breakdown">
          <h4 class="detail-breakdown-title">瑞芯微 NPU 卷积视觉类别分解 (Confidence breakdown)</h4>
          <el-table :data="selectedForm.ai_value_parsed" size="small" class="custom-table">
            <el-table-column prop="ai_name" label="事件名称" width="140">
              <template #default="{ row }">
                <span class="text-bold">{{ row.ai_name }}</span>
              </template>
            </el-table-column>
            <el-table-column label="分析内容 (Classes Detects)">
              <template #default="{ row }">
                <div class="confidence-tags">
                  <el-tag
                    v-for="(cls, cIdx) in row.ai_class"
                    :key="cIdx"
                    type="danger"
                    size="small"
                    effect="plain"
                  >
                    {{ cls.name }} : {{ (cls.confidence * 100).toFixed(0) }}% 置信度
                  </el-tag>
                </div>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </template>
      </div>

      <template #footer>
        <el-button @click="dialogVisible = false">关闭核查</el-button>
        <el-button
          v-if="selectedForm && selectedForm.confirmed !== 1"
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
import { ref, onMounted } from 'vue'
import { Clock, Warning } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  getAlarmList,
  getCameraList,
  getAlarmDetail,
  confirmAlarm,
  batchConfirmAlarms,
} from '@/api/edgeNode'
import { toViewAlarm, parsePageData, toViewCameraTerminal } from '@/api/edgeNode/adapters.js'
import { useEdgeNodeStore } from '@/composables/useEdgeNodeStore'

const { refreshEdgeData } = useEdgeNodeStore()

function getImageUrl(item) {
  return item?.snapshotUrl || item?.snapshotPath || ''
}

const deviceList = ref([{ id: '', name: '全部' }])
const recordsList = ref([])
const selectedSource = ref('')
const dateRange = ref(null)
const dialogVisible = ref(false)
const selectedForm = ref(null)
const loading = ref(false)
const detailLoading = ref(false)
const confirming = ref(false)
const batchConfirming = ref(false)
const selectedIds = ref([])

function parseAiValue(item) {
  try {
    const raw = item.ai_value || '[]'
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) return parsed
    return [{ ai_name: item.alertName, ai_class: [] }]
  } catch {
    return [{ ai_name: item.alertName || '告警事件', ai_class: [] }]
  }
}

function getAiName(item) {
  return parseAiValue(item)
    .map((v) => v.ai_name)
    .join(', ')
}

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
    deviceList.value = [
      { id: '', name: '全部' },
      ...cams.map((c) => ({ id: c.id, name: c.name })),
    ]
  } catch {
    deviceList.value = [{ id: '', name: '全部' }]
  }
}

async function fetchAlarms() {
  loading.value = true
  try {
    const params = {
      current: 1,
      size: 100,
      keyword: '',
      cameraId: selectedSource.value || '',
      startTime: dateRange.value?.[0] ?? '',
      endTime: dateRange.value?.[1] ?? '',
    }
    const res = await getAlarmList(params)
    const { records } = parsePageData(res)
    recordsList.value = records.map(toViewAlarm)
  } catch {
    /* request 拦截器已提示 */
  } finally {
    loading.value = false
  }
}

function handleQuery() {
  fetchAlarms()
}

function handleReset() {
  selectedSource.value = ''
  dateRange.value = null
  selectedIds.value = []
  fetchAlarms()
}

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
    const detail = toViewAlarm(res?.data ?? item)
    const parsedValue = parseAiValue(detail)
    selectedForm.value = {
      ...detail,
      ai_value_parsed: parsedValue,
      aiName: parsedValue.map((v) => v.ai_name).join(', '),
    }
  } catch {
    const parsedValue = parseAiValue(item)
    selectedForm.value = {
      ...item,
      ai_value_parsed: parsedValue,
      aiName: parsedValue.map((v) => v.ai_name).join(', '),
    }
  } finally {
    detailLoading.value = false
  }
}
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
  min-width: 180px;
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
  position: absolute;
  top: 8px;
  left: 8px;
  z-index: 5;
}

.alarm-card-body {
  cursor: pointer;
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
  padding: 10px 14px;
  border-bottom: 1px solid #e2e8f0;
  background: #f8fafc;
}

.alarm-card-title {
  font-size: 12px;
  font-weight: 600;
  color: #ef4444;
  max-width: 110px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.alarm-card-time {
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

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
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

.ai-bbox {
  position: absolute;
  border: 2px solid #ef4444;
  box-shadow: 0 0 8px rgba(239, 68, 68, 0.5);
}

.alarm-bbox {
  inset: 20% 30% 30% 20%;
}

.ai-bbox-label {
  position: absolute;
  top: -22px;
  left: -2px;
  padding: 2px 6px;
  font-size: 10px;
  font-weight: bold;
  color: #fff;
  white-space: nowrap;
  border-radius: 2px 2px 0 0;
  background: #ef4444;
}

.detail-grid {
  display: grid;
  grid-template-columns: 1.2fr 0.8fr;
  gap: 16px;
  align-items: start;
}

.detail-preview {
  position: relative;
  width: 100%;
  height: 220px;
  background: #0f172a;
  border-radius: 6px;
  overflow: hidden;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
}

.detail-meta {
  display: flex;
  flex-direction: column;
  gap: 12px;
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

.detail-breakdown {
  margin-top: 20px;
}

.detail-breakdown-title {
  font-weight: 600;
  font-size: 12px;
  margin: 0 0 8px;
  border-bottom: 1px solid #e2e8f0;
  padding-bottom: 6px;
  color: #1e293b;
}

.confidence-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
</style>
