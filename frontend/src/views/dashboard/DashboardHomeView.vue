<script setup>
import { Calendar, Camera, Collection, Download, Lock, MagicStick, Notebook, Upload } from '@element-plus/icons-vue'
import { computed, onMounted, ref } from 'vue'

import { listRecord } from '../../services/academicRecords'
import { listBlock } from '../../services/profileBlocks'
import { getTeacherProfile } from '../../services/teacherProfile'
import { useAuthStore } from '../../stores/auth'

const authStore = useAuthStore()

const profile = ref(null)
const stats = ref({})
const loadingStats = ref(true)

function profileFilled(p) {
  return Boolean(p && p.displayName && (p.title || p.department))
}

const trackDefs = [
  { key: 'profile', label: '基本资料', to: '/dashboard/profile', load: loadProfileTrack },
  { key: 'academicQualifications', label: '学历', to: '/dashboard/academic-qualifications', load: () => countBlock('academicQualifications') },
  { key: 'teachingAreas', label: '教学方向', to: '/dashboard/teaching-areas', load: () => countBlock('teachingAreas') },
  { key: 'researchAreas', label: '研究方向', to: '/dashboard/research-areas', load: () => countBlock('researchAreas') },
  { key: 'professionalServices', label: '专业服务', to: '/dashboard/professional-services', load: () => countBlock('professionalServices') },
  { key: 'workingExperiences', label: '工作经历', to: '/dashboard/working-experiences', load: () => countBlock('workingExperiences') },
  { key: 'papers', label: '学术论文', to: '/dashboard/papers', load: () => countRecord('papers') },
  { key: 'patents', label: '专利', to: '/dashboard/patents', load: () => countRecord('patents') },
  { key: 'certificates', label: '证书', to: '/dashboard/certificates', load: () => countRecord('certificates') },
  { key: 'projects', label: '科研项目', to: '/dashboard/projects', load: () => countRecord('projects') },
  { key: 'teachingCourses', label: '授课记录', to: '/dashboard/teaching-courses', load: () => countRecord('teachingCourses') }
]

// tone 与侧栏分组同一套语义：墨=资料本身，金=成果，青瓷=录入与导出，藕荷=对外与协作
const entries = [
  { title: '基本资料', desc: '姓名、职称、院系、联系方式与个人简介', to: '/dashboard/profile', icon: Notebook, tone: 'ink' },
  { title: '学术成果', desc: '论文、专利、证书、项目与授课记录', to: '/dashboard/papers', icon: Collection, tone: 'gold' },
  { title: 'BibTeX 导入', desc: '用 .bib 文件一次补入多条论文', to: '/dashboard/bibtex-import', icon: Upload, tone: 'celadon' },
  { title: '扫描件识别', desc: '上传证书或佐证扫描件，识别后确认入库', to: '/dashboard/ocr', icon: Camera, tone: 'celadon' },
  { title: '简介生成', desc: '用已填资料生成公开简介的文字初稿', to: '/dashboard/ai-generation', icon: MagicStick, tone: 'plum' },
  { title: '导出归档', desc: '按模板导出 Excel 或 Word 版档案', to: '/dashboard/export', icon: Download, tone: 'celadon' },
  { title: '资料授权', desc: '决定谁能看、能否下载、能否用于 AI', to: '/dashboard/access', icon: Lock, tone: 'plum' },
  { title: '课表与空闲', desc: '导入课表，查询多人公共空闲时段', to: '/dashboard/timetable-sync', icon: Calendar, tone: 'plum' }
]

const now = new Date()
const hour = now.getHours()

const displayName = computed(() => authStore.user?.displayName || authStore.user?.username || '老师')
const greeting = computed(() => {
  if (hour < 5) return '夜深了'
  if (hour < 11) return '上午好'
  if (hour < 13) return '中午好'
  if (hour < 18) return '下午好'
  return '晚上好'
})
const dateText = computed(() => {
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  return `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日 ${weekdays[now.getDay()]}`
})
const roleText = computed(() => (authStore.user?.role === 'SUPER_ADMIN' ? '管理员' : '教师'))

