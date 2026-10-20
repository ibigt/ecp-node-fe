<template>
  <div class="ms-page face-library-page">
    <div class="ms-stat-grid face-stat-grid">
      <div
        v-for="item in statItems"
        :key="item.label"
        class="ms-stat-card face-hover-stat-card"
        :style="{ borderTop: `3px solid ${item.color}`, '--gauge-color': item.color }"
      >
        <div class="ms-stat-icon" :class="`ms-stat-icon--${item.type}`"><el-icon><component :is="item.icon" /></el-icon></div>
        <div><div class="ms-stat-value">{{ item.value }}</div><div class="ms-stat-label">{{ item.label }}</div><div class="ms-stat-sub">{{ item.sub }}</div></div>
      </div>
    </div>

    <div class="face-toolbar">
      <el-input v-model="keyword" clearable :prefix-icon="Search" placeholder="搜索人脸库名称或说明" @keyup.enter="fetchLibraries" @clear="fetchLibraries" />
      <div class="toolbar-actions">
        <template v-if="selectedLibrary">
          <el-button v-write :icon="EditPen" @click="openLibraryEdit(selectedLibrary)">修改</el-button>
          <el-button v-write :loading="statusLoading" @click="toggleStatus(selectedLibrary)">{{ selectedLibrary.enabled ? '停用' : '启用' }}</el-button>
          <el-button v-write type="danger" :icon="Delete" :loading="deleteLoading" @click="removeLibrary(selectedLibrary)">删除人脸库</el-button>
        </template>
        <el-button v-write type="primary" :icon="Plus" @click="openLibraryCreate">新建人脸库</el-button>
      </div>
    </div>

    <div v-loading="loading" class="face-workspace">
      <aside class="ms-panel library-list-panel">
        <div class="list-heading"><div class="ms-section-title"><el-icon><Collection /></el-icon>人脸库列表</div><span>{{ total }}</span></div>
        <div v-if="libraries.length" class="library-list">
          <button v-for="library in libraries" :key="library.id" type="button" class="library-card" :class="{ 'is-active': selectedId === library.id }" @click="selectedId = library.id">
            <div class="library-card-name">{{ library.name }}</div>
            <p>{{ library.description || '暂无说明' }}</p>
            <div class="library-card-meta"><span :class="library.enabled ? 'is-enabled' : 'is-disabled'"><i></i>{{ library.enabled ? '启用' : '停用' }}</span><span>{{ library.personCount }} 人</span><span>{{ library.bindingCount }} 方案</span></div>
          </button>
        </div>
        <el-empty v-else description="暂无人脸库" :image-size="72" />
      </aside>

      <section class="ms-panel library-detail-panel">
        <template v-if="selectedLibrary">
          <header class="library-detail-header">
            <div>
              <div class="library-title-line"><h2>{{ selectedLibrary.name }}</h2><span class="status-tag" :class="selectedLibrary.enabled ? 'is-enabled' : 'is-disabled'">{{ selectedLibrary.enabled ? '已启用' : '已停用' }}</span></div>
              <p>
                {{ selectedLibrary.description || '暂无说明' }} · 更新于 {{ formatTime(selectedLibrary.updatedAtMs) }}
                <template v-if="selectedLibrary.bindingCount"> · 已被 {{ selectedLibrary.bindingCount }} 个识别方案引用</template>
              </p>
            </div>
          </header>

          <div class="person-toolbar">
            <el-input v-model="personKeyword" clearable :prefix-icon="Search" placeholder="搜索姓名、部门/住址、岗位或手机号" @keyup.enter="fetchPersons" @clear="fetchPersons" />
            <div class="person-toolbar-meta">
              <span>已录入 {{ selectedLibrary.personCount }} / 100 人</span>
              <span class="person-toolbar-divider" />
              <span>已选择 <b>{{ selectedPersonIds.length }}</b> 人</span>
            </div>
            <div class="selection-actions">
              <el-button v-write type="danger" :icon="Delete" :disabled="!selectedPersonIds.length" @click="deleteSelectedPersons">批量删除</el-button>
              <el-button v-write type="primary" :icon="UserFilled" :disabled="selectedLibrary.personCount >= 100" @click="openPersonCreate">录入人员</el-button>
            </div>
          </div>

          <div ref="personTableWrapRef" class="person-table-wrap">
            <el-table ref="personTableRef" v-loading="personLoading" :data="persons" row-key="id" :height="personTableHeight" size="small" class="person-table" @selection-change="handleSelectionChange">
              <el-table-column type="selection" width="42" />
              <el-table-column label="人员" min-width="140">
                <template #default="{ row }"><div class="person-cell"><span class="person-avatar">{{ row.name?.slice(0, 1) || '人' }}</span><strong>{{ row.name }}</strong></div></template>
              </el-table-column>
              <el-table-column label="部门/住址 / 岗位" min-width="150"><template #default="{ row }"><div class="stack-cell"><span>{{ row.department || '未配置' }}</span><small>{{ row.position || '未配置岗位' }}</small></div></template></el-table-column>
              <el-table-column prop="mobile" label="手机号" min-width="110"><template #default="{ row }">{{ row.mobile || '未配置' }}</template></el-table-column>
              <el-table-column label="有效样本" width="88"><template #default="{ row }"><span class="sample-count">{{ row.sampleCount }} 张</span></template></el-table-column>
              <el-table-column label="更新时间" min-width="150"><template #default="{ row }">{{ formatTime(row.updatedAtMs) }}</template></el-table-column>
              <el-table-column label="操作" width="148" fixed="right">
                <template #default="{ row }">
                  <div class="person-row-actions">
                    <el-button link type="primary" :icon="View" @click="openPersonView(row)">详情</el-button>
                    <el-button v-write link type="primary" :icon="EditPen" @click="openPersonEdit(row)">修改</el-button>
                  </div>
                </template>
              </el-table-column>
              <template #empty><el-empty description="暂无已录入人员" :image-size="68" /></template>
            </el-table>
          </div>
          <div class="person-pagination"><el-pagination v-model:current-page="personPage" v-model:page-size="personPageSize" layout="total, prev, pager, next" :total="personTotal" @current-change="fetchPersons" /></div>
        </template>
        <el-empty v-else description="请选择一个人脸库" :image-size="88" />
      </section>
    </div>

    <el-dialog v-model="libraryDialogVisible" :title="editingLibraryId ? '修改人脸库' : '新建人脸库'" width="520px" destroy-on-close @closed="resetLibraryForm">
      <p class="dialog-hint">人脸库用于人脸身份比对，请填写清晰、易识别的名称。</p>
      <el-form ref="libraryFormRef" :model="libraryForm" :rules="libraryRules" label-position="top">
        <el-form-item label="人脸库名称" prop="name"><el-input v-model="libraryForm.name" maxlength="128" show-word-limit placeholder="例如：园区访客人员库" /></el-form-item>
        <el-form-item label="说明" prop="description"><el-input v-model="libraryForm.description" type="textarea" :rows="4" maxlength="512" show-word-limit resize="none" placeholder="填写人脸库的使用范围" /></el-form-item>
      </el-form>
      <template #footer><el-button @click="libraryDialogVisible = false">取消</el-button><el-button v-write type="primary" :loading="librarySaving" @click="submitLibraryForm">保存</el-button></template>
    </el-dialog>

    <el-dialog v-model="personDialogVisible" :title="editingPersonId ? '修改人员' : '录入人员'" width="1060px" class="person-dialog" modal-class="person-dialog-overlay" align-center destroy-on-close :close-on-click-modal="false" @closed="resetPersonForm">
      <div class="person-editor">
        <section class="person-info-panel">
          <div class="editor-section-title">人员信息</div>
          <el-form ref="personFormRef" :model="personForm" :rules="personRules" label-position="top">
            <el-form-item label="姓名" prop="name"><el-input v-model="personForm.name" maxlength="64" placeholder="请输入姓名" /></el-form-item>
            <el-form-item label="部门/住址" prop="department"><el-input v-model="personForm.department" maxlength="128" placeholder="请输入部门/住址" /></el-form-item>
            <el-form-item label="岗位" prop="position"><el-input v-model="personForm.position" maxlength="128" placeholder="请输入岗位" /></el-form-item>
            <el-form-item label="手机号" prop="mobile"><el-input v-model="personForm.mobile" maxlength="32" placeholder="请输入手机号" /></el-form-item>
            <el-form-item label="备注" prop="remark"><el-input v-model="personForm.remark" type="textarea" :rows="3" maxlength="500" show-word-limit placeholder="选填" /></el-form-item>
          </el-form>
        </section>
        <section class="photo-editor-panel">
          <div class="photo-editor-heading"><div><div class="editor-section-title">人脸照片</div><p>支持 JPG、JPEG、PNG，至少 1 张，最多 5 张</p></div><span :class="photoItems.length ? 'is-ready' : ''">已录入 {{ photoItems.length }} / 5 张</span></div>
          <div class="photo-actions"><input ref="fileInputRef" class="hidden-input" type="file" accept="image/jpeg,image/png" multiple @change="handlePhotoFiles"><el-button :icon="UploadFilled" :disabled="photoItems.length >= 5" @click="fileInputRef?.click()">上传照片</el-button><el-button :icon="Camera" :disabled="photoItems.length >= 5" @click="toggleCamera">{{ cameraActive ? '关闭摄像头' : '本地摄像头' }}</el-button></div>
          <div v-if="cameraActive" class="camera-box"><video ref="cameraVideoRef" autoplay muted playsinline></video><el-button type="primary" :icon="Camera" @click="capturePhoto">拍摄当前画面</el-button></div>
          <div class="photo-grid">
            <div v-for="photo in photoItems" :key="photo.key" class="photo-card"><img :src="photo.url" alt="人脸照片"><div><span>{{ photo.source === 'camera' ? '摄像头拍摄' : '本地上传' }}<i v-if="photo.enrollmentStatus" :class="`sync-${photo.enrollmentStatus}`" :title="photo.enrollmentMessage">{{ enrollmentText(photo.enrollmentStatus) }}</i></span><el-button link type="danger" @click="removePhoto(photo)">删除</el-button></div><p class="photo-quality" :class="photo.qualityStatus" :title="photo.qualityReason">{{ photo.qualityStatus === 'checking' ? '检测中…' : photo.qualityReason }}<el-button v-if="photo.qualityStatus === 'error'" link type="primary" @click="retryPhoto(photo)">重试</el-button></p></div>
            <button v-if="photoItems.length < 5" type="button" class="photo-add-card" @click="fileInputRef?.click()"><el-icon><Plus /></el-icon><span>添加照片</span></button>
          </div>
          <el-alert :title="faceQualityMessage" :type="hasQualifiedFace ? 'success' : (checkingPhotos ? 'info' : 'warning')" :closable="false" show-icon role="status" aria-live="polite" />
          <ol class="photo-requirements">
            <li>数量要求：建议上传 3–5 张本人照片，不少于 3 张</li>
            <li>角度要求：至少包含 1 张高清正脸照，可补充左右侧脸照片</li>
            <li>画质要求：高清原图、对焦准确，人脸完整无遮挡，无模糊、重影</li>
            <li>光线要求：光线均匀自然，避免逆光、暗光、强光直射；面部无明显阴影或过曝</li>
            <li>姿态要求：不戴口罩、墨镜、帽子，可佩戴普通眼镜；表情自然，睁眼、闭嘴</li>
          </ol>
        </section>
      </div>
      <template #footer><el-button @click="personDialogVisible = false">取消</el-button><el-button v-write type="primary" :loading="personSaving" :disabled="!canSavePerson" @click="submitPersonForm">保存人员</el-button></template>
    </el-dialog>

    <el-dialog v-model="personViewVisible" title="人员详情" width="760px" destroy-on-close>
      <div v-if="viewDetail.person" class="person-view"><div class="view-info"><div><span>姓名</span><strong>{{ viewDetail.person.name }}</strong></div><div><span>部门/住址</span><strong>{{ viewDetail.person.department || '未配置' }}</strong></div><div><span>岗位</span><strong>{{ viewDetail.person.position || '未配置' }}</strong></div><div><span>手机号</span><strong>{{ viewDetail.person.mobile || '未配置' }}</strong></div><div class="wide"><span>备注</span><strong>{{ viewDetail.person.remark || '无' }}</strong></div></div><div class="view-photo-title">已录入照片（{{ viewDetail.samples.length }}）</div><div class="view-photo-grid"><el-image v-for="sample in viewDetail.samples" :key="sample.id" :src="sample.thumbnailUrl" fit="cover" @click="previewOriginal(sample)" /></div></div>
      <template #footer><el-button @click="personViewVisible = false">关闭</el-button><el-button v-write type="primary" @click="editFromView">修改</el-button></template>
    </el-dialog>

    <el-dialog v-model="imagePreviewVisible" title="人脸照片" width="min(760px, 90vw)" destroy-on-close @closed="releasePreview"><div v-loading="imagePreviewLoading" class="image-preview"><img v-if="imagePreviewUrl" :src="imagePreviewUrl" alt="人脸照片原图"></div></el-dialog>
  </div>
