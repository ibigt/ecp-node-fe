import request from '@/utils/request'

/**
 * 用户管理相关接口
 */

/**
 * 修改密码 PUT /user/changePassword
 * @param {Object} data
 * @param {string} data.userId
 * @param {string} [data.oldPassword]
 * @param {string} [data.newPassword]
 * @param {string} data.oldPasswordCipher
 * @param {string} data.newPasswordCipher
 * @param {string} [data.keyId]
 */
export function changePassword(data) {
  return request({
    url: '/user/changePassword',
    method: 'put',
    data,
  })
}

// 分页查询用户列表
export function getUserPage(data) {
  return request({
    url: '/user/page',
    method: 'post',
    data
  })
}

// 获取用户详情
export function getUserDetail(id) {
  return request({
    url: `/user/${id}`,
    method: 'get'
  })
}

// 新增用户
export function createUser(data) {
  return request({
    url: '/user/add',
    method: 'post',
    data
  })
}

// 更新用户
export function updateUser(data) {
  return request({
    url: '/user/update',
    method: 'put',
    data
  })
}

// 删除用户
export function deleteUser(id) {
  return request({
    url: `/user/${id}`,
    method: 'delete'
  })
}

// 重置密码（管理员重置用户密码，无需原密码）
export function resetPassword(data) {
  return request({
    url: '/user/resetPassword',
    method: 'put',
    data
  })
}

// 启用/禁用用户
export function changeUserStatus(data) {
  return request({
    url: '/user/toggleStatus',
    method: 'put',
    data
  })
}
