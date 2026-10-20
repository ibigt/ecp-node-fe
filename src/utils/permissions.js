import { ref, watchEffect } from 'vue'
import { getToken, getCachedUserInfo, saveUserInfo, clearUserData } from '@/utils/userManager'

export const accountRole = ref('Guest')
export const canWrite = () => accountRole.value === 'Admin'
const readPosts = new Set([
  '/api/system/me', '/api/system/logout', '/api/system/users/list', '/api/system/logs/list', '/api/system/logs/export',
  '/api/dashboard/overview', '/api/dashboard/alerts/recent', '/api/dashboard/metrics/realtime',
  '/api/cameras/list', '/api/cameras/detail', '/api/cameras/list/algorithm', '/api/cameras/channel-tree',
  '/api/models/list', '/api/models/detail', '/api/network/interfaces/realtime',
  '/api/alarms/list', '/api/alarms/detail', '/api/data/management/videos/search-camera',
  '/api/ai/algorithms/list', '/api/ai/assistant/cameras', '/api/ai/assistant/models', '/api/ai/active',
  '/api/ai/bindings/overview', '/api/ai/bindings/list', '/api/ai/bindings/algorithm/options', '/api/ai/bindings/camera/options',
  '/api/ai/face-libraries/overview', '/api/ai/face-libraries/list', '/api/ai/face-persons/list', '/api/ai/face-persons/detail', '/api/ai/face-persons/sample/image',
  '/api/ai/manual/analysis/detail', '/api/ai/manual/records/list', '/api/ai/manual/records/detail',
])
export function isReadRequest(url, method = 'get') {
  const path = new URL(url, window.location.origin).pathname
  return ['get', 'head', 'options'].includes(method.toLowerCase()) || readPosts.has(path) || /^\/api\/ai\/manual\/media\/[^/]+\/preview$/.test(path)
}
let pending
export async function refreshPermissions() {
  if (!getToken()) { accountRole.value = 'Guest'; return }
  if (pending) return pending
  pending = (async () => {
    try {
      const { default: request } = await import('@/utils/request')
      const response = await request.post('/api/system/me')
      accountRole.value = response.data?.role === 'Admin' ? 'Admin' : 'Guest'
      saveUserInfo({ ...getCachedUserInfo(), ...response.data })
    } catch (error) {
      accountRole.value = 'Guest'
      if (error.response?.status === 401) clearUserData()
    } finally { pending = undefined }
  })()
  return pending
}
export const writeAccessDirective = {
  mounted(el) {
    el.__stopWriteAccess = watchEffect(() => {
      if (canWrite()) el.removeAttribute('data-write-denied')
      else el.setAttribute('data-write-denied', '')
    })
  },
  unmounted(el) { el.__stopWriteAccess?.() },
}
