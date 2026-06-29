<template>
  <div class="ms-page">
    <div class="search-bar">
      <div class="search-wrap"></div>
      <div class="header-actions">
        <el-button type="primary" :icon="Upload" @click="openUploadDialog">新增/导入服务</el-button>
      </div>
    </div>

    <div class="data-content" v-loading="loading">
      <el-table
        empty-text="暂无数据"
        :data="models"
        style="width: 100%"
        class="custom-table"
        :max-height="tableHeight"
      >
          <el-table-column label="服务编号" min-width="100">
            <template #default="{ row, $index }">
              S-{{ row.id ? row.id.slice(-3) : 100 + $index }}
            </template>
          </el-table-column>
          <el-table-column prop="name" label="服务名称" min-width="160">
            <template #default="{ row }">
              <span class="text-bold">{{ row.name }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="type" label="算法架构" min-width="120" />
          <el-table-column label="部署类型" min-width="110">
            <template #default="{ row }">
              {{ row.deployType || '-' }}
            </template>
          </el-table-column>
          <el-table-column prop="size" label="规格大小" min-width="90" />
          <el-table-column label="核心绑定" min-width="160">
            <template #default="{ row }">
              {{ row.coreBinding || row.npuCore || '-' }}
            </template>
          </el-table-column>
          <el-table-column label="算力开销" min-width="140">
            <template #default="{ row }">
              {{ row.computeCost || '-' }}
            </template>
          </el-table-column>
          <el-table-column label="吞吐延迟" min-width="130">
            <template #default="{ row }">
              {{ row.throughput || '-' }}
            </template>
          </el-table-column>
          <el-table-column label="状态" min-width="110" align="right">
            <template #default="{ row }">
              <span
                class="opt-status"
                :class="row.active ? 'opt-status--success' : 'opt-status--pending'"
              >
                <span class="opt-status-dot"></span>
                {{ row.status || (row.active ? '正常运行中' : '已卸载') }}
              </span>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="80" align="right" fixed="right">
            <template #default="{ row }">
              <el-button type="danger" link @click="handleDelete(row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
      <div v-if="pagination.total > pagination.size" class="models-pagination">
          <el-pagination
            v-model:current-page="pagination.current"
            v-model:page-size="pagination.size"
            :total="pagination.total"
            :page-sizes="[10, 20, 50, 100]"
            layout="total, sizes, prev, pager, next"
            background
            small
            @current-change="fetchModels"
            @size-change="onPageSizeChange"
          />
      </div>
    </div>

    <el-dialog
      v-model="showUploadDialog"
      title="新增/导入服务"
      width="520px"
      destroy-on-close
      @closed="resetUploadForm"
    >
      <el-radio-group v-model="uploadMode" class="upload-mode">
        <el-radio-button value="deploy">本地上传部署</el-radio-button>
        <el-radio-button value="manage">纳管已有大模型</el-radio-button>
      </el-radio-group>

      <p class="upload-desc">
        {{
          uploadMode === 'deploy'
            ? '上传本地 .rknn 格式的模型文件，部署 YOLO 算法至边缘端 NPU 推理服务。'
            : '纳管边缘端已运行的大模型服务，填写服务名称、架构类型及端口即可。'
        }}
      </p>

      <template v-if="uploadMode === 'deploy'">
        <input ref="fileInputRef" type="file" accept=".rknn" style="display: none" @change="handleFileChange" />

        <div class="upload-dropzone" @click="fileInputRef?.click()">
          <el-icon :size="32"><Upload /></el-icon>
          <span>{{ selectedFile ? selectedFile.name : '点击选择 .rknn 模型文件' }}</span>
        </div>
      </template>

      <el-form label-position="top">
        <el-form-item label="服务名称" required>
          <el-input
            v-model="uploadForm.modelName"
            :placeholder="uploadMode === 'deploy' ? '例如: helmet_detect.rknn' : '例如: qwen3-8b'"
          />
        </el-form-item>
        <el-form-item label="算法架构" required>
          <el-input
            v-model="uploadForm.modelArch"
            :placeholder="uploadMode === 'deploy' ? '例如: YOLOv8' : '例如: qwen3:8b'"
          />
        </el-form-item>
        <el-form-item v-if="uploadMode === 'manage'" label="服务端口" required>
          <el-input-number v-model="uploadForm.port" :min="1" :max="65535" controls-position="right" style="width: 100%" />
        </el-form-item>
        <el-form-item v-if="uploadMode === 'deploy'" label="NPU 核心">
          <el-select v-model="uploadForm.npuCore" style="width: 100%" clearable placeholder="可选，默认自动分配">
            <el-option label="Core 0" :value="0" />
            <el-option label="Core 1" :value="1" />
            <el-option label="Core 2" :value="2" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="uploadMode === 'deploy'" label="检测标签">
          <el-input
            v-model="uploadForm.labels"
            type="textarea"
            :rows="2"
            placeholder="可选，YOLO 检测类别标签，如 person,helmet"
          />
        </el-form-item>
      </el-form>

      <p v-if="uploadSuccess" class="upload-success">
        {{ uploadMode === 'deploy' ? '模型服务文件导入成功，NPU 驱动已重载。' : '大模型服务纳管成功。' }}
      </p>

      <template #footer>
        <el-button @click="showUploadDialog = false">取消</el-button>
        <el-button type="primary" :loading="uploading" @click="handleSubmit">
          {{ uploadMode === 'deploy' ? '部署服务至芯片 NPU' : '纳管服务' }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { Upload } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useTableHeight } from '@/utils/useTableHeight'
import { getModelList, uploadModel, deleteModel } from '@/api/edgeNode'
import { toViewAiModel, parsePageData } from '@/api/edgeNode/adapters.js'

const tableHeight = useTableHeight(259)

const models = ref([])
const loading = ref(false)
const uploading = ref(false)
const uploadSuccess = ref(false)
const showUploadDialog = ref(false)
const uploadMode = ref('deploy')
const fileInputRef = ref(null)
const selectedFile = ref(null)
const pagination = ref({ current: 1, size: 100, total: 0, pages: 0 })

const uploadForm = ref({
  modelName: '',
  modelArch: '',
  port: null,
  labels: '',
  npuCore: null,
})

function openUploadDialog() {
  showUploadDialog.value = true
}

function resetUploadForm() {
  uploadMode.value = 'deploy'
  selectedFile.value = null
  uploadForm.value = { modelName: '', modelArch: '', port: null, labels: '', npuCore: null }
  uploadSuccess.value = false
  if (fileInputRef.value) fileInputRef.value.value = ''
}

function isRknnFile(file) {
  return file.name.toLowerCase().endsWith('.rknn')
}

function handleFileChange(e) {
  const file = e.target.files?.[0]
  if (!file) return

  if (!isRknnFile(file)) {
    ElMessage.warning('仅支持上传 .rknn 格式的模型文件')
    e.target.value = ''
    selectedFile.value = null
    return
  }

  selectedFile.value = file
  if (!uploadForm.value.modelName) {
    uploadForm.value.modelName = file.name
  }
}

async function fetchModels() {
  loading.value = true
  try {
    const { current, size } = pagination.value
    const res = await getModelList({ current, size, keyword: '' })
    const page = parsePageData(res)
    models.value = page.records.map((m, i) => toViewAiModel(m, i))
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

function onPageSizeChange() {
  pagination.value.current = 1
  fetchModels()
}

async function handleSubmit() {
  const { modelName, modelArch, port, labels, npuCore } = uploadForm.value
  const name = modelName.trim()
  const arch = modelArch.trim()

  if (!name) {
    ElMessage.warning('请填写服务名称')
    return
  }
  if (!arch) {
    ElMessage.warning('请填写算法架构')
    return
  }

  if (uploadMode.value === 'deploy') {
    if (!selectedFile.value) {
      ElMessage.warning('请先选择 .rknn 模型文件')
      return
    }
    if (!isRknnFile(selectedFile.value)) {
      ElMessage.warning('仅支持上传 .rknn 格式的模型文件')
      return
    }
  } else if (port == null || port <= 0) {
    ElMessage.warning('请填写有效的服务端口')
    return
  }

  uploading.value = true
  try {
    const payload = {
      modelName: name,
      modelArch: arch,
    }
    if (uploadMode.value === 'deploy') {
      payload.file = selectedFile.value
      if (labels.trim()) payload.labels = labels.trim()
      if (npuCore != null) payload.npuCore = npuCore
    } else {
      payload.port = port
    }

    await uploadModel(payload)
    uploadSuccess.value = true
    ElMessage.success(
      uploadMode.value === 'deploy'
        ? '模型服务文件导入成功，NPU 驱动已重载。'
        : '大模型服务纳管成功。'
    )
    await fetchModels()
    setTimeout(() => {
      showUploadDialog.value = false
    }, 800)
  } catch {
    /* request 拦截器已提示 */
  } finally {
    uploading.value = false
  }
}

async function handleDelete(row) {
  try {
    await ElMessageBox.confirm(`确定删除模型 "${row.name}"？`, '删除确认', { type: 'warning' })
    await deleteModel(row.id)
    ElMessage.success('删除成功')
    await fetchModels()
  } catch {
    /* cancelled or error */
  }
}

onMounted(fetchModels)
</script>

<style scoped lang="scss">
.models-pagination {
  display: flex;
  justify-content: flex-end;
  margin-top: 12px;
}

.upload-mode {
  display: flex;
  width: 100%;
  margin-bottom: 14px;

  :deep(.el-radio-button) {
    flex: 1;

    .el-radio-button__inner {
      width: 100%;
    }
  }
}

.upload-desc {
  color: #64748b;
  font-size: 13px;
  margin: 0 0 14px;
  line-height: 1.5;
}

.upload-dropzone {
  border: 2px dashed #e2e8f0;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: #f8fafc;
  padding: 20px;
  cursor: pointer;
  min-height: 100px;
  gap: 6px;
  color: #64748b;
  margin-bottom: 16px;

  span {
    font-size: 12px;
    font-weight: 600;
    color: #1e293b;
    text-align: center;
    word-break: break-all;
  }
}

.upload-success {
  color: #22c55e;
  font-size: 12px;
  font-weight: 600;
  text-align: center;
  margin: 8px 0 0;
}
</style>
