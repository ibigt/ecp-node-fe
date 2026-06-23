<template>
  <button
    type="button"
    class="theme-toggle"
    :title="isDark ? '切换为浅色主题' : '切换为深色主题'"
    :aria-label="isDark ? '切换为浅色主题' : '切换为深色主题'"
    @click="toggleTheme"
  >
    <svg
      v-if="!isDark"
      class="theme-toggle-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
    </svg>
    <svg
      v-else
      class="theme-toggle-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      aria-hidden="true"
    >
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  </button>
</template>

<script setup>
import { useTheme } from '@/utils/themeManager'

const { isDark, toggleTheme } = useTheme()
</script>

<style scoped>
.theme-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: var(--text-primary, #1e293b);
  cursor: pointer;
  transition: background 0.18s, color 0.18s;
}

.theme-toggle:hover {
  background: var(--bg-page, rgba(15, 23, 42, 0.06));
}

.theme-toggle:focus-visible {
  outline: 2px solid var(--cp-primary, #2563eb);
  outline-offset: 2px;
}

.theme-toggle-icon {
  width: 18px;
  height: 18px;
}
</style>
