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
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { getCachedUserInfo } from '@/utils/userManager'

defineProps({
  open: { type: Boolean, default: false },
})

const emit = defineEmits(['logout', 'close'])

const userInfo = computed(() => getCachedUserInfo())
const displayName = computed(() => userInfo.value?.name || userInfo.value?.username || '未知用户')
const displayEmail = computed(() => userInfo.value?.email || '')
</script>

<style scoped src="./HeaderUserMenu.css"></style>
