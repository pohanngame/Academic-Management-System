<script setup>
import { ArrowLeft, ArrowRight, Menu as MenuIcon, SwitchButton } from '@element-plus/icons-vue'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { homeRouteForRole } from '../router/roleNavigation'
import { useAuthStore } from '../stores/auth'
import DashboardMenu from './DashboardMenu.vue'
import {
  clampSidebarWidth,
  readSidebarCollapsed,
  readSidebarWidth,
  saveSidebarCollapsed,
  saveSidebarWidth,
  moduleAccentFor,
  sidebarWidth,
  SIDEBAR_COLLAPSED_WIDTH,
  SIDEBAR_COLLAPSED_KEY,
  SIDEBAR_EXPANDED_DEFAULT,
  SIDEBAR_EXPANDED_MAX,
  SIDEBAR_EXPANDED_MIN,
  SIDEBAR_WIDTH_KEY
} from './dashboardLayoutRules'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

// 品牌标识放在 public/brand/logo.svg：换 logo 时只替换该文件，不需要改代码。
const brandLogo = `${import.meta.env.BASE_URL}brand/logo.svg`

const collapsed = ref(readSidebarCollapsed(localStorage.getItem(SIDEBAR_COLLAPSED_KEY)))
const expandedWidth = ref(readSidebarWidth(localStorage.getItem(SIDEBAR_WIDTH_KEY), window.innerWidth))
const smallScreen = ref(window.matchMedia('(max-width: 720px)').matches)
const resizing = ref(false)
const drawerOpen = ref(false)

const asideWidth = computed(() => sidebarWidth(collapsed.value, expandedWidth.value))
const resizerLeft = computed(() => (collapsed.value ? SIDEBAR_COLLAPSED_WIDTH : expandedWidth.value) + 'px')
const homeRoute = computed(() => homeRouteForRole(authStore.user?.role))

// 页面顶边取所属模块的色，和侧栏分组的色点对上，扫一眼就知道在哪一科。
const moduleAccent = computed(() => {
  const token = moduleAccentFor(route.path)
  return token ? `var(${token})` : null
})

let mediaQuery
let dragState = null

function toggleSidebar() {
  collapsed.value = !collapsed.value
  saveSidebarCollapsed(collapsed.value)
}

function updateSmallScreen(event) {
  smallScreen.value = event.matches
  if (!event.matches) {
    drawerOpen.value = false
  }
}

function clampToViewport() {
  expandedWidth.value = clampSidebarWidth(expandedWidth.value, window.innerWidth)
}

function startResize(event) {
  if (collapsed.value || (event.button !== undefined && event.button !== 0)) {
    return
  }
  dragState = {
    pointerId: event.pointerId,
    startX: event.clientX,
    startWidth: expandedWidth.value
  }
  resizing.value = true
  event.currentTarget.setPointerCapture?.(event.pointerId)
  document.body.style.userSelect = 'none'
  document.body.style.cursor = 'col-resize'
  event.preventDefault()
}

function moveResize(event) {
  if (!dragState) {
    return
  }
  const delta = event.clientX - dragState.startX
  expandedWidth.value = clampSidebarWidth(dragState.startWidth + delta, window.innerWidth)
}

function endResize() {
  if (!dragState) {
    return
  }
  dragState = null
  resizing.value = false
  document.body.style.userSelect = ''
  document.body.style.cursor = ''
  saveSidebarWidth(expandedWidth.value)
}

function resetWidth() {
  expandedWidth.value = clampSidebarWidth(SIDEBAR_EXPANDED_DEFAULT, window.innerWidth)
  saveSidebarWidth(expandedWidth.value)
}

