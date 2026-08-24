import request from '@/utils/request'

export function getCameraList(data) {
  return request({ url: '/api/cameras/list', method: 'post', data })
}

export function getCameraDetail(id) {
  return request({ url: '/api/cameras/detail', method: 'post', data: { id } })
}

export function createCamera(data) {
  return request({ url: '/api/cameras/save', method: 'post', data })
}

export function updateCamera(data) {
  return request({ url: '/api/cameras/update', method: 'post', data })
}

export function deleteCamera(id) {
  return request({ url: '/api/cameras/delete', method: 'post', data: { id } })
}

export function testCameraConnection(data) {
  return request({ url: '/api/cameras/test-connection', method: 'post', data })
}

export function getCameraStreamUrl(id) {
  return `/api/cameras/${id}/stream`
}

/** 查询可用于视频终端关联的算法列表 */
export function getCameraAlgorithmList() {
  return request({ url: '/api/cameras/list/algorithm', method: 'post' })
}

/** 更新视频终端关联算法 */
export function updateCameraAlgorithm(data) {
  return request({ url: '/api/cameras/update/algorithm', method: 'post', data })
}

/** 视频流设备通道树（分屏展示） */
export function getCameraChannelTree() {
  return request({ url: '/api/cameras/channel-tree', method: 'post' })
}

/** 算法识别摄像头 */
export function identifyCameraAlgorithm(data) {
  return request({
    url: '/api/cameras/identify/algorithm',
    method: 'post',
    timeout: 120000,
    data: {
      cameraId: data.cameraId ?? '',
      modelId: data.modelId ?? '',
      question: data.question ?? '',
      imageBase64: data.imageBase64 ?? '',
    },
  })
}
