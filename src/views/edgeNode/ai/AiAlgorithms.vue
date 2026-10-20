<template>
  <div class="ms-page">
    <div class="ms-stat-grid binding-stat-grid">
      <div
        v-for="card in overviewCards"
        :key="card.label"
        class="ms-stat-card binding-hover-stat-card"
        :style="{ borderTop: `3px solid ${card.color}`, '--gauge-color': card.color }"
      >
        <div class="ms-stat-icon" :class="card.iconClass">
          <el-icon :size="18"><component :is="card.icon" /></el-icon>
        </div>
        <div>
          <div class="ms-stat-label">{{ card.label }}</div>
          <div class="ms-stat-value">{{ card.value }}</div>
          <div class="ms-stat-sub">{{ card.note }}</div>
        </div>
      </div>
    </div>

    <div class="search-bar">
      <div class="search-wrap">
        <el-input
          v-model="searchKeyword"
          class="binding-search"
          clearable
          placeholder="搜索方案、算法或视频终端"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
        <div class="filter-select-wrap">
          <span class="filter-label">状态</span>
          <el-select v-model="statusFilter" class="filter-select-el" placeholder="状态">
            <el-option label="全部" value="all" />
            <el-option label="运行中" value="enabled" />
            <el-option label="已停用" value="disabled" />
          </el-select>
        </div>
      </div>
      <div class="header-actions">
        <el-button v-if="hasActiveFilters" @click="resetFilters">
          <el-icon><Refresh /></el-icon>
          清除筛选
        </el-button>
        <el-button v-write type="primary" :icon="Plus" @click="openCreateModal">配置新绑定</el-button>
      </div>
    </div>

    <div v-loading="listLoading" class="data-content">
      <div v-if="!listLoading && bindings.length === 0" class="ms-empty binding-empty">
        <el-icon :size="36"><SetUp /></el-icon>
        <strong>暂无匹配的绑定方案</strong>
        <span>可以调整筛选条件，或创建一个新的算法绑定方案。</span>
      </div>
      <div v-else class="binding-list">
        <div
          v-for="(binding, index) in bindings"
          :key="binding.id"
          class="ms-panel binding-card"
          :class="{ 'binding-card--disabled': !binding.enabled }"
        >
          <div class="binding-card-index">{{ String(index + 1).padStart(2, '0') }}</div>
          <div class="binding-card-body">
            <div class="binding-card-header">
              <div class="binding-title-group">
                <el-switch v-write
                  :model-value="binding.enabled"
                  @change="() => toggleBinding(binding)"
                />
                <span class="binding-name">{{ binding.name || '未命名绑定方案' }}</span>
              </div>
              <div class="binding-actions">
                <span
                  class="opt-status"
                  :class="binding.enabled ? 'opt-status--success' : 'opt-status--pending'"
                >
                  <span class="opt-status-dot"></span>
                  {{ binding.enabled ? '运行中' : '已停用' }}
                </span>
                <el-button v-if="readOnly" type="primary" link @click="openEditModal(binding)">详情</el-button>
                <el-button v-write type="primary" link @click="openEditModal(binding)">编辑</el-button>
                <el-button v-write type="danger" link @click="deleteBinding(binding)">删除</el-button>
              </div>
            </div>
            <div class="binding-card-content">
              <div class="binding-column">
                <span class="binding-column-label">绑定算法</span>
                <div class="binding-tag-list">
                  <span
                    v-for="id in binding.algorithmIds"
                    :key="id"
                    class="binding-tag binding-tag--purple"
                  >
                    {{ getAlgorithm(id)?.name || `${id}（已删除）` }}
                  </span>
                </div>
                <small>共 {{ binding.algorithmIds.length }} 个算法</small>
                <div v-if="binding.faceLibraryIds.length" class="bound-face-libraries">
                  <span>人脸库：</span>
                  <b v-for="id in binding.faceLibraryIds" :key="id">
                    {{ getFaceLibrary(id)?.name || `${id}（已删除）` }}
                  </b>
                </div>
              </div>
              <div class="binding-column">
                <span class="binding-column-label">视频终端</span>
                <div class="binding-tag-list">
                  <span
                    v-for="id in binding.cameraIds"
                    :key="id"
                    class="binding-tag binding-tag--blue"
                  >
                    {{ getCamera(id)?.name || `${id}（已删除）` }}
                  </span>
                </div>
                <small>共 {{ binding.cameraIds.length }} 个视频终端</small>
              </div>
              <div class="binding-column">
                <span class="binding-column-label">默认阈值</span>
                <strong>{{ binding.timing.confidence }}%</strong>
                <small>所有绑定组合统一使用该阈值</small>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div v-if="pagination.total > pagination.size" class="custom-page">
        <el-pagination
          v-model:current-page="pagination.current"
          :page-size="pagination.size"
          :total="pagination.total"
          layout="total, prev, pager, next"
          background
          small
          @current-change="fetchBindings"
        />
      </div>
    </div>

    <el-dialog
      v-model="modalVisible"
      class="binding-dialog"
      :title="readOnly ? '算法绑定方案详情' : (draft.id ? '编辑算法绑定方案' : '新建算法绑定方案')"
      width="1060px"
      top="6vh"
      destroy-on-close
      @closed="resetDraft"
    >
      <div class="wizard-steps">
        <div
          v-for="(label, index) in wizardLabels"
          :key="label"
          class="wizard-step"
          :class="{
            'is-current': wizardStep === index,
            'is-completed': wizardStep > index,
          }"
        >
          <span>{{ wizardStep > index ? '✓' : index + 1 }}</span>
          <strong>{{ label }}</strong>
          <i v-if="index < wizardLabels.length - 1" />
        </div>
      </div>

      <div v-if="wizardStep === 0" class="wizard-pane">
        <el-form :disabled="readOnly" label-position="top">
          <el-form-item label="绑定方案名称" required>
            <el-input
              v-model="draft.name"
              placeholder="例如：主出入口人员安全防护"
              maxlength="40"
            />
          </el-form-item>
        </el-form>

        <div class="selection-card">
          <div class="selection-header">
            <div>
              <div class="selection-title">选择视频终端</div>
              <div class="selection-hint">从全部视频终端选项中勾选需要绑定的摄像头。</div>
            </div>
            <span class="count-badge">已选 {{ draft.cameraIds.length }} 个</span>
          </div>
          <div v-if="camerasLoading" class="pane-empty">正在加载视频终端...</div>
          <div v-else-if="cameras.length === 0" class="pane-empty">暂无可绑定的视频终端，请先在视频终端页面添加摄像头。</div>
          <div v-else class="camera-option-list">
            <label
              v-for="camera in cameras"
              :key="camera.id"
              class="camera-option"
              :class="{ selected: draft.cameraIds.includes(camera.id) }"
            >
              <el-checkbox :disabled="readOnly"
                :model-value="draft.cameraIds.includes(camera.id)"
                @change="() => toggleSelection('cameraIds', camera.id)"
              />
              <span class="camera-main">
                <span class="camera-name">
                  {{ camera.name }}
                </span>
              </span>
            </label>
          </div>
        </div>
      </div>

      <div v-else-if="wizardStep === 1" class="wizard-pane">
        <div class="selection-card">
          <div class="selection-header">
            <div>
              <div class="selection-title">选择算法</div>
              <div class="selection-hint">可以同时绑定多个算法，后续会为每个算法×摄像头生成独立配置组合。</div>
            </div>
            <span class="count-badge">已选 {{ draft.algorithmIds.length }} 个</span>
          </div>
          <div v-if="algorithmsLoading" class="pane-empty">正在加载算法选项...</div>
          <div v-else-if="algorithms.length === 0" class="pane-empty">暂无可用算法，请先在模型服务中部署。</div>
          <div v-else class="option-grid">
            <label
              v-for="algorithm in algorithms"
              :key="algorithm.id"
              class="option-card"
              :class="{ selected: draft.algorithmIds.includes(algorithm.id) }"
            >
              <el-checkbox :disabled="readOnly"
                :model-value="draft.algorithmIds.includes(algorithm.id)"
                @change="() => toggleSelection('algorithmIds', algorithm.id)"
              />
              <span class="option-body">
                <strong>{{ algorithm.name }}</strong>
              </span>
            </label>
          </div>
        </div>
        <div v-if="faceAlgorithmSelected" class="selection-card face-library-selection">
          <div class="selection-header">
            <div>
              <div class="selection-title">绑定人脸库 <em>必选</em></div>
              <div class="selection-hint">人脸识别只会比对当前方案绑定的人脸库，可以同时选择多个。</div>
            </div>
            <span class="count-badge">已选 {{ draft.faceLibraryIds.length }} 个</span>
          </div>
          <div v-if="faceLibrariesLoading" class="pane-empty">正在加载人脸库...</div>
          <div v-else-if="selectableFaceLibraries.length === 0" class="pane-empty">暂无已启用的人脸库，请先在人脸库页面新建并启用。</div>
          <div v-else class="face-library-options">
            <label
              v-for="library in selectableFaceLibraries"
              :key="library.id"
              class="face-library-option"
              :class="{ selected: draft.faceLibraryIds.includes(library.id) }"
            >
              <el-checkbox :disabled="readOnly"
                :model-value="draft.faceLibraryIds.includes(library.id)"
                @change="() => toggleSelection('faceLibraryIds', library.id)"
              />
              <span><strong>{{ library.name }}</strong><small>{{ library.personCount }} 名可用人员</small></span>
            </label>
          </div>
        </div>
        <el-alert
          type="info"
          :closable="false"
          show-icon
          class="wizard-alert"
          title="算法能力来自当前已加载模型；绑定方案决定哪些算法在哪些视频终端上实际生效。"
        />
        <div class="combo-preview">
          <div class="combo-number">{{ draft.algorithmIds.length * draft.cameraIds.length }}</div>
          <div>
            <div class="selection-title">预计生成绑定组合</div>
            <div class="selection-hint">{{ draft.algorithmIds.length }} 个算法 × {{ draft.cameraIds.length }} 个视频终端</div>
          </div>
        </div>
      </div>

      <div v-else-if="wizardStep === 2" class="wizard-pane">
        <div class="ms-panel fence-card">
          <div class="fence-card-header">
            <div>
              <div class="ms-section-title">电子围栏</div>
              <div class="selection-hint">每个摄像头 × 算法组合独立配置一个围栏；依次点击画面绘制多边形区域。</div>
            </div>
            <span class="count-badge">已配置 {{ configuredFenceCount }} / {{ draft.algorithmIds.length * draft.cameraIds.length }}</span>
          </div>
          <div class="fence-algorithm-tabs">
            <button
              v-for="algorithmId in draft.algorithmIds"
              :key="algorithmId"
              type="button"
              :class="{ active: activeFenceAlgorithmId === algorithmId }"
              @click="activateFenceAlgorithm(algorithmId)"
            >
              <span>{{ getAlgorithm(algorithmId)?.name || algorithmId }}</span>
              <small>{{ configuredFenceCountForAlgorithm(algorithmId) }}/{{ draft.cameraIds.length }}</small>
            </button>
          </div>
          <div v-if="activeFence" class="fence-config-layout">
            <div class="fence-camera-list">
              <button
                v-for="cameraId in draft.cameraIds"
                :key="cameraId"
                type="button"
                :class="{ active: activeFenceCameraId === cameraId }"
                @click="activeFenceCameraId = cameraId"
              >
                <span>{{ getCamera(cameraId)?.name || cameraId }}</span>
                <small :class="{ complete: isFenceComplete(findFence(activeFenceAlgorithmId, cameraId)) }">
                  {{ isFenceComplete(findFence(activeFenceAlgorithmId, cameraId)) ? '已绘制' : '待绘制' }}
                </small>
              </button>
            </div>
            <div class="fence-editor-pane">
              <div class="fence-editor-title">
                <strong>{{ getAlgorithm(activeFenceAlgorithmId)?.name }}</strong>
                <span>·</span>
                <span>{{ getCamera(activeFenceCameraId)?.name }}</span>
              </div>
              <PolygonFenceEditor
                :model-value="activeFence.points"
                :readonly="readOnly"
                :stream-url="activeCameraStreamUrl"
                @update:model-value="updateActiveFencePoints"
              />
            </div>
          </div>
        </div>
      </div>

      <div v-else class="wizard-pane">
        <div class="ms-panel policy-card">
          <div class="ms-section-title">
            <el-icon :size="16" style="color: #2563eb"><Clock /></el-icon>
            告警时序
          </div>
          <el-form :disabled="readOnly" label-position="top">
            <div class="policy-grid">
              <el-form-item>
                <template #label>
                  <div class="duration-setting-label">
                    <span>连续满足时长（秒）</span>
                    <el-switch :disabled="readOnly"
                      v-model="draft.timing.continuousConfirmationEnabled"
                      inline-prompt
                      active-text="开"
                      inactive-text="关"
                      aria-label="启用连续满足时长"
                    />
                  </div>
                </template>
                <el-input-number
                  v-model="draft.timing.confirmDurationSeconds"
                  :min="0"
                  :disabled="readOnly || !draft.timing.continuousConfirmationEnabled"
                  controls-position="right"
                  style="width: 100%"
                />
                <div v-if="draft.timing.continuousConfirmationEnabled" class="field-hint">
                  目标持续满足条件达到此时长后，才建立一条告警事件。
                </div>
                <div v-else class="field-hint">已关闭：首个满足置信度与电子围栏条件的目标将立即报警。</div>
              </el-form-item>
              <el-form-item label="每日检测时间">
                <div class="detection-time-row">
                  <el-time-picker
                    v-model="draft.timing.detectionStartTime"
                    format="HH:mm"
                    value-format="HH:mm"
                    placeholder="开始时间"
                    :clearable="false"
                  />
                  <span>至</span>
                  <el-time-picker
                    v-model="draft.timing.detectionEndTime"
                    format="HH:mm"
                    value-format="HH:mm"
                    placeholder="结束时间"
                    :clearable="false"
                  />
                </div>
                <div class="field-hint">仅在该时段抽帧送检，支持跨夜。</div>
              </el-form-item>
            </div>
            <el-form-item label="持续事件提醒方式">
              <div class="radio-row">
                <label
                  class="radio-card"
                  :class="{ selected: draft.timing.repeatMode === 'periodic' }"
                  @click="!readOnly && (draft.timing.repeatMode = 'periodic')"
                >
                  <el-radio v-model="draft.timing.repeatMode" value="periodic">按周期重复提醒</el-radio>
                  <small>周期到期后重新计时，满足持续时长后再次报警。</small>
                </label>
                <label
                  class="radio-card"
                  :class="{ selected: draft.timing.repeatMode === 'once' }"
                  @click="!readOnly && (draft.timing.repeatMode = 'once')"
                >
                  <el-radio v-model="draft.timing.repeatMode" value="once">仅首次报警</el-radio>
                  <small>同一目标达到持续时长后报警一次，消失解除后重新武装。</small>
                </label>
              </div>
            </el-form-item>
            <el-form-item v-if="draft.timing.repeatMode === 'periodic'" label="周期刷新时间">
              <div class="period-row">
                <el-input-number
                  v-model="draft.timing.repeatIntervalDays"
                  :min="1"
                  controls-position="right"
                  style="width: 140px"
                />
                <span class="period-unit">天</span>
              </div>
            </el-form-item>
            <el-form-item :label="`置信度阈值（${draft.timing.confidence}%）`">
              <el-slider v-model="draft.timing.confidence" :min="20" :max="100" />
            </el-form-item>
          </el-form>
        </div>
      </div>

      <template #footer>
        <el-button @click="modalVisible = false">{{ readOnly ? '关闭' : '取消' }}</el-button>
        <el-button v-if="wizardStep > 0" @click="wizardStep -= 1">上一步</el-button>
        <el-button v-if="wizardStep < 3" type="primary" @click="handleNext">下一步</el-button>
        <el-button v-write v-else type="primary" :loading="saving" @click="handleSave">保存绑定方案</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import {
  Clock,
  Connection,
  Cpu,
  Plus,
  Refresh,
  Search,
  SetUp,
  VideoCamera,
} from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import PolygonFenceEditor from '@/components/PolygonFenceEditor.vue'
import { canWrite } from '@/utils/permissions'
import {
  getBindingAlgorithmOptions,
  getBindingCameraOptions,
  getBindingOverview,
  getBindingList,
  getFaceLibraryList,
  createBinding,
  updateBinding,
  updateBindingStatus,
  deleteBinding as deleteBindingApi,
} from '@/api/edgeNode'
import {
  parsePageData,
  toViewIdNameOption,
  toViewBinding,
  toApiBinding,
  toViewBindingOverview,
} from '@/api/edgeNode/adapters.js'

