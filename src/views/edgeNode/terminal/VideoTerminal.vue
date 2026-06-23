<template>
  <div class="ms-page">
    <div class="search-bar">
      <div class="search-wrap"></div>
      <div class="header-actions">
        <el-button @click="goSplitScreen">分屏展示</el-button>
        <el-button type="primary" :icon="Plus" @click="showAddScene = true">新增视频终端</el-button>
      </div>
    </div>

    <div class="data-content" v-loading="loading">
      <div class="ms-two-col">
        <el-table
          empty-text="暂无数据"
          :data="cameraStreams"
          style="width: 100%"
          class="custom-table"
          :max-height="tableHeight"
        >
          <el-table-column label="序号" width="70" align="center">
            <template #default="{ $index }">
              {{ $index + 1 }}
            </template>
          </el-table-column>
          <el-table-column prop="name" label="视频终端名称" min-width="140">
            <template #default="{ row }">
              <span class="text-bold">{{ row.name }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="rtspUrl" label="视频流网关 RTSP URL" min-width="220" show-overflow-tooltip />
          <el-table-column prop="resolution" label="分辨率" min-width="110" />
          <el-table-column label="关联算法数" min-width="110">
            <template #default="{ row }">
              <el-tag size="small" effect="plain">{{ row.algorithms?.length ?? 0 }} 类</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="140" align="right" fixed="right">
            <template #default="{ row }">
              <div class="action-buttons">
                <el-button type="primary" link @click="selectCam(row.id)">画防区</el-button>
                <el-button type="danger" link @click="handleDeleteScene(row.id)">删除</el-button>
              </div>
            </template>
          </el-table-column>
        </el-table>

        <div class="ms-panel roi-panel">
          <div class="ms-section-title">
            <el-icon :size="16"><Scissor /></el-icon>
            <span>检测区域 (ROI) 画框标定 - {{ activeCam?.name ?? '未选择' }}</span>
          </div>

          <div
            class="ms-video-preview roi-preview"
            style="cursor: crosshair; user-select: none"
          >
            <img
              :src="activeCam?.streamUrl || '/factory_surveillance.png'"
              alt="监控画面"
              referrerpolicy="no-referrer"
              style="opacity: 0.82; pointer-events: none"
            />
            <div class="roi-hint">RTSP 物理视频画面 · 鼠标拖动框定防区</div>
            <svg
              ref="svgRef"
              class="roi-svg"
              @mousedown="handleRoiMouseDown"
              @mousemove="handleRoiMouseMove"
              @mouseup="handleRoiMouseUp"
              @mouseleave="handleRoiMouseUp"
            >
              <rect
                :x="`${drawingRoi.x}%`"
                :y="`${drawingRoi.y}%`"
                :width="`${drawingRoi.w}%`"
                :height="`${drawingRoi.h}%`"
                fill="rgba(37, 99, 235, 0.15)"
                stroke="#2563eb"
                stroke-width="2"
                stroke-dasharray="4 4"
              />
            </svg>
          </div>

          <div class="roi-footer">
            <span class="roi-coords">
              X:{{ Math.round(drawingRoi.x) }}% Y:{{ Math.round(drawingRoi.y) }}%
              宽:{{ Math.round(drawingRoi.w) }}% 高:{{ Math.round(drawingRoi.h) }}%
            </span>
            <el-button type="primary" size="small" @click="handleSaveRoi">保存防区</el-button>
          </div>

          <p v-if="roiSuccess" class="roi-success">防区标定参数应用成功</p>
        </div>
      </div>
    </div>

    <el-dialog v-model="showAddScene" title="新增 RTSP 视频终端" width="480px" destroy-on-close>
      <el-form label-position="top" @submit.prevent="handleAddSceneSubmit">
        <el-form-item label="视频终端名称" required>
          <el-input v-model="newSceneName" placeholder="例如: 3号仓库作业区" />
        </el-form-item>
        <el-form-item label="摄像头品牌">
          <el-select v-model="newCameraBrand" style="width: 100%">
            <el-option label="海康威视 (HIKVISION)" value="HIKVISION" />
            <el-option label="大华 (DAHUA)" value="DAHUA" />
            <el-option label="通用 RTSP (GENERIC)" value="GENERIC" />
          </el-select>
        </el-form-item>
        <el-row :gutter="12">
          <el-col :span="16">
            <el-form-item label="摄像头 IP" required>
              <el-input v-model="newCameraIp" placeholder="172.200.0.120" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="RTSP 端口">
              <el-input-number v-model="newCameraPort" :min="1" :max="65535" controls-position="right" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="登录用户名">
              <el-input v-model="newCameraUsername" placeholder="admin" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="登录密码">
              <el-input v-model="newCameraPassword" type="password" show-password />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="取流通道">
          <el-select v-model="newStreamType" style="width: 100%">
            <el-option label="主码流 (main)" value="main" />
            <el-option label="子码流 (sub)" value="sub" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="newCameraBrand === 'GENERIC'" label="视频流 RTSP 地址">
          <el-input v-model="newSceneRtsps" placeholder="rtsp://..." />
        </el-form-item>
        <el-form-item label="备注说明">
          <el-input v-model="newSceneRemark" />
        </el-form-item>
        <el-alert
          v-if="testResult"
          :title="testResult"
          :type="testSuccess ? 'success' : 'error'"
          show-icon
          :closable="false"
          style="margin-bottom: 8px"
        />
      </el-form>
      <template #footer>
        <el-button @click="showAddScene = false">取消</el-button>
        <el-button :loading="testingConnection" @click="handleTestConnection">测试连通性</el-button>
        <el-button type="primary" :loading="loading" @click="handleAddSceneSubmit">新增视频终端</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Plus, Scissor } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useTableHeight } from '@/utils/useTableHeight'
