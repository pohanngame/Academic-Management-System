import { createRouter, createWebHistory } from 'vue-router'

import { useAuthStore } from '../stores/auth'
import {
  homeRouteForRole,
  isDashboardPathAllowed
} from './roleNavigation'

// 路由级懒加载：首屏只下载登录/落地页所需代码，其余视图按需加载
const DashboardLayout = () => import('../layouts/DashboardLayout.vue')
const HomeView = () => import('../views/HomeView.vue')
const LoginView = () => import('../views/auth/LoginView.vue')
const NotFoundView = () => import('../views/NotFoundView.vue')
const RegisterView = () => import('../views/auth/RegisterView.vue')
const AcademicRecordListView = () => import('../views/achievements/AcademicRecordListView.vue')
const AiGenerationView = () => import('../views/ai/AiGenerationView.vue')
const AiSettingsView = () => import('../views/ai/AiSettingsView.vue')
const AdminView = () => import('../views/admin/AdminView.vue')
const OrganizationView = () => import('../views/admin/OrganizationView.vue')
const AccessManagementView = () => import('../views/access/AccessManagementView.vue')
const BibtexImportView = () => import('../views/bibtex/BibtexImportView.vue')
const DashboardHomeView = () => import('../views/dashboard/DashboardHomeView.vue')
const ExportConfigView = () => import('../views/export/ExportConfigView.vue')
const OcrTaskView = () => import('../views/ocr/OcrTaskView.vue')
const ProfileBlockListView = () => import('../views/profileBlocks/ProfileBlockListView.vue')
const PublicProfileView = () => import('../views/public/PublicProfileView.vue')
const ProfileEditView = () => import('../views/teacher/ProfileEditView.vue')
const TimetableSyncView = () => import('../views/timetable/TimetableSyncView.vue')
const CommonFreeView = () => import('../views/timetable/CommonFreeView.vue')

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView
    },
    {
      path: '/login',
      name: 'login',
      component: LoginView,
      meta: { guestOnly: true }
    },
    {
      path: '/register',
      name: 'register',
      component: RegisterView,
      meta: { guestOnly: true }
    },
    {
      path: '/profiles/:slug',
      name: 'public-profile',
      component: PublicProfileView
    },
    {
      path: '/dashboard',
      component: DashboardLayout,
      meta: { requiresAuth: true },
      children: [
        {
          path: '',
          name: 'dashboard',
          component: DashboardHomeView
        },
        {
          path: 'profile',
          name: 'teacher-profile',
          component: ProfileEditView
        },
        {
          path: 'academic-qualifications',
          name: 'academic-qualifications',
          component: ProfileBlockListView,
          meta: { blockType: 'academicQualifications' }
        },
        {
          path: 'teaching-areas',
          name: 'teaching-areas',
          component: ProfileBlockListView,
          meta: { blockType: 'teachingAreas' }
        },
        {
          path: 'research-areas',
          name: 'research-areas',
          component: ProfileBlockListView,
          meta: { blockType: 'researchAreas' }
        },
        {
          path: 'professional-services',
          name: 'professional-services',
          component: ProfileBlockListView,
          meta: { blockType: 'professionalServices' }
        },
        {
          path: 'working-experiences',
          name: 'working-experiences',
          component: ProfileBlockListView,
          meta: { blockType: 'workingExperiences' }
        },
        {
          path: 'projects',
          name: 'projects',
          component: AcademicRecordListView,
          meta: { recordType: 'projects' }
        },
        {
          path: 'teaching-courses',
          name: 'teaching-courses',
          component: AcademicRecordListView,
          meta: { recordType: 'teachingCourses' }
        },
        {
          path: 'papers',
          name: 'papers',
          component: AcademicRecordListView,
          meta: { recordType: 'papers' }
        },
        {
          path: 'bibtex-import',
          name: 'bibtex-import',
          component: BibtexImportView
        },
        {
          path: 'ocr',
          name: 'ocr',
          component: OcrTaskView
        },
        {
          path: 'patents',
          name: 'patents',
          component: AcademicRecordListView,
          meta: { recordType: 'patents' }
        },
        {
          path: 'certificates',
          name: 'certificates',
          component: AcademicRecordListView,
          meta: { recordType: 'certificates' }
        },
        {
          path: 'export',
          name: 'export',
          component: ExportConfigView
        },
        {
          path: 'ai-generation',
          name: 'ai-generation',
          component: AiGenerationView
        },
        {
          path: 'ai-settings',
          name: 'ai-settings',
          component: AiSettingsView
        },
        {
          path: 'access',
          name: 'access-management',
          component: AccessManagementView
        },
        {
          path: 'timetable-sync',
          name: 'timetable-sync',
          component: TimetableSyncView
        },
        {
          path: 'timetable-common-free',
          name: 'timetable-common-free',
          component: CommonFreeView
        },
        {
          path: 'admin',
          name: 'admin',
          component: AdminView,
          meta: { requiredRole: 'SUPER_ADMIN' }
        },
        {
          path: 'admin/organization',
          name: 'admin-organization',
          component: OrganizationView,
          meta: { requiredRole: 'SUPER_ADMIN' }
        }
      ]
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: NotFoundView
    }
  ]
})

router.beforeEach(async (to) => {
  const authStore = useAuthStore()

  if (to.meta.requiresAuth || to.matched.some((record) => record.meta.requiresAuth)) {
    if (!authStore.isAuthenticated) {
      return { name: 'login', query: { redirect: to.fullPath } }
    }
    if (!authStore.user) {
      try {
        await authStore.fetchCurrentUser()
      } catch {
        authStore.clearSession()
        return { name: 'login', query: { redirect: to.fullPath } }
      }
    }
  }

  const requiredRole = to.matched.map((record) => record.meta.requiredRole).find(Boolean)
  if (requiredRole && authStore.user?.role !== requiredRole) {
    return homeRouteForRole(authStore.user?.role)
  }

  if (authStore.user && !isDashboardPathAllowed(to.path, authStore.user.role)) {
    return homeRouteForRole(authStore.user.role)
  }

  if (to.meta.guestOnly && authStore.isAuthenticated) {
    if (!authStore.user) {
      try {
        await authStore.fetchCurrentUser()
      } catch {
        authStore.clearSession()
        return true
      }
    }
    return homeRouteForRole(authStore.user?.role)
  }

  return true
})

export default router
