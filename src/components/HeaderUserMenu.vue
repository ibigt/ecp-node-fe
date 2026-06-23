<template>
  <div class="user-menu">
    <div class="user-trigger">
      <div class="user-info">
        <span class="user-name">{{ displayName }}</span>
      </div>
    </div>

    <div v-if="open" class="user-dropdown" @click.stop>
      <div class="dropdown-header">
        <p class="header-label">当前登录</p>
        <p class="header-name">{{ displayName }}</p>
        <p v-if="displayEmail" class="header-email">{{ displayEmail }}</p>
      </div>
      <div class="dropdown-menu">
        <button type="button" class="btn-item item-pwd" @click.stop="openPwdDialog">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
          修改密码
        </button>
        <div class="menu-divider" />
        <button type="button" class="btn-item item-logout" @click.stop="emit('logout')">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16 17 21 12 16 7" />
            <line x1="21" y1="12" x2="9" y2="12" />
          </svg>
          退出登录
        </button>
      </div>
    </div>

    <ChangePasswordDialog
      v-model="pwdDialogOpen"
      :user-id="userInfo?.id"
      :username="userInfo?.username || displayName"
      :require-old-password="true"
      @submit="handleChangePasswordSubmit"
    />
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { changePassword } from '@/api/user'
import { isApiSuccess } from '@/utils/apiResponse'
import { encryptPassword } from '@/utils/passwordCrypto'
import { getCachedUserInfo } from '@/utils/userManager'
import ChangePasswordDialog from '@/views/systemManage/userManage/modules/ChangePasswordDialog.vue'

defineProps({
  open: { type: Boolean, default: false },
})

const emit = defineEmits(['logout', 'close'])

const pwdDialogOpen = ref(false)

const userInfo = computed(() => getCachedUserInfo())
const displayName = computed(() => userInfo.value?.name || userInfo.value?.username || '未知用户')
const displayEmail = computed(() => userInfo.value?.email || '')

function openPwdDialog() {
  pwdDialogOpen.value = true
  emit('close')
}

async function handleChangePasswordSubmit(data) {
  try {
    const [oldEnc, newEnc] = await Promise.all([
      encryptPassword(data.oldPassword),
      encryptPassword(data.password),
    ])

    const res = await changePassword({
      userId: data.userId,
      oldPassword: '',
      newPassword: '',
      oldPasswordCipher: oldEnc.cipher,
      newPasswordCipher: newEnc.cipher,
      keyId: oldEnc.keyId,
    })

    if (isApiSuccess(res.code)) {
      ElMessage.success('密码修改成功')
      data.onSuccess?.()
    } else {
      ElMessage.error(res.message || '密码修改失败')
      data.onError?.()
    }
  } catch (error) {
    console.error('修改密码失败:', error)
    data.onError?.()
  }
}
</script>

<style scoped src="./HeaderUserMenu.css"></style>