const wizardLabels = ['选择视频终端', '选择算法', '电子围栏', '配置策略']

const DEFAULT_TIMING = {
  confirmDurationSeconds: 3,
  continuousConfirmationEnabled: true,
  repeatMode: 'periodic',
  repeatIntervalDays: 1,
  detectionStartTime: '00:00',
  detectionEndTime: '23:59',
  confidence: 75,
}

const searchKeyword = ref('')
const statusFilter = ref('enabled')
const algorithms = ref([])
const cameras = ref([])
const faceLibraries = ref([])
const bindings = ref([])
const overviewStats = ref(toViewBindingOverview())
const algorithmsLoading = ref(false)
const camerasLoading = ref(false)
const faceLibrariesLoading = ref(false)
const listLoading = ref(false)
const saving = ref(false)
const pagination = ref({ current: 1, size: 10, total: 0 })
const readOnly = computed(() => !canWrite())
const modalVisible = ref(false)
const wizardStep = ref(0)
const draft = ref(createEmptyDraft())
const activeFenceAlgorithmId = ref('')
const activeFenceCameraId = ref('')
let searchTimer = null

function deepClone(value) {
  return JSON.parse(JSON.stringify(value))
}

function createEmptyDraft() {
  return {
    id: '',
    name: '',
    enabled: true,
    algorithmIds: [],
    cameraIds: [],
    faceLibraryIds: [],
    fences: [],
    timing: deepClone(DEFAULT_TIMING),
  }
}

