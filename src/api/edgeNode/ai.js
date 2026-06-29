import request from '@/utils/request'

export function getModelList(data) {
  return request({ url: '/api/ai/models/list', method: 'post', data })
}

/**
 * 本地上传模型 / 纳管已有大模型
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
    url: '/api/ai/models/upload',
    method: 'post',
    data: formData,
  })
}

export function deleteModel(modelId) {
  return request({ url: `/api/ai/models/${modelId}`, method: 'delete' })
}

/** 获取可用于 VQA 的多模态大模型列表 */
export function getAssistantModels() {
  return request({ url: '/api/ai/assistant/models', method: 'get' })
}

/** 获取可用于智能助手的摄像头列表 */
export function getAssistantCameras() {
  return request({ url: '/api/ai/assistant/cameras', method: 'get' })
}

/** 停止指定摄像头的视频流监控（智能布防） */
export function stopGuardMonitoring(cameraId) {
  return request({ url: `/api/ai/stop/${cameraId}`, method: 'post' })
}

/** 获取当前正在监控的摄像头 ID 列表 */
export function getActiveGuardCameras() {
  return request({ url: '/api/ai/active', method: 'get' })
}