import { useEdgeNodeStore } from '@/composables/useEdgeNodeStore'
import {
  createCamera,
  updateCamera,
  deleteCamera,
  getCameraList,
  testCameraConnection,
} from '@/api/edgeNode'
import { toViewCameraTerminal, toApiCameraTerminal, parsePageData } from '@/api/edgeNode/adapters.js'

const tableHeight = useTableHeight(259)
const router = useRouter()
const { cameraStreams, setCameraStreams, refreshEdgeData } = useEdgeNodeStore()

const loading = ref(false)
const selectedCamId = ref('')
const roiSuccess = ref(false)
const drawingRoi = ref({ x: 10, y: 15, w: 80, h: 75 })
const isDrawing = ref(false)
const svgRef = ref(null)

const showAddScene = ref(false)
const newSceneName = ref('')
const newSceneRtsps = ref('')
const newSceneRemark = ref('')
const newCameraBrand = ref('HIKVISION')
const newCameraIp = ref('')
const newCameraPort = ref(554)
const newCameraUsername = ref('admin')
const newCameraPassword = ref('')
const newStreamType = ref('main')
const testingConnection = ref(false)
const testResult = ref('')
const testSuccess = ref(false)

function buildCameraTestPayload() {
  return {
    cameraBrand: newCameraBrand.value,
    ip: newCameraIp.value.trim(),
    port: newCameraPort.value,
    username: newCameraUsername.value,
    password: newCameraPassword.value,
    streamType: newStreamType.value,
  }
}

function buildCreatePayload() {
  return {
    name: newSceneName.value.trim(),
    cameraBrand: newCameraBrand.value,
    ip: newCameraIp.value.trim(),
    port: newCameraPort.value,
    username: newCameraUsername.value,
    password: newCameraPassword.value,
    streamType: newStreamType.value,
    rtspUrl: newCameraBrand.value === 'GENERIC' ? newSceneRtsps.value : '',
    resolution: '1920x1080',
  }
}

function resetAddForm() {
  newSceneName.value = ''
  newSceneRtsps.value = ''
  newSceneRemark.value = ''
  newCameraBrand.value = 'HIKVISION'
  newCameraIp.value = ''
  newCameraPort.value = 554
  newCameraUsername.value = 'admin'
  newCameraPassword.value = ''
  newStreamType.value = 'main'
  testResult.value = ''
  testSuccess.value = false
}

async function handleTestConnection() {
  if (!newCameraIp.value.trim() && newCameraBrand.value !== 'GENERIC') {
    ElMessage.warning('请先填写摄像头 IP')
    return
  }
  if (newCameraBrand.value === 'GENERIC' && !newSceneRtsps.value.trim()) {
    ElMessage.warning('请先填写 RTSP 地址')
    return
  }

  testingConnection.value = true
  testResult.value = ''
  try {
    const res = await testCameraConnection(buildCameraTestPayload())
    testSuccess.value = true
    testResult.value = res?.data || res?.msg || '连通性测试成功'
    ElMessage.success('摄像头连通性测试通过')
  } catch {
    testSuccess.value = false
    testResult.value = '连通性测试失败，请检查 IP、账号或网络'
  } finally {
    testingConnection.value = false
  }
}