function normalizeBinding(binding = {}) {
  return toViewBinding({
    ...binding,
    timing: { ...DEFAULT_TIMING, ...(binding.timing || {}) },
  })
}

function getAlgorithm(id) {
  return algorithms.value.find((item) => item.id === id)
}

function getCamera(id) {
  return cameras.value.find((item) => item.id === id)
}

function getFaceLibrary(id) {
  return faceLibraries.value.find((item) => item.id === id)
}

function isFaceAlgorithm(algorithm) {
  const signature = `${algorithm?.id || ''} ${algorithm?.name || ''}`.toLowerCase()
  return signature.includes('人脸') || signature.includes('face')
}

const faceAlgorithmSelected = computed(() =>
  draft.value.algorithmIds.some((id) => isFaceAlgorithm(getAlgorithm(id))),
)
const selectableFaceLibraries = computed(() =>
  faceLibraries.value.filter((item) => item.enabled !== false),
)

const hasActiveFilters = computed(
  () => Boolean(searchKeyword.value.trim()) || statusFilter.value !== 'enabled',
)

const overviewCards = computed(() => [
  {
    label: '绑定方案',
    value: overviewStats.value.totalBindings,
    note: `${overviewStats.value.enabledBindings} 个已启用`,
    icon: SetUp,
    iconClass: 'ms-stat-icon--primary',
    color: '#2563eb',
  },
  {
    label: '生效组合',
    value: overviewStats.value.activeCombos,
    note: '算法 × 视频终端',
    icon: Cpu,
    iconClass: 'ms-stat-icon--purple',
    color: '#8b5cf6',
  },
  {
    label: '覆盖摄像头',
    value: overviewStats.value.coveredCameras,
    note: '当前启用方案',
    icon: VideoCamera,
    iconClass: 'ms-stat-icon--success',
    color: '#10b981',
  },
  {
    label: '已启用方案',
    value: overviewStats.value.enabledBindings,
    note: '运行中的绑定',
    icon: Connection,
    iconClass: 'ms-stat-icon--success',
    color: '#0284c7',
  },
])

