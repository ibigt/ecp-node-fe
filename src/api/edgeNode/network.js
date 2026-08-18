import request from '@/utils/request'

/** 获取边缘网关实时网口信息 */
export function getNetworkRealtime() {
  return request({ url: '/api/network/interfaces/realtime', method: 'post' })
}
