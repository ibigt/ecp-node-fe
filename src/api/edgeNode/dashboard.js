import request from '@/utils/request'

export function getDashboardOverview() {
  return request({ url: '/api/dashboard/overview', method: 'get' })
}

export function getRecentAlerts() {
  return request({ url: '/api/dashboard/alerts/recent', method: 'get' })
}
