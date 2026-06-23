/**
 * 用户管理 — 机构管理员操作限制策略
 *
 * 数据来源（本工程现状）：
 * - 登录：userInfo 存 localStorage（含 roleName，未必有 roleCode）
 * - 用户列表 /user/page：records 含 roleId、roleName，无 roleCode
 *
 * 解析顺序：roleCode → roleName 映射表 →（同级判定）roleId 相同
 */

/** 后端 roleCode 枚举 */
export const ROLE_CODE = {
  SYS_ADMIN: 'SYS_ADMIN',
  ORG_ADMIN: 'ORG_ADMIN',
  USER: 'USER',
}

/** @typedef {'roleId' | 'roleCode'} SameLevelMatchBy */

/**
 * @typedef {Object} UserManagePolicyConfig
 * @property {string[]} orgAdminRoleCodes 机构管理员 roleCode
 * @property {string[]} systemAdminRoleCodes 系统管理员 roleCode（不受机构管理员规则限制）
 * @property {SameLevelMatchBy} sameLevelMatchBy 「同级别」判定字段
 * @property {boolean} orgAdminCanAssignOrgAdminRole 机构管理员新建用户时是否可分配机构管理员角色
 * @property {string[]} rolesBlockedForOrgAdminAssign 机构管理员新建/改角色时不可选的角色 code
 */

/** 策略配置 */
export const USER_MANAGE_POLICY_CONFIG = {
  orgAdminRoleCodes: [ROLE_CODE.ORG_ADMIN],
  systemAdminRoleCodes: [ROLE_CODE.SYS_ADMIN],
  sameLevelMatchBy: 'roleCode',
  orgAdminCanAssignOrgAdminRole: false,
  /** 机构管理员不可将用户设为系统/机构管理员（默认可选 USER） */
  rolesBlockedForOrgAdminAssign: [ROLE_CODE.ORG_ADMIN, ROLE_CODE.SYS_ADMIN],
  /**
   * 接口未返回 roleCode 时，用 roleName 反查（与列表展示名称一致）
   * 后端补齐 roleCode 后可留空或删除对应项
   */
  roleNameToCode: {
    机构管理员: ROLE_CODE.ORG_ADMIN,
    普通用户: ROLE_CODE.USER,
    系统管理员: ROLE_CODE.SYS_ADMIN,
  },
}

const USER_INFO_STORAGE_KEY = 'userInfo'

