<template>
  <div class="ms-page">
    <div class="search-bar">
      <div class="search-wrap">
        <div class="filter-select-wrap">
          <span class="filter-label">监控设备</span>
          <el-select
            v-model="selectedSource"
            class="filter-select-el"
            placeholder="请选择监控设备"
            popper-class="ms-topbar-select-dropdown"
          >
            <el-option v-for="dev in deviceList" :key="dev.id" :label="dev.name" :value="dev.id" />
          </el-select>
        </div>
        <div class="filter-select-wrap">
          <span class="filter-label">录制类型</span>
          <el-select v-model="recordType" class="filter-select-el" placeholder="全部" clearable>
            <el-option label="全天录制" :value="1" />
            <el-option label="报警录制" :value="2" />
          </el-select>
        </div>
        <div class="filter-select-wrap">
          <span class="filter-label">录制时段</span>
          <el-date-picker
            v-model="dateRange"
            type="datetimerange"
            range-separator="至"
            start-placeholder="开始时间"
            end-placeholder="结束时间"
            value-format="YYYY-MM-DD HH:mm:ss"
            class="filter-date-range"
            popper-class="ms-topbar-select-dropdown"
          />
        </div>
        <el-button type="primary" :loading="loading" @click="handleQuery">查询</el-button>
        <el-button @click="handleReset">重置</el-button>
      </div>
    </div>

    <div class="data-content" v-loading="loading">
      <el-table
        empty-text="无符合筛选条件的录像归档文件"
        :data="pagedRecords"
        style="width: 100%"
        class="custom-table"
        :max-height="tableHeight"
      >
        <el-table-column label="序号" width="80" align="center">
          <template #default="{ $index }">
            {{ startIndex + $index + 1 }}
          </template>
        </el-table-column>
        <el-table-column prop="source_name" label="设备名称" min-width="140">
          <template #default="{ row }">
            <span class="text-bold">{{ row.source_name }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="describe" label="通道名称" min-width="120" />
        <el-table-column prop="file_name" label="视频名称" min-width="180" show-overflow-tooltip />
        <el-table-column label="视频录制类型" min-width="120">
          <template #default="{ row }">
            <el-tag :type="row.video_record_type === 1 ? 'primary' : 'danger'" size="small" effect="plain">
              {{ row.video_record_type === 1 ? '全天录制' : '报警录制' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="视频大小" min-width="100">
          <template #default="{ row }">
            {{ bytesToMegabytes(row.file_size) }}M
          </template>
        </el-table-column>
        <el-table-column label="录制时长" min-width="100">
          <template #default="{ row }">
            {{ parseFloat(row.time_len || 0).toFixed(2) }}s
          </template>
        </el-table-column>
        <el-table-column label="状态" min-width="100">
          <template #default="{ row }">
            <span
              class="opt-status"
              :class="row.analyse_status === 2 ? 'opt-status--success' : row.analyse_status === 1 ? 'opt-status--pending' : ''"
            >
              <span class="opt-status-dot"></span>
              {{ statusMap[row.analyse_status] || '未分析' }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="140" align="center" fixed="right">
          <template #default="{ row }">
            <div class="action-buttons">
              <el-button type="primary" link @click="handlePlay(row)">回放</el-button>
              <el-button type="danger" link @click="handleDelete(row)">删除</el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>

      <div class="custom-page">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :total="totalItems"
          :page-sizes="[10, 20, 50, 100]"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
        />
      </div>
    </div>

    <el-dialog v-model="dialogVisible" title="视频录像" width="680px" destroy-on-close @closed="videoSrc = ''">
      <div class="video-dialog-player">
        <video v-if="videoSrc" :src="videoSrc" controls autoplay />
      </div>
      <template #footer>
        <el-button @click="dialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useTableHeight } from '@/utils/useTableHeight'
import { searchCameraRecordings, getCameraList } from '@/api/edgeNode'
import { toViewVideoRecording, parsePageData, toViewCameraTerminal } from '@/api/edgeNode/adapters.js'

const tableHeight = useTableHeight(259)

const statusMap = {
  0: '不显示',
  1: '未分析',
  2: '已分析',
}

const pageSize = ref(10)
const currentPage = ref(1)
const allRecords = ref([])
const recordsList = ref([])

const deviceList = ref([])

const selectedSource = ref('')
const recordType = ref(null)
const dateRange = ref(null)
const dialogVisible = ref(false)
const videoSrc = ref('')
const loading = ref(false)

const totalItems = computed(() => recordsList.value.length)
const startIndex = computed(() => (currentPage.value - 1) * pageSize.value)
const pagedRecords = computed(() =>
  recordsList.value.slice(startIndex.value, startIndex.value + pageSize.value),
)

function bytesToMegabytes(bytes) {
  return (bytes / 1048576).toFixed(2)
}

function parseRecordTime(record) {
  const fullMatch = record.file_name.match(/(\d{8})_(\d{6})/)
  if (fullMatch) {
    const d = fullMatch[1]
    const t = fullMatch[2]
    return new Date(
      `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}T${t.slice(0, 2)}:${t.slice(2, 4)}:${t.slice(4, 6)}`,
    ).getTime()
  }
  const timeMatch = record.file_name.match(/_(\d{6})\.mp4$/)
  if (timeMatch) {
    const t = timeMatch[1]
    return new Date(`2026-06-02T${t.slice(0, 2)}:${t.slice(2, 4)}:${t.slice(4, 6)}`).getTime()
  }
  return 0
}

async function loadDeviceList() {
  try {
    const res = await getCameraList({ current: 1, size: 100, keyword: '' })
    const { records } = parsePageData(res)
    deviceList.value = records.map((c) => {
      const view = toViewCameraTerminal(c)
      return { id: view.id, name: view.name }
    })
    if (deviceList.value.length) {
      selectedSource.value = deviceList.value[0].id
    }
  } catch {
    deviceList.value = []
  }
}

function toIsoRange(dateStr) {
  if (!dateStr) return ''
  return new Date(dateStr).toISOString()
}

async function fetchRecordings() {
  if (!selectedSource.value) {
    ElMessage.warning('请先选择监控设备')
    return
  }

  loading.value = true
  try {
    const res = await searchCameraRecordings({
      cameraId: selectedSource.value,
      startTime: toIsoRange(dateRange.value?.[0]),
      endTime: toIsoRange(dateRange.value?.[1]),
      maxResults: 200,
    })
    allRecords.value = (res?.data ?? []).map((r, i) => toViewVideoRecording(r, i))
    applyFilter()
  } catch {
    /* request 拦截器已提示 */
  } finally {
    loading.value = false
  }
}
function applyFilter() {
  let filtered = [...allRecords.value]

  if (selectedSource.value) {
    filtered = filtered.filter((r) => r.source_id === selectedSource.value || !r.source_id)
  }

  if (recordType.value) {
    filtered = filtered.filter((r) => r.video_record_type === recordType.value)
  }

  if (dateRange.value?.[0] && dateRange.value?.[1]) {
    const start = new Date(dateRange.value[0]).getTime()
    const end = new Date(dateRange.value[1]).getTime()
    filtered = filtered.filter((r) => {
      if (r.startTime) {
        const ts = new Date(r.startTime).getTime()
        return ts >= start && ts <= end
      }
      const ts = parseRecordTime(r)
      return ts >= start && ts <= end
    })
  }

  recordsList.value = filtered
  currentPage.value = 1
}

function handleQuery() {
  fetchRecordings()
}

function handleReset() {
  selectedSource.value = deviceList.value[0]?.id ?? ''
  recordType.value = null
  dateRange.value = null
  allRecords.value = []
  recordsList.value = []
  currentPage.value = 1
}

function handleSizeChange() {
  currentPage.value = 1
}

function handlePlay(item) {
  videoSrc.value = item.file_path
  dialogVisible.value = true
}

async function handleDelete(item) {
  try {
    await ElMessageBox.confirm(`确定删除录像 "${item.file_name}"？`, '删除确认', { type: 'warning' })
    allRecords.value = allRecords.value.filter((r) => r.id !== item.id)
    applyFilter()
    ElMessage.success('已从列表移除（远端录像需设备端删除）')
  } catch {
    /* cancelled */
  }
}

onMounted(loadDeviceList)
</script>

<style scoped lang="scss">
.search-bar .search-wrap {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
  min-width: 0;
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

.filter-date-range {
  width: 360px;
}

.filter-date-range :deep(.el-input__wrapper) {
  min-height: 32px;
}

.filter-select-el :deep(.el-select__wrapper) {
  min-height: 32px;
}

.video-dialog-player {
  width: 100%;
  height: 360px;
  background: #000;
  border-radius: 6px;
  overflow: hidden;

  video {
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
}
</style>