async function fetchOverview() {
  try {
    const res = await getBindingOverview()
    overviewStats.value = toViewBindingOverview(res?.data)
  } catch {
    /* request 拦截器已提示 */
  }
}

async function fetchAlgorithms() {
  algorithmsLoading.value = true
  try {
    const res = await getBindingAlgorithmOptions()
    const list = Array.isArray(res?.data) ? res.data : []
    algorithms.value = list.map(toViewIdNameOption).filter(Boolean)
  } catch {
    algorithms.value = []
  } finally {
    algorithmsLoading.value = false
  }
}

async function fetchCameras() {
  camerasLoading.value = true
  try {
    const res = await getBindingCameraOptions()
    const list = Array.isArray(res?.data) ? res.data : []
    cameras.value = list.map(toViewIdNameOption).filter(Boolean)
  } catch {
    cameras.value = []
  } finally {
    camerasLoading.value = false
  }
}

async function fetchFaceLibraries() {
  faceLibrariesLoading.value = true
  try {
    const res = await getFaceLibraryList({ current: 1, size: 200 })
    const page = res?.data || {}
    faceLibraries.value = (Array.isArray(page.records) ? page.records : []).map((item) => ({
      ...item,
      personCount: Math.max(0, Number(item.personCount) || 0),
    }))
  } catch {
    faceLibraries.value = []
  } finally {
    faceLibrariesLoading.value = false
  }
}

async function fetchBindings() {
  listLoading.value = true
  try {
    const res = await getBindingList({
      current: pagination.value.current,
      size: pagination.value.size,
      keyword: searchKeyword.value.trim(),
      status: statusFilter.value === 'all' ? '' : statusFilter.value,
    })
    const page = parsePageData(res)
    bindings.value = page.records.map(normalizeBinding)
    pagination.value.total = page.total
    pagination.value.current = page.current || pagination.value.current
  } catch {
    bindings.value = []
  } finally {
    listLoading.value = false
  }
}

