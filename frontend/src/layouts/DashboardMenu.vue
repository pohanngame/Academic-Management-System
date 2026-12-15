<script setup>
import {
  Briefcase,
  Calendar,
  Collection,
  Connection,
  DataAnalysis,
  Download,
  Files,
  Monitor,
  Notebook,
  OfficeBuilding,
  Reading,
  Refresh,
  Setting,
  User
} from '@element-plus/icons-vue'
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { moduleAccentFor } from './dashboardLayoutRules'
import { homeRouteForRole } from '../router/roleNavigation'
import { useAuthStore } from '../stores/auth'

defineProps({
  collapse: { type: Boolean, default: false }
})
const emit = defineEmits(['navigate'])

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const menuRef = ref()

const activeMenu = computed(() => route.path)
const homeRoute = computed(() => homeRouteForRole(authStore.user?.role))
const isTeacher = computed(() => authStore.user?.role !== 'SUPER_ADMIN')
const organizationPath = '/dashboard/admin/organization'

/* 分组折叠后，靠模块色反查当前路由属于哪一组，避免再维护一份路径映射表 */
const ACCENT_TO_GROUP = {
  '--ink-academic': 'grp-ink',
  '--gold-academic': 'grp-gold',
  '--celadon': 'grp-celadon',
  '--plum': 'grp-plum'
}
const activeGroup = computed(() => ACCENT_TO_GROUP[moduleAccentFor(route.path)] || null)

/* default-openeds 只在初始化时生效，路由变化后要显式展开当前分组 */
watch(activeGroup, (group) => {
  if (!group) return
  nextTick(() => menuRef.value?.open(group))
}, { immediate: true })

// 教师映射入口复用“专业与业务角色”页面，不新建路由。
function openTeacherMapping() {
  if (route.path !== organizationPath) {
    router.push(organizationPath)
  }
}
</script>

<template>
  <el-menu
    ref="menuRef"
    router
    :default-active="activeMenu"
    :default-openeds="activeGroup ? [activeGroup] : []"
    :collapse="collapse"
    :collapse-transition="false"
    @select="emit('navigate')"
  >
    <el-menu-item :index="homeRoute">
      <el-icon><User /></el-icon>
      <template #title>{{ isTeacher ? '工作台' : '管理首页' }}</template>
    </el-menu-item>

    <el-sub-menu v-if="isTeacher" index="grp-ink" class="grp grp-ink">
      <template #title>
        <el-icon><Notebook /></el-icon>
        <span>简介资料</span>
      </template>
      <el-menu-item index="/dashboard/profile">
        <el-icon><Notebook /></el-icon>
        <template #title>教师资料</template>
      </el-menu-item>
      <el-menu-item index="/dashboard/academic-qualifications">
        <el-icon><Collection /></el-icon>
        <template #title>学历</template>
      </el-menu-item>
      <el-menu-item index="/dashboard/teaching-areas">
        <el-icon><Reading /></el-icon>
        <template #title>教学方向</template>
      </el-menu-item>
      <el-menu-item index="/dashboard/research-areas">
        <el-icon><DataAnalysis /></el-icon>
        <template #title>研究方向</template>
      </el-menu-item>
      <el-menu-item index="/dashboard/professional-services">
        <el-icon><Briefcase /></el-icon>
        <template #title>专业服务</template>
      </el-menu-item>
      <el-menu-item index="/dashboard/working-experiences">
        <el-icon><OfficeBuilding /></el-icon>
        <template #title>工作经历</template>
      </el-menu-item>
    </el-sub-menu>

    <el-sub-menu v-if="isTeacher" index="grp-gold" class="grp grp-gold">
      <template #title>
        <el-icon><Collection /></el-icon>
        <span>学术成果</span>
      </template>
      <el-menu-item index="/dashboard/projects">
        <el-icon><Briefcase /></el-icon>
        <template #title>科研项目</template>
      </el-menu-item>
      <el-menu-item index="/dashboard/teaching-courses">
        <el-icon><Reading /></el-icon>
        <template #title>授课记录</template>
      </el-menu-item>
      <el-menu-item index="/dashboard/papers">
        <el-icon><Notebook /></el-icon>
        <template #title>论文成果</template>
      </el-menu-item>
      <el-menu-item index="/dashboard/bibtex-import">
        <el-icon><Notebook /></el-icon>
        <template #title>BibTeX 导入</template>
      </el-menu-item>
      <el-menu-item index="/dashboard/ocr">
        <el-icon><Files /></el-icon>
        <template #title>OCR 识别</template>
      </el-menu-item>
      <el-menu-item index="/dashboard/patents">
        <el-icon><DataAnalysis /></el-icon>
        <template #title>专利</template>
      </el-menu-item>
      <el-menu-item index="/dashboard/certificates">
        <el-icon><Collection /></el-icon>
        <template #title>证书</template>
      </el-menu-item>
    </el-sub-menu>

    <el-sub-menu v-if="isTeacher" index="grp-celadon" class="grp grp-celadon">
      <template #title>
        <el-icon><Download /></el-icon>
        <span>导出与共享</span>
      </template>
      <el-menu-item index="/dashboard/export">
        <el-icon><Download /></el-icon>
        <template #title>导出</template>
      </el-menu-item>
      <el-menu-item index="/dashboard/ai-generation">
        <el-icon><DataAnalysis /></el-icon>
        <template #title>AI 生成</template>
      </el-menu-item>
      <el-menu-item index="/dashboard/ai-settings">
        <el-icon><Setting /></el-icon>
        <template #title>AI 模型设置</template>
      </el-menu-item>
      <el-menu-item index="/dashboard/access">
        <el-icon><Files /></el-icon>
        <template #title>资料访问与授权</template>
      </el-menu-item>
    </el-sub-menu>

    <el-sub-menu index="grp-plum" class="grp grp-plum">
      <template #title>
        <el-icon><Calendar /></el-icon>
        <span>课表</span>
      </template>
      <el-menu-item index="/dashboard/timetable-sync">
        <el-icon><Refresh /></el-icon>
        <template #title>课表同步</template>
      </el-menu-item>
      <el-menu-item index="/dashboard/timetable-common-free">
        <el-icon><Calendar /></el-icon>
        <template #title>公共空闲查询</template>
      </el-menu-item>
    </el-sub-menu>

    <el-menu-item-group v-if="!isTeacher" title="系统管理" class="grp">
      <el-menu-item index="/dashboard/admin">
        <el-icon><Monitor /></el-icon>
        <template #title>系统管理</template>
      </el-menu-item>
      <el-menu-item :index="organizationPath">
        <el-icon><OfficeBuilding /></el-icon>
        <template #title>专业与业务角色</template>
      </el-menu-item>
      <!-- 教师映射入口复用同一页面：index 必须与上一项不同，否则两项同时高亮。 -->
      <el-menu-item
        :index="`${organizationPath}#teacher-mapping`"
        :data-path="organizationPath"
        @click="openTeacherMapping"
      >
        <el-icon><Connection /></el-icon>
        <template #title>课表教师映射</template>
      </el-menu-item>
    </el-menu-item-group>
  </el-menu>
</template>
