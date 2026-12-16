<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'

import AuthShell from '../../layouts/AuthShell.vue'
import { useAuthStore } from '../../stores/auth'
import { safePostLoginTarget } from '../../router/roleNavigation'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const loading = ref(false)
const formRef = ref()
const rules = {
  usernameOrEmail: [{ required: true, whitespace: true, message: '请输入用户名或邮箱', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }]
}
const form = ref({
  usernameOrEmail: '',
  password: ''
})

async function handleSubmit() {
  if (loading.value) return
  loading.value = true
  try {
    const valid = await formRef.value.validate().catch(() => false)
    if (!valid) return
    const session = await authStore.login(form.value)
    ElMessage.success('登录成功')
    router.push(safePostLoginTarget(route.query.redirect, session.user.role))
  } catch (error) {
    ElMessage.error(error.response?.data?.message || '登录失败')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <AuthShell title="登录" subtitle="用用户名或邮箱登录，继续维护你的档案与公开主页。">
    <el-form ref="formRef" :model="form" :rules="rules" label-position="top" @submit.prevent="handleSubmit">
      <el-form-item label="用户名或邮箱" prop="usernameOrEmail">
        <el-input v-model="form.usernameOrEmail" autocomplete="username" placeholder="请输入用户名或邮箱" />
      </el-form-item>
      <el-form-item label="密码" prop="password">
        <el-input v-model="form.password" type="password" autocomplete="current-password" show-password placeholder="请输入密码" />
      </el-form-item>
      <el-button native-type="submit" type="primary" :loading="loading" :disabled="loading" class="submit-button">
        登录
      </el-button>
    </el-form>

    <template #foot>
      还没有账号？<router-link to="/register">去注册</router-link>
    </template>
  </AuthShell>
</template>
