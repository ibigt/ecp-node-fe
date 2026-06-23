import request from '@/utils/request'

export function getModelList(data) {
  return request({ url: '/api/ai/models/list', method: 'post', data })
}

export function uploadModel(formData) {
  return request({
    url: '/api/ai/models/upload',
    method: 'post',
    data: formData,
    headers: { 'Content-Type': 'multipart/form-data' },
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
