import request from '@/utils/request'

/**
 * 机构管理相关接口
 */

// 分页查询机构列表
export function getOrgPage(data) {
  return request({
    url: '/org/page',
    method: 'post',
    data
  })
}

// 获取全部机构列表(下拉框用)
export function getAllOrgs() {
  return request({
    url: '/org/all',
    method: 'get'
  })
}

// 新增机构
export function createOrg(data) {
  return request({
    url: '/org/add',
    method: 'post',
    data
  })
}

// 更新机构
export function updateOrg(data) {
  return request({
    url: '/org/update',
    method: 'put',
    data
  })
}

// 删除机构
export function deleteOrg(id) {
  return request({
    url: `/org/${id}`,
    method: 'delete'
  })
}
