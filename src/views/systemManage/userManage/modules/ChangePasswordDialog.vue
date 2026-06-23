<template>
  <el-dialog
      v-model="visible"
      title="修改密码"
      width="500px"
      class="change-password-dialog"
      destroy-on-close
      @close="handleClose"
  >
    <el-form :model="formData" :rules="rules" ref="formRef" label-position="top">
      <el-form-item label="用户">
        <el-input
            :value="username"
            disabled
            placeholder="用户名"
        />
      </el-form-item>
      <el-form-item v-if="requireOldPassword" label="原密码" prop="oldPassword">
        <el-input
            v-model="formData.oldPassword"
            type="password"
            placeholder="请输入原密码"
            show-password
            maxlength="32"
        />
      </el-form-item>
      <el-form-item label="新密码" prop="password">
        <el-input
            v-model="formData.password"
            type="password"
            placeholder="请输入新密码，长度为 6-32 位"
            show-password
            maxlength="32"
        />
      </el-form-item>
      <el-form-item label="确认新密码" prop="confirmPassword">
        <el-input
            v-model="formData.confirmPassword"
            type="password"
            placeholder="请再次输入新密码"
            show-password
            maxlength="32"
        />
      </el-form-item>
      <div class="password-tip">
        <span>密码要求：长度需为 6-32 位，建议包含大小写字母、数字和符号</span>
      </div>
    </el-form>
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleClose">取消</el-button>
        <el-button type="primary" @click="handleSubmit" :loading="submitting">
          {{ submitting ? '提交中...' : '确定' }}
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup>
import {ref, reactive, watch} from 'vue'

const props = defineProps({
  modelValue: {type: Boolean, default: false},
  userId: {type: [String, Number], default: null},
  username: {type: String, default: ''},
  /** 当前用户修改密码时需填写原密码 */
  requireOldPassword: {type: Boolean, default: false},
})

const emit = defineEmits(['update:modelValue', 'submit'])

const visible = ref(false)
const formRef = ref()
const submitting = ref(false)

watch(() => props.modelValue, (val) => {
  visible.value = val
  if (!val) {
    resetForm()
  }
})

const formData = reactive({
  oldPassword: '',
  password: '',
  confirmPassword: ''
})

const validateConfirmPassword = (rule, value, callback) => {
  if (value && value !== formData.password) {
    return callback(new Error('两次输入的密码不一致'))
  }
  callback()
}

const validateOldPassword = (rule, value, callback) => {
  if (!props.requireOldPassword) {
    return callback()
  }
  if (!value) {
    return callback(new Error('请输入原密码'))
  }
  callback()
}

const validateNewPassword = (rule, value, callback) => {
  if (!value) {
    return callback(new Error('请输入新密码'))
  }
  if (value.length < 6 || value.length > 32) {
    return callback(new Error('密码长度需为 6-32 位'))
  }
  if (!/[a-z]/.test(value) || !/[A-Z]/.test(value) || !/\d/.test(value) || !/[^A-Za-z0-9]/.test(value)) {
    return callback(new Error('密码需包含大小写字母、数字和符号'))
  }
  callback()
}

const rules = {
  oldPassword: [
    {validator: validateOldPassword, trigger: 'blur'},
  ],
  password: [
    {validator: validateNewPassword, trigger: ['blur', 'change']},
  ],
  confirmPassword: [
    {required: true, validator: validateConfirmPassword, trigger: ['blur', 'change']}
  ]
}

watch(visible, (val) => emit('update:modelValue', val))

const resetForm = () => {
  formData.oldPassword = ''
  formData.password = ''
  formData.confirmPassword = ''
  formRef.value?.clearValidate()
}

const handleClose = () => {
  visible.value = false
  resetForm()
}

const handleSubmit = async () => {
  try {
    const valid = await formRef.value?.validate()
    if (!valid) return

    submitting.value = true
    emit('submit', {
      userId: props.userId,
      oldPassword: props.requireOldPassword ? formData.oldPassword : undefined,
      password: formData.password,
      onSuccess: () => {
        resetForm()
        visible.value = false
        submitting.value = false
      },
      onError: () => {
        submitting.value = false
      },
    })
  } catch (error) {
    console.error('提交失败:', error)
    submitting.value = false
  }
}
</script>

<style scoped lang="scss">
.password-tip {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 12px;
  border-radius: 6px;
  font-size: 12px;
  line-height: 1.5;
  background-color: #eff6ff;
  border: 1px solid #dbeafe;
  color: #1d4ed8;
}
</style>
