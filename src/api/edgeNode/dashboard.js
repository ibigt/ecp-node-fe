import request from '@/utils/request'

export function getDashboardOverview() {
  return request({ url: '/api/dashboard/overview', method: 'post' })
}

export function getRecentAlerts() {
  return request({ url: '/api/dashboard/alerts/recent', method: 'post' })
}

export function getRealtimeMetrics() {
  return request({ url: '/api/dashboard/metrics/realtime', method: 'post' })
}
