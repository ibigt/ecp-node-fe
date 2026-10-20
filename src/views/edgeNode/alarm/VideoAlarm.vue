<template>
  <div class="ms-page">
    <div class="search-bar">
      <div class="search-wrap">
        <div class="search-row">
        <div class="search-filters">
        <div class="filter-select-wrap">
          <span class="filter-label">数据来源</span>
          <el-select
            v-model="selectedSource"
            class="filter-select-el filter-camera-el"
            placeholder="请选择数据来源"
            clearable
            popper-class="ms-topbar-select-dropdown"
            @change="handleSourceChange"
          >
            <el-option v-for="dev in effectiveDeviceList" :key="dev.id" :label="dev.name" :value="dev.id" />
          </el-select>
        </div>
        <div class="filter-select-wrap">
          <span class="filter-label">生效算法</span>
          <el-select
            v-model="selectedAlgorithm"
            class="filter-select-el filter-algorithm-el"
            placeholder="请选择生效算法"
            clearable
            filterable
            :no-data-text="selectedSource ? '该数据来源暂无生效算法' : '暂无生效算法'"
            popper-class="ms-topbar-select-dropdown"
            @change="handleAlgorithmChange"
          >
            <el-option
              v-for="algorithm in effectiveAlgorithmList"
              :key="algorithm.id"
              :label="algorithm.name"
              :value="algorithm.id"
            />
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
            class="filter-time-el"
          />
        </div>
        <div class="filter-select-wrap">
          <span class="filter-label">核销状态</span>
          <el-select
            v-model="confirmedStatus"
            class="filter-select-el filter-confirmed-el"
            placeholder="请选择核销状态"
            popper-class="ms-topbar-select-dropdown"
            @change="handleFilterChange"
          >
            <el-option label="全部" value="all" />
            <el-option label="未核销" value="unconfirmed" />
            <el-option label="已核销" value="confirmed" />
          </el-select>
        </div>
        </div>
          <el-button v-write
            class="batch-confirm-btn"
            type="success"
            :disabled="selectedIds.length === 0"
            :loading="batchConfirming"
            @click="handleBatchConfirm"
          >
            批量核销 ({{ selectedIds.length }})
          </el-button>
        </div>
        <div class="alarm-view-row">
          <div class="alarm-view-toggle" role="group" aria-label="视频告警展示模式">
            <button
              type="button"
              :class="{ active: viewMode === 'card' }"
              :aria-pressed="viewMode === 'card'"
              @click="viewMode = 'card'"
            >
              <el-icon :size="13"><Grid /></el-icon>
              卡片模式
            </button>
            <button
              type="button"
              :class="{ active: viewMode === 'list' }"
              :aria-pressed="viewMode === 'list'"
              @click="viewMode = 'list'"
            >
              <el-icon :size="13"><List /></el-icon>
              列表模式
            </button>
          </div>
        </div>
      </div>
    </div>

    <div class="data-content" v-loading="loading">
      <template v-if="viewMode === 'card'">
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
                <div class="alarm-card-header-meta">
                  <span
                    class="alarm-confirmed-tag"
                    :class="item.isConfirmed ? 'alarm-confirmed-tag--confirmed' : 'alarm-confirmed-tag--unconfirmed'"
                  >
                    <el-icon :size="11">
                      <CircleCheck v-if="item.isConfirmed" />
                      <Warning v-else />
                    </el-icon>
                    {{ item.isConfirmed ? '已核销' : '未核销' }}
                  </span>
                  <span class="alarm-card-time" :title="formatTime(item.time)">
                    <el-icon :size="11"><Clock /></el-icon>
                    {{ formatTime(item.time) }}
                  </span>
                </div>
              </div>
              <div v-if="getImageUrl(item)" class="alarm-card-preview">
                <AlarmSnapshot
                  :src="getImageUrl(item)"
                  lazy
                  alt="抓拍画面"
                  :boxes="item.detectionBoxes"
                />
              </div>
              <div v-else class="alarm-card-preview alarm-no-image">暂无抓拍图</div>
            </div>
          </div>
        </div>

        <div v-else class="ms-empty">
          <el-icon :size="36"><Warning /></el-icon>
          <span>暂无符合条件的抓拍历史记录</span>
        </div>
      </template>

      <el-table
        v-else
        empty-text="暂无数据"
        :data="recordsList"
        style="width: 100%"
        class="custom-table"
        :max-height="tableHeight"
      >
        <el-table-column width="48" align="center">
          <template #default="{ row }">
            <el-checkbox
              :model-value="selectedIds.includes(row.id)"
              :disabled="row.isConfirmed"
              @change="(v) => toggleSelect(row.id, v)"
            />
          </template>
        </el-table-column>
        <el-table-column label="序号" width="80" align="center">
          <template #default="{ $index }">
            {{ startIndex + $index + 1 }}
          </template>
        </el-table-column>
        <el-table-column prop="cameraName" label="监控设备" min-width="140" show-overflow-tooltip>
          <template #default="{ row }">
            {{ row.cameraName || '未知设备' }}
          </template>
        </el-table-column>
        <el-table-column label="分析内容" min-width="160" show-overflow-tooltip>
          <template #default="{ row }">
            <span class="text-bold">{{ row.alertName || '告警事件' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="识别目标" min-width="100">
          <template #default="{ row }">
            {{ getTargetCount(row) }} 项
          </template>
        </el-table-column>
        <el-table-column label="最高置信度" min-width="110">
          <template #default="{ row }">
            <span class="mono-text">{{ formatConfidence(row) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="算法" min-width="140" show-overflow-tooltip>
          <template #default="{ row }">
            {{ row.algorithm || '--' }}
          </template>
        </el-table-column>
        <el-table-column label="告警时间" min-width="170">
          <template #default="{ row }">
            <span class="mono-text">{{ row.time || '--' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="核销状态" min-width="110">
          <template #default="{ row }">
            <span
              class="opt-status"
              :class="row.isConfirmed ? 'opt-status--success' : 'opt-status--pending'"
            >
              <span class="opt-status-dot"></span>
              {{ row.isConfirmed ? '已核销' : '未核销' }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="100" align="right" fixed="right">
          <template #default="{ row }">
            <div class="action-buttons">
              <el-button type="primary" link @click="handleOpenDetail(row)">查看详情</el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>

      <div v-if="pagination.total > pagination.size" class="custom-page">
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
      width="900px"
      destroy-on-close
      class="alarm-detail-dialog"
      :show-close="false"
      :close-on-press-escape="!imageViewerVisible"
      @closed="resetDetailState"
    >
      <template #header>
        <div class="alarm-detail-header">
          <div class="alarm-detail-title">
            <el-icon :size="18"><Warning /></el-icon>
            <span>告警事件详情 ({{ selectedForm?.id ?? '' }})</span>
          </div>
          <button
            type="button"
            class="alarm-detail-close"
            aria-label="关闭"
            @click="dialogVisible = false"
          >
            <el-icon :size="16"><Close /></el-icon>
          </button>
        </div>
      </template>

      <div v-loading="detailLoading" class="alarm-detail-body">
        <template v-if="selectedForm">
          <div class="alarm-detail-main">
            <div
              class="alarm-detail-media"
              :class="{ clickable: !!getImageUrl(selectedForm) }"
              :role="getImageUrl(selectedForm) ? 'button' : undefined"
              :tabindex="getImageUrl(selectedForm) ? 0 : undefined"
              @click="openImageViewer"
              @keydown.enter="openImageViewer"
              @keydown.space.prevent="openImageViewer"
            >
              <AlarmSnapshot
                v-if="getImageUrl(selectedForm)"
                ref="snapshotRef"
                :src="getImageUrl(selectedForm)"
                alt="告警抓拍"
                :boxes="selectedForm.detectionBoxes"
              />
              <div v-else class="alarm-no-image">暂无抓拍图</div>
              <span v-if="getImageUrl(selectedForm)" class="alarm-image-zoom-hint">
                <el-icon :size="13"><ZoomIn /></el-icon>
                点击图片放大查看
              </span>
              <span
                v-if="getImageUrl(selectedForm) && !detailAnalysisRows.length"
                class="alarm-no-detection"
              >
                未发现识别目标
              </span>
            </div>

            <div class="alarm-detail-meta">
              <div class="alarm-meta-item">
                <span>事件名称:</span>
                <strong>{{ selectedForm.alertName || '告警事件' }}</strong>
              </div>
              <div class="alarm-meta-item">
                <span>抓拍防区:</span>
                <strong>{{ selectedForm.cameraName || '未知设备' }}</strong>
              </div>
              <div class="alarm-meta-item">
                <span>分析时间:</span>
                <strong class="alarm-mono-text">{{ selectedForm.time || '--' }}</strong>
              </div>
              <div class="alarm-meta-item">
                <span>算法名称:</span>
                <strong>{{ selectedForm.algorithm || '--' }}</strong>
              </div>
              <div class="alarm-meta-item">
                <span>严重等级:</span>
                <strong>{{ levelLabel(selectedForm.level) }}</strong>
              </div>
              <div class="alarm-meta-item">
                <span>识别目标:</span>
                <strong>{{ getTargetCount(selectedForm) }} 项</strong>
              </div>
              <div class="alarm-meta-item">
                <span>最高置信度:</span>
                <strong class="alarm-mono-text">{{ formatConfidence(selectedForm) }}</strong>
              </div>
              <div class="alarm-meta-item">
                <span>核销状态:</span>
                <strong
                  :class="selectedForm.isConfirmed ? 'alarm-confirmed-text' : 'alarm-unconfirmed-text'"
                >
                  {{ selectedForm.isConfirmed ? '已核销' : '未核销' }}
                </strong>
              </div>
            </div>
          </div>

          <section class="alarm-analysis-section">
            <div class="alarm-section-title">分析结果</div>
            <table class="alarm-analysis-table">
              <thead>
                <tr>
                  <th>序号</th>
                  <th>分析内容</th>
                  <th>置信度</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="detailAnalysisRows.length === 0">
                  <td colspan="3" class="alarm-no-results">暂无可用识别结果</td>
                </tr>
                <tr v-for="(row, index) in detailAnalysisRows" :key="row.id ?? index">
                  <td class="alarm-row-number">{{ String(index + 1).padStart(2, '0') }}</td>
                  <td>{{ row.name }}</td>
                  <td>{{ formatBoxConfidence(row.confidence) }}</td>
                </tr>
              </tbody>
            </table>
          </section>

          <div
            v-if="confirmationVisible && !selectedForm.isConfirmed"
            class="alarm-confirmation-panel"
          >
            <label :for="`alarm-processing-note-${selectedForm.id}`">处理意见</label>
            <el-input
              :id="`alarm-processing-note-${selectedForm.id}`"
              v-model="processingNoteDraft"
              type="textarea"
              :rows="3"
              placeholder="请输入处理意见（可选）"
            />
            <div class="alarm-confirmation-actions">
              <el-button size="small" @click="confirmationVisible = false">取消</el-button>
              <el-button v-write
                type="primary"
                size="small"
                :loading="confirming"
                @click="handleSubmitConfirmation"
              >
                提交核销
              </el-button>
            </div>
          </div>

          <div class="alarm-detail-footer">
            <span class="alarm-confirmed-time">
              {{ selectedForm.isConfirmed ? '该告警已完成核销' : '检测事件状态未因核销改变' }}
            </span>
            <div class="alarm-detail-actions">
              <el-button
                v-if="getImageUrl(selectedForm)"
                size="small"
                :loading="downloading"
                @click="handleDownloadImage"
              >
                <el-icon :size="13"><Download /></el-icon>
                下载图片
              </el-button>
              <el-button v-write
                type="primary"
                size="small"
                :disabled="selectedForm.isConfirmed"
                :loading="confirming"
                @click="handleOpenConfirmation"
              >
                <el-icon :size="13"><CircleCheck /></el-icon>
                {{ selectedForm.isConfirmed ? '已核销' : '确认核销' }}
              </el-button>
            </div>
          </div>
        </template>
      </div>
    </el-dialog>

    <Teleport to="body">
      <div
        v-if="imageViewerVisible && selectedForm && getImageUrl(selectedForm)"
        class="alarm-lightbox"
        @click.self="closeImageViewer"
      >
        <div class="alarm-lightbox-toolbar" @click.stop>
          <span>
            <el-icon :size="14"><ZoomIn /></el-icon>
            图片查看 · {{ imageZoom.toFixed(1) }}x
          </span>
          <div>
            <button type="button" aria-label="缩小" @click="handleLightboxZoomOut">
              <el-icon :size="14"><Minus /></el-icon>
            </button>
            <button type="button" aria-label="放大" @click="handleLightboxZoomIn">
              <el-icon :size="14"><Plus /></el-icon>
            </button>
            <button type="button" @click="handleLightboxReset">
              <el-icon :size="14"><RefreshRight /></el-icon>
              重置缩放
            </button>
            <button type="button" aria-label="关闭图片查看" @click="closeImageViewer">
              <el-icon :size="16"><Close /></el-icon>
            </button>
          </div>
        </div>
        <div
          class="alarm-lightbox-viewport"
          :class="{ panning: lightboxPanning }"
          @click.self="closeImageViewer"
        >
          <AlarmSnapshot
            ref="lightboxSnapshotRef"
            class="alarm-lightbox-snapshot"
            :src="getImageUrl(selectedForm)"
            alt="放大查看"
            :boxes="selectedForm.detectionBoxes"
            zoomable
            @zoom-change="imageZoom = $event"
            @pointerdown="lightboxPanning = true"
            @pointerup="lightboxPanning = false"
            @pointercancel="lightboxPanning = false"
          />
        </div>
        <span class="alarm-lightbox-help">
          滚动鼠标滑轮缩放，放大后按住鼠标拖动查看 · 点击遮罩或按 Esc 关闭
        </span>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { useRoute } from 'vue-router'
import {
  CircleCheck,
  Clock,
  Close,
  Download,
  Grid,
  List,
  Minus,
  Plus,
  RefreshRight,
  Warning,
  ZoomIn,
} from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useTableHeight } from '@/utils/useTableHeight'
import {
  getAlarmList,
  getBindingCameraOptions,
  getBindingAlgorithmOptions,
  getBindingList,
  getAlarmDetail,
  confirmAlarm,
  batchConfirmAlarms,
} from '@/api/edgeNode'
import {
  toViewAlarm,
  parsePageData,
  toViewIdNameOption,
  toViewBinding,
  resolveAlarmSnapshot,
} from '@/api/edgeNode/adapters.js'
import { useEdgeNodeStore } from '@/composables/useEdgeNodeStore'
import AlarmSnapshot from '@/components/AlarmSnapshot.vue'

const { refreshEdgeData } = useEdgeNodeStore()
const route = useRoute()
const tableHeight = useTableHeight(259)

const LEVEL_LABELS = {
  warning: '一般 (warning)',
  critical: '严重 (critical)',
  fatal: '致命 (fatal)',
}

const MANUAL_SOURCE_VALUE = '__manual__'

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
const algorithmList = ref([])
const activeBindings = ref([])
const recordsList = ref([])
const viewMode = ref('card')
const selectedSource = ref('')
const selectedAlgorithm = ref('')
const dateRange = ref(null)
const confirmedStatus = ref('all')
const dialogVisible = ref(false)
const selectedForm = ref(null)
const snapshotRef = ref(null)
const lightboxSnapshotRef = ref(null)
const imageViewerVisible = ref(false)
const imageZoom = ref(1)
const lightboxPanning = ref(false)
const loading = ref(false)
const detailLoading = ref(false)
const confirming = ref(false)
const downloading = ref(false)
const batchConfirming = ref(false)
const selectedIds = ref([])
const confirmationVisible = ref(false)
const processingNoteDraft = ref('')
const pagination = ref({ current: 1, size: 12, total: 0, pages: 0 })
const startIndex = computed(() => (pagination.value.current - 1) * pagination.value.size)
const detailAnalysisRows = computed(() => getAnalysisRows(selectedForm.value))
const effectiveDeviceList = computed(() => {
  if (!selectedAlgorithm.value) return deviceList.value
  const cameraIds = new Set(
    activeBindings.value
      .filter(
        (binding) => binding.enabled && binding.algorithmIds.includes(selectedAlgorithm.value),
      )
      .flatMap((binding) => binding.cameraIds),
  )
  return deviceList.value.filter(
    (dev) => dev.id === MANUAL_SOURCE_VALUE || cameraIds.has(dev.id),
  )
})

const effectiveAlgorithmList = computed(() => {
  if (!selectedSource.value) return algorithmList.value
  if (selectedSource.value === MANUAL_SOURCE_VALUE) return algorithmList.value
  const algorithmIds = new Set(
    activeBindings.value
      .filter((binding) => binding.enabled && binding.cameraIds.includes(selectedSource.value))
      .flatMap((binding) => binding.algorithmIds),
  )
  return algorithmList.value.filter((algorithm) => algorithmIds.has(algorithm.id))
})

function formatTime(time) {
  if (!time) return '--'
  return String(time)
}

function getTargetCount(item) {
  return item?.detectionBoxes?.length ?? 0
}

function getHighestConfidence(item) {
  const scores = (item?.detectionBoxes || [])
    .map((box) => box.score)
    .filter((score) => score != null && Number.isFinite(score))
  if (scores.length) return Math.max(...scores)
  const fallback = Number(item?.confidence)
  return Number.isFinite(fallback) ? fallback : null
}

function formatConfidence(item) {
  const value = getHighestConfidence(item)
  return value == null ? '--' : `${Math.round(value)}%`
}

function formatBoxConfidence(score) {
  return score == null || !Number.isFinite(score) ? '--' : `${Math.round(score)}%`
}

function getAnalysisRows(item) {
  if (!item) return []
  const boxes = item.detectionBoxes || []
  if (boxes.length > 0) {
    return boxes.map((box, index) => ({
      id: index,
      name: box.label || `识别目标 ${index + 1}`,
      confidence: box.score,
    }))
  }
  if (item.alertName) {
    return [{ id: 0, name: item.alertName, confidence: getHighestConfidence(item) }]
  }
  return []
}

function resetDetailState() {
  confirmationVisible.value = false
  processingNoteDraft.value = ''
  closeImageViewer()
}

function openImageViewer() {
  if (!getImageUrl(selectedForm.value)) return
  imageZoom.value = 1
  lightboxPanning.value = false
  imageViewerVisible.value = true
}

function closeImageViewer() {
  imageViewerVisible.value = false
  imageZoom.value = 1
  lightboxPanning.value = false
}

function handleLightboxZoomIn() {
  lightboxSnapshotRef.value?.zoomIn?.()
}

function handleLightboxZoomOut() {
  lightboxSnapshotRef.value?.zoomOut?.()
}

function handleLightboxReset() {
  lightboxSnapshotRef.value?.resetZoom?.()
}

function handleLightboxKeydown(event) {
  if (event.key === 'Escape' && imageViewerVisible.value) {
    event.stopPropagation()
    closeImageViewer()
  }
}

watch(imageViewerVisible, (visible) => {
  if (visible) {
    window.addEventListener('keydown', handleLightboxKeydown, true)
  } else {
    window.removeEventListener('keydown', handleLightboxKeydown, true)
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleLightboxKeydown, true)
})

function handleOpenConfirmation() {
  if (!selectedForm.value || selectedForm.value.isConfirmed) return
  confirmationVisible.value = true
}

async function loadDeviceList() {
  try {
    const res = await getBindingCameraOptions()
    const list = Array.isArray(res?.data) ? res.data : []
    deviceList.value = [
      { id: MANUAL_SOURCE_VALUE, name: '手动解析' },
      ...list.map(toViewIdNameOption).filter(Boolean),
    ]
  } catch {
    deviceList.value = [{ id: MANUAL_SOURCE_VALUE, name: '手动解析' }]
  }
}

async function loadAlgorithmList() {
  try {
    const res = await getBindingAlgorithmOptions()
    const list = Array.isArray(res?.data) ? res.data : []
    algorithmList.value = list.map(toViewIdNameOption).filter(Boolean)
  } catch {
    algorithmList.value = []
  }
}

async function loadActiveBindings() {
  try {
    const res = await getBindingList({
      current: 1,
      size: 1000,
      keyword: '',
      status: 'enabled',
    })
    const page = parsePageData(res)
    activeBindings.value = page.records.map(toViewBinding)
  } catch {
    activeBindings.value = []
  }
}

function handleSourceChange() {
  if (selectedAlgorithm.value) {
    const validIds = new Set(effectiveAlgorithmList.value.map((item) => item.id))
    if (!validIds.has(selectedAlgorithm.value)) {
      selectedAlgorithm.value = ''
    }
  }
  handleFilterChange()
}

function handleAlgorithmChange() {
  if (selectedSource.value && selectedSource.value !== MANUAL_SOURCE_VALUE) {
    const validIds = new Set(effectiveDeviceList.value.map((item) => item.id))
    if (!validIds.has(selectedSource.value)) {
      selectedSource.value = ''
    }
  }
  handleFilterChange()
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
      sourceType: selectedSource.value === MANUAL_SOURCE_VALUE ? 'manual' : '',
      cameraId: selectedSource.value === MANUAL_SOURCE_VALUE ? '' : selectedSource.value || '',
      algorithm: selectedAlgorithm.value || '',
      startTime: dateRange.value?.[0] ?? '',
      endTime: dateRange.value?.[1] ?? '',
    }
    if (confirmedStatus.value === 'confirmed') {
      params.confirmed = 1
    } else if (confirmedStatus.value === 'unconfirmed') {
      params.confirmed = 0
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

async function handleSubmitConfirmation() {
  if (!selectedForm.value?.id) return
  confirming.value = true
  try {
    await confirmAlarm(selectedForm.value.id)
    ElMessage.success('告警已核销')
    confirmationVisible.value = false
    processingNoteDraft.value = ''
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
  await Promise.all([
    loadDeviceList(),
    loadAlgorithmList(),
    loadActiveBindings(),
    fetchAlarms().then(openAlarmFromQuery),
  ])
})

watch(
  () => route.query.id,
  (id, prevId) => {
    if (id && id !== prevId) openAlarmFromQuery()
  },
)

async function openAlarmFromQuery() {
  const id = route.query.id
  if (!id) return
  const item = recordsList.value.find((record) => String(record.id) === String(id))
  await handleOpenDetail(item || { id })
}

async function handleOpenDetail(item) {
  dialogVisible.value = true
  detailLoading.value = true
  selectedForm.value = null
  resetDetailState()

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

.alarm-view-toggle {
  display: inline-flex;
  flex-shrink: 0;
  padding: 2px;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  background: #f8fafc;
}

.alarm-view-toggle button {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 28px;
  padding: 0 9px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: #94a3b8;
  cursor: pointer;
  font: inherit;
  font-size: 12px;
  font-weight: 600;
}

.alarm-view-toggle button:hover {
  color: #0284c7;
}

.alarm-view-toggle button.active {
  background: #ffffff;
  color: #0284c7;
  box-shadow: 0 1px 4px rgba(15, 23, 42, 0.1);
}

.mono-text {
  font-family: ui-monospace, monospace;
  font-size: 12px;
  color: #64748b;
}

.action-buttons {
  display: flex;
  justify-content: flex-end;
  gap: 4px;
}

.search-bar .search-wrap {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 10px;
  flex: 1;
  min-width: 0;
}

.search-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.search-filters {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  flex: 1;
  min-width: 0;
}

.alarm-view-row {
  display: flex;
  justify-content: flex-end;
}

.batch-confirm-btn {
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
  width: 160px;
  min-width: 160px;
}

.filter-camera-el,
.filter-algorithm-el {
  width: 170px;
  min-width: 170px;
}

.filter-time-el {
  width: 310px !important;
}

.filter-confirmed-el {
  width: 108px;
  min-width: 108px;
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
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 3px 6px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 700;
  white-space: nowrap;
  line-height: 1;
}

.alarm-confirmed-tag--confirmed {
  color: #047857;
  background: rgba(16, 185, 129, 0.12);
}

.alarm-confirmed-tag--unconfirmed {
  color: #b45309;
  background: rgba(245, 158, 11, 0.13);
}

.alarm-card-header-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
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
  white-space: nowrap;
}

.alarm-card-preview {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  background: #0f172a;
  overflow: hidden;

  :deep(.alarm-snapshot) {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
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

:deep(.alarm-detail-dialog) {
  .el-dialog__header {
    margin-right: 0;
    padding: 16px 18px;
    border-bottom: 1px solid #e2e8f0;
  }

  .el-dialog__body {
    padding: 0 18px 18px;
  }
}

.alarm-detail-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
}

.alarm-detail-title {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  color: #0f172a;
  font-size: 15px;
  font-weight: 700;

  .el-icon {
    flex-shrink: 0;
    color: #ef4444;
  }

  span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.alarm-detail-close {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  padding: 0;
  border: 0;
  background: transparent;
  color: #909399;
  cursor: pointer;

  &:hover {
    color: #409eff;
  }
}

.alarm-detail-body {
  min-height: 120px;
}

.alarm-detail-main {
  display: grid;
  grid-template-columns: minmax(0, 1.18fr) minmax(260px, 0.82fr);
  gap: 18px;
  margin-top: 16px;
  align-items: start;
}

.alarm-detail-media {
  position: relative;
  min-height: 320px;
  overflow: hidden;
  border-radius: 7px;
  background: #0f172a;

  .alarm-snapshot,
  .alarm-no-image {
    width: 100%;
    height: 320px;
  }

  &.clickable {
    cursor: zoom-in;
  }
}

.alarm-lightbox {
  position: fixed;
  inset: 0;
  z-index: 4000;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 64px 24px 28px;
  background: rgba(2, 6, 23, 0.88);
}

.alarm-lightbox-toolbar {
  position: absolute;
  top: 14px;
  right: 18px;
  left: 18px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  color: #e2e8f0;
  font-size: 12px;

  > span {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }

  > div {
    display: flex;
    align-items: center;
    gap: 5px;
  }

  button {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    min-height: 30px;
    padding: 5px 8px;
    border: 1px solid rgba(226, 232, 240, 0.25);
    border-radius: 4px;
    background: rgba(15, 23, 42, 0.72);
    color: #e2e8f0;
    cursor: pointer;
    font: inherit;
  }

  button:hover {
    border-color: rgba(226, 232, 240, 0.55);
    background: rgba(30, 41, 59, 0.88);
  }
}

.alarm-lightbox-viewport {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  overflow: hidden;
  cursor: default;

  &.panning {
    cursor: grabbing;
  }
}

.alarm-lightbox-snapshot {
  width: min(84vw, 1100px);
  height: 78vh;
  max-height: 78vh;
}

.alarm-lightbox-help {
  position: absolute;
  bottom: 14px;
  color: #cbd5e1;
  font-size: 10px;
  text-align: center;
  pointer-events: none;
}

.alarm-image-zoom-hint {
  position: absolute;
  right: 10px;
  bottom: 10px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 7px;
  border-radius: 4px;
  background: rgba(15, 23, 42, 0.78);
  color: #e2e8f0;
  font-size: 10px;
  pointer-events: none;
  z-index: 2;
}

.alarm-no-detection {
  position: absolute;
  left: 50%;
  bottom: 12px;
  transform: translateX(-50%);
  padding: 4px 7px;
  border-radius: 4px;
  background: rgba(15, 23, 42, 0.78);
  color: #cbd5e1;
  font-size: 10px;
  white-space: nowrap;
  pointer-events: none;
  z-index: 2;
}

.alarm-detail-meta {
  display: flex;
  flex-direction: column;
  gap: 11px;
  min-width: 0;
}

.alarm-meta-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;

  > span {
    color: #475569;
    font-size: 11px;
  }

  > strong {
    color: #0f172a;
    font-size: 12px;
    line-height: 1.45;
    font-weight: 600;
  }
}

.alarm-mono-text {
  font-family: ui-monospace, monospace;
  font-size: 11px !important;
}

.alarm-confirmed-text {
  color: #047857 !important;
}

.alarm-unconfirmed-text {
  color: #b45309 !important;
}

.alarm-analysis-section {
  margin-top: 18px;
}

.alarm-section-title {
  margin-bottom: 8px;
  padding-bottom: 7px;
  border-bottom: 1px solid #e2e8f0;
  color: #0f172a;
  font-size: 13px;
  font-weight: 700;
}

.alarm-analysis-table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  font-size: 12px;

  th,
  td {
    padding: 10px 12px;
    text-align: left;
    border-bottom: 1px solid #e2e8f0;
  }

  th {
    color: #64748b;
    font-weight: 600;
    background: #f8fafc;
  }

  th:first-child,
  td:first-child {
    width: 72px;
  }

  th:last-child,
  td:last-child {
    width: 100px;
  }
}

.alarm-row-number {
  color: #0284c7;
  font-family: ui-monospace, monospace;
  font-weight: 700;
}

.alarm-no-results {
  color: #94a3b8 !important;
  text-align: center;
}

.alarm-confirmation-panel {
  display: flex;
  flex-direction: column;
  gap: 7px;
  margin-top: 14px;
  padding: 12px;
  border: 1px solid rgba(2, 132, 199, 0.18);
  border-radius: 6px;
  background: rgba(2, 132, 199, 0.04);

  label {
    color: #475569;
    font-size: 11px;
    font-weight: 600;
  }
}

.alarm-confirmation-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.alarm-detail-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px solid #e2e8f0;
}

.alarm-confirmed-time {
  color: #94a3b8;
  font-size: 10px;
}

.alarm-detail-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  flex-wrap: wrap;

  .el-button {
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }
}

@media (max-width: 760px) {
  .alarm-detail-main {
    grid-template-columns: 1fr;
    gap: 13px;
  }

  .alarm-detail-media,
  .alarm-detail-media .alarm-snapshot,
  .alarm-detail-media .alarm-no-image {
    min-height: 240px;
    height: 240px;
  }

  .alarm-detail-footer {
    align-items: stretch;
    flex-direction: column;
  }

  .alarm-detail-actions {
    flex-wrap: wrap;

    .el-button {
      flex: 1;
      justify-content: center;
    }
  }

  .alarm-lightbox {
    padding-right: 10px;
    padding-left: 10px;
  }

  .alarm-lightbox-toolbar {
    top: 8px;
    right: 9px;
    left: 9px;
    align-items: flex-start;
    flex-direction: column;
  }

  .alarm-lightbox-toolbar > div {
    flex-wrap: wrap;
  }

  .alarm-lightbox-snapshot {
    width: 94vw;
    height: 70vh;
    max-height: 70vh;
  }

  .alarm-lightbox-help {
    right: 10px;
    bottom: 8px;
    left: 10px;
    line-height: 1.4;
  }
}

</style>
