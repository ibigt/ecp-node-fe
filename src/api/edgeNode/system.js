import request from '@/utils/request'

export function getSystemInfo() {
  return request({ url: '/api/system/info', method: 'get' })
}

export function getSystemConfig() {
  return request({ url: '/api/system/config', method: 'get' })
}

export function updateSystemConfig(data) {
  return request({ url: '/api/system/config', method: 'put', data })
}

export function getTimeConfig() {
  return request({ url: '/api/system/time', method: 'get' })
}

export function updateTimeConfig(data) {
  return request({ url: '/api/system/time', method: 'put', data })
}

export function activateLicense(data) {
  return request({ url: '/api/system/activate', method: 'post', data })
}

export function backupDatabase() {
  return request({ url: '/api/system/backup/database', method: 'post' })
}

export function restoreDatabase() {
  return request({ url: '/api/system/restore/database', method: 'post' })
}

export function factoryReset() {
  return request({ url: '/api/system/factory-reset', method: 'post' })
}
