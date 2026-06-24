import request from '@/utils/request'

/** 实时查询摄像机录像列表（ISAPI） */
export function searchCameraRecordings(data) {
  return request({
    url: '/api/data/management/videos/search-camera',
    method: 'post',
    data,
  })
}

/** 根据列表中的 relativePath 获取可播放地址 */
export function getPlayUrl(params) {
  return request({
    url: '/api/data/management/getPlayUrl',
    method: 'get',
    params,
  })
}

/** 查询离线缓存状态 */
export function getOfflineCacheStatus() {
  return request({ url: '/api/data/management/offline/cache/status', method: 'get' })
}

/** 查询主干链路状态 */
export function getLinkStatus() {
  return request({ url: '/api/data/management/offline/cache/link', method: 'get' })
}

/** 切断网络（开启本地缓存） */
export function disconnectOfflineCache() {
  return request({ url: '/api/data/management/offline/cache/disconnect', method: 'post' })
}

/** 恢复网络（上报缓存数据并清空） */
export function reconnectOfflineCache() {
  return request({ url: '/api/data/management/offline/cache/reconnect', method: 'post' })
}