const publicLink = computed(() => {
  const p = profile.value
  return p?.publicEnabled && p?.publicSlug ? `/profiles/${p.publicSlug}` : null
})

const totalTracks = trackDefs.length
const knownTracks = computed(() => trackDefs.filter(item => stats.value[item.key]?.state === 'ok'))
const filledTracks = computed(() => knownTracks.value.filter(item => stats.value[item.key].value > 0))
const missingTracks = computed(() => knownTracks.value.filter(item => !stats.value[item.key].value))
const unknownCount = computed(() => totalTracks - knownTracks.value.length)
const missingPreview = computed(() => missingTracks.value.slice(0, 6))
const percent = computed(() => Math.round((filledTracks.value.length / totalTracks) * 100))

async function loadProfileTrack() {
  const data = await getTeacherProfile()
  profile.value = data
  return profileFilled(data) ? 1 : 0
}

async function countBlock(type) {
  const list = await listBlock(type)
  return list.length
}

async function countRecord(type) {
  const list = await listRecord(type)
  return list.length
}

async function loadDashboard() {
  loadingStats.value = true
  const results = await Promise.allSettled(trackDefs.map(item => item.load()))

  const next = {}
  results.forEach((result, index) => {
    next[trackDefs[index].key] = result.status === 'fulfilled'
      ? { state: 'ok', value: result.value }
      : { state: 'unknown' }
  })
  stats.value = next
  loadingStats.value = false
}

onMounted(loadDashboard)
</script>

<template>
  <section class="page-panel">
    <header class="hub-header">
      <div>
        <h2>{{ greeting }}，{{ displayName }}</h2>
        <p class="hub-meta">
          {{ dateText }} · {{ roleText }}
          <span v-if="publicLink" class="pill pill-celadon">公开简介已开启</span>
          <span v-else-if="profile" class="meta-off">· 公开简介未开启</span>
        </p>
      </div>
      <RouterLink v-if="publicLink" class="hub-link" :to="publicLink" target="_blank" rel="noopener">
        查看公开简介
      </RouterLink>
      <RouterLink v-else-if="profile" class="hub-link" to="/dashboard/profile">
        去开启公开简介
      </RouterLink>
    </header>

    <section class="status">
      <p class="status-head">
        资料已填写 <strong>{{ filledTracks.length }}</strong> / {{ totalTracks }} 项
        <span v-if="unknownCount" class="status-unknown">· {{ unknownCount }} 项暂未读取</span>
      </p>
      <div class="bar" :class="{ 'is-complete': percent === 100 }" role="progressbar" :aria-valuenow="filledTracks.length" aria-valuemin="0" :aria-valuemax="totalTracks">
        <span :style="{ width: percent + '%' }"></span>
      </div>
      <p v-if="loadingStats" class="status-note">正在读取档案状态…</p>
      <p v-else-if="missingTracks.length" class="status-note">
        <span class="note-label">还没填</span>
        <template v-for="(item, index) in missingPreview" :key="item.key">
          <RouterLink :to="item.to">{{ item.label }}</RouterLink>
          <span v-if="index < missingPreview.length - 1" class="note-sep">、</span>
        </template>
        <span v-if="missingTracks.length > missingPreview.length" class="note-more">
          ，共 {{ missingTracks.length }} 项
        </span>
      </p>
      <p v-else-if="knownTracks.length" class="status-note">资料已填满，可以检查公开简介展示哪些字段。</p>
    </section>

    <section class="hub-section">
      <h3>常用入口</h3>
      <ul class="entry-grid">
        <li v-for="entry in entries" :key="entry.to">
          <RouterLink :to="entry.to">
            <span class="entry-icon" :class="`tone-${entry.tone}`" aria-hidden="true">
              <el-icon><component :is="entry.icon" /></el-icon>
            </span>
            <span class="entry-body">
              <span class="entry-title">{{ entry.title }}</span>
              <span class="entry-desc">{{ entry.desc }}</span>
            </span>
          </RouterLink>
        </li>
      </ul>
    </section>
  </section>
