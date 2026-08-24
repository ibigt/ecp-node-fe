<template>
  <div class="ms-page">
    <div class="search-bar">
      <div class="search-wrap">
        <el-input
          v-model="keyword"
          class="terminal-search"
          clearable
          placeholder="搜索终端名称、地址、协议或通道"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
        <div class="filter-select-wrap">
          <span class="filter-label">接入协议</span>
          <el-select v-model="protocolFilter" class="filter-select-el" placeholder="全部协议">
            <el-option label="全部协议" value="all" />
            <el-option
              v-for="protocol in VIDEO_ACCESS_PROTOCOLS"
              :key="protocol.value"
              :label="protocol.label"
              :value="protocol.value"
            />
          </el-select>
        </div>
        <div class="filter-select-wrap">
          <span class="filter-label">状态</span>
          <el-select v-model="statusFilter" class="filter-select-el" placeholder="全部状态">
            <el-option label="全部状态" value="all" />
            <el-option label="在线" value="online" />
            <el-option label="离线" value="offline" />
            <el-option label="待验证" value="pending" />
          </el-select>
        </div>
      </div>
      <div class="header-actions">
        <el-button v-if="hasActiveFilters" @click="clearFilters">清除筛选</el-button>
        <el-button type="primary" :icon="Plus" @click="openCreateModal">新增视频终端</el-button>
      </div>
    </div>

    <div class="data-content" v-loading="loading">
      <el-table
        v-if="filteredCameras.length"
        empty-text="暂无数据"
        :data="filteredCameras"
        style="width: 100%"
        class="custom-table"
        :max-height="tableHeight"
      >
        <el-table-column label="序号" width="70" align="center">
          <template #default="{ $index }">
            {{ String($index + 1).padStart(2, '0') }}
          </template>
        </el-table-column>
        <el-table-column label="视频终端名称" min-width="180">
          <template #default="{ row }">
            <div class="name-cell">
              <strong>{{ row.name }}</strong>
              <small>{{ row.ip || row.endpoint || '地址待配置' }}</small>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="视频流协议" min-width="130">
          <template #default="{ row }">
            <span class="protocol-tag">{{ getStreamProtocolLabel(row) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="分辨率" min-width="110">
          <template #default="{ row }">
            {{ row.resolution || '--' }}
          </template>
        </el-table-column>
        <el-table-column label="算法个数" min-width="110">
          <template #default="{ row }">
            <strong class="algorithm-count">{{ row.algorithmCount ?? row.modelIds?.length ?? 0 }}</strong>
            <span class="algorithm-unit">个</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" min-width="110">
          <template #default="{ row }">
            <span class="opt-status" :class="statusClass(row.status)">
              <span class="opt-status-dot"></span>
              {{ getVideoStatusLabel(row.status) }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="210" align="right" fixed="right">
          <template #default="{ row }">
            <div class="action-buttons">
              <el-button type="primary" link @click="openDetails(row)">详情</el-button>
              <el-button type="primary" link @click="openEditModal(row)">修改</el-button>
              <el-button type="danger" link @click="handleDelete(row)">删除</el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>

      <div v-else class="ms-empty">
        <el-icon :size="36"><VideoCamera /></el-icon>
        <strong>{{ hasActiveFilters ? '没有匹配的视频终端' : '暂无视频终端' }}</strong>
        <span>{{ hasActiveFilters ? '请调整筛选条件，或新增一个视频终端。' : '请新增一个视频终端。' }}</span>
        <el-button v-if="hasActiveFilters" style="margin-top: 8px" @click="clearFilters">
          清除筛选
        </el-button>
      </div>
    </div>

    <el-dialog
      v-model="showCreateModal"
      :title="editingCameraId ? '修改视频终端' : '新增视频终端'"
      width="760px"
      destroy-on-close
      @closed="resetCreateForm"
    >
      <p class="dialog-hint">先选择接入方式，再填写该协议的最小必填字段。</p>
      <el-alert v-if="formError" :title="formError" type="error" show-icon :closable="false" class="form-error" />
      <el-form label-position="top" @submit.prevent="handleCreateSubmit">
        <el-row :gutter="12">
          <el-col :span="10">
            <el-form-item label="视频终端名称" required>
              <el-input v-model="form.name" placeholder="例如：3号仓库作业区" @input="formError = ''" />
            </el-form-item>
          </el-col>
          <el-col :span="7">
            <el-form-item label="接入方式" required>
              <el-select v-model="form.accessProtocol" style="width: 100%" @change="changeAccessProtocol">
                <el-option
                  v-for="protocol in VIDEO_ACCESS_PROTOCOLS"
                  :key="protocol.value"
                  :label="protocol.label"
                  :value="protocol.value"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="7">
            <el-form-item label="备注说明">
              <el-input v-model="form.remark" placeholder="可选" />
            </el-form-item>
          </el-col>
        </el-row>

        <div class="protocol-panel">
          <div class="protocol-title">
            <span>{{ getAccessProtocolLabel(form.accessProtocol) }} 接入配置</span>
            <small>视频流协议：{{ getProtocolStream(form.accessProtocol) }}</small>
          </div>

          <el-row v-if="form.accessProtocol === 'rtsp'" :gutter="12">
            <el-col :span="12">
              <el-form-item label="IP地址" required>
                <el-input v-model="form.config.ip" :placeholder="getProtocolPlaceholder('rtsp')" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="端口" required>
                <el-input-number v-model="form.config.port" :min="1" :max="65535" controls-position="right" style="width: 100%" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="用户名" required>
                <el-input v-model="form.config.username" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="密码" required>
                <el-input v-model="form.config.password" type="password" show-password />
              </el-form-item>
            </el-col>
          </el-row>

          <el-row v-else-if="form.accessProtocol === 'onvif'" :gutter="12">
            <el-col :span="12">
              <el-form-item label="设备地址" required>
                <el-input v-model="form.config.endpoint" :placeholder="getProtocolPlaceholder('onvif')" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="服务端口" required>
                <el-input-number v-model="form.config.port" :min="1" :max="65535" controls-position="right" style="width: 100%" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="用户名" required>
                <el-input v-model="form.config.username" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="密码" required>
                <el-input v-model="form.config.password" type="password" show-password />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="通道/配置名称">
                <el-input v-model="form.config.channelName" placeholder="可选，如 Profile_01" />
              </el-form-item>
            </el-col>
          </el-row>

          <el-row v-else-if="form.accessProtocol === 'gb28181'" :gutter="12">
            <el-col :span="12">
              <el-form-item label="设备编号" required>
                <el-input v-model="form.config.deviceId" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="通道编号" required>
                <el-input v-model="form.config.channelId" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="SIP 服务地址" required>
                <el-input v-model="form.config.sipServer" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="SIP 端口" required>
                <el-input-number v-model="form.config.sipPort" :min="1" :max="65535" controls-position="right" style="width: 100%" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="设备密码" required>
                <el-input v-model="form.config.password" type="password" show-password />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="传输方式">
                <el-select v-model="form.config.transport" style="width: 100%">
                  <el-option label="UDP" value="UDP" />
                  <el-option label="TCP" value="TCP" />
                </el-select>
              </el-form-item>
            </el-col>
          </el-row>

          <el-row v-else-if="form.accessProtocol === 'hikvision_sdk' || form.accessProtocol === 'dahua_sdk'" :gutter="12">
            <el-col :span="12">
              <el-form-item label="设备地址" required>
                <el-input v-model="form.config.endpoint" :placeholder="getProtocolPlaceholder(form.accessProtocol)" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="SDK 端口" required>
                <el-input-number v-model="form.config.sdkPort" :min="1" :max="65535" controls-position="right" style="width: 100%" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="用户名" required>
                <el-input v-model="form.config.username" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="密码" required>
                <el-input v-model="form.config.password" type="password" show-password />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="通道号" required>
                <el-input
                  v-model="form.config.channelNo"
                  :placeholder="form.accessProtocol === 'hikvision_sdk' ? '如 1' : '如 0'"
                />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="码流类型">
                <el-select v-model="form.config.streamMode" style="width: 100%">
                  <el-option label="主码流" value="主码流" />
                  <el-option label="子码流" value="子码流" />
                </el-select>
              </el-form-item>
            </el-col>
          </el-row>

          <el-row v-else :gutter="12">
            <el-col :span="12">
              <el-form-item label="设备序列号" required>
                <el-input v-model="form.config.deviceSerial" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="SDK 服务地址" required>
                <el-input v-model="form.config.sdkServer" :placeholder="getProtocolPlaceholder('dji_sdk')" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="通道/载荷编号" required>
                <el-input v-model="form.config.channelNo" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="访问令牌" required>
                <el-input v-model="form.config.token" type="password" show-password />
              </el-form-item>
            </el-col>
          </el-row>
        </div>

        <div class="protocol-panel">
          <div class="protocol-title">
            <span>铁塔视联平台</span>
            <small>告警推送至铁塔平台所需编码</small>
          </div>
          <el-row :gutter="12">
            <el-col :span="12">
              <el-form-item label="铁塔设备编码">
                <el-input v-model="form.towerDeviceCode" placeholder="如 34010400581314000096-34010400002009065240" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="铁塔通道编码">
                <el-input v-model="form.towerChannelCode" placeholder="如 34010400581314000096@34010400002009065240" />
              </el-form-item>
            </el-col>
          </el-row>
        </div>
      </el-form>
      <template #footer>
        <el-button @click="showCreateModal = false">取消</el-button>
        <el-button type="primary" :icon="Plus" :loading="loading" @click="handleCreateSubmit">
          {{ editingCameraId ? '保存修改' : '保存视频终端' }}
        </el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="showDetailModal"
      class="terminal-detail-dialog"
      width="860px"
      @closed="resetDetail"
    >
      <template #header>
        <div class="detail-dialog-header">
          <h3>{{ selectedCamera?.name || '视频终端详情' }}</h3>
          <p>视频终端详情 / 只读信息</p>
        </div>
      </template>
      <div v-loading="detailLoading" class="detail-body">
        <template v-if="selectedCamera">
          <section class="detail-section">
            <div class="detail-section-title">
              <el-icon><InfoFilled /></el-icon>
              基础信息
            </div>
            <div class="detail-grid">
              <div v-for="item in detailBasicRows" :key="item.label" class="detail-row">
                <span>{{ item.label }}</span>
                <strong>{{ item.value }}</strong>
              </div>
            </div>
          </section>

          <section class="detail-section">
            <div class="detail-section-title">
              <el-icon><Monitor /></el-icon>
              接入配置
            </div>
            <div class="detail-grid">
              <div v-for="item in detailAccessRows" :key="item.label" class="detail-row">
                <span>{{ item.label }}</span>
                <el-tooltip
                  :content="String(item.value)"
                  placement="top"
                  :show-after="200"
                  :disabled="!item.tooltip"
                >
                  <strong class="detail-row-value">{{ item.value }}</strong>
                </el-tooltip>
              </div>
            </div>
          </section>

          <section class="detail-section">
            <div class="detail-section-title">
              <el-icon><VideoCamera /></el-icon>
              视频通道
            </div>
            <div class="detail-grid">
              <div v-for="item in detailChannelRows" :key="item.label" class="detail-row">
                <span>{{ item.label }}</span>
                <el-tooltip
                  :content="String(item.value)"
                  placement="top"
                  :show-after="200"
                  :disabled="!item.tooltip"
                >
                  <strong class="detail-row-value">{{ item.value }}</strong>
                </el-tooltip>
              </div>
            </div>
          </section>

          <section class="detail-section">
            <div class="detail-section-title">
              <el-icon><CircleCheck /></el-icon>
              已加载算法
              <span class="detail-count">{{ selectedAlgorithms.length }} 个</span>
            </div>
            <div v-if="selectedAlgorithms.length" class="algorithm-list">
              <div v-for="algorithm in selectedAlgorithms" :key="algorithm.id" class="algorithm-item">
                <div>
                  <strong>{{ algorithm.name }}</strong>
                  <small>{{ algorithmSubtitle(algorithm) }}</small>
                </div>
                <span class="risk-tag" :class="algorithm.riskLevel || 'warning'">
                  {{ getRiskLabel(algorithm.riskLevel) }}
                </span>
              </div>
            </div>
            <div v-else class="no-algorithm">
              暂无运行中的算法绑定
              <br />
              <small>请前往算法管理配置绑定方案</small>
            </div>
          </section>
        </template>
      </div>
      <template #footer>
        <el-button @click="showDetailModal = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import {
  CircleCheck,
  InfoFilled,
  Monitor,
  Plus,
  Search,
  VideoCamera,
} from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useTableHeight } from '@/utils/useTableHeight'
import { useEdgeNodeStore } from '@/composables/useEdgeNodeStore'
import {
  createCamera,
  deleteCamera,
  getCameraDetail,
  getCameraList,
  updateCamera,
} from '@/api/edgeNode'
import {
  parsePageData,
  toViewCameraDetail,
  toViewCameraTerminal,
} from '@/api/edgeNode/adapters.js'
import {
  VIDEO_ACCESS_PROTOCOLS,
  createProtocolDefaults,
  getAccessProtocolLabel,
  getCameraBrandLabel,
  getProtocolPlaceholder,
  getProtocolStream,
  getStreamProtocolLabel,
  getVideoStatusLabel,
  isValidIpv4,
  normalizeAccessProtocol,
  normalizeVideoStatus,
  parseRtspEndpoint,
  toApiCameraCreatePayload,
  toApiCameraUpdatePayload,
} from '@/utils/videoTerminal.js'

const tableHeight = useTableHeight(259)
const { cameraStreams, setCameraStreams, refreshEdgeData } = useEdgeNodeStore()

const loading = ref(false)
const keyword = ref('')
const protocolFilter = ref('all')
const statusFilter = ref('all')
const showCreateModal = ref(false)
const showDetailModal = ref(false)
const selectedCamera = ref(null)
const formError = ref('')
const form = reactive(createEmptyForm())
const detailLoading = ref(false)
/** 正在编辑的视频终端 ID（null 表示新增模式） */
const editingCameraId = ref(null)

const hasActiveFilters = computed(
  () => Boolean(keyword.value.trim()) || protocolFilter.value !== 'all' || statusFilter.value !== 'all',
)

const filteredCameras = computed(() =>
  (cameraStreams.value ?? []).filter((camera) => {
    const normalizedProtocol = normalizeAccessProtocol(camera.accessProtocol)
    const normalizedStatus = normalizeVideoStatus(camera.status)
    const searchText = [
      camera.name,
      camera.ip,
      camera.endpoint,
      camera.rtspUrl,
      camera.cameraBrand,
      getCameraBrandLabel(camera.cameraBrand),
      getStreamProtocolLabel(camera),
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
    const searchMatches = !keyword.value.trim() || searchText.includes(keyword.value.trim().toLowerCase())
    const protocolMatches = protocolFilter.value === 'all' || normalizedProtocol === protocolFilter.value
    const statusMatches = statusFilter.value === 'all' || normalizedStatus === statusFilter.value
    return searchMatches && protocolMatches && statusMatches
  }),
)

const selectedAlgorithms = computed(() => {
  const list = selectedCamera.value?.algorithms
  if (!Array.isArray(list)) return []
  return list.map((item, index) => ({
    id: item.id || `${item.name || 'algorithm'}-${index}`,
    name: item.name || item.label || item.id || '未命名算法',
    type: item.type || '',
    model: item.model || '',
    riskLevel: item.riskLevel || 'warning',
  }))
})

const detailBasicRows = computed(() => {
  const camera = selectedCamera.value
  if (!camera) return []
  return [
    { label: '视频终端名称', value: camera.name },
    { label: '当前状态', value: getVideoStatusLabel(camera.status) },
    { label: '接入方式', value: getAccessProtocolLabel(camera.accessProtocol || camera.cameraBrand) },
    { label: '视频流协议', value: getStreamProtocolLabel(camera) },
    { label: '分辨率', value: camera.resolution || '未配置' },
    { label: 'FPS', value: camera.fps ? `${camera.fps} FPS` : '--' },
  ]
})

const detailAccessRows = computed(() => {
  const camera = selectedCamera.value
  if (!camera) return []
  const passwordText = camera.passwordConfigured === true
    ? '已配置'
    : camera.passwordConfigured === false
      ? '未配置'
      : maskSecret(camera.password || camera.accessConfig?.password)
  return [
    { label: '地址 / 服务', value: camera.ip || camera.endpoint || '未配置' },
    { label: '服务端口', value: String(camera.port || '--') },
    { label: '用户名', value: camera.username || camera.accessConfig?.username || '未配置' },
    { label: '密码', value: passwordText },
    {
      label: '流地址 / SDK 地址',
      value: camera.rtspUrl || '未配置',
      tooltip: Boolean(camera.rtspUrl),
    },
    { label: '备注', value: camera.remark || '无' },
  ]
})

const detailChannelRows = computed(() => {
  const camera = selectedCamera.value
  if (!camera) return []
  const channel = camera.channels?.[0]
  const streamMode = (channel?.streamType || camera.streamType) === 'sub' ? '子码流' : '主码流'
  return [
    { label: '通道名称', value: channel?.channelName || camera.channelName || `${camera.name}${streamMode}` },
    { label: '通道编号', value: channel?.channelNumber || camera.channelNo || camera.accessConfig?.channelNo || '--' },
    { label: '通道状态', value: channel?.channelStatus || (normalizeVideoStatus(camera.status) === 'online' ? '已登记' : '待验证') },
    { label: '码流类型', value: streamMode },
    {
      label: '铁塔设备编码',
      value: camera.towerDeviceCode || camera._raw?.towerDeviceCode || '--',
      tooltip: Boolean(camera.towerDeviceCode || camera._raw?.towerDeviceCode),
    },
    {
      label: '铁塔通道编码',
      value: camera.towerChannelCode || camera._raw?.towerChannelCode || '--',
      tooltip: Boolean(camera.towerChannelCode || camera._raw?.towerChannelCode),
    },
  ]
})

function algorithmSubtitle(algorithm) {
  return [algorithm.type, algorithm.model].filter(Boolean).join(' · ') || '已关联'
}

function getRiskLabel(level) {
  if (level === 'fatal') return '高危'
  if (level === 'critical') return '重要'
  return '一般'
}

function createEmptyForm() {
  return {
    name: '',
    accessProtocol: 'rtsp',
    remark: '',
    config: createProtocolDefaults('rtsp'),
    towerDeviceCode: '',
    towerChannelCode: '',
  }
}

function maskSecret(value) {
  return value ? '••••••••' : '未配置'
}

function statusClass(status) {
  const normalized = normalizeVideoStatus(status)
  if (normalized === 'online') return 'opt-status--success'
  if (normalized === 'offline') return 'opt-status--failed'
  return 'opt-status--pending'
}

function openCreateModal() {
  editingCameraId.value = null
  resetCreateForm()
  showCreateModal.value = true
}

/** 打开修改弹窗：回填该视频终端的配置到表单 */
async function openEditModal(camera) {
  editingCameraId.value = camera.id
  resetCreateForm()

  // 优先拉详情（完整字段），失败时用列表数据回填
  let source = camera
  try {
    const res = await getCameraDetail(camera.id)
    if (res?.data) {
      source = toViewCameraDetail(res.data, camera) || toViewCameraTerminal(res.data || camera)
    }
  } catch {
    /* 列表数据仍可回填 */
  }

  form.name = source.name || ''
  form.accessProtocol = normalizeAccessProtocol(
    source.accessProtocol || source.accessConfig?.accessProtocol || 'rtsp',
  )
  form.remark = source.remark || ''

  const config = { ...createProtocolDefaults(form.accessProtocol) }
  const raw = source._raw || source
  switch (form.accessProtocol) {
    case 'rtsp':
      config.ip =
        raw.ip ||
        source.ip ||
        parseRtspEndpoint(raw.rtspUrl || source.rtspUrl || '').endpoint ||
        ''
      config.port = Number(raw.port ?? source.port ?? 554)
      config.username = raw.username ?? source.username ?? ''
      config.password = raw.password ?? source.password ?? ''
      break
    case 'onvif':
      config.endpoint = raw.ip || source.endpoint || source.ip || ''
      config.port = Number(raw.port ?? source.port ?? 80)
      config.username = raw.username ?? source.username ?? ''
      config.password = raw.password ?? source.password ?? ''
      config.channelName = raw.channelName ?? source.accessConfig?.channelName ?? ''
      break
    case 'gb28181':
      config.deviceId = raw.username ?? source.username ?? ''
      config.channelId = raw.channelId ?? source.channelNo ?? ''
      config.sipServer = raw.ip || source.endpoint || source.ip || ''
      config.sipPort = Number(raw.port ?? source.port ?? 5060)
      config.password = raw.password ?? source.password ?? ''
      config.transport = raw.transport ?? 'UDP'
      break
    case 'hikvision_sdk':
    case 'dahua_sdk':
      config.endpoint = raw.ip || source.endpoint || source.ip || ''
      config.sdkPort = Number(raw.port ?? source.port ?? (form.accessProtocol === 'dahua_sdk' ? 37777 : 8000))
      config.username = raw.username ?? source.username ?? ''
      config.password = raw.password ?? source.password ?? ''
      config.channelNo = raw.channelNo ?? source.channelNo ?? ''
      config.streamMode = (raw.streamType ?? source.streamType) === 'sub' ? '子码流' : '主码流'
      break
    case 'dji_sdk':
      config.deviceSerial = raw.username ?? source.username ?? ''
      config.sdkServer = raw.ip || source.endpoint || source.ip || ''
      config.channelNo = raw.channelNo ?? source.channelNo ?? ''
      config.token = raw.password ?? source.password ?? ''
      break
    default:
      break
  }
  form.config = config
  form.towerDeviceCode = source.towerDeviceCode || raw.towerDeviceCode || ''
  form.towerChannelCode = source.towerChannelCode || raw.towerChannelCode || ''
  formError.value = ''
  showCreateModal.value = true
}

function resetCreateForm() {
  const next = createEmptyForm()
  form.name = next.name
  form.accessProtocol = next.accessProtocol
  form.remark = next.remark
  form.config = next.config
  form.towerDeviceCode = next.towerDeviceCode ?? ''
  form.towerChannelCode = next.towerChannelCode ?? ''
  formError.value = ''
}

function changeAccessProtocol(nextProtocol) {
  form.accessProtocol = nextProtocol
  form.config = createProtocolDefaults(nextProtocol)
  formError.value = ''
}

function checkPort(value, label) {
  const port = Number(value)
  if (!Number.isInteger(port) || port < 1 || port > 65535) return `${label}必须为 1–65535 的整数`
  return ''
}

function validateForm() {
  const name = form.name.trim()
  if (!name) return '请填写视频终端名称'
  // 新增模式校验重名；修改模式排除自身
  const duplicate = (cameraStreams.value ?? []).some(
    (camera) =>
      camera.id !== editingCameraId.value &&
      camera.name?.trim().toLowerCase() === name.toLowerCase(),
  )
  if (duplicate) return '视频终端名称已存在，请使用其他名称'

  const config = form.config
  switch (form.accessProtocol) {
    case 'rtsp':
      if (!config.ip?.trim()) return '请填写 IP 地址'
      if (!isValidIpv4(config.ip)) return 'IP 地址格式不正确'
      if (checkPort(config.port, 'RTSP 端口')) return checkPort(config.port, 'RTSP 端口')
      if (!config.username?.trim() || !config.password) return 'RTSP 用户名和密码均为必填'
      break
    case 'onvif':
      if (!config.endpoint?.trim()) return '请填写 ONVIF 设备地址'
      if (checkPort(config.port, 'ONVIF 服务端口')) return checkPort(config.port, 'ONVIF 服务端口')
      if (!config.username?.trim() || !config.password) return 'ONVIF 用户名和密码均为必填'
      break
    case 'gb28181':
      if (!config.deviceId?.trim() || !config.channelId?.trim()) return '请填写 GB28181 设备编号和通道编号'
      if (!config.sipServer?.trim()) return '请填写 SIP 服务地址'
      if (checkPort(config.sipPort, 'SIP 服务端口')) return checkPort(config.sipPort, 'SIP 服务端口')
      if (!config.password) return '请填写 GB28181 设备密码'
      break
    case 'hikvision_sdk':
    case 'dahua_sdk':
      if (!config.endpoint?.trim()) return '请填写设备地址'
      if (checkPort(config.sdkPort, 'SDK 端口')) return checkPort(config.sdkPort, 'SDK 端口')
      if (!config.username?.trim() || !config.password) return 'SDK 用户名和密码均为必填'
      if (!config.channelNo?.trim()) return '请填写通道号'
      break
    case 'dji_sdk':
      if (!config.deviceSerial?.trim()) return '请填写设备序列号'
      if (!config.sdkServer?.trim()) return '请填写 SDK 服务地址'
      if (!config.channelNo?.trim()) return '请填写通道/载荷编号'
      if (!config.token?.trim()) return '请填写访问令牌'
      break
    default:
      return '请选择接入方式'
  }
  return ''
}

async function fetchCameras() {
  loading.value = true
  try {
    const res = await getCameraList({ current: 1, size: 100, keyword: '' })
    const { records } = parsePageData(res)
    setCameraStreams(records.map(toViewCameraTerminal))
  } catch {
    /* request 拦截器已提示 */
  } finally {
    loading.value = false
  }
}

async function handleCreateSubmit() {
  const error = validateForm()
  if (error) {
    formError.value = error
    return
  }

  loading.value = true
  try {
    if (editingCameraId.value) {
      await updateCamera(toApiCameraUpdatePayload(form, editingCameraId.value))
      ElMessage.success('视频终端修改成功')
    } else {
      await createCamera(toApiCameraCreatePayload(form))
      ElMessage.success('视频终端创建成功')
    }
    showCreateModal.value = false
    await fetchCameras()
    refreshEdgeData()
  } catch {
    /* request 拦截器已提示 */
  } finally {
    loading.value = false
  }
}

function resetDetail() {
  selectedCamera.value = null
}

function applyCameraDetail(camera) {
  selectedCamera.value = camera
}

async function openDetails(camera) {
  applyCameraDetail(camera)
  showDetailModal.value = true
  detailLoading.value = true
  try {
    const res = await getCameraDetail(camera.id)
    applyCameraDetail(toViewCameraDetail(res?.data, camera) || toViewCameraTerminal(res?.data || camera))
  } catch {
    /* 列表数据仍可展示 */
  } finally {
    detailLoading.value = false
  }
}

async function handleDelete(camera) {
  try {
    await ElMessageBox.confirm(
      `确定删除视频终端“${camera.name}”吗？删除后不会自动移除算法绑定方案。`,
      '删除确认',
      { type: 'warning' },
    )
    loading.value = true
    await deleteCamera(camera.id)
    if (selectedCamera.value?.id === camera.id) {
      selectedCamera.value = null
      showDetailModal.value = false
    }
    ElMessage.success('删除成功')
    await fetchCameras()
    refreshEdgeData()
  } catch {
    /* cancelled or error */
  } finally {
    loading.value = false
  }
}

function clearFilters() {
  keyword.value = ''
  protocolFilter.value = 'all'
  statusFilter.value = 'all'
}

onMounted(() => {
  fetchCameras()
})
</script>

<style scoped lang="scss">
.terminal-search {
  max-width: 320px;
}

.filter-select-wrap {
  display: flex;
  align-items: center;
  gap: 6px;
}

.filter-label {
  font-size: 13px;
  color: #64748b;
  white-space: nowrap;
}

.filter-select-el {
  width: 140px;
}

.name-cell {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.name-cell strong {
  overflow: hidden;
  color: #0f172a;
  font-size: 13px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.name-cell small {
  overflow: hidden;
  color: #94a3b8;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.protocol-tag {
  display: inline-flex;
  align-items: center;
  padding: 3px 7px;
  border: 1px solid rgba(37, 99, 235, 0.14);
  border-radius: 4px;
  background: rgba(37, 99, 235, 0.06);
  color: #2563eb;
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
}

.algorithm-count {
  color: #2563eb;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 16px;
}

.algorithm-unit {
  margin-left: 3px;
  color: #94a3b8;
  font-size: 11px;
}

.dialog-hint {
  margin: -8px 0 16px;
  color: #94a3b8;
  font-size: 12px;
}

.detail-dialog-header h3 {
  margin: 0;
  color: #1a2233;
  font-size: 16px;
  font-weight: 700;
  line-height: 1.3;
}

.detail-dialog-header p {
  margin: 4px 0 0;
  color: #94a3b8;
  font-size: 12px;
  font-weight: 400;
  line-height: 1.4;
}

.form-error {
  margin-bottom: 12px;
}

.protocol-panel {
  padding: 12px;
  border: 1px solid rgba(37, 99, 235, 0.15);
  border-radius: 8px;
  background: rgba(37, 99, 235, 0.03);
}

.protocol-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 10px;
  color: #0f172a;
  font-size: 13px;
  font-weight: 700;
}

.protocol-title small {
  color: #94a3b8;
  font-size: 12px;
  font-weight: 500;
}

.detail-body {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.detail-section {
  padding: 12px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  background: #fff;
}

.detail-section-title {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 10px;
  color: #0f172a;
  font-size: 13px;
  font-weight: 700;
}

.detail-section-title .el-icon {
  color: #2563eb;
}

.detail-count {
  margin-left: auto;
  color: #2563eb;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
}

.detail-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px 15px;
}

.detail-row {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.detail-row span {
  color: #94a3b8;
  font-size: 12px;
}

.detail-row strong,
.detail-row-value {
  display: block;
  overflow: hidden;
  color: #0f172a;
  font-size: 13px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.detail-row :deep(.el-tooltip__trigger) {
  display: block;
  min-width: 0;
  max-width: 100%;
}

.algorithm-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.algorithm-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 9px;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  background: #f8fafc;
}

.algorithm-item > div {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.algorithm-item strong {
  overflow: hidden;
  color: #0f172a;
  font-size: 13px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.algorithm-item small {
  overflow: hidden;
  color: #94a3b8;
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.no-algorithm {
  padding: 15px 0;
  color: #94a3b8;
  font-size: 13px;
  line-height: 1.6;
  text-align: center;
}

.no-algorithm small {
  font-size: 12px;
}

.risk-tag {
  flex: 0 0 auto;
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 700;
}

.risk-tag.warning {
  color: #b45309;
  background: rgba(245, 158, 11, 0.12);
}

.risk-tag.critical,
.risk-tag.fatal {
  color: #ef4444;
  background: rgba(239, 68, 68, 0.1);
}

.ms-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.ms-empty strong {
  color: #475569;
  font-size: 14px;
}

@media (max-width: 900px) {
  .detail-grid {
    grid-template-columns: 1fr 1fr;
  }
}
</style>

<style lang="scss">
.terminal-detail-dialog.el-dialog .el-dialog__header {
  height: auto;
  align-items: flex-start;
  padding-top: 16px;
  padding-bottom: 12px;
}

.terminal-detail-dialog.el-dialog .el-dialog__title {
  line-height: 1.3;
}
</style>