function handleSeparatorKeydown(event) {
  const step = event.shiftKey ? 32 : 8
  const limits = { min: SIDEBAR_EXPANDED_MIN, max: clampSidebarWidth(SIDEBAR_EXPANDED_MAX, window.innerWidth) }
  let next = expandedWidth.value
  if (event.key === 'ArrowLeft') {
    next -= step
  } else if (event.key === 'ArrowRight') {
    next += step
  } else if (event.key === 'Home') {
    next = limits.min
  } else if (event.key === 'End') {
    next = limits.max
  } else if (event.key === 'Enter' || event.key === ' ') {
    toggleSidebar()
    event.preventDefault()
    return
  } else {
    return
  }
  event.preventDefault()
  expandedWidth.value = clampSidebarWidth(next, window.innerWidth)
  saveSidebarWidth(expandedWidth.value)
}

onMounted(() => {
  mediaQuery = window.matchMedia('(max-width: 720px)')
  updateSmallScreen(mediaQuery)
  mediaQuery.addEventListener('change', updateSmallScreen)
  window.addEventListener('resize', clampToViewport)
})

onBeforeUnmount(() => {
  mediaQuery?.removeEventListener('change', updateSmallScreen)
  window.removeEventListener('resize', clampToViewport)
})

function handleLogout() {
  authStore.logout()
  router.push('/login')
}
</script>

<template>
  <el-container class="dashboard-layout" :class="{ 'is-resizing': resizing }">
    <el-aside
      v-if="!smallScreen"
      class="sidebar"
      :class="{ 'is-collapsed': collapsed }"
      :width="asideWidth"
    >
      <div class="sidebar-header">
        <button
          v-if="collapsed"
          type="button"
          class="brand is-rail"
          aria-label="展开菜单"
          title="展开菜单"
          @click="toggleSidebar"
        >
          <img class="brand-logo" :src="brandLogo" alt="" />
          <el-icon class="rail-hint" aria-hidden="true"><ArrowRight /></el-icon>
        </button>
        <router-link v-else class="brand" :to="homeRoute">
          <img class="brand-logo" :src="brandLogo" alt="" />
          <span class="brand-text">学术档案</span>
        </router-link>
        <el-tooltip v-if="!collapsed" content="收起菜单" placement="right">
          <el-button
            class="collapse-button"
            text
            :icon="ArrowLeft"
            aria-label="收起菜单"
            @click="toggleSidebar"
          />
        </el-tooltip>
      </div>

      <div class="sidebar-menu">
        <DashboardMenu :collapse="collapsed" />
      </div>
    </el-aside>

    <div
      v-if="!smallScreen"
      class="sidebar-resizer"
      :class="{ 'is-disabled': collapsed }"
      :style="{ left: resizerLeft }"
      role="separator"
      aria-orientation="vertical"
      :aria-label="'侧边栏宽度 ' + expandedWidth + ' 像素，可用左右方向键调整'"
      :aria-valuenow="expandedWidth"
      :aria-valuemin="SIDEBAR_EXPANDED_MIN"
      :aria-valuemax="SIDEBAR_EXPANDED_MAX"
      :tabindex="collapsed ? -1 : 0"
      title="拖动调整侧边栏宽度，双击恢复默认"
      @pointerdown="startResize"
      @pointermove="moveResize"
      @pointerup="endResize"
      @pointercancel="endResize"
      @lostpointercapture="endResize"
      @dblclick="resetWidth"
      @keydown="handleSeparatorKeydown"
    >
      <span class="grip" aria-hidden="true"></span>
    </div>

    <el-container class="main-shell">
      <el-header class="topbar">
        <div class="topbar-leading">
          <el-button
            v-if="smallScreen"
            class="menu-trigger"
            text
            :icon="MenuIcon"
            aria-label="打开菜单"
            @click="drawerOpen = true"
          />
          <div class="current-user">
            <strong>{{ authStore.user?.displayName || authStore.user?.username }}</strong>
            <span>{{ authStore.user?.email }}</span>
          </div>
        </div>
        <el-button :icon="SwitchButton" @click="handleLogout">退出</el-button>
      </el-header>
      <el-main class="content" :style="moduleAccent ? { '--module-accent': moduleAccent } : null">
        <router-view />
      </el-main>
    </el-container>

    <el-drawer
      v-model="drawerOpen"
      class="nav-drawer"
      direction="ltr"
      size="264px"
      :with-header="false"
    >
      <div class="drawer-brand">
        <img class="brand-logo" :src="brandLogo" alt="" />
        <span class="brand-text">学术档案</span>
      </div>
      <DashboardMenu @navigate="drawerOpen = false" />
    </el-drawer>
  </el-container>