</template>

<script setup>
import { validateFacePhoto } from '@/utils/facePhotoQuality'
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { Camera, Collection, Delete, EditPen, Link, Picture, Plus, Refresh, Search, UploadFilled, User, UserFilled, View } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { batchDeleteFacePersons, createFaceLibrary, createFacePerson, deleteFaceLibrary, fetchFaceSampleImage, getFaceLibraryList, getFaceLibraryOverview, getFacePersonDetail, getFacePersonList, syncFaceLibrary, updateFaceLibrary, updateFaceLibraryStatus, updateFacePerson } from '@/api/edgeNode'

const overview = reactive({ totalLibraries: 0, enabledLibraries: 0, totalPersons: 0, totalSamples: 0, totalBindings: 0 })
const libraries = ref([]), total = ref(0), selectedId = ref(''), keyword = ref(''), loading = ref(false)
const statusLoading = ref(false), deleteLoading = ref(false), syncLoading = ref(false)
const selectedLibrary = computed(() => libraries.value.find(item => item.id === selectedId.value) || null)
const statItems = computed(() => [
  { label: '人脸库', value: overview.totalLibraries, sub: `${overview.enabledLibraries} 个已启用`, type: 'primary', color: '#2563eb', icon: Collection },
  { label: '人员', value: overview.totalPersons, sub: '已录入人员', type: 'purple', color: '#8b5cf6', icon: User },
  { label: '有效照片', value: overview.totalSamples, sub: '合格人脸样本', type: 'success', color: '#10b981', icon: Picture },
  { label: '引用方案', value: overview.totalBindings, sub: '人脸识别绑定', type: 'warning', color: '#f59e0b', icon: Link },
])