const activeCam = computed(() => cameraStreams.value.find((c) => c.id === selectedCamId.value))

watch(
  cameraStreams,
  (streams) => {
    if (!selectedCamId.value && streams?.length) {
      selectedCamId.value = streams[0].id
      if (streams[0].roi?.length) {
        drawingRoi.value = { ...streams[0].roi[0] }
      }
    }
  },
  { immediate: true },
)

function selectCam(id) {
  selectedCamId.value = id
  const cam = cameraStreams.value.find((c) => c.id === id)
  if (cam?.roi?.length) {
    drawingRoi.value = { ...cam.roi[0] }
  } else {
    drawingRoi.value = { x: 10, y: 15, w: 80, h: 75 }
  }
}

function handleRoiMouseDown(e) {
  if (!svgRef.value) return
  const rect = svgRef.value.getBoundingClientRect()
  const startX = ((e.clientX - rect.left) / rect.width) * 100
  const startY = ((e.clientY - rect.top) / rect.height) * 100
  isDrawing.value = true
  drawingRoi.value = { x: startX, y: startY, w: 0, h: 0 }
}

function handleRoiMouseMove(e) {
  if (!isDrawing.value || !svgRef.value) return
  const rect = svgRef.value.getBoundingClientRect()
  const currentX = ((e.clientX - rect.left) / rect.width) * 100
  const currentY = ((e.clientY - rect.top) / rect.height) * 100
  drawingRoi.value = {
    ...drawingRoi.value,
    w: Math.max(1, currentX - drawingRoi.value.x),
    h: Math.max(1, currentY - drawingRoi.value.y),
  }
}

function handleRoiMouseUp() {
  isDrawing.value = false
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

function handleSaveRoi() {
  if (!selectedCamId.value || !activeCam.value) return
  loading.value = true
  updateCamera(toApiCameraTerminal(activeCam.value, drawingRoi.value))
    .then(async () => {
      roiSuccess.value = true
      ElMessage.success('防区标定参数应用成功')
      await fetchCameras()
      setTimeout(() => {
        roiSuccess.value = false
      }, 2000)
    })
    .finally(() => {
      loading.value = false
    })
}

async function handleAddSceneSubmit() {
  if (!newSceneName.value.trim()) {
    ElMessage.warning('请填写视频终端名称')
    return
  }
  if (!newCameraIp.value.trim() && newCameraBrand.value !== 'GENERIC') {
    ElMessage.warning('请填写摄像头 IP')
    return
  }

  loading.value = true
  try {
    await createCamera(buildCreatePayload())
    resetAddForm()
    showAddScene.value = false
    ElMessage.success('视频终端创建成功')
    await fetchCameras()
    refreshEdgeData()
  } catch {
    /* request 拦截器已提示 */
  } finally {
    loading.value = false
  }
}

async function handleDeleteScene(id) {
  try {
    await ElMessageBox.confirm('确定删除该视频终端？', '删除确认', { type: 'warning' })
    loading.value = true
    await deleteCamera(id)
    if (selectedCamId.value === id) {
      selectedCamId.value = ''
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

function goSplitScreen() {
  router.push('/terminal/video/split')
}

onMounted(fetchCameras)
</script>

<style scoped lang="scss">
.roi-panel {
  min-width: 0;
}

.roi-preview {
  margin-top: 4px;
}

.roi-hint {
  position: absolute;
  bottom: 8px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(5, 15, 40, 0.7);
  backdrop-filter: blur(4px);
  padding: 2px 12px;
  border-radius: 4px;
  color: #94a3b8;
  font-size: 9px;
  font-family: ui-monospace, monospace;
  white-space: nowrap;
  pointer-events: none;
  z-index: 1;
}

.roi-svg {
  pointer-events: auto;
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 2;
}

.roi-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 12px;
}

.roi-coords {
  font-size: 10px;
  font-family: ui-monospace, monospace;
  color: #94a3b8;
}

.roi-success {
  color: #22c55e;
  font-size: 12px;
  margin: 10px 0 0;
  text-align: center;
  font-weight: 600;
}
</style>