</template>

<style scoped>
.dashboard-layout {
  position: relative;
  width: 100%;
  height: 100vh;
  height: 100dvh;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}

.sidebar {
  height: 100%;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
  background: var(--surface);
  border-right: 1px solid var(--border);
  transition: width 0.18s ease;
}

.is-resizing .sidebar {
  transition: none;
}

.sidebar-header {
  height: 64px;
  flex: 0 0 64px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
  padding: 0 8px 0 16px;
  border-bottom: 1px solid var(--border);
}

.sidebar.is-collapsed .sidebar-header {
  padding: 0;
  justify-content: center;
}

.brand {
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  text-decoration: none;
  color: var(--ink-academic);
  cursor: pointer;
}

.brand.is-rail {
  position: relative;
  width: 100%;
  height: 100%;
  justify-content: center;
  border-radius: 0;
}

.brand.is-rail:hover {
  background: var(--surface-hover);
}

.rail-hint {
  position: absolute;
  inset: 0;
  margin: auto;
  width: 16px;
  height: 16px;
  color: var(--ink-academic);
  opacity: 0;
  transition: opacity 0.16s ease;
}

.brand.is-rail:hover .brand-logo {
  opacity: 0;
}

.brand.is-rail:hover .rail-hint {
  opacity: 1;
}

.brand-logo {
  display: block;
  flex: 0 0 auto;
  width: 24px;
  height: 24px;
  transition: opacity 0.16s ease;
}

.brand-text {
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 0.04em;
  white-space: nowrap;
  color: var(--ink-academic);
}

.brand:focus-visible {
  outline: 2px solid var(--gold-academic);
  outline-offset: 2px;
  border-radius: 4px;
}

.collapse-button {
  flex: 0 0 auto;
  width: 28px;
  height: 28px;
  color: var(--text-muted);
}

.collapse-button:hover {
  color: var(--ink-academic);
}

.sidebar-menu {
  flex: 1;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  padding: 6px 0 10px;
}

/* 自绘细滚动条：Windows 默认滚动条带箭头，和整体质感不搭 */
.sidebar-menu::-webkit-scrollbar {
  width: 8px;
}

.sidebar-menu::-webkit-scrollbar-thumb {
  background: rgba(15, 58, 95, 0.18);
  border: 2px solid transparent;
  background-clip: content-box;
  border-radius: 4px;
}

.sidebar-menu::-webkit-scrollbar-thumb:hover {
  background: rgba(15, 58, 95, 0.32);
  background-clip: content-box;
}

.sidebar-menu::-webkit-scrollbar-track {
  background: transparent;
}

.sidebar.is-collapsed .sidebar-menu {
  padding: 6px 0 8px;
}

.sidebar.is-collapsed .sidebar-menu::-webkit-scrollbar {
  width: 0;
}

.sidebar-resizer {
  position: absolute;
  top: 0;
  bottom: 0;
  z-index: 12;
  width: 12px;
  margin-left: -6px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: col-resize;
  touch-action: none;
}

.sidebar-resizer::before {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  left: 5.5px;
  width: 1px;
  background: transparent;
  transition: background 0.15s ease, width 0.15s ease;
}

.sidebar-resizer:hover::before,
.dashboard-layout.is-resizing .sidebar-resizer::before {
  width: 2px;
  left: 5px;
  background: var(--gold-academic);
}