function resetFilters() {
  searchKeyword.value = ''
  statusFilter.value = 'enabled'
}

function resetDraft() {
  draft.value = createEmptyDraft()
  activeFenceAlgorithmId.value = ''
  activeFenceCameraId.value = ''
  wizardStep.value = 0
}

function openCreateModal() {
  resetDraft()
  modalVisible.value = true
}

function openEditModal(binding) {
  draft.value = deepClone(normalizeBinding(binding))
  syncDraftFences()
  wizardStep.value = 0
  modalVisible.value = true
}

function toggleSelection(field, id) {
  if (readOnly.value) return
  const current = draft.value[field] || []
  draft.value[field] = current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
  if (field === 'algorithmIds' && !draft.value.algorithmIds.some((algorithmId) => isFaceAlgorithm(getAlgorithm(algorithmId)))) {
    draft.value.faceLibraryIds = []
  }
  syncDraftFences()
}

function fenceKey(algorithmId, cameraId) {
  return `${algorithmId}::${cameraId}`
}

function syncDraftFences() {
  const existing = new Map(
    (draft.value.fences || []).map((fence) => [fenceKey(fence.algorithmId, fence.cameraId), fence]),
  )
  draft.value.fences = draft.value.algorithmIds.flatMap((algorithmId) =>
    draft.value.cameraIds.map((cameraId) => {
      const saved = existing.get(fenceKey(algorithmId, cameraId))
      return saved || { algorithmId, cameraId, points: [] }
    }),
  )
  ensureActiveFenceSelection()
}

function ensureActiveFenceSelection() {
  if (!draft.value.algorithmIds.includes(activeFenceAlgorithmId.value)) {
    activeFenceAlgorithmId.value = draft.value.algorithmIds[0] || ''
  }
  if (!draft.value.cameraIds.includes(activeFenceCameraId.value)) {
    activeFenceCameraId.value = draft.value.cameraIds[0] || ''
  }
}

function activateFenceAlgorithm(algorithmId) {
  activeFenceAlgorithmId.value = algorithmId
  ensureActiveFenceSelection()
}

function findFence(algorithmId, cameraId) {
  return (draft.value.fences || []).find(
    (fence) => fence.algorithmId === algorithmId && fence.cameraId === cameraId,
  )
}

const activeFence = computed(() => findFence(activeFenceAlgorithmId.value, activeFenceCameraId.value))
const activeCameraStreamUrl = computed(() => (
  activeFenceCameraId.value
    ? `/api/cameras/${encodeURIComponent(activeFenceCameraId.value)}/stream`
    : ''
))
const configuredFenceCount = computed(() =>
  (draft.value.fences || []).filter(isFenceComplete).length,
)

function configuredFenceCountForAlgorithm(algorithmId) {
  return (draft.value.fences || []).filter(
    (fence) => fence.algorithmId === algorithmId && isFenceComplete(fence),
  ).length
}

function polygonArea(points = []) {
  if (!Array.isArray(points) || points.length < 3) return 0
  return Math.abs(points.reduce((sum, point, index) => {
    const next = points[(index + 1) % points.length]
    return sum + Number(point?.[0]) * Number(next?.[1]) - Number(next?.[0]) * Number(point?.[1])
  }, 0)) / 2
}

function isFenceComplete(fence) {
  return Array.isArray(fence?.points) && fence.points.length >= 3 && polygonArea(fence.points) >= 0.0001
}

function updateActiveFencePoints(points) {
  if (readOnly.value) return
  if (activeFence.value) activeFence.value.points = points
}

function getBindingConflicts(candidate, excludedId = '') {
  if (!candidate.enabled) return []
  const candidateKeys = new Set(
    candidate.algorithmIds.flatMap((algorithmId) =>
      candidate.cameraIds.map((cameraId) => `${algorithmId}::${cameraId}`),
    ),
  )
  const conflicts = []
  bindings.value.forEach((existing) => {
    if (!existing.enabled || existing.id === excludedId) return
    existing.algorithmIds.forEach((algorithmId) => {
      existing.cameraIds.forEach((cameraId) => {
        const key = `${algorithmId}::${cameraId}`
        if (candidateKeys.has(key)) {
          conflicts.push({
            algorithmName: getAlgorithm(algorithmId)?.name || algorithmId,
            cameraName: getCamera(cameraId)?.name || cameraId,
            bindingName: existing.name,
          })
        }
      })
    })
  })
  return conflicts
}

function getFenceErrors(candidate = draft.value) {
  const normalized = normalizeBinding(candidate)
  const errors = []
  const expectedFenceCount = normalized.algorithmIds.length * normalized.cameraIds.length
  if (normalized.fences.length !== expectedFenceCount) {
    errors.push(`每个摄像头 × 算法组合都需要电子围栏，共需配置 ${expectedFenceCount} 个`)
  } else {
    const incomplete = normalized.fences.find((fence) => !isFenceComplete(fence))
    if (incomplete) {
      errors.push(
        `${getAlgorithm(incomplete.algorithmId)?.name || incomplete.algorithmId} × ${getCamera(incomplete.cameraId)?.name || incomplete.cameraId} 尚未完成电子围栏绘制`,
      )
    }
  }
  return errors
}

