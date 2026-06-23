<template>
  <div class="ms-page">
    <el-alert
      v-if="success"
      type="success"
      :closable="false"
      show-icon
      class="page-alert"
      title="新网关账户创建成功"
    />

    <div class="ms-two-col user-layout">
      <div class="ms-panel" v-loading="loading">
        <div class="ms-section-title">
          <el-icon :size="16" style="color: #2563eb"><User /></el-icon>
          <span>网关访问账户及权限管理</span>
        </div>

        <el-table empty-text="暂无数据" :data="users" style="width: 100%" class="custom-table">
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
          <el-table-column label="操作" width="80" align="right" fixed="right">
            <template #default="{ row }">
              <el-button
                type="danger"
                link
                :disabled="row.username === 'admin'"
                @click="handleDeleteUser(row)"
              >
                <el-icon><Delete /></el-icon>
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <div class="ms-panel">
        <div class="ms-section-title">
          <el-icon :size="16" style="color: #22c55e"><Plus /></el-icon>
          <span>创建网关子账户</span>
        </div>

        <el-form label-position="top" @submit.prevent="handleAddUser">
          <el-form-item label="账户登录用户名" required>
            <el-input v-model="newName" placeholder="例如: worker01" />
          </el-form-item>

          <el-form-item label="登录密码" required>
            <el-input v-model="newPassword" type="password" show-password placeholder="设置初始密码" />
          </el-form-item>

          <el-form-item label="指定角色权限">
            <el-select v-model="newRole" style="width: 100%">
              <el-option value="管理员 (Admin)" label="管理员 (拥有完全配置读写指令权限)" />
              <el-option value="操作员 (Operator)" label="操作员 (支持设备数据控制与核销告警)" />
              <el-option value="只读访客 (Guest)" label="只读访客 (仅支持大屏数据查看与只读检索)" />
            </el-select>
          </el-form-item>

          <el-form-item label="联系人电子邮箱">
            <el-input v-model="newEmail" type="email" placeholder="email@address.com" />
          </el-form-item>

          <el-button type="primary" native-type="submit" :loading="submitting" style="width: 100%">
            确认创建账户
          </el-button>
        </el-form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { User, Plus, Delete } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  getUserList,
  createUser,
  deleteUser,
  toggleUserStatus,
} from '@/api/edgeNode'
import { toViewUserAccount, toApiUserAccount, parsePageData } from '@/api/edgeNode/adapters.js'

const users = ref([])
const loading = ref(false)
const submitting = ref(false)
const togglingId = ref('')

const newName = ref('')
const newRole = ref('操作员 (Operator)')
const newEmail = ref('')
const newPassword = ref('')
const success = ref(false)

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
  if (!newName.value.trim()) {
    ElMessage.warning('请输入用户名')
    return
  }
  if (!newPassword.value.trim()) {
    ElMessage.warning('请设置登录密码')
    return
  }

  submitting.value = true
  try {
    await createUser(
      toApiUserAccount({
        username: newName.value.trim(),
        role: newRole.value,
        email: newEmail.value,
        password: newPassword.value,
      }),
    )
    newName.value = ''
    newEmail.value = ''
    newPassword.value = ''
    success.value = true
    setTimeout(() => {
      success.value = false
    }, 1500)
    ElMessage.success('账户创建成功')
    await fetchUsers()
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
    await toggleUserStatus(row.id)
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
.page-alert {
  margin-bottom: 12px;
}

.user-layout {
  grid-template-columns: 1.2fr 0.8fr;
}

.mono-text {
  font-family: ui-monospace, monospace;
  font-size: 12px;
  color: #64748b;
}
</style>
