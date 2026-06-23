import { defineConfig, loadEnv } from 'vite'

import vue from '@vitejs/plugin-vue'

import { resolve } from 'path'



/** 系统管理接口路径前缀 */
const SYSTEM_API_PREFIXES = ['/login', '/logout', '/crypto', '/user', '/role', '/org', '/menu', '/quota']



export default defineConfig(({ mode }) => {

  const env = loadEnv(mode, process.cwd(), '')

  const backendTarget = env.VITE_API_PROXY_TARGET || 'http://172.171.113.88:8088'

  /** 边缘节点接口（/api/*） */
  const edgeNodeTarget = env.VITE_EDGE_NODE_API_PROXY_TARGET || 'http://172.171.113.84:8090'



  const proxy = {

    '/api': {

      target: edgeNodeTarget,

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