const libraryDialogVisible = ref(false), librarySaving = ref(false), editingLibraryId = ref(''), libraryFormRef = ref(null)
const libraryForm = reactive({ name: '', description: '' })
const libraryRules = { name: [{ required: true, message: '请填写人脸库名称', trigger: 'blur' }, { max: 128, message: '名称不能超过 128 个字符', trigger: 'blur' }], description: [{ max: 512, message: '说明不能超过 512 个字符', trigger: 'blur' }] }

const persons = ref([]), personTotal = ref(0), personPage = ref(1), personPageSize = ref(10), personKeyword = ref(''), personLoading = ref(false), selectedPersonIds = ref([]), personTableRef = ref(null)
const personTableWrapRef = ref(null)
const personTableHeight = ref(320)
const personTableResizeObserver = typeof ResizeObserver === 'function'
  ? new ResizeObserver(() => syncPersonTableHeight())
  : null

function syncPersonTableHeight() {
  const height = personTableWrapRef.value?.clientHeight
  if (!Number.isFinite(height) || height <= 0) return
  if (personTableHeight.value !== height) personTableHeight.value = height
  nextTick(() => personTableRef.value?.doLayout?.())
}
const personDialogVisible = ref(false), personSaving = ref(false), editingPersonId = ref(''), personFormRef = ref(null), fileInputRef = ref(null)
const personForm = reactive({ personCode: '', name: '', department: '', position: '', mobile: '', remark: '' })
const personRules = { name: [{ required: true, message: '请输入姓名', trigger: 'blur' }], mobile: [{ pattern: /^$|^[0-9+() -]{5,32}$/, message: '手机号格式不正确', trigger: 'blur' }] }
const photoItems = ref([])
const checkingPhotos = computed(() => photoItems.value.some(photo => photo.qualityStatus === 'checking'))
const hasQualifiedFace = computed(() => photoItems.value.some(photo => photo.qualityStatus === 'valid'))
const canSavePerson = computed(() => hasQualifiedFace.value && !checkingPhotos.value && !personSaving.value)
const faceQualityMessage = computed(() => checkingPhotos.value ? '正在检测高清正脸照，请稍候' : hasQualifiedFace.value ? '已检测到高清正脸照，可以保存' : '未检测到高清正脸照，无法保存')

