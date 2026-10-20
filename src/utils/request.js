import { canWrite, isReadRequest, accountRole } from '@/utils/permissions'
import axios from 'axios'
import { ElMessage, ElMessageBox } from 'element-plus'

// 创建 axios 实例
const service = axios.create({
  baseURL: '/', // 系统管理接口（/user、/role 等）；登录/登出走 /api/system/*
  timeout: 60000 // 请求超时时间
})

// 标志位：标记是否正在显示401弹窗
let is401ModalShow = false

// 请求拦截器
service.interceptors.request.use(
  config => {
    if (config.url !== '/api/system/login' && !canWrite() && !isReadRequest(config.url, config.method)) {
      ElMessage.warning('访客仅可查看，无操作权限')
      return Promise.reject(new Error('访客仅可查看，无操作权限'))
    }
    let token = localStorage.getItem('modelCenter_token') || ''

    token = token.trim()
    if (token) {
      config.headers.authorization = token.toLowerCase().startsWith('bearer ')
        ? token
        : `Bearer ${token}`
    }

    return config
  },
  error => {
    return Promise.reject(error)
  }
)

// 响应拦截器
service.interceptors.response.use(
  response => {
    if (response.config?.responseType === 'blob') {
      return response.data
    }

    const res = response.data

    // 业务逻辑错误（code 不等于 200 且不等于 0 时视为错误）
    if (res.code !== undefined && res.code !== 200 && res.code !== 0) {
      const errMsg = res.message || res.msg || '操作失败'
      ElMessage.error(errMsg)
      return Promise.reject(new Error(errMsg))
    }

    return res
  },
  error => {
    const status = error.response?.status
    if (status === 403) accountRole.value = 'Guest'

    if (status === 401) {
      // 防止重复弹窗
      if (is401ModalShow) {
        return Promise.reject(new Error('登录已过期，等待重新登录'))
      }

      is401ModalShow = true

      if (!window.location.href.includes('login')) {
        ElMessageBox.confirm(
          '登录状态已过期，您可以继续留在当前页面，或者重新登录',
          '系统提示',
          {
            confirmButtonText: '重新登录',
            cancelButtonText: '取消',
            type: 'warning',
          }
        )
          .then(() => {
            try {
              localStorage.clear()
            } catch (e) {
              console.error('清理登录状态失败:', e)
            }
            window.location.href = '/login'
          })
          .catch(() => {
            console.log('用户取消重新登录')
          })
          .finally(() => {
            is401ModalShow = false
          })
      }

      return Promise.reject(new Error('登录状态已过期，请重新登录'))
    }

    // 其他错误
    const message = error.response?.data?.message || error.response?.data?.msg || error.message || '请求出错'
    ElMessage.error(message)
    return Promise.reject(error)
  }
)

export default service