</template>

<style scoped>
.hub-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px 24px;
  margin-bottom: 28px;
}

.hub-header h2 {
  margin: 0 0 8px;
  font-size: 24px;
  font-weight: 700;
}

.hub-header p {
  margin: 0;
  color: var(--text-muted);
  line-height: 1.7;
}

/* 只有“已开启”值得上色；未开启保持中性文字，避免两个色块对撞 */
.pill {
  margin-left: 6px;
  vertical-align: 1px;
}

.meta-off {
  color: var(--text-muted);
}

.hub-link {
  flex: 0 0 auto;
  margin-top: 4px;
  font-size: 14px;
  color: var(--link);
  text-decoration: none;
  border-bottom: 1px solid transparent;
}

.hub-link:hover {
  border-bottom-color: var(--link);
}

.status {
  padding: 18px 20px;
  background: var(--surface-subtle);
  border: 1px solid var(--border);
  border-radius: 6px;
  margin-bottom: 32px;
}

.status-head {
  margin: 0;
  font-size: 14px;
  color: var(--text-body);
}

.status-head strong {
  font-size: 17px;
  color: var(--text-strong);
}

.status-unknown {
  color: var(--text-muted);
}

.bar {
  height: 6px;
  margin: 10px 0 10px;
  background: var(--border);
  border-radius: 3px;
  overflow: hidden;
}

.bar span {
  display: block;
  height: 100%;
  background: var(--ink-academic);
  transition: width 0.4s ease, background-color 0.4s ease;
}

/* 填满才转金：把金色留给“完成”这一件事 */
.bar.is-complete span {
  background: var(--gold-academic);
}

.status-note {
  margin: 0;
  font-size: 13px;
  line-height: 1.8;
  color: var(--text-muted);
}

.status-note a {
  color: var(--link);
  text-decoration: none;
}

.note-label {
  margin-right: 6px;
  color: var(--text-muted);
}

.note-sep,
.note-more {
  color: var(--text-muted);
}

.status-note a:hover {
  border-bottom: 1px solid var(--link);
}

.hub-section h3 {
  margin: 0 0 6px;
  font-size: 16px;
  font-weight: 600;
}

.entry-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 44px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.entry-grid li {
  border-top: 1px solid var(--border);
}

.entry-grid a {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px 0;
  text-decoration: none;
}

.entry-icon {
  flex: 0 0 auto;
  width: 30px;
  height: 30px;
  margin-top: 1px;
  display: grid;
  place-items: center;
  border-radius: 7px;
  font-size: 16px;
}

.entry-icon .el-icon {
  font-size: 16px;
}

/* 四色都取“浅底 + 深字”，彼此明度一致；纯金只做底色不做字 */
.tone-ink {
  color: var(--ink-academic);
  background: var(--ink-soft);
}

.tone-gold {
  color: var(--gold-deep);
  background: var(--gold-soft);
}

.tone-celadon {
  color: var(--celadon);
  background: var(--celadon-soft);
}

.tone-plum {
  color: var(--plum);
  background: var(--plum-soft);
}

.entry-body {
  display: block;
  min-width: 0;
}

.entry-title {
  display: block;
  font-size: 15px;
  font-weight: 600;
  color: var(--text-strong);
}

.entry-desc {
  display: block;
  margin-top: 4px;
  font-size: 13px;
  line-height: 1.6;
  color: var(--text-muted);
}

.entry-grid a:hover .entry-title {
  color: var(--link);
}

.entry-grid a:focus-visible {
  outline: 2px solid var(--link);
  outline-offset: 2px;
}

@media (max-width: 900px) {
  .entry-grid {
    grid-template-columns: 1fr;
    gap: 0;
  }
}

@media (max-width: 720px) {
  .hub-header h2 {
    font-size: 20px;
  }

  .status {
    padding: 14px 16px;
  }
}
</style>