async function checkPhoto(key) {
  const photo = photoItems.value.find(item => item.key === key)
  if (!photo) return
  try {
    const blob = photo.file || await fetchFaceSampleImage(photo.id)
    const result = await validateFacePhoto(blob)
    if (!photoItems.value.includes(photo)) return
    photo.qualityStatus = result.valid ? 'valid' : 'invalid'
    photo.qualityReason = result.reason
  } catch {
    if (!photoItems.value.includes(photo)) return
    photo.qualityStatus = 'error'
    photo.qualityReason = '照片检测失败，请删除后重新上传或重试'
  }
}
function retryPhoto(photo) { photo.qualityStatus = 'checking'; checkPhoto(photo.key) }

const cameraActive = ref(false), cameraStream = ref(null), cameraVideoRef = ref(null)
const personViewVisible = ref(false), viewDetail = reactive({ person: null, samples: [] })
const imagePreviewVisible = ref(false), imagePreviewLoading = ref(false), imagePreviewUrl = ref('')

function parsePage(data) { const page = data?.data || data || {}; const records = Array.isArray(page.records) ? page.records : []; return { records, total: Number(page.total) || records.length } }
function normalizeLibrary(item) { return { ...item, enabled: item?.enabled !== false, personCount: Math.max(0, Number(item?.personCount) || 0), sampleCount: Math.max(0, Number(item?.sampleCount) || 0), bindingCount: Math.max(0, Number(item?.bindingCount) || 0) } }
function thumbnailUrl(sample) { return sample?.thumbnailData ? `data:${sample.contentType || 'image/jpeg'};base64,${sample.thumbnailData}` : '' }
function enrollmentText(status) { return ({ success: '已同步', failed: '同步失败', pending: '待同步' })[status] || status }

