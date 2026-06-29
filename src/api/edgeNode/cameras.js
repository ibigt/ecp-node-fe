import request from '@/utils/request'

export function getCameraList(data) {
  return request({ url: '/api/cameras/list', method: 'post', data })
}

export function getCameraDetail(id) {
  return request({ url: `/api/cameras/${id}`, method: 'get' })
}

export function createCamera(data) {
  return request({ url: '/api/cameras', method: 'post', data })
}

export function updateCamera(data) {
  return request({ url: '/api/cameras/update', method: 'put', data })
}

export function deleteCamera(id) {
  return request({ url: `/api/cameras/${id}`, method: 'delete' })
}

export function testCameraConnection(data) {
  return request({ url: '/api/cameras/test-connection', method: 'post', data })
}

export function getCameraStreamUrl(id) {
  return `/api/cameras/${id}/stream`
}

/** 查询可用于视频终端关联的算法列表 */
export function getCameraAlgorithmList() {
  return request({ url: '/api/cameras/list/algorithm', method: 'get' })
}

/** 更新视频终端关联算法 */
export function updateCameraAlgorithm(data) {
  return request({ url: '/api/cameras/update/algorithm', method: 'put', data })
}

/** 算法识别摄像头 */
export function identifyCameraAlgorithm(data) {
  return request({
    url: '/api/cameras/identify/algorithm',
    method: 'post',
    data: {
      cameraId: data.cameraId ?? '',
      modelId: data.modelId ?? '',
      question: data.question ?? '',
      imageBase64: data.imageBase64 ?? '',
    },
  })
}
