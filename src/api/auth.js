import axios from 'axios'

/**
 * 登录接口 POST /login
 * @param {Object} data
 * @param {string} data.username - 用户名
 * @param {string} [data.password] - 明文密码（加密传输时传空字符串）
 * @param {string} [data.passwordCipher] - RSA 加密后的密码
 * @param {string} [data.keyId] - 密码加密公钥 ID
 * @returns {Promise<{code: number, message: string, data: Object}>}
 */
export function login(data) {
  return axios({
    url: '/login',
    method: 'post',
    baseURL: '/',
    timeout: 15000,
    headers: { 'Content-Type': 'application/json' },
    data,
  }).then((res) => res.data)
}
