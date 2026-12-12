<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'

import AuthShell from '../../layouts/AuthShell.vue'
import { useAuthStore } from '../../stores/auth'
import {
  normalizeRegistrationPayload,
  registrationFieldError,
  shouldSubmitRegistration
} from './registerRules'

const router = useRouter()
const authStore = useAuthStore()
const loading = ref(false)
const formRef = ref()
const form = ref({
  username: '',
  email: '',
  password: '',
  confirmPassword: '',
  displayName: '',
  department: '',
  title: ''
})

function fieldValidator(field) {
  return (_rule, value, callback) => {
    const message = registrationFieldError(field, value, form.value)
    message ? callback(new Error(message)) : callback()
  }
}

const rules = {
  username: [{ validator: fieldValidator('username'), trigger: 'blur' }],
  email: [{ validator: fieldValidator('email'), trigger: 'blur' }],
  displayName: [{ validator: fieldValidator('displayName'), trigger: 'blur' }],
  department: [{ validator: fieldValidator('department'), trigger: 'blur' }],
  title: [{ validator: fieldValidator('title'), trigger: 'blur' }],
  password: [{ validator: fieldValidator('password'), trigger: 'blur' }],
  confirmPassword: [{ validator: fieldValidator('confirmPassword'), trigger: 'blur' }]
}

async function handleSubmit() {
  if (!shouldSubmitRegistration({ valid: true, loading: loading.value })) return
  loading.value = true
  try {
    const valid = await formRef.value.validate().catch(() => false)
    if (!valid) return
    await authStore.register(normalizeRegistrationPayload(form.value))
    ElMessage.success('注册成功')
    router.push('/dashboard')
  } catch (error) {
    ElMessage.error(error.response?.data?.message || '注册失败')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <AuthShell title="注册教师账号" subtitle="注册后即可维护自己的档案；角色与权限由学院管理员分配。">
    <el-form ref="formRef" :model="form" :rules="rules" label-position="top" @submit.prevent="handleSubmit">
      <el-form-item label="用户名" prop="username">
        <el-input v-model="form.username" autocomplete="username" placeholder="登录用的用户名" />
        <div class="field-hint">3–64 个字符，用于登录，注册后请谨慎修改。</div>
      </el-form-item>
      <el-form-item label="邮箱" prop="email">
        <el-input v-model="form.email" autocomplete="email" placeholder="name@example.com" />
        <div class="field-hint">请填常用邮箱，也可以用于登录。</div>
      </el-form-item>
      <el-form-item label="姓名" prop="displayName">
        <el-input v-model="form.displayName" placeholder="真实姓名" />
        <div class="field-hint">必填，最多 128 个字符。</div>
      </el-form-item>
      <el-form-item label="部门（选填）" prop="department">
        <el-input v-model="form.department" placeholder="例如：计算机学院" />
        <div class="field-hint">选填，最多 128 个字符。</div>
      </el-form-item>
      <el-form-item label="职称（选填）" prop="title">
        <el-input v-model="form.title" placeholder="例如：讲师、副教授、教授" />
        <div class="field-hint">选填，最多 128 个字符。</div>
      </el-form-item>
      <el-form-item label="密码" prop="password">
        <el-input v-model="form.password" type="password" autocomplete="new-password" show-password placeholder="设置登录密码" />
        <div class="field-hint">8–64 个字符，请勿使用过于简单或与其他网站相同的密码。</div>
      </el-form-item>
      <el-form-item label="确认密码" prop="confirmPassword">
        <el-input v-model="form.confirmPassword" type="password" autocomplete="new-password" show-password placeholder="再次输入密码" />
        <div class="field-hint">请再次输入相同密码。</div>
      </el-form-item>
      <el-button native-type="submit" type="primary" :loading="loading" :disabled="loading" class="submit-button">
        注册
      </el-button>
    </el-form>

    <template #foot>
      已有账号？<router-link to="/login">去登录</router-link>
    </template>
  </AuthShell>
</template>

<style scoped>
.field-hint {
  margin-top: 5px;
  font-size: 12px;
  line-height: 1.55;
  color: var(--text-muted);
}
</style>