async function fetchOverview() { try { const res = await getFaceLibraryOverview(); Object.assign(overview, res?.data || {}) } catch { Object.assign(overview, { totalLibraries: 0, enabledLibraries: 0, totalPersons: 0, totalSamples: 0, totalBindings: 0 }) } }
async function fetchLibraries() { loading.value = true; const previousId = selectedId.value; try { const res = await getFaceLibraryList({ current: 1, size: 200, keyword: keyword.value.trim() }); const page = parsePage(res?.data); libraries.value = page.records.map(normalizeLibrary); total.value = page.total; selectedId.value = libraries.value.some(item => item.id === previousId) ? previousId : (libraries.value[0]?.id || '') } catch { libraries.value = []; total.value = 0; selectedId.value = '' } finally { loading.value = false } }
async function refreshLibraries() { await Promise.all([fetchOverview(), fetchLibraries()]) }
async function fetchPersons() { if (!selectedId.value) { persons.value = []; personTotal.value = 0; return }; personLoading.value = true; try { const res = await getFacePersonList({ libraryId: selectedId.value, current: personPage.value, size: personPageSize.value, keyword: personKeyword.value.trim() }); const page = parsePage(res?.data); persons.value = page.records; personTotal.value = page.total; selectedPersonIds.value = [] } catch { persons.value = []; personTotal.value = 0 } finally { personLoading.value = false } }

function resetLibraryForm() { editingLibraryId.value = ''; libraryForm.name = ''; libraryForm.description = ''; libraryFormRef.value?.clearValidate() }
function openLibraryCreate() { resetLibraryForm(); libraryDialogVisible.value = true }
function openLibraryEdit(library) { editingLibraryId.value = library.id; libraryForm.name = library.name || ''; libraryForm.description = library.description || ''; libraryDialogVisible.value = true }
async function submitLibraryForm() { const valid = await libraryFormRef.value?.validate().catch(() => false); if (!valid || librarySaving.value) return; librarySaving.value = true; try { const payload = { name: libraryForm.name.trim(), description: libraryForm.description.trim() }; if (editingLibraryId.value) { await updateFaceLibrary({ id: editingLibraryId.value, ...payload }); selectedId.value = editingLibraryId.value; ElMessage.success('人脸库已保存') } else { const res = await createFaceLibrary(payload); if (res?.data) selectedId.value = res.data; ElMessage.success('人脸库已创建') }; libraryDialogVisible.value = false; await refreshLibraries() } finally { librarySaving.value = false } }
async function toggleStatus(library) { const target = !library.enabled; try { await ElMessageBox.confirm(`确定${target ? '启用' : '停用'}人脸库“${library.name}”吗？`, '操作确认', { type: 'warning' }); statusLoading.value = true; await updateFaceLibraryStatus({ id: library.id, enabled: target }); ElMessage.success(target ? '人脸库已启用' : '人脸库已停用'); await refreshLibraries() } catch { /* 取消或拦截器提示 */ } finally { statusLoading.value = false } }
async function removeLibrary(library) { try { await ElMessageBox.confirm(`删除后无法恢复，确定删除人脸库“${library.name}”吗？`, '删除人脸库', { type: 'warning', confirmButtonText: '删除' }); deleteLoading.value = true; await deleteFaceLibrary(library.id); selectedId.value = ''; ElMessage.success('人脸库已删除'); await refreshLibraries() } catch { /* 取消或拦截器提示 */ } finally { deleteLoading.value = false } }
async function syncSelectedLibrary() { if (!selectedId.value || syncLoading.value) return; syncLoading.value = true; try { await syncFaceLibrary(selectedId.value); ElMessage.success('已提交后台同步，可稍后在人员照片中查看结果') } finally { syncLoading.value = false } }

function handleSelectionChange(rows) { selectedPersonIds.value = rows.map(row => row.id) }
async function deleteSelectedPersons() { if (!selectedPersonIds.value.length) return; try { await ElMessageBox.confirm(`确定删除所选 ${selectedPersonIds.value.length} 名人员及其全部人脸照片吗？`, '批量删除', { type: 'warning', confirmButtonText: '删除' }); await batchDeleteFacePersons({ libraryId: selectedId.value, ids: selectedPersonIds.value }); ElMessage.success('所选人员已删除'); await refreshAfterPersonChange() } catch { /* 取消或拦截器提示 */ } }

