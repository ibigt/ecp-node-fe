import request from '@/utils/request'

export function getUserList(data) {
  return request({ url: '/api/system/users/list', method: 'post', data })
}

export function getUserDetail(id) {
  return request({ url: `/api/system/users/${id}`, method: 'get' })
}

export function createUser(data) {
  return request({ url: '/api/system/users', method: 'post', data })
}

export function updateUser(id, data) {
  return request({ url: `/api/system/users/${id}`, method: 'put', data })
}

export function deleteUser(id) {
  return request({ url: `/api/system/users/${id}`, method: 'delete' })
}

export function toggleUserStatus(id) {
  return request({ url: `/api/system/users/${id}/toggle-status`, method: 'post' })
}
