/**
 * 用户认证与本地存储
 */

const STORAGE_KEYS = {
  TOKEN: 'modelCenter_token',
  USER_INFO: 'userInfo',
  IS_LOGGED_IN: 'isLoggedIn',
}

export async function getPublicPortalInfo() {
  return formatPortalSettings({
    systemName: '边缘智算平台',
    systemDesc: '边缘智算统一运营与管理',
  })
}

export function formatPortalSettings(rawData) {
  if (!rawData) return null

  return {
    systemName: rawData.systemName || rawData.title || rawData.name || '边缘智算平台',
    systemLogo: rawData.systemLogo || '',
    favicon: rawData.favicon || rawData.icon || '',
    systemLogoFileName: rawData.systemLogo || '',
    version: rawData.version || '',
    systemDesc: rawData.systemDesc || rawData.description || rawData.slogan || '',
    ...rawData,
  }
}

const ROLE_NAME_TO_CODE = {
  机构管理员: 'ORG_ADMIN',
  普通用户: 'USER',
  系统管理员: 'SYS_ADMIN',
}

function resolveRoleCodeFromUser(rawData) {
  const direct = String(rawData?.roleCode ?? '').trim().toUpperCase()
  if (direct) return direct
  const roleName = String(rawData?.roleName ?? rawData?.role ?? '').trim()
  return ROLE_NAME_TO_CODE[roleName] || ''
}

export function formatUserInfo(rawData) {
  if (!rawData) return null

  const roleName = rawData.roleName || rawData.role || ''

  return {
    id: rawData.id || rawData.userId || '',
    username: rawData.username || '',
    name: rawData.name || rawData.nickname || rawData.displayName || rawData.username || '未知用户',
    email: rawData.email || '',
    orgId: rawData.orgId || '',
    orgName: rawData.orgName || rawData.organization || rawData.org || '',
    roleId: rawData.roleId || '',
    roleName,
    roleCode: resolveRoleCodeFromUser(rawData),
    avatar: rawData.avatar || '',
    phone: rawData.phone || '',
    ...rawData,
    roleName,
    roleCode: resolveRoleCodeFromUser(rawData),
  }
}

export function saveUserInfo(userInfo) {
  if (userInfo) {
    localStorage.setItem(STORAGE_KEYS.USER_INFO, JSON.stringify(userInfo))
  } else {
    localStorage.removeItem(STORAGE_KEYS.USER_INFO)
  }
}


export function getCachedUserInfo() {
  try {
    const cached = localStorage.getItem(STORAGE_KEYS.USER_INFO)
    if (cached) return JSON.parse(cached)
  } catch (error) {
    console.error('[getCachedUserInfo]', error)
  }
  return null
}


export async function logout() {
  const token = getToken()
  if (!token) return

  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 10000)

    await fetch('/logout', {
      method: 'post',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      signal: controller.signal,
    })

    clearTimeout(timeoutId)
  } catch (error) {
    console.warn('[logout]', error.message)
  }
}

export function clearUserData() {
  localStorage.removeItem(STORAGE_KEYS.TOKEN)
  localStorage.removeItem(STORAGE_KEYS.IS_LOGGED_IN)
  localStorage.removeItem(STORAGE_KEYS.USER_INFO)
}

export function getToken() {
  return localStorage.getItem(STORAGE_KEYS.TOKEN) || ''
}

export function saveToken(token) {
  if (token) {
    localStorage.setItem(STORAGE_KEYS.TOKEN, token)
  }
}

export function isLoggedIn() {
  return !!getToken() && localStorage.getItem(STORAGE_KEYS.IS_LOGGED_IN) === '1'
}

export { STORAGE_KEYS }
