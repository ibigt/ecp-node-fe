import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import zhCn from 'element-plus/dist/locale/zh-cn.mjs'
import 'element-plus/dist/index.css'
import 'element-plus/theme-chalk/dark/css-vars.css'
import '@/styles/shared/index.css'
import App from './App.vue'
import router from './router'
import './assets/css/index.css'
import { initTheme } from '@/utils/themeManager'

initTheme()

const CLOUD_PLATFORM_BODY_CLASS = 'cloud-platform-subapp-active'

if (typeof document !== 'undefined') {
  document.body.classList.add(CLOUD_PLATFORM_BODY_CLASS)
}

const app = createApp(App)
app.use(router)
app.use(ElementPlus, { locale: zhCn })
app.mount('#cloud-platform-root')