function getTimingErrors(candidate = draft.value) {
  const normalized = normalizeBinding(candidate)
  const errors = []
  if (!Number.isInteger(Number(normalized.timing.confirmDurationSeconds)) || Number(normalized.timing.confirmDurationSeconds) < 0) {
    errors.push('连续满足时长至少为 0 秒')
  }
  const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/
  if (
    !timePattern.test(normalized.timing.detectionStartTime || '') ||
    !timePattern.test(normalized.timing.detectionEndTime || '')
  ) {
    errors.push('请选择有效的每日检测时间')
  } else if (normalized.timing.detectionStartTime === normalized.timing.detectionEndTime) {
    errors.push('检测开始时间和结束时间不能相同')
  }
  if (
    !Number.isFinite(Number(normalized.timing.confidence)) ||
    Number(normalized.timing.confidence) < 20 ||
    Number(normalized.timing.confidence) > 100
  ) {
    errors.push('置信度阈值必须在 20% 到 100% 之间')
  }
  if (
    normalized.timing.repeatMode === 'periodic' &&
    (!Number.isInteger(Number(normalized.timing.repeatIntervalDays)) || Number(normalized.timing.repeatIntervalDays) < 1)
  ) {
    errors.push('周期刷新时间至少为 1 天')
  }
  return errors
}

function getStepErrors() {
  if (wizardStep.value === 0) {
    return [
      ...(draft.value.name.trim() ? [] : ['请先填写绑定方案名称']),
      ...(draft.value.cameraIds.length > 0 ? [] : ['至少选择一个视频终端']),
    ]
  }
  if (wizardStep.value === 1) {
    if (draft.value.algorithmIds.length === 0) return ['至少选择一个算法']
    if (faceAlgorithmSelected.value && draft.value.faceLibraryIds.length === 0) return ['选择人脸识别算法时，至少绑定一个人脸库']
    return []
  }
  if (wizardStep.value === 2) {
    return getFenceErrors()
  }
  return getTimingErrors()
}

function validateDraft(candidate) {
  const normalized = normalizeBinding(candidate)
  const errors = []

  if (!normalized.name.trim()) errors.push('请填写绑定方案名称')
  if (normalized.algorithmIds.length === 0) errors.push('至少选择一个算法')
  if (normalized.cameraIds.length === 0) errors.push('至少选择一个视频终端')
  if (normalized.algorithmIds.some((id) => !getAlgorithm(id))) errors.push('绑定方案包含已删除的算法，请重新选择')
  if (normalized.algorithmIds.some((id) => isFaceAlgorithm(getAlgorithm(id))) && normalized.faceLibraryIds.length === 0) {
    errors.push('选择人脸识别算法时，至少绑定一个人脸库')
  }
  if (normalized.faceLibraryIds.some((id) => !getFaceLibrary(id) || getFaceLibrary(id)?.enabled === false)) errors.push('绑定方案包含已删除或已停用的人脸库，请重新选择')
  if (normalized.cameraIds.some((id) => !getCamera(id))) errors.push('绑定方案包含已删除的视频终端，请重新选择')
  errors.push(...getFenceErrors(normalized))
  errors.push(...getTimingErrors(normalized))

  const conflicts = getBindingConflicts(normalized, normalized.id)
  if (conflicts.length > 0) {
    conflicts.slice(0, 3).forEach((conflict) => {
      errors.push(`${conflict.algorithmName} × ${conflict.cameraName} 已在方案“${conflict.bindingName}”中启用`)
    })
    if (conflicts.length > 3) errors.push(`另有 ${conflicts.length - 3} 个重复组合未展开`)
  }

  return { errors }
}

function handleNext() {
  if (readOnly.value) { wizardStep.value = Math.min(3, wizardStep.value + 1); return }
  const errors = getStepErrors()
  if (errors.length) {
    ElMessage.warning(errors[0])
    return
  }
  wizardStep.value = Math.min(3, wizardStep.value + 1)
  if (wizardStep.value === 2) syncDraftFences()
}

async function handleSave() {
  if (readOnly.value) return
  const result = validateDraft(draft.value)
  if (result.errors.length) {
    ElMessage.warning(result.errors[0])
    return
  }

  const payload = toApiBinding(normalizeBinding({
    ...draft.value,
    name: draft.value.name.trim(),
  }))

  saving.value = true
  try {
    if (payload.id) {
      await updateBinding(payload)
    } else {
      await createBinding(payload)
    }
    modalVisible.value = false
    ElMessage.success('绑定方案已保存')
    await Promise.all([fetchOverview(), fetchBindings()])
  } catch {
    /* request 拦截器已提示 */
  } finally {
    saving.value = false
  }
}

async function toggleBinding(binding) {
  const nextEnabled = !binding.enabled
  if (nextEnabled) {
    const conflicts = getBindingConflicts({ ...binding, enabled: true }, binding.id)
    if (conflicts.length) {
      ElMessage.warning(
        `${conflicts[0].algorithmName} × ${conflicts[0].cameraName} 已被方案“${conflicts[0].bindingName}”占用，无法启用`,
      )
      return
    }
  }
  try {
    await updateBindingStatus({ id: binding.id, enabled: nextEnabled })
    ElMessage.success(nextEnabled ? '绑定方案已启用' : '绑定方案已停用')
    await Promise.all([fetchOverview(), fetchBindings()])
  } catch {
    /* request 拦截器已提示 */
  }
}

async function deleteBinding(binding) {
  try {
    await ElMessageBox.confirm(
      `确定删除绑定方案“${binding.name}”吗？该方案包含 ${binding.algorithmIds.length * binding.cameraIds.length} 个算法×摄像头组合。`,
      '删除确认',
      { type: 'warning' },
    )
    await deleteBindingApi(binding.id)
    ElMessage.success('绑定方案已删除')
    await Promise.all([fetchOverview(), fetchBindings()])
  } catch {
    /* cancelled or error */
  }
}

