<template>
  <div class="ms-page">
    <div class="search-bar">
      <div class="search-wrap"></div>
      <div class="header-actions">
        <el-button type="primary" :icon="Plus" @click="openCreateDialog">创建网关子账户</el-button>
      </div>
    </div>

    <div class="data-content" v-loading="loading">
      <el-table
        empty-text="暂无数据"
        :data="users"
        style="width: 100%"
        class="custom-table"
        :max-height="tableHeight"
      >
        <el-table-column prop="username" label="用户名" min-width="120">
          <template #default="{ row }">
            <span class="text-bold">{{ row.username }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="role" label="系统角色" min-width="180" />
        <el-table-column prop="email" label="联系邮箱" min-width="200">
          <template #default="{ row }">
            <span class="mono-text">{{ row.email }}</span>
          </template>
        </el-table-column>
        <el-table-column label="账户状态" min-width="110">
          <template #default="{ row }">
            <el-switch
              :model-value="row.status === 'active'"
              :disabled="row.username === 'admin' || togglingId === row.id"
              @change="(v) => handleToggleStatus(row, v)"
            />
          </template>
        </el-table-column>
        <el-table-column prop="regDate" label="注册日期" min-width="120">
          <template #default="{ row }">
            <span class="mono-text">{{ row.regDate }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="100" align="right" fixed="right">
          <template #default="{ row }">
            <div class="action-buttons">
              <el-button type="primary" link @click="openEditUser(row)">
                <el-icon><Edit /></el-icon>
              </el-button>
              <el-button
                type="danger"
                link
                :disabled="row.username === 'admin'"
                @click="handleDeleteUser(row)"
              >
                <el-icon><Delete /></el-icon>
              </el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <el-dialog
      v-model="showCreateDialog"
      title="创建网关子账户"
      width="480px"
      destroy-on-close
      @closed="resetCreateForm"
    >
      <p class="create-desc">
        为边缘网关创建子账户，可指定角色权限与联系邮箱。创建后子账户可使用用户名与初始密码登录系统。
      </p>

      <el-form label-position="top" @submit.prevent="handleAddUser">
        <el-form-item label="账户登录用户名" required>
          <el-input v-model="createForm.username" placeholder="例如: worker01" />
        </el-form-item>
        <el-form-item label="登录密码" required>
          <el-input
            v-model="createForm.password"
            type="password"
            show-password
            placeholder="设置初始密码"
          />
        </el-form-item>
        <el-form-item label="指定角色权限">
          <el-select v-model="createForm.role" style="width: 100%">
            <el-option value="管理员 (Admin)" label="管理员 (拥有完全配置读写指令权限)" />
            <el-option value="操作员 (Operator)" label="操作员 (支持设备数据控制与核销告警)" />
            <el-option value="只读访客 (Guest)" label="只读访客 (仅支持大屏数据查看与只读检索)" />
          </el-select>
        </el-form-item>
        <el-form-item label="联系人电子邮箱">
          <el-input v-model="createForm.email" type="email" placeholder="email@address.com" />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="showCreateDialog = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleAddUser">确认创建账户</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="editDialogVisible" title="编辑网关账户" width="480px" destroy-on-close>
      <el-form label-position="top" @submit.prevent="handleEditUser">
        <el-form-item label="账户登录用户名">
          <el-input :model-value="editForm.username" disabled />
        </el-form-item>
        <el-form-item label="指定角色权限">
          <el-select v-model="editForm.role" style="width: 100%">
            <el-option value="管理员 (Admin)" label="管理员 (拥有完全配置读写指令权限)" />
            <el-option value="操作员 (Operator)" label="操作员 (支持设备数据控制与核销告警)" />
            <el-option value="只读访客 (Guest)" label="只读访客 (仅支持大屏数据查看与只读检索)" />
          </el-select>
        </el-form-item>
        <el-form-item label="联系人电子邮箱">
          <el-input v-model="editForm.email" type="email" placeholder="email@address.com" />
        </el-form-item>
        <el-form-item label="重置登录密码（留空则不修改）">
          <el-input v-model="editForm.password" type="password" show-password placeholder="不修改请留空" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="editing" @click="handleEditUser">保存修改</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { Plus, Delete, Edit } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useTableHeight } from '@/utils/useTableHeight'
import {
  getUserList,
  createUser,
  updateUser,
  deleteUser,
  toggleUserStatus,
} from '@/api/edgeNode'
import { toViewUserAccount, toApiUserAccount, parsePageData } from '@/api/edgeNode/adapters.js'

const tableHeight = useTableHeight(259)

const users = ref([])
const loading = ref(false)
const submitting = ref(false)
const togglingId = ref('')
const showCreateDialog = ref(false)

const createForm = ref({
  username: '',
  password: '',
  role: '操作员 (Operator)',
  email: '',
})

const editDialogVisible = ref(false)
const editing = ref(false)
const editForm = ref({
  id: '',
  username: '',
  role: '操作员 (Operator)',
  email: '',
  status: 'active',
  regDate: '',
  password: '',
})

function openCreateDialog() {
  showCreateDialog.value = true
}

function resetCreateForm() {
  createForm.value = {
    username: '',
    password: '',
    role: '操作员 (Operator)',
    email: '',
  }
}

function openEditUser(row) {
  editForm.value = {
    id: row.id,
    username: row.username,
    role: row.role,
    email: row.email === '无' ? '' : row.email,
    status: row.status,
    regDate: row.regDate,
    password: '',
  }
  editDialogVisible.value = true
}

async function handleEditUser() {
  if (!editForm.value.id) return

  editing.value = true
  try {
    const payload = toApiUserAccount({
      id: editForm.value.id,
      username: editForm.value.username,
      role: editForm.value.role,
      email: editForm.value.email,
      status: editForm.value.status,
      regDate: editForm.value.regDate,
      password: editForm.value.password,
    })
    await updateUser(editForm.value.id, payload)
    editDialogVisible.value = false
    ElMessage.success('账户信息已更新')
    await fetchUsers()
  } catch {
    /* request 拦截器已提示 */
  } finally {
    editing.value = false
  }
}

async function fetchUsers() {
  loading.value = true
  try {
    const res = await getUserList({ current: 1, size: 100, keyword: '' })
    const { records } = parsePageData(res)
    users.value = records.map(toViewUserAccount)
  } catch {
    /* request 拦截器已提示 */
  } finally {
    loading.value = false
  }
}

async function handleAddUser() {
  if (!createForm.value.username.trim()) {
    ElMessage.warning('请输入用户名')
    return
  }
  if (!createForm.value.password.trim()) {
    ElMessage.warning('请设置登录密码')
    return
  }

  submitting.value = true
  try {
    await createUser(
      toApiUserAccount({
        username: createForm.value.username.trim(),
        role: createForm.value.role,
        email: createForm.value.email,
        password: createForm.value.password,
      }),
    )
    ElMessage.success('账户创建成功')
    await fetchUsers()
    showCreateDialog.value = false
  } catch {
    /* request 拦截器已提示 */
  } finally {
    submitting.value = false
  }
}

async function handleDeleteUser(row) {
  if (row.username === 'admin') {
    ElMessage.warning('不能删除主管理员 (admin) 账户！')
    return
  }
  try {
    await ElMessageBox.confirm(`确定删除用户 "${row.username}"？`, '删除确认', { type: 'warning' })
    await deleteUser(row.id)
    ElMessage.success('删除成功')
    await fetchUsers()
  } catch {
    /* cancelled or error */
  }
}

async function handleToggleStatus(row, enabled) {
  togglingId.value = row.id
  try {
    await toggleUserStatus(row.id, enabled)
    row.status = enabled ? 'active' : 'disabled'
    ElMessage.success(enabled ? '账户已启用' : '账户已禁用')
    await fetchUsers()
  } catch {
    /* request 拦截器已提示 */
  } finally {
    togglingId.value = ''
  }
}

onMounted(fetchUsers)
</script>

<style scoped lang="scss">
.mono-text {
  font-family: ui-monospace, monospace;
  font-size: 12px;
  color: #64748b;
}

.action-buttons {
  display: flex;
  justify-content: flex-end;
  gap: 4px;
}

.create-desc {
  color: #64748b;
  font-size: 13px;
  margin: 0 0 14px;
  line-height: 1.5;
}
</style>
