/** WebRTC-Streamer 服务地址（开发环境走 Vite 代理 /webrtc-streamer） */
export function getWebRtcStreamerServerUrl() {
  const configured = import.meta.env.VITE_WEBRTC_STREAMER_URL
  if (configured) return configured.replace(/\/$/, '')
  return '/webrtc-streamer'
}
