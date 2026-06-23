import request from '@/utils/request'

/**
 * 角色管理相关接口
 */

// 分页查询角色列表
export function getRolePage(data) {
  return request({
    url: '/role/page',
    method: 'post',
    data
  })
}

// 获取全部角色列表(下拉框用)
export function getAllRoles() {
  return request({
    url: '/role/all',
    method: 'get'
  })
}

// 获取角色详情
export function getRoleDetail(id) {
  return request({
    url: `/role/${id}`,
    method: 'get'
  })
}

// 新增角色
export function createRole(data) {
  return request({
    url: '/role/add',
    method: 'post',
    data
  })
}

// 更新角色
export function updateRole(data) {
  return request({
    url: '/role/update',
    method: 'put',
    data
  })
}

// 删除角色
export function deleteRole(id) {
  return request({
    url: `/role/${id}`,
    method: 'delete'
  })
}