function resetPersonFields() { Object.assign(personForm, { personCode: '', name: '', department: '', position: '', mobile: '', remark: '' }) }
function openPersonCreate() { if (!selectedLibrary.value || selectedLibrary.value.personCount >= 100) return; resetPersonForm(); personDialogVisible.value = true }
async function loadPersonDetail(id) { const res = await getFacePersonDetail(id); const detail = res?.data || {}; return { person: detail.person || null, samples: (detail.samples || []).map(sample => ({ ...sample, thumbnailUrl: thumbnailUrl(sample) })) } }
async function openPersonEdit(row) { const detail = await loadPersonDetail(row.id); editingPersonId.value = row.id; Object.assign(personForm, { personCode: detail.person?.personCode || '', name: detail.person?.name || '', department: detail.person?.department || '', position: detail.person?.position || '', mobile: detail.person?.mobile || '', remark: detail.person?.remark || '' }); photoItems.value = detail.samples.map(sample => ({ ...sample, key: sample.id, id: sample.id, url: sample.thumbnailUrl, source: sample.source || 'upload', qualityStatus: 'checking' })); photoItems.value.forEach(photo => checkPhoto(photo.key)); personDialogVisible.value = true }
async function openPersonView(row) { const detail = await loadPersonDetail(row.id); viewDetail.person = detail.person; viewDetail.samples = detail.samples; personViewVisible.value = true }
async function editFromView() { const person = viewDetail.person; personViewVisible.value = false; if (person) await openPersonEdit(person) }

function handlePhotoFiles(event) { addFiles(Array.from(event.target.files || []), 'upload'); event.target.value = '' }
function addFiles(files, source) { const remaining = 5 - photoItems.value.length; if (files.length > remaining) ElMessage.warning(`最多还能添加 ${remaining} 张照片`); files.slice(0, remaining).forEach(file => { if (!['image/jpeg', 'image/png'].includes(file.type)) { ElMessage.warning(`${file.name} 不是支持的图片格式`); return }; if (file.size > 10 * 1024 * 1024) { ElMessage.warning(`${file.name} 超过 10MB`); return }; const key = `${Date.now()}-${Math.random()}`; photoItems.value.push({ key, file, url: URL.createObjectURL(file), source, qualityStatus: 'checking' }); checkPhoto(key) }) }
function removePhoto(photo) { if (photo.file && photo.url) URL.revokeObjectURL(photo.url); photoItems.value = photoItems.value.filter(item => item.key !== photo.key) }
async function toggleCamera() { if (cameraActive.value) { stopCamera(); return }; if (!navigator.mediaDevices?.getUserMedia) { ElMessage.error('当前浏览器不支持本地摄像头'); return }; try { cameraStream.value = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false }); cameraActive.value = true; await nextTick(); cameraVideoRef.value.srcObject = cameraStream.value; await cameraVideoRef.value.play() } catch { ElMessage.error('无法调用摄像头，请检查浏览器权限') } }
function stopCamera() { cameraStream.value?.getTracks().forEach(track => track.stop()); cameraStream.value = null; cameraActive.value = false; if (cameraVideoRef.value) cameraVideoRef.value.srcObject = null }
function capturePhoto() { const video = cameraVideoRef.value; if (!video?.videoWidth || photoItems.value.length >= 5) return; const canvas = document.createElement('canvas'); canvas.width = video.videoWidth; canvas.height = video.videoHeight; canvas.getContext('2d').drawImage(video, 0, 0); canvas.toBlob(blob => { if (!blob) return; const file = new File([blob], `camera-${Date.now()}.jpg`, { type: 'image/jpeg' }); addFiles([file], 'camera'); ElMessage.success('已拍摄一张人脸照片') }, 'image/jpeg', 0.92) }

function buildPersonFormData() { const data = new FormData(); data.append('libraryId', selectedId.value); data.append('name', personForm.name.trim()); data.append('department', personForm.department.trim()); data.append('position', personForm.position.trim()); data.append('mobile', personForm.mobile.trim()); data.append('remark', personForm.remark.trim()); if (editingPersonId.value) data.append('id', editingPersonId.value); photoItems.value.filter(item => item.id).forEach(item => data.append('retainedSampleIds', item.id)); photoItems.value.filter(item => item.file).forEach(item => { data.append('photos', item.file); data.append('photoSources', item.source) }); return data }
async function submitPersonForm() { const valid = await personFormRef.value?.validate().catch(() => false); if (!valid || personSaving.value) return; if (!canSavePerson.value) { ElMessage.warning(faceQualityMessage.value); return }; if (!photoItems.value.length) { ElMessage.warning('请至少录入 1 张人脸照片'); return }; personSaving.value = true; try { const data = buildPersonFormData(); if (editingPersonId.value) { await updateFacePerson(data); ElMessage.success('人员信息已保存') } else { await createFacePerson(data); ElMessage.success('人员已录入') }; personDialogVisible.value = false; await refreshAfterPersonChange() } finally { personSaving.value = false } }
async function refreshAfterPersonChange() { await refreshLibraries(); await fetchPersons() }
function resetPersonForm() { stopCamera(); photoItems.value.forEach(photo => { if (photo.file && photo.url) URL.revokeObjectURL(photo.url) }); photoItems.value = []; editingPersonId.value = ''; resetPersonFields(); personFormRef.value?.clearValidate(); if (fileInputRef.value) fileInputRef.value.value = '' }

