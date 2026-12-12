<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'

import { homeRouteForRole } from '../router/roleNavigation'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const authStore = useAuthStore()

const homeTarget = computed(() => {
  if (!authStore.isAuthenticated) {
    return { path: '/', label: '回到首页' }
  }
  return {
    path: homeRouteForRole(authStore.user?.role),
    label: authStore.user?.role === 'SUPER_ADMIN' ? '回到系统管理' : '回到工作台'
  }
})

function goBack() {
  if (window.history.length > 1) {
    router.back()
    return
  }
  router.push(homeTarget.value.path)
}
</script>

<template>
  <main class="not-found">
    <section class="message">
      <p class="code">404</p>
      <h1>页面不存在</h1>
      <p class="detail">
        地址可能拼写有误，或该页面已不再提供。如果当前已登录，也可能没有访问这一页的权限。
      </p>
      <div class="actions">
        <el-button type="primary" @click="router.push(homeTarget.path)">
          {{ homeTarget.label }}
        </el-button>
        <el-button text @click="goBack">返回上一页</el-button>
      </div>
    </section>
  </main>
</template>

<style scoped>
.not-found {
  min-height: 100vh;
  display: flex;
  align-items: center;
  padding: 48px 24px;
  background: var(--app-bg);
}

.message {
  width: 100%;
  max-width: 560px;
  margin: 0 auto;
}

.code {
  margin: 0;
  font-size: 56px;
  font-weight: 700;
  line-height: 1;
  letter-spacing: -0.02em;
  color: var(--text-muted);
}

h1 {
  margin: 14px 0 10px;
  font-size: 22px;
  font-weight: 700;
  color: var(--text-strong);
}

.detail {
  margin: 0;
  max-width: 52ch;
  color: var(--text-body);
  line-height: 1.7;
}

.actions {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 24px;
}

@media (max-width: 720px) {
  .not-found {
    padding: 32px 20px;
  }

  .code {
    font-size: 44px;
  }
}
</style>