watch([searchKeyword, statusFilter], () => {
  pagination.value.current = 1
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    fetchBindings()
  }, 300)
})

onMounted(() => {
  fetchOverview()
  fetchAlgorithms()
  fetchCameras()
  fetchFaceLibraries()
  fetchBindings()
})
</script>

<style scoped lang="scss">
.binding-stat-grid {
  grid-template-columns: repeat(4, 1fr);
}

.binding-hover-stat-card {
  position: relative;
  transition: border-color 0.2s, box-shadow 0.2s, transform 0.2s;
}

.binding-hover-stat-card:hover {
  border-color: var(--gauge-color);
  box-shadow: 0 2px 10px color-mix(in srgb, var(--gauge-color) 18%, transparent);
  transform: translateY(-2px);
}

@media (max-width: 1200px) {
  .binding-stat-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

.binding-search {
  max-width: 320px;
}

.filter-select-wrap {
  display: flex;
  align-items: center;
  gap: 6px;
}

.filter-label {
  font-size: 13px;
  color: #1a2233;
  white-space: nowrap;
}

.filter-select-el {
  width: 140px;
}

.binding-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 64px 16px;
  color: #94a3b8;

  strong {
    color: #1e293b;
    font-size: 14px;
  }

  span {
    font-size: 13px;
  }
}

.binding-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.binding-list .ms-panel + .ms-panel {
  margin-top: 0;
}

.binding-card {
  display: grid;
  grid-template-columns: 52px minmax(0, 1fr);
  padding: 0;
  overflow: hidden;
  border-left: 3px solid #2563eb;
}

.binding-card--disabled {
  border-left-color: #94a3b8;
  opacity: 0.84;
}

.binding-card-index {
  display: flex;
  align-items: center;
  justify-content: center;
  border-right: 1px solid #e2e8f0;
  background: #f8fafc;
  color: #94a3b8;
  font-family: ui-monospace, monospace;
  font-size: 12px;
  font-weight: 700;
}

.binding-card-body {
  min-width: 0;
}

.binding-card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 16px;
  border-bottom: 1px solid #f1f5f9;
  background: linear-gradient(to right, rgba(37, 99, 235, 0.03), transparent);
}

