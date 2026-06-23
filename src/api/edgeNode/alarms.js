import request from '@/utils/request'

export function getAlarmList(data) {
  return request({ url: '/api/alarms/list', method: 'post', data })
}

export function getAlarmDetail(id) {
  return request({ url: `/api/alarms/${id}`, method: 'get' })
}

export function confirmAlarm(id) {
  return request({ url: `/api/alarms/${id}/confirm`, method: 'post' })
}

export function batchConfirmAlarms(ids) {
  return request({ url: '/api/alarms/batch-confirm', method: 'post', data: ids })
}
