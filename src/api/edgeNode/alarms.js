import request from '@/utils/request'

export function getAlarmList(data) {
  return request({ url: '/api/alarms/list', method: 'post', data })
}

export function getAlarmDetail(id) {
  return request({ url: '/api/alarms/detail', method: 'post', data: { id } })
}

export function confirmAlarm(id) {
  return request({ url: '/api/alarms/confirm', method: 'post', data: { id } })
}

export function batchConfirmAlarms(ids) {
  return request({ url: '/api/alarms/batch-confirm', method: 'post', data: ids })
}