.sidebar-resizer .grip {
  position: relative;
  width: 4px;
  height: 34px;
  border-radius: 2px;
  background: var(--gold-academic);
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.9);
  opacity: 0;
  transition: opacity 0.15s ease;
}

.sidebar-resizer:hover .grip,
.dashboard-layout.is-resizing .sidebar-resizer .grip {
  opacity: 1;
}

.sidebar-resizer:focus-visible {
  outline: none;
}

.sidebar-resizer:focus-visible::before {
  width: 2px;
  left: 5px;
  background: var(--gold-academic);
}

.sidebar-resizer:focus-visible .grip {
  opacity: 1;
}

.sidebar-resizer.is-disabled {
  pointer-events: none;
  cursor: default;
}

.main-shell {
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}

.topbar {
  flex: 0 0 60px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 0 20px;
  background: var(--surface);
  border-bottom: 1px solid var(--border);
}

.topbar-leading {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.menu-trigger {
  flex: 0 0 auto;
  width: 32px;
  height: 32px;
  color: var(--ink-academic);
}

.current-user {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.current-user strong {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-strong);
}

.current-user span {
  font-size: 12px;
  color: var(--text-muted);
}

.content {
  min-width: 0;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  background: var(--app-bg);
}

.content::-webkit-scrollbar {
  width: 12px;
}

.content::-webkit-scrollbar-thumb {
  background: rgba(15, 58, 95, 0.16);
  border: 4px solid transparent;
  background-clip: content-box;
  border-radius: 6px;
}

.content::-webkit-scrollbar-thumb:hover {
  background: rgba(15, 58, 95, 0.3);
  background-clip: content-box;
}

.content::-webkit-scrollbar-track {
  background: transparent;
}

/* 侧边栏菜单：收敛 Element Plus 默认蓝，改用藏青 + 金色体系 */
.sidebar-menu :deep(.el-menu) {
  border-right: 0;
  background: transparent;
}

.sidebar-menu :deep(.el-menu-item) {
  height: 42px;
  line-height: 42px;
  margin: 2px 8px;
  padding: 0 12px;
  border-radius: 6px;
  font-size: 14px;
  color: var(--text-body);
}

.sidebar-menu :deep(.el-menu-item:hover) {
  background: var(--surface-hover);
  color: var(--ink-academic);
}

.sidebar-menu :deep(.el-menu-item.is-active) {
  background: var(--surface-active);
  color: var(--ink-academic);
  font-weight: 600;
}

.sidebar-menu :deep(.el-menu-item.is-active .el-icon) {
  color: var(--ink-academic);
}

.sidebar-menu :deep(.el-menu-item .el-icon) {
  margin-right: 10px;
  font-size: 17px;
  width: 17px;
}

.sidebar-menu :deep(.el-menu-item-group__title) {
  padding: 14px 20px 4px;
  font-size: 12px;
  line-height: 18px;
  color: var(--text-muted);
  letter-spacing: 0.06em;
}

/* 分组改成可折叠后，标题行的尺寸与菜单项保持一致，展开时才不跳 */
.sidebar-menu :deep(.el-sub-menu__title) {
  height: 42px;
  line-height: 42px;
  margin: 2px 8px;
  padding: 0 12px;
  border-radius: 6px;
  font-size: 14px;
  color: var(--text-body);
}

.sidebar-menu :deep(.el-sub-menu__title:hover) {
  background: var(--surface-hover);
  color: var(--ink-academic);
}

.sidebar-menu :deep(.el-sub-menu.is-active > .el-sub-menu__title) {
  color: var(--ink-academic);
  font-weight: 600;
}

.sidebar-menu :deep(.el-sub-menu .el-menu) {
  background: transparent;
}

.sidebar-menu :deep(.el-menu--collapse .el-sub-menu__title) {
  padding: 0 !important;
  justify-content: center;
}

.sidebar-menu :deep(.el-menu--collapse .el-sub-menu__title .el-icon) {
  margin-right: 0;
}

.sidebar-menu :deep(.el-menu--collapse) {
  width: 100%;
}

.sidebar-menu :deep(.el-menu--collapse .el-menu-item) {
  margin: 2px 8px;
  padding: 0 !important;
  justify-content: center;
}

/* 折叠态 Element Plus 会在菜单项里塞一层绝对定位的 tooltip 触发器，
   默认带 20px 内边距，64px 轨道放不下会把图标顶出可视区。 */
.sidebar-menu :deep(.el-menu--collapse .el-menu-item .el-menu-tooltip__trigger) {
  padding: 0;
  justify-content: center;
}

.sidebar-menu :deep(.el-menu--collapse .el-menu-item .el-icon) {
  margin-right: 0;
  font-size: 18px;
  width: 18px;
}

.sidebar.is-collapsed :deep(.el-menu-item-group__title) {
  display: none;
}

@media (max-width: 720px) {
  .topbar {
    padding: 0 12px;
  }

  .current-user span {
    display: none;
  }

  .content {
    padding: 12px;
  }
}
</style>

<style>
/* 分组色点：给折叠分组一个可扫读的层级，颜色只出现在 10px 的短横上 */
.sidebar-menu .grp .el-menu-item-group__title,
.nav-drawer .grp .el-menu-item-group__title,
.sidebar-menu .grp > .el-sub-menu__title,
.nav-drawer .grp > .el-sub-menu__title {
  display: flex;
  align-items: center;
  gap: 7px;
}

.sidebar-menu .grp .el-menu-item-group__title::before,
.nav-drawer .grp .el-menu-item-group__title::before,
.sidebar-menu .grp > .el-sub-menu__title::before,
.nav-drawer .grp > .el-sub-menu__title::before {
  content: '';
  flex: 0 0 auto;
  width: 10px;
  height: 2px;
  border-radius: 1px;
  background: var(--grp-dot, var(--border-strong));
}

.grp-ink {
  --grp-dot: var(--ink-academic);
}

.grp-gold {
  --grp-dot: var(--gold-academic);
}

.grp-celadon {
  --grp-dot: var(--celadon);
}

.grp-plum {
  --grp-dot: var(--plum);
}

/* 折叠成图标轨道时分组标题整行隐藏，色点自然一起消失 */

/* 抽屉挂载到 body，作用域样式拿不到，这里单独收敛。 */
.nav-drawer .el-drawer__body {
  padding: 0;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.nav-drawer .drawer-brand {
  display: flex;
  align-items: center;
  gap: 9px;
  height: 64px;
  flex: 0 0 64px;
  padding: 0 16px;
  border-bottom: 1px solid var(--border);
}

.nav-drawer .brand-logo {
  width: 24px;
  height: 24px;
  display: block;
}

.nav-drawer .brand-text {
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--ink-academic);
}

.nav-drawer .el-menu {
  border-right: 0;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 6px 0 10px;
}

.nav-drawer .el-menu-item {
  height: 42px;
  line-height: 42px;
  margin: 2px 8px;
  padding: 0 12px;
  border-radius: 6px;
  font-size: 14px;
  color: var(--text-body);
}

.nav-drawer .el-menu-item:hover {
  background: var(--surface-hover);
  color: var(--ink-academic);
}

.nav-drawer .el-menu-item.is-active {
  background: var(--surface-active);
  color: var(--ink-academic);
  font-weight: 600;
}

.nav-drawer .el-menu-item .el-icon {
  margin-right: 10px;
  font-size: 17px;
  width: 17px;
}

.nav-drawer .el-menu-item-group__title {
  padding: 14px 20px 4px;
  font-size: 12px;
  line-height: 18px;
  color: var(--text-muted);
  letter-spacing: 0.06em;
}
</style>
