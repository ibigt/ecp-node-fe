import request from '@/utils/request'

/**
 * 边缘节点登录 POST /api/system/login
 * @param {Object} data
 * @param {string} data.username - 用户名
 * @param {string} data.password - 登录密码
 * @returns {Promise<{code: number, msg?: string, message?: string, data: Object}>}
 */
export function login(data) {
  return request({
    url: '/api/system/login',
    method: 'post',
    data: {
      username: data.username,
      password: data.password,
    },
  })
}

/**
 * 边缘节点登出 POST /api/system/logout
 */
export function logout() {
  return request({
    url: '/api/system/logout',
    method: 'post',
  })
}
