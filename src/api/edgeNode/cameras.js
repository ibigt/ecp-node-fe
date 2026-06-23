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
