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
  return request({
    url: '/api/system/users/update',
    method: 'post',
    data: { ...(data || {}), id },
  })
}

export function deleteUser(id) {
  return request({ url: '/api/system/users/delete', method: 'post', data: { id } })
}

export function toggleUserStatus(id, enabled) {
  return request({
    url: '/api/system/users/update',
    method: 'post',
    data: { id, status: enabled ? 'enabled' : 'disabled' },
  })
}