async function previewOriginal(sample) { imagePreviewVisible.value = true; imagePreviewLoading.value = true; releasePreview(); try { const blob = await fetchFaceSampleImage(sample.id); imagePreviewUrl.value = URL.createObjectURL(blob) } finally { imagePreviewLoading.value = false } }
function releasePreview() { if (imagePreviewUrl.value) URL.revokeObjectURL(imagePreviewUrl.value); imagePreviewUrl.value = '' }
function formatTime(value) { const timestamp = Number(value); if (!Number.isFinite(timestamp) || timestamp <= 0) return '-'; return new Date(timestamp).toLocaleString('zh-CN', { hour12: false }).replaceAll('/', '-') }

watch(selectedId, () => { personPage.value = 1; personKeyword.value = ''; fetchPersons() })
watch(personTableWrapRef, (el, prev) => {
  if (prev) personTableResizeObserver?.unobserve(prev)
  if (el) {
    personTableResizeObserver?.observe(el)
    nextTick(syncPersonTableHeight)
  }
})
watch([persons, () => selectedLibrary.value?.bindingCount], () => nextTick(syncPersonTableHeight))
onMounted(refreshLibraries)
onBeforeUnmount(() => {
  personTableResizeObserver?.disconnect()
  stopCamera(); releasePreview(); photoItems.value.forEach(photo => { if (photo.file && photo.url) URL.revokeObjectURL(photo.url) })
})
</script>

