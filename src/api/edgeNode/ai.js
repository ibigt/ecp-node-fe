import request from '@/utils/request'

export function getModelList(data) {
  return request({ url: '/api/models/list', method: 'post', data })
}

export function getModelDetail(id) {
  return request({ url: '/api/models/detail', method: 'post', data: { id } })
}

/**
 * 本地上传 yolo 模型并部署到 NPU 检测服务
 * @param {{ file?: File, modelName: string, modelArch: string, port?: number, labels?: string, npuCore?: number }} payload
 */
export function uploadModel(payload) {
  const formData = new FormData()
  if (payload.file) {
    formData.append('file', payload.file)
  }
  formData.append('modelName', payload.modelName)
  formData.append('modelArch', payload.modelArch)
  if (payload.port != null && payload.port !== '') {
    formData.append('port', String(payload.port))
  }
  if (payload.labels) {
    formData.append('labels', payload.labels)
  }
  if (payload.npuCore != null && payload.npuCore !== '') {
    formData.append('npuCore', String(payload.npuCore))
  }
  return request({
    url: '/api/models/upload',
    method: 'post',
    data: formData,
    timeout: 120000,
  })
}

export function deleteModel(id) {
  return request({ url: '/api/models/delete', method: 'post', data: { id } })
}

/** 调用内置算法进行图片推理（multipart: algorithmId + image） */
export function invokeModel({ algorithmId, image }) {
  const formData = new FormData()
  formData.append('algorithmId', algorithmId)
  formData.append('image', image)
  return request({
    url: '/api/models/invoke',
    method: 'post',
    data: formData,
    timeout: 120000,
  })
}

/** 获取可用于 VQA 的多模态大模型列表 */
export function getAssistantModels() {
  return request({ url: '/api/ai/assistant/models', method: 'post' })
}

/** 获取可用于智能助手的摄像头列表 */
export function getAssistantCameras() {
  return request({ url: '/api/ai/assistant/cameras', method: 'post' })
}

/** 停止指定摄像头的视频流监控（智能布防） */
export function stopGuardMonitoring(cameraId) {
  return request({ url: '/api/ai/stop', method: 'post', data: { id: cameraId } })
}

/** 获取当前正在监控的摄像头 ID 列表 */
export function getActiveGuardCameras() {
  return request({ url: '/api/ai/active', method: 'post' })
}

/** 算法目录列表（解析 / 绑定勾选） */
export function getAlgorithmCatalog() {
  return request({ url: '/api/ai/algorithms/list', method: 'post' })
}

export function getBindingOverview() {
  return request({ url: '/api/ai/bindings/overview', method: 'post' })
}

export function getBindingList(data) {
  return request({ url: '/api/ai/bindings/list', method: 'post', data })
}

export function createBinding(data) {
  return request({ url: '/api/ai/bindings', method: 'post', data })
}

export function updateBinding(data) {
  return request({ url: '/api/ai/bindings/update', method: 'post', data })
}

export function updateBindingStatus(data) {
  return request({ url: '/api/ai/bindings/status', method: 'post', data })
}

export function deleteBinding(id) {
  return request({ url: '/api/ai/bindings/delete', method: 'post', data: { id } })
}

/** 摄像头下拉框选项（全部视频终端 id + name） */
export function getBindingCameraOptions() {
  return request({ url: '/api/ai/bindings/camera/options', method: 'post' })
}

/** 算法下拉框选项（全部算法 id + name） */
export function getBindingAlgorithmOptions() {
  return request({ url: '/api/ai/bindings/algorithm/options', method: 'post' })
}

export function uploadManualMedia(file) {
  const formData = new FormData()
  formData.append('file', file)
  return request({
    url: '/api/ai/manual/media/upload',
    method: 'post',
    data: formData,
    timeout: 180000,
  })
}

export function getManualMediaPreviewUrl(mediaId) {
  return mediaId ? `/api/ai/manual/media/${mediaId}/preview` : ''
}

export function fetchManualMediaPreview(mediaId) {
  return request({
    url: `/api/ai/manual/media/${mediaId}/preview`,
    method: 'post',
    responseType: 'blob',
    timeout: 120000,
  })
}

export function startManualAnalysis(data) {
  return request({
    url: '/api/ai/manual/analysis',
    method: 'post',
    timeout: 120000,
    data,
  })
}

export function getManualAnalysisDetail(id) {
  return request({
    url: '/api/ai/manual/analysis/detail',
    method: 'post',
    data: { id },
  })
}

export function getManualRecordList(data) {
  return request({ url: '/api/ai/manual/records/list', method: 'post', data })
}

export function getManualRecordDetail(id) {
  return request({ url: '/api/ai/manual/records/detail', method: 'post', data: { id } })
}

export function confirmManualRecord(data) {
  return request({ url: '/api/ai/manual/records/confirm', method: 'post', data })
}

/** 人脸库统计 */
export function getFaceLibraryOverview() {
  return request({ url: '/api/ai/face-libraries/overview', method: 'post' })
}

/** 人脸库分页列表 */
export function getFaceLibraryList(data) {
  return request({ url: '/api/ai/face-libraries/list', method: 'post', data })
}

/** 新建人脸库 */
export function createFaceLibrary(data) {
  return request({ url: '/api/ai/face-libraries/create', method: 'post', data })
}

/** 修改人脸库 */
export function updateFaceLibrary(data) {
  return request({ url: '/api/ai/face-libraries/update', method: 'post', data })
}

/** 启用或停用人脸库 */
export function updateFaceLibraryStatus(data) {
  return request({ url: '/api/ai/face-libraries/status', method: 'post', data })
}

/** 删除人脸库 */
export function deleteFaceLibrary(id) {
  return request({ url: '/api/ai/face-libraries/delete', method: 'post', data: { id } })
}

/** 将人脸库样本重新同步到识别算法 */
export function syncFaceLibrary(id) {
  return request({ url: '/api/ai/face-libraries/sync', method: 'post', data: { id } })
}

/** 人脸库人员分页列表 */
export function getFacePersonList(data) {
  return request({ url: '/api/ai/face-persons/list', method: 'post', data })
}

/** 人员详情及缩略图 */
export function getFacePersonDetail(id) {
  return request({ url: '/api/ai/face-persons/detail', method: 'post', data: { id } })
}

/** 录入人员（multipart，含上传/摄像头照片） */
export function createFacePerson(data) {
  return request({
    url: '/api/ai/face-persons/create',
    method: 'post',
    data,
    timeout: 120000,
  })
}

/** 修改人员（multipart，含保留照片和新增照片） */
export function updateFacePerson(data) {
  return request({
    url: '/api/ai/face-persons/update',
    method: 'post',
    data,
    timeout: 120000,
  })
}

/** 批量删除人员 */
export function batchDeleteFacePersons(data) {
  return request({ url: '/api/ai/face-persons/batch-delete', method: 'post', data })
}

/** 获取人脸照片原图 */
export function fetchFaceSampleImage(id) {
  return request({
    url: '/api/ai/face-persons/sample/image',
    method: 'post',
    data: { id },
    responseType: 'blob',
  })
}
