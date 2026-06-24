/** ZLM HTTP-FLV 基址（生产环境可配绝对地址；开发环境留空走 Vite /live 代理） */
export function getZlmFlvBaseUrl() {
  const configured = import.meta.env.VITE_ZLM_FLV_BASE_URL
  if (configured) return String(configured).replace(/\/$/, '')
  return ''
}

/** ZLM RTSP 基址（默认由 WHEP 地址推导为 rtsp://host:554） */
export function getZlmRtspBase() {
  const configured = import.meta.env.VITE_ZLM_RTSP_BASE
  if (configured) return String(configured).replace(/\/$/, '')
  const whepHttp =
    import.meta.env.VITE_ZLM_WHEP_PROXY_TARGET ||
    import.meta.env.VITE_ZLM_FLV_BASE_URL ||
    'http://172.171.113.84:8079'
  try {
    const { hostname } = new URL(whepHttp)
    const port = import.meta.env.VITE_ZLM_RTSP_PORT || '554'
    return `rtsp://${hostname}:${port}`
  } catch {
    return 'rtsp://172.171.113.84:554'
  }
}