<style scoped lang="scss">
.photo-requirements{margin:12px 0 0;padding-left:20px;color:#dc5c5c;font-size:12px;line-height:1.9}.photo-card{height:auto!important;min-height:186px}.photo-quality{margin:0;padding:4px 8px;font-size:11px;color:#d97706;line-height:1.5}.photo-quality.valid{color:#059669}
.face-hover-stat-card {
  position: relative;
  transition: border-color 0.2s, box-shadow 0.2s, transform 0.2s;
  cursor: default;
}

.face-hover-stat-card:hover {
  border-color: var(--gauge-color);
  box-shadow: 0 2px 10px color-mix(in srgb, var(--gauge-color) 18%, transparent);
  transform: translateY(-2px);
}

.face-library-page{display:flex;flex-direction:column;flex:1;min-height:0;overflow:hidden}.face-stat-grid,.face-toolbar{flex-shrink:0}.face-toolbar{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:16px}.face-toolbar .el-input{width:min(620px,70%)}.face-workspace{flex:1;min-height:0;display:grid;grid-template-columns:290px minmax(0,1fr);grid-template-rows:minmax(0,1fr);gap:16px}.library-list-panel,.library-detail-panel{display:flex;flex-direction:column;min-width:0;min-height:0;overflow:hidden}.face-workspace .ms-panel+.ms-panel{margin-top:0}.list-heading,.person-toolbar,.photo-editor-heading{display:flex;align-items:center;justify-content:space-between}.list-heading,.library-detail-header,.person-toolbar{flex-shrink:0}.list-heading{padding-bottom:12px;border-bottom:1px solid #e2e8f0}.list-heading .ms-section-title{margin:0}.list-heading>span{color:#94a3b8;font-size:12px}.library-list{flex:1;display:flex;flex-direction:column;gap:10px;margin-top:14px;min-height:0;overflow:auto}.library-card{width:100%;padding:14px;border:1px solid #dbe4ef;border-radius:8px;background:#fff;text-align:left;color:#1e293b;cursor:pointer;font-family:inherit;transition:border-color 0.2s,background 0.2s,box-shadow 0.2s}.library-card:hover{border-color:#2563eb}.library-card.is-active{border-color:#2563eb;background:#eff6ff;box-shadow:inset 4px 0 0 #2563eb}.library-card-name{font-size:14px;font-weight:700}.library-card p{margin:6px 0 10px;color:#94a3b8;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.library-card-meta{display:flex;gap:6px;color:#64748b;font-size:11px}.library-card-meta span+span:before{content:'·';margin-right:6px;color:#cbd5e1}.is-enabled{color:#059669}.is-disabled{color:#64748b}.library-card-meta i{display:inline-block;width:6px;height:6px;margin-right:5px;border-radius:50%;background:currentColor}.library-detail-panel{padding:0!important}.library-detail-panel>.el-empty{margin:auto}.library-detail-header{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;padding:12px 20px;border-bottom:1px solid #e2e8f0}.library-title-line{display:flex;align-items:center;gap:9px}.library-title-line h2{margin:0;color:#0f172a;font-size:19px}.status-tag{padding:3px 8px;border-radius:999px;background:#f1f5f9;font-size:11px;font-weight:600}.status-tag.is-enabled{background:#ecfdf5}.library-detail-header p{margin:4px 0 0;color:#94a3b8;font-size:12px;line-height:1.5}.detail-actions{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:7px}.detail-actions .el-button+.el-button{margin-left:0}.person-toolbar{gap:12px;padding:10px 20px;flex-wrap:wrap;justify-content:flex-start}.person-toolbar .el-input{flex:1;min-width:220px;max-width:420px}.person-toolbar-meta{display:flex;align-items:center;gap:10px;color:#64748b;font-size:12px;white-space:nowrap;margin-left:auto}.person-toolbar-meta b{color:#0284c7}.person-toolbar-divider{width:1px;height:12px;background:#dbe4ef}.person-table-wrap{flex:1;min-height:0;padding:0 20px;overflow:hidden}.person-table{width:100%}.person-table-wrap :deep(.el-table__body-wrapper){overflow-y:auto}.person-table-wrap :deep(.el-table .cell){padding:6px 8px}.person-cell{display:flex;align-items:center;gap:8px}.person-avatar{display:grid;place-items:center;width:28px;height:28px;flex-shrink:0;border-radius:50%;background:#e0f2fe;color:#0284c7;font-size:12px;font-weight:700}.stack-cell{display:flex;flex-direction:column;gap:1px;line-height:1.35}.person-cell strong,.stack-cell span{color:#1e293b;font-size:13px;font-weight:600}.stack-cell small{color:#94a3b8;font-size:12px}.sample-count{color:#059669;font-weight:600}.person-pagination{flex-shrink:0;display:flex;justify-content:flex-end;padding:8px 20px 12px}.dialog-hint,.person-info-panel>p,.photo-editor-heading p{margin:-5px 0 15px;color:#94a3b8;font-size:12px}.person-editor{display:grid;grid-template-columns:290px minmax(0,1fr);gap:20px;min-height:520px}.person-info-panel{padding:18px;border:1px solid #e2e8f0;border-radius:8px;background:#f8fafc}.editor-section-title{color:#0f172a;font-size:15px;font-weight:700}.person-info-panel>p{margin:5px 0 15px}.photo-editor-panel{min-width:0}.photo-editor-heading{align-items:flex-start;margin-bottom:12px}.photo-editor-heading p{margin:5px 0 0}.photo-editor-heading>span{padding:5px 10px;border-radius:999px;background:#f1f5f9;color:#64748b;font-size:12px}.photo-editor-heading>span.is-ready{background:#ecfdf5;color:#059669}.photo-actions{display:flex;gap:8px;margin-bottom:12px}.hidden-input{display:none}.camera-box{padding:12px;margin-bottom:14px;border-radius:8px;background:#0f172a;text-align:center}.camera-box video{display:block;width:100%;height:280px;object-fit:contain;margin-bottom:10px}.photo-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-bottom:14px}.photo-card,.photo-add-card{height:158px;border:1px solid #dbe4ef;border-radius:8px;overflow:hidden;background:#fff}.photo-card img{display:block;width:100%;height:120px;object-fit:cover}.photo-card>div{display:flex;align-items:center;justify-content:space-between;padding:3px 8px;color:#64748b;font-size:11px}.photo-add-card{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;border-style:dashed;color:#94a3b8;cursor:pointer}.photo-add-card:hover{border-color:#38bdf8;color:#0284c7}.person-view .view-info{display:grid;grid-template-columns:1fr 1fr;gap:10px}.view-info>div{display:flex;flex-direction:column;gap:4px;padding:12px;border-radius:7px;background:#f8fafc}.view-info .wide{grid-column:1/-1}.view-info span{color:#94a3b8;font-size:11px}.view-info strong{color:#334155;font-size:13px}.view-photo-title{margin:18px 0 10px;font-weight:700}.view-photo-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}.view-photo-grid .el-image{width:100%;height:120px;border-radius:7px;cursor:zoom-in}.image-preview{min-height:240px;text-align:center}.image-preview img{max-width:100%;max-height:70vh;object-fit:contain}
.selection-actions,.person-row-actions{display:flex;align-items:center;gap:8px;white-space:nowrap}.selection-actions .el-button+.el-button,.person-row-actions .el-button+.el-button{margin-left:0}.person-row-actions{justify-content:flex-start}.person-row-actions .el-button{display:inline-flex;align-items:center;line-height:1}
@media(max-width:1180px){.face-workspace{grid-template-columns:240px minmax(0,1fr)}.library-detail-header{flex-direction:column}.detail-actions{justify-content:flex-start}.person-editor{grid-template-columns:250px minmax(0,1fr)}}
@media(max-width:760px){.face-stat-grid,.face-workspace,.person-editor{grid-template-columns:1fr}.face-workspace{grid-template-rows:minmax(180px,32%) minmax(0,1fr)}.face-toolbar,.library-detail-header{align-items:stretch;flex-direction:column}.face-toolbar .el-input{width:100%}.person-toolbar{align-items:stretch;flex-direction:column}.person-toolbar-meta{margin-left:0}.photo-grid{grid-template-columns:repeat(2,1fr)}}
</style>
