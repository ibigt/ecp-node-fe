<template>
  <div class="login-root">
    <div class="login-theme-toggle-wrap">
      <ThemeToggle />
    </div>
    <div class="login-bg-overlay" aria-hidden="true" />
    <div class="login-left">
      <div class="login-left-content">
        <h1 class="left-title">{{ portalTitle }}</h1>
        <p class="left-desc">{{ portalDesc }}</p>
      </div>
    </div>

    <div class="login-right">
      <div class="login-form-wrap">
        <div class="login-welcome">
          <h2 class="login-welcome-title">欢迎登录</h2>
          <div class="login-welcome-line" aria-hidden="true" />
        </div>

        <form class="login-form" @submit.prevent="handleSubmit" autocomplete="off">
          <div class="form-group">
            <label class="form-label" for="username">账号</label>
            <div class="input-wrap">
              <span class="input-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              </span>
              <input
                id="username"
                v-model="username"
                class="form-input"
                type="text"
                placeholder="请输入账号"
                :disabled="loading"
                autofocus
              />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="password">密码</label>
            <div class="input-wrap">
              <span class="input-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
              </span>
              <input
                id="password"
                v-model="password"
                class="form-input"
                :type="showPwd ? 'text' : 'password'"
                placeholder="请输入密码"
                :disabled="loading"
              />
              <button
                type="button"
                class="pwd-toggle"
                tabindex="-1"
                :aria-label="showPwd ? '隐藏密码' : '显示密码'"
                @click="showPwd = !showPwd"
              >
                <svg v-if="showPwd" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                  <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                  <line x1="1" y1="1" x2="23" y2="23" />
                </svg>
                <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              </button>
            </div>
          </div>

          <div v-if="error" class="login-error">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="err-icon">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            {{ error }}
          </div>

          <button
            type="submit"
            class="login-btn"
            :class="{ 'login-btn--loading': loading }"
            :disabled="loading"
          >
            <span v-if="loading" class="spinner" />
            <span v-else>登 录</span>
          </button>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { login } from '@/api/auth'
import { isApiSuccess } from '@/utils/apiResponse'
import {
  formatUserInfo,
  getPublicPortalInfo,
  saveToken,
  saveUserInfo,
} from '@/utils/userManager'
import { encryptPassword } from '@/utils/passwordCrypto'
import ThemeToggle from '@/components/ThemeToggle.vue'
import './login.css'

const DEFAULT_PORTAL_TITLE = '边缘智算平台'
const DEFAULT_PORTAL_DESC = '边缘智算统一运营与管理'

const route = useRoute()
const router = useRouter()

const username = ref('')
const password = ref('')
const error = ref('')
const loading = ref(false)
const showPwd = ref(false)
const portalTitle = ref(DEFAULT_PORTAL_TITLE)
const portalDesc = ref(DEFAULT_PORTAL_DESC)

onMounted(async () => {
  const info = await getPublicPortalInfo()
  if (!info) return

  if (info.systemName) {
    portalTitle.value = info.systemName
  }
  const desc = info.systemDesc || info.description || info.slogan
  if (desc) {
    portalDesc.value = desc
  }
})

function resolveErrorMessage(err) {
  if (err.code === 'ECONNABORTED') {
    return '请求超时，请检查后端服务状态'
  }
  const status = err.response?.status
  if (status === 401) return '账号或密码错误'
  if (status === 404) return '登录接口不存在，请检查后端服务'
  if (status >= 500) return '服务器内部错误，请联系管理员'
  const msg = err.message || ''
  if (msg.includes('Failed to fetch') || msg.includes('NetworkError')) {
    return '网络连接失败，请检查后端服务是否启动'
  }
  return msg || '登录失败，请稍后重试'
}

async function handleSubmit() {
  error.value = ''
  if (!username.value.trim() || !password.value) {
    error.value = '请输入账号和密码'
    return
  }

  loading.value = true
  try {
    const { cipher, keyId } = await encryptPassword(password.value)

    const data = await login({
      username: username.value.trim(),
      passwordCipher: cipher,
      keyId,
    })

    if (!isApiSuccess(data?.code)) {
      throw new Error(data?.message || '登录失败，请检查账号密码')
    }

    const payload = data?.data || {}
    const token = payload.token
    if (!token) {
      throw new Error('登录失败：未获取到凭证')
    }

    saveToken(token)
    localStorage.setItem('isLoggedIn', '1')

    let userInfo = formatUserInfo(payload)

    if (!userInfo) {
      userInfo = {
        username: username.value.trim(),
        name: username.value.trim(),
        id: data.data?.id || data.data?.userId || '',
      }
    }

    saveUserInfo(userInfo)

    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/home'
    router.replace(redirect)
  } catch (err) {
    console.error('[Login]', err)
    error.value = resolveErrorMessage(err)
  } finally {
    loading.value = false
  }
}
</script>