.binding-title-group {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.binding-name {
  color: #1a2233;
  font-size: 14px;
  font-weight: 700;
}

.binding-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.binding-card-content {
  display: grid;
  grid-template-columns: 1.25fr 1.25fr 0.8fr;
  gap: 12px;
  padding: 12px 16px;
}

@media (max-width: 1024px) {
  .binding-card-content {
    grid-template-columns: 1fr 1fr;
  }
}

.binding-column {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.binding-column-label,
.binding-column small {
  color: #94a3b8;
  font-size: 12px;
}

.binding-column-label {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.4px;
}

.binding-column strong {
  color: #1e293b;
  font-size: 18px;
}

.binding-tag-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.binding-tag {
  max-width: 100%;
  padding: 3px 7px;
  border-radius: 4px;
  font-size: 12px;
  line-height: 1.25;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.binding-tag--purple {
  color: #7c3aed;
  background: rgba(139, 92, 246, 0.08);
  border: 1px solid rgba(139, 92, 246, 0.14);
}

.binding-tag--blue {
  color: #2563eb;
  background: rgba(37, 99, 235, 0.08);
  border: 1px solid rgba(37, 99, 235, 0.14);
}

.wizard-steps {
  display: flex;
  align-items: center;
  gap: 0;
  margin: 0 -16px 20px;
  padding: 12px 20px;
  background: #f8fafc;
  border-top: 1px solid #e2e8f0;
  border-bottom: 1px solid #e2e8f0;
}

.wizard-step {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #94a3b8;
  font-size: 13px;
  white-space: nowrap;
}

.wizard-step span {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: #fff;
  border: 1px solid #e2e8f0;
  color: #64748b;
  font-size: 12px;
  font-weight: 700;
}

.wizard-step i {
  width: 40px;
  height: 1px;
  margin: 0 10px;
  background: #e2e8f0;
}

.wizard-step.is-current {
  color: #2563eb;
}

.wizard-step.is-current span {
  background: #2563eb;
  border-color: #2563eb;
  color: #fff;
}

.wizard-step.is-completed {
  color: #16a34a;
}

.wizard-step.is-completed span {
  background: #16a34a;
  border-color: #16a34a;
  color: #fff;
}

.wizard-pane {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.selection-card {
  padding: 13px;
  border: 1px solid #e2e8f0;
  border-radius: 9px;
  background: #fff;
}

.selection-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.selection-title {
  color: #1a2233;
  font-size: 14px;
  font-weight: 600;
}

.selection-hint,
.field-hint {
  color: #64748b;
  font-size: 12px;
  line-height: 1.5;
}

.field-hint {
  margin-top: 6px;
}

.duration-setting-label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
}

.count-badge {
  flex-shrink: 0;
  min-height: 22px;
  padding: 2px 8px;
  border-radius: 999px;
  color: #2563eb;
  background: rgba(37, 99, 235, 0.08);
  font-size: 12px;
  font-weight: 600;
}

.pane-empty {
  margin-top: 14px;
  padding: 28px 12px;
  border: 1px dashed #e2e8f0;
  border-radius: 8px;
  color: #94a3b8;
  text-align: center;
  font-size: 13px;
}

.option-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 9px;
  margin-top: 14px;
}

.camera-option-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 14px;
  max-height: 280px;
  overflow-y: auto;
}

.option-card,
.camera-option {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 11px 12px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  cursor: pointer;
}

.option-card:hover,
.camera-option:hover {
  border-color: #cbd5e1;
  background: #f8fafc;
}

.option-card.selected,
.camera-option.selected {
  border-color: rgba(37, 99, 235, 0.45);
  background: #eff6ff;
}

.option-body,
.camera-main {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  flex: 1;
}

.option-body strong,
.camera-name {
  color: #1e293b;
  font-size: 13px;
  font-weight: 700;
}

.option-body small,
.camera-main small {
  color: #94a3b8;
  font-size: 12px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.risk-badge {
  flex-shrink: 0;
  padding: 2px 5px;
  border-radius: 3px;
  font-size: 11px;
  font-weight: 700;
}

.risk-badge.warning {
  color: #b45309;
  background: rgba(245, 158, 11, 0.1);
}

.risk-badge.critical,
.risk-badge.fatal {
  color: #ef4444;
  background: rgba(239, 68, 68, 0.08);
}

.camera-status {
  flex-shrink: 0;
  align-self: center;
  color: #94a3b8;
  font-size: 12px;
  font-weight: 700;
}

.camera-status.online {
  color: #16a34a;
}

.status-dot {
  display: inline-block;
  width: 6px;
  height: 6px;
  margin-right: 6px;
  border-radius: 50%;
  background: #94a3b8;
  vertical-align: middle;
}

.status-dot.online {
  background: #22c55e;
}

.camera-caps {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.mini-tag {
  padding: 2px 6px;
  border: 1px solid #e2e8f0;
  border-radius: 4px;
  background: #f8fafc;
  color: #64748b;
  font-size: 11px;
}

.mini-tag.active {
  color: #2563eb;
  background: rgba(37, 99, 235, 0.08);
  border-color: rgba(37, 99, 235, 0.18);
}

.wizard-alert {
  margin-top: 4px;
}

.face-library-selection {
  margin-top: 12px;
  background: #f8fbff;
}

.selection-title em {
  margin-left: 6px;
  color: #ef4444;
  font-size: 11px;
  font-style: normal;
}

.face-library-options {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.face-library-option {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px;
  border: 1px solid #dbe4ef;
  border-radius: 8px;
  background: #fff;
  cursor: pointer;
}

.face-library-option.selected {
  border-color: #38bdf8;
  background: #f0f9ff;
}

.face-library-option > span {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.face-library-option strong {
  color: #1e293b;
  font-size: 13px;
}

.face-library-option small {
  color: #94a3b8;
  font-size: 11px;
}

.bound-face-libraries {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px;
  margin-top: 8px;
  color: #64748b;
  font-size: 11px;
}

.bound-face-libraries b {
  padding: 2px 6px;
  border-radius: 4px;
  background: #ecfeff;
  color: #0891b2;
  font-weight: 600;
}

.combo-preview {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  background: linear-gradient(115deg, rgba(37, 99, 235, 0.07), rgba(139, 92, 246, 0.045));
}

.combo-number {
  min-width: 48px;
  color: #2563eb;
  font-size: 28px;
  font-weight: 700;
  line-height: 1;
  text-align: center;
}

.policy-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

@media (max-width: 768px) {
  .option-grid,
  .policy-grid,
  .radio-row {
    grid-template-columns: 1fr;
  }
}

.policy-card {
  padding: 14px;
}

.fence-card {
  padding: 14px;
}

.fence-card-header,
.fence-editor-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.fence-algorithm-tabs {
  display: flex;
  gap: 8px;
  margin-top: 12px;
  overflow-x: auto;
}

.fence-algorithm-tabs button,
.fence-camera-list button {
  border: 1px solid #e2e8f0;
  border-radius: 7px;
  background: #fff;
  color: #475569;
  cursor: pointer;
}

.fence-algorithm-tabs button {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  white-space: nowrap;
}

.fence-algorithm-tabs button.active,
.fence-camera-list button.active {
  border-color: rgba(37, 99, 235, 0.5);
  background: #eff6ff;
  color: #2563eb;
}

.fence-algorithm-tabs small,
.fence-camera-list small {
  color: #94a3b8;
  font-size: 11px;
}

.fence-config-layout {
  display: grid;
  grid-template-columns: 190px minmax(0, 1fr);
  gap: 12px;
  margin-top: 12px;
}

.fence-camera-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
  max-height: 350px;
  overflow-y: auto;
}

.fence-camera-list button {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 9px 10px;
  text-align: left;
}

.fence-camera-list small.complete {
  color: #16a34a;
}

.fence-editor-pane {
  min-width: 0;
}

.fence-editor-title {
  justify-content: flex-start;
  margin-bottom: 8px;
  color: #64748b;
  font-size: 13px;
}

.fence-editor-title strong {
  color: #1e293b;
}

:deep(.binding-dialog .el-dialog__body) {
  max-height: 72vh;
  overflow-y: auto;
}

.radio-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.radio-card {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 10px 12px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  cursor: pointer;
}

.radio-card.selected {
  border-color: rgba(37, 99, 235, 0.45);
  background: #eff6ff;
}

.radio-card small {
  color: #64748b;
  font-size: 12px;
  line-height: 1.45;
}

.period-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.detection-time-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  width: 100%;
  gap: 8px;
  color: #64748b;
}

.detection-time-row :deep(.el-date-editor) {
  width: 100%;
}

.period-unit {
  color: #475569;
  font-size: 13px;
}

.custom-page {
  display: flex;
  justify-content: flex-end;
  margin-top: 12px;
}

@media (max-width: 768px) {
  .fence-config-layout {
    grid-template-columns: 1fr;
  }

  .fence-camera-list {
    flex-direction: row;
    max-height: none;
    overflow-x: auto;
  }
}
</style>