/** @returns {Record<string, unknown> | null} */
export function getLoginUser() {
  try {
    const raw = localStorage.getItem(USER_INFO_STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

/** @param {unknown} code */
export function normalizeRoleCode(code) {
  return String(code ?? '').trim().toUpperCase()
}

/**
 * 解析用户角色 code：优先 roleCode，其次 roleName 映射，最后兼容 role 字段
 * @param {Record<string, unknown> | null | undefined} user
 * @param {UserManagePolicyConfig} [config]
 */
export function getUserRoleCode(user, config = USER_MANAGE_POLICY_CONFIG) {
  if (!user) return ''

  const direct = normalizeRoleCode(user.roleCode)
  if (direct) return direct

  const roleName = String(user.roleName ?? user.role ?? '').trim()
  if (roleName && config.roleNameToCode?.[roleName]) {
    return normalizeRoleCode(config.roleNameToCode[roleName])
  }

  return ''
}

/**
 * 为列表行 / 登录用户补全 roleCode（便于调试与其它模块复用）
 * @param {Record<string, unknown> | null | undefined} user
 */
export function enrichUserRoleFields(user, config = USER_MANAGE_POLICY_CONFIG) {
  if (!user) return user
  const roleCode = getUserRoleCode(user, config)
  if (!roleCode) return { ...user }
  return { ...user, roleCode }
}

/**
 * @param {Record<string, unknown> | null | undefined} user
 * @param {string[]} codes
 */
function hasRoleCode(user, codes) {
  const code = getUserRoleCode(user)
  return Boolean(code && codes.map(normalizeRoleCode).includes(code))
}

/**
 * @param {Record<string, unknown> | null | undefined} user
 * @param {UserManagePolicyConfig} [config]
 */
export function isSystemAdmin(user = getLoginUser(), config = USER_MANAGE_POLICY_CONFIG) {
  return hasRoleCode(user, config.systemAdminRoleCodes)
}

/**
 * @param {Record<string, unknown> | null | undefined} user
 * @param {UserManagePolicyConfig} [config]
 */
export function isOrgAdmin(user = getLoginUser(), config = USER_MANAGE_POLICY_CONFIG) {
  return hasRoleCode(user, config.orgAdminRoleCodes)
}

/**
 * @param {Record<string, unknown>} target
 * @param {Record<string, unknown> | null} [current]
 */
export function isSelf(target, current = getLoginUser()) {
  if (!current?.id || !target?.id) return false
  return String(target.id) === String(current.id)
}

/**
 * 「同级别」：roleCode 相同（如 ORG_ADMIN 不可管另一名 ORG_ADMIN）
 * @param {Record<string, unknown>} target
 * @param {Record<string, unknown> | null} [current]
 * @param {UserManagePolicyConfig} [config]
 */
export function isSameLevel(target, current = getLoginUser(), config = USER_MANAGE_POLICY_CONFIG) {
  if (!current || !target) return false
  if (isSelf(target, current)) return true

  if (config.sameLevelMatchBy === 'roleCode') {
    const a = getUserRoleCode(current, config)
    const b = getUserRoleCode(target, config)
    if (a && b && a === b) return true

    // roleCode / roleName 均缺失时，回退为 roleId 相同视为同级
    const roleIdA = current.roleId
    const roleIdB = target.roleId
    return Boolean(roleIdA && roleIdB && String(roleIdA) === String(roleIdB))
  }

  const a = current.roleId
  const b = target.roleId
  return Boolean(a && b && String(a) === String(b))
}

/**
 * 机构管理员是否可对目标用户执行禁用/删除/改角色等管理操作
 * @param {Record<string, unknown>} target
 * @param {Record<string, unknown> | null} [current]
 */
export function canOrgAdminManageTarget(target, current = getLoginUser()) {
  if (!isOrgAdmin(current)) return true
  if (isSelf(target, current)) return false
  if (isSameLevel(target, current)) return false
  return true
}

/** @param {Record<string, unknown>} target */
export function getManageBlockReason(target, current = getLoginUser()) {
  if (!isOrgAdmin(current)) return ''
  if (isSelf(target, current)) return '不能对自己执行此操作'
  if (isSameLevel(target, current)) return '不能对同级别用户执行此操作'
  return ''
}

/** 编辑时是否允许修改目标用户的角色 */
export function canOrgAdminEditTargetRole(target, current = getLoginUser()) {
  return canOrgAdminManageTarget(target, current)
}

/** 是否拥有「分配/修改用户角色」权限（仅系统管理员、机构管理员） */
export function canModifyUserRole(current = getLoginUser()) {
  return isSystemAdmin(current) || isOrgAdmin(current)
}

/** 编辑时是否允许修改所属机构（机构管理员一律不可改） */
export function canOrgAdminEditTargetOrg(mode, current = getLoginUser()) {
  if (!isOrgAdmin(current)) return true
  return mode !== 'edit'
}

/**
 * @param {Record<string, unknown>} role
 */
export function getRoleCodeFromRole(role, config = USER_MANAGE_POLICY_CONFIG) {
  const direct = normalizeRoleCode(role?.roleCode ?? role?.code)
  if (direct) return direct

  const roleName = String(role?.name ?? role?.roleName ?? '').trim()
  if (roleName && config.roleNameToCode?.[roleName]) {
    return normalizeRoleCode(config.roleNameToCode[roleName])
  }

  return ''
}

/**
 * 分配角色下拉：按操作者身份过滤
 * - 所有人：不可选系统管理员
 * - 系统管理员：可选机构管理员、普通用户等（不可选系统管理员）
 * - 机构管理员：不可选机构管理员、系统管理员
 * @param {Array<Record<string, unknown>>} roles
 */
export function filterRolesForAssign(roles, current = getLoginUser(), config = USER_MANAGE_POLICY_CONFIG) {
  const list = Array.isArray(roles) ? roles : []
  const blockedForAll = new Set([ROLE_CODE.SYS_ADMIN])

  if (isSystemAdmin(current)) {
    return list.filter((role) => !blockedForAll.has(getRoleCodeFromRole(role, config)))
  }

  if (isOrgAdmin(current)) {
    if (config.orgAdminCanAssignOrgAdminRole) {
      return list.filter((role) => !blockedForAll.has(getRoleCodeFromRole(role, config)))
    }
    const blocked = new Set([...blockedForAll, ROLE_CODE.ORG_ADMIN])
    return list.filter((role) => !blocked.has(getRoleCodeFromRole(role, config)))
  }

  return list.filter((role) => !blockedForAll.has(getRoleCodeFromRole(role, config)))
}

/** @deprecated 请使用 filterRolesForAssign */
export function filterRolesForOrgAdmin(roles, current = getLoginUser(), config = USER_MANAGE_POLICY_CONFIG) {
  return filterRolesForAssign(roles, current, config)
}

/** 指定 roleId 是否在当前操作者允许分配的范围内 */
export function isRoleAssignable(roleId, roles, current = getLoginUser(), config = USER_MANAGE_POLICY_CONFIG) {
  if (!canModifyUserRole(current)) return false
  const allowed = filterRolesForAssign(roles, current, config)
  return allowed.some((role) => String(role.id) === String(roleId))
}

/**
 * 机构管理员编辑用户时的提交载荷（剥离不允许修改的字段）
 * @param {Record<string, unknown>} formData
 * @param {Record<string, unknown> | null | undefined} originalRow 列表行原始数据
 */
export function buildOrgAdminUpdatePayload(formData, originalRow, current = getLoginUser(), allRoles = []) {
  const payload = {
    id: formData.id,
    username: formData.username,
    email: formData.email,
  }

  if (canOrgAdminEditTargetRole(originalRow || formData, current)) {
    const nextRoleId = formData.roleId
    payload.roleId =
      !allRoles.length || isRoleAssignable(nextRoleId, allRoles, current)
        ? nextRoleId
        : originalRow?.roleId
  } else if (originalRow?.roleId) {
    payload.roleId = originalRow.roleId
  }

  payload.orgId = originalRow?.orgId ?? formData.orgId

  return payload
}

/**
 * 非机构管理员或机构管理员新建用户时的通用 update 载荷
 */
export function buildUpdateUserPayload(formData, originalRow, current = getLoginUser(), allRoles = []) {
  if (isOrgAdmin(current)) {
    return buildOrgAdminUpdatePayload(formData, originalRow, current, allRoles)
  }

  const payload = {
    id: formData.id,
    username: formData.username,
    email: formData.email,
    orgId: formData.orgId,
  }

  if (canModifyUserRole(current) && isRoleAssignable(formData.roleId, allRoles, current)) {
    payload.roleId = formData.roleId
  } else {
    payload.roleId = originalRow?.roleId ?? formData.roleId
  }

  return payload
}

/**
 * 机构管理员新建用户：机构固定为当前用户所属机构
 * @param {Record<string, unknown>} formData
 */
export function buildCreateUserPayload(formData, current = getLoginUser(), allRoles = []) {
  const roleId =
    !allRoles.length || isRoleAssignable(formData.roleId, allRoles, current)
      ? formData.roleId
      : ''

  const base = {
    roleId,
    orgId: formData.orgId,
  }
  if (!isOrgAdmin(current)) return base
  return {
    roleId,
    orgId: current?.orgId || formData.orgId,
  }
}
