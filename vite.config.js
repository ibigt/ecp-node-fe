import { defineConfig, loadEnv } from 'vite'

import vue from '@vitejs/plugin-vue'

import { resolve } from 'path'



/** 系统管理接口路径前缀（勿包含 /login、/logout，会与前端登录页路由冲突导致刷新 405） */
const SYSTEM_API_PREFIXES = ['/crypto', '/user', '/role', '/org', '/menu', '/quota']



export default defineConfig(({ mode }) => {

  const env = loadEnv(mode, process.cwd(), '')

  const backendTarget = env.VITE_API_PROXY_TARGET || 'http://172.171.113.88:8088'

  /** 边缘节点接口（/api/*） */
  const edgeNodeTarget = env.VITE_EDGE_NODE_API_PROXY_TARGET || 'http://172.171.113.37:8099'

  /** WebRTC-Streamer（RTSP 转 WebRTC，默认 :8000） */
  const webrtcStreamerTarget =
    env.VITE_WEBRTC_STREAMER_PROXY_TARGET || 'http://172.171.113.84:8000'

  /** ZLM WHEP 录像回放（默认 :8079） */
  const zlmWhepTarget = env.VITE_ZLM_WHEP_PROXY_TARGET || 'http://172.171.113.84:8079'



  const proxy = {

    '/api': {

      target: edgeNodeTarget,

      changeOrigin: true,

    },

    '/webrtc-streamer': {

      target: webrtcStreamerTarget,

      changeOrigin: true,

      rewrite: (path) => path.replace(/^\/webrtc-streamer/, ''),

    },

    '/whep': {

      target: zlmWhepTarget,

      changeOrigin: true,

      rewrite: (path) => path.replace(/^\/whep/, '/index/api/whep'),

    },

    '/live': {

      target: zlmWhepTarget,

      changeOrigin: true,

    },

    '/snapshots': {

      target: edgeNodeTarget,

      changeOrigin: true,

    },

  }



  for (const prefix of SYSTEM_API_PREFIXES) {

    proxy[prefix] = {

      target: backendTarget,

      changeOrigin: true,

    }

  }



  return {

    plugins: [vue()],

    resolve: {

      alias: {

        '@': resolve(__dirname, 'src'),

      },

    },

    server: {

      host: '0.0.0.0',

      port: Number(env.VITE_DEV_PORT) || 3005,

      strictPort: false,

      proxy,

    },

    css: {

      preprocessorOptions: {

        less: {

          javascriptEnabled: true,

        },

      },

    },

    base: '/',

  }

})

