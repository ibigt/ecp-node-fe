<template>
  <div class="ms-page models-page">
    <div class="ms-two-col models-layout">
      <div class="ms-panel models-list-panel">
        <div class="ms-section-title">
          <el-icon :size="16" style="color: #2563eb"><Cpu /></el-icon>
          算法模型
        </div>

        <el-table v-loading="listLoading" :data="models" style="width: 100%" class="custom-table">
          <el-table-column label="服务编号" min-width="300" show-overflow-tooltip>
            <template #default="{ row }">
              <span class="mono-text model-id">{{ row.id }}</span>
            </template>
          </el-table-column>
          <el-table-column label="服务名称" min-width="180">
            <template #default="{ row }">
              <span class="model-name">{{ row.name }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="type" label="关联算法架构" min-width="150" />
          <el-table-column label="规格大小" min-width="100">
            <template #default="{ row }">
              <span class="mono-text">{{ row.size }}</span>
            </template>
          </el-table-column>
          <el-table-column label="加载核心" min-width="120">
            <template #default="{ row }">
              {{ row.coreBinding || row.npuCore || '-' }}
            </template>
          </el-table-column>
          <el-table-column label="状态" min-width="120">
            <template #default="{ row }">
              <span class="opt-status" :class="row.active ? 'opt-status--success' : 'opt-status--pending'">
                <span class="opt-status-dot"></span>
                {{ row.status || '未知' }}
              </span>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="180" align="right">
            <template #default="{ row }">
              <el-button type="primary" link @click="openDetail(row)">详情</el-button>
              <el-button v-write type="primary" link @click="openInvoke(row)">推理</el-button>
              <el-button v-write type="danger" link @click="handleDelete(row)">删除</el-button>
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
            @current-change="fetchModels"
          />
        </div>
      </div>

      <div class="ms-panel models-upload-panel">
        <div class="ms-section-title">
          <el-icon :size="16"><Upload /></el-icon>
          选择本地算法模型文件
        </div>

        <input
          ref="fileInputRef"
          type="file"
          accept=".rknn,application/octet-stream"
          style="display: none"
          @click="resetFileInput"
          @change="handleFileChange"
        />

        <button type="button" class="upload-zone" @click="fileInputRef?.click()">
          <el-icon :size="32" class="upload-zone-icon"><Upload /></el-icon>
          <strong>{{ selectedFile ? selectedFile.name : '点击选择本地模型文件' }}</strong>
          <span>
            {{
              selectedFile
                ? `文件大小：${selectedFile.size} · 可重新选择`
                : '仅支持 .rknn 文件'
            }}
          </span>
        </button>

        <p v-if="fileError" class="upload-error">{{ fileError }}</p>

        <el-button v-write
          type="primary"
          class="deploy-btn"
          :loading="uploading"
          :disabled="!selectedFile || uploading"
          @click="handleDeploy"
        >
          {{ uploading ? '部署中...' : '部署模型' }}
        </el-button>
      </div>
    </div>

    <el-dialog v-model="detailVisible" title="模型服务详情" width="560px">
      <div v-loading="detailLoading" class="model-detail">
        <div v-for="item in detailRows" :key="item.label" class="model-detail-row">
          <span>{{ item.label }}</span>
          <strong>{{ item.value }}</strong>
        </div>
      </div>
    </el-dialog>

    <el-dialog v-model="invokeVisible" :title="`图片推理 · ${invokeModelRow?.name || ''}`" width="640px" @closed="resetInvoke">
      <p class="invoke-hint">选择一张 jpg/png 图片，调用当前算法进行图片推理。</p>
      <input
        ref="invokeFileRef"
        type="file"
        accept="image/jpeg,image/png,.jpg,.jpeg,.png"
        style="display: none"
        @change="handleInvokeFileChange"
      />
      <button type="button" class="invoke-zone" @click="invokeFileRef?.click()">
        <strong>{{ invokeFile ? invokeFile.name : '点击选择推理图片' }}</strong>
        <span>{{ invokeFile ? invokeFile.size : '支持 jpg / png' }}</span>
      </button>
      <img v-if="invokePreviewUrl" :src="invokePreviewUrl" alt="推理图片预览" class="invoke-preview" />
      <div v-if="invokeResultItems.length" class="invoke-items">
        <div v-for="(item, index) in invokeResultItems" :key="index" class="invoke-item">
          <strong>{{ item.label || item.text || '识别结果' }}</strong>
          <small>{{ item.score != null ? `置信度 ${formatInvokeScore(item.score)}` : item.status || '' }}</small>
        </div>
      </div>
      <pre v-if="invokeResultText" class="invoke-raw">{{ invokeResultText }}</pre>
      <template #footer>
        <el-button @click="invokeVisible = false">关闭</el-button>
        <el-button v-write type="primary" :loading="invoking" :disabled="!invokeFile || invoking" @click="handleInvoke">
          {{ invoking ? '推理中...' : '开始推理' }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { Cpu, Upload } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getModelList, getModelDetail, uploadModel, deleteModel, invokeModel } from '@/api/edgeNode'
import { parsePageData, toViewAiModel, parseModelInvokeResult, formatIdentifyScore } from '@/api/edgeNode/adapters.js'

const models = ref([])
const listLoading = ref(false)
const uploading = ref(false)
const pagination = ref({ current: 1, size: 10, total: 0 })
const selectedFile = ref(null)
const fileError = ref('')
const fileInputRef = ref(null)
const detailVisible = ref(false)
const detailLoading = ref(false)
const detailModel = ref(null)
const invokeVisible = ref(false)
const invoking = ref(false)
const invokeModelRow = ref(null)
const invokeFile = ref(null)
const invokePreviewUrl = ref('')
const invokeResultText = ref('')
const invokeResultItems = ref([])
const invokeFileRef = ref(null)

const detailRows = computed(() => {
  const model = detailModel.value
  if (!model) return []
  return [
    { label: '模型 ID', value: model.id || '-' },
    { label: '模型名称', value: model.name || '-' },
    { label: '算法架构', value: model.type || '-' },
    { label: '模型类型', value: model.modelType || '-' },
    { label: '规格大小', value: model.size || '-' },
    { label: '来源', value: model.sourceType || '-' },
    { label: '状态', value: model.status || '-' },
    { label: 'NPU 核心', value: model.coreBinding || model.npuCore || '-' },
    { label: '算力开销', value: model.computeCost || '-' },
    { label: '吞吐延迟', value: model.throughput || '-' },
    { label: '访问端点', value: model.apiEndpoint || '-' },
    { label: '文件路径', value: model.filePath || '-' },
  ]
})

function formatModelFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

async function fetchModels() {
  listLoading.value = true
  try {
    const res = await getModelList({
      current: pagination.value.current,
      size: pagination.value.size,
      keyword: '',
    })
    const page = parsePageData(res)
    models.value = page.records.map((item, index) => toViewAiModel(item, index))
    pagination.value.total = page.total
    pagination.value.current = page.current || pagination.value.current
  } catch {
    models.value = []
  } finally {
    listLoading.value = false
  }
}

function resetFileInput(event) {
  event.currentTarget.value = ''
}

function handleFileChange(event) {
  const file = event.target.files?.[0]
  if (!file) return

  if (!file.name.toLowerCase().endsWith('.rknn')) {
    selectedFile.value = null
    fileError.value = '请选择 .rknn 格式的算法模型文件'
    event.target.value = ''
    return
  }

  selectedFile.value = {
    raw: file,
    name: file.name,
    size: formatModelFileSize(file.size),
  }
  fileError.value = ''
}

async function handleDeploy() {
  if (!selectedFile.value?.raw || uploading.value) return
  uploading.value = true
  try {
    await uploadModel({
      file: selectedFile.value.raw,
      modelName: selectedFile.value.name.replace(/\.rknn$/i, ''),
      modelArch: 'YOLO',
    })
    ElMessage.success('模型已提交部署')
    selectedFile.value = null
    await fetchModels()
  } catch {
    /* request 拦截器已提示 */
  } finally {
    uploading.value = false
  }
}

async function openDetail(row) {
  detailVisible.value = true
  detailLoading.value = true
  detailModel.value = row
  try {
    const res = await getModelDetail(row.id)
    detailModel.value = toViewAiModel(res?.data || row)
  } catch {
    /* 列表数据仍可展示 */
  } finally {
    detailLoading.value = false
  }
}

function formatInvokeScore(score) {
  return formatIdentifyScore(score)
}

function resetInvoke() {
  if (invokePreviewUrl.value) URL.revokeObjectURL(invokePreviewUrl.value)
  invokeFile.value = null
  invokePreviewUrl.value = ''
  invokeResultText.value = ''
  invokeResultItems.value = []
  if (invokeFileRef.value) invokeFileRef.value.value = ''
}

function openInvoke(row) {
  invokeModelRow.value = row
  resetInvoke()
  invokeVisible.value = true
}

function handleInvokeFileChange(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file) return
  if (invokePreviewUrl.value) URL.revokeObjectURL(invokePreviewUrl.value)
  invokeFile.value = {
    raw: file,
    name: file.name,
    size: formatModelFileSize(file.size),
  }
  invokePreviewUrl.value = URL.createObjectURL(file)
  invokeResultText.value = ''
  invokeResultItems.value = []
}

async function handleInvoke() {
  if (!invokeModelRow.value?.id || !invokeFile.value?.raw || invoking.value) return
  invoking.value = true
  try {
    const res = await invokeModel({
      algorithmId: invokeModelRow.value.id,
      image: invokeFile.value.raw,
    })
    const parsed = parseModelInvokeResult(res?.data)
    invokeResultText.value = parsed.text || '推理完成，无返回内容'
    invokeResultItems.value = parsed.items
    ElMessage.success('推理完成')
  } catch {
    /* request 拦截器已提示 */
  } finally {
    invoking.value = false
  }
}

async function handleDelete(row) {
  try {
    await ElMessageBox.confirm(`确定删除模型“${row.name || row.id}”吗？`, '删除确认', { type: 'warning' })
    await deleteModel(row.id)
    ElMessage.success('模型已删除')
    await fetchModels()
  } catch {
    /* cancelled or error */
  }
}

onMounted(fetchModels)
</script>

<style scoped lang="scss">
.models-page {
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.models-layout {
  grid-template-columns: minmax(0, 1fr) 360px;
  align-items: stretch;
}

.models-page .ms-panel + .ms-panel {
  margin-top: 0;
}

.models-list-panel,
.models-upload-panel {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.models-upload-panel {
  gap: 14px;
}

.model-name {
  font-weight: 700;
}

.mono-text {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  color: #64748b;
}

.model-id {
  white-space: nowrap;
}

.upload-zone {
  flex: 1;
  min-height: 180px;
  width: 100%;
  padding: 20px;
  border: 2px dashed #e2e8f0;
  border-radius: 8px;
  background: #f8fafc;
  color: #1e293b;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  cursor: pointer;
  font-family: inherit;
  transition: border-color 0.2s, background-color 0.2s;
}

.upload-zone:hover {
  border-color: #2563eb;
  background: #eff6ff;
}

.upload-zone-icon {
  color: #94a3b8;
  margin-bottom: 6px;
}

.upload-zone strong {
  font-size: 12px;
  font-weight: 700;
  text-align: center;
  word-break: break-all;
}

.upload-zone span {
  font-size: 11px;
  color: #94a3b8;
}

.upload-error {
  color: #ef4444;
  font-size: 12px;
  font-weight: 600;
  text-align: center;
  margin: 0;
}

.deploy-btn {
  width: 100%;
}

.model-detail {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.model-detail-row {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  font-size: 13px;
  color: #64748b;
}

.model-detail-row strong {
  color: #1e293b;
  font-weight: 600;
  text-align: right;
  word-break: break-all;
}

.invoke-hint {
  margin: -8px 0 12px;
  color: #94a3b8;
  font-size: 12px;
}

.invoke-zone {
  width: 100%;
  padding: 18px;
  border: 2px dashed #e2e8f0;
  border-radius: 8px;
  background: #f8fafc;
  color: #1e293b;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  cursor: pointer;
  font-family: inherit;
}

.invoke-zone strong {
  font-size: 13px;
}

.invoke-zone span {
  color: #94a3b8;
  font-size: 12px;
}

.invoke-preview {
  display: block;
  width: 100%;
  max-height: 240px;
  margin-top: 12px;
  object-fit: contain;
  border-radius: 8px;
  background: #0f172a;
}

.invoke-items {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 12px;
}

.invoke-item {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 10px;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  background: #f8fafc;
}

.invoke-item strong {
  color: #0f172a;
  font-size: 13px;
}

.invoke-item small {
  color: #64748b;
  font-size: 12px;
}

.invoke-raw {
  margin: 12px 0 0;
  padding: 10px;
  border-radius: 6px;
  background: #0f172a;
  color: #e2e8f0;
  font-size: 12px;
  white-space: pre-wrap;
  word-break: break-all;
  max-height: 180px;
  overflow: auto;
}

@media (max-width: 1024px) {
  .models-layout {
    grid-template-columns: 1fr;
  }
}
</style>
