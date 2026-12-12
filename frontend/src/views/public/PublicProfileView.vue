<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'

import { getPublicProfile, publicAvatarUrl } from '../../services/publicProfiles'

const route = useRoute()
const loading = ref(false)
const notFound = ref(false)
const profileData = ref(null)

const brandLogo = `${import.meta.env.BASE_URL}brand/logo.svg`

const profile = computed(() => profileData.value?.profile || {})
const avatarUrl = computed(() => publicAvatarUrl(profile.value.avatarFileId))

const sections = computed(() => {
  if (!profileData.value) {
    return []
  }
  return [
    {
      key: 'academicQualifications',
      title: '学历',
      items: profileData.value.academicQualifications,
      formatter: formatAcademicQualification
    },
    {
      key: 'teachingAreas',
      title: '教学方向',
      items: profileData.value.teachingAreas,
      formatter: formatArea
    },
    {
      key: 'researchAreas',
      title: '研究方向',
      items: profileData.value.researchAreas,
      formatter: formatArea
    },
    {
      key: 'professionalServices',
      title: '专业服务',
      items: profileData.value.professionalServices,
      formatter: formatProfessionalService
    },
    {
      key: 'workingExperiences',
      title: '工作经历',
      items: profileData.value.workingExperiences,
      formatter: formatWorkingExperience
    },
    {
      key: 'projects',
      title: '科研项目',
      items: profileData.value.projects,
      formatter: formatProject
    },
    {
      key: 'teachingCourses',
      title: '授课',
      items: profileData.value.teachingCourses,
      formatter: formatTeachingCourse
    },
    {
      key: 'papers',
      title: '学术论文',
      items: profileData.value.papers,
      formatter: formatPaper
    },
    {
      key: 'patents',
      title: '专利',
      items: profileData.value.patents,
      formatter: formatPatent
    },
    {
      key: 'certificates',
      title: '证书',
      items: profileData.value.certificates,
      formatter: formatCertificate
    }
  ].filter((section) => section.items?.length)
})

async function loadPublicProfile() {
  loading.value = true
  notFound.value = false
  try {
    profileData.value = await getPublicProfile(route.params.slug)
  } catch (error) {
    if (error.response?.status === 404) {
      notFound.value = true
    }
  } finally {
    loading.value = false
  }
}

function formatRange(startDate, endDate) {
  if (startDate && endDate) {
    return `${startDate} - ${endDate}`
  }
  return startDate || endDate || ''
}

function details(...values) {
  return values.filter(Boolean).join(' | ')
}

function formatAcademicQualification(item) {
  return {
    title: details(item.degree, item.institution),
    meta: details(item.major, formatRange(item.startDate, item.endDate)),
    description: item.description
  }
}

function formatArea(item) {
  return {
    title: item.name,
    meta: '',
    description: item.description
  }
}

function formatProfessionalService(item) {
  return {
    title: item.title,
    meta: details(item.organization, item.role, formatRange(item.startDate, item.endDate)),
    description: item.description
  }
}

function formatWorkingExperience(item) {
  return {
    title: item.organization,
    meta: details(item.position, formatRange(item.startDate, item.endDate)),
    description: item.description
  }
}

function formatProject(item) {
  return {
    title: item.projectName,
    meta: details(item.source, item.role, item.status, formatRange(item.startDate, item.endDate)),
    description: item.description
  }
}

function formatTeachingCourse(item) {
  return {
    title: item.courseName,
    meta: details(item.semester, item.className, item.teachingTarget, item.hours ? `${item.hours} 学时` : ''),
    description: item.description
  }
}

function formatPaper(item) {
  return {
    title: item.title,
    meta: details(item.authors, item.publicationName, item.publishYear, item.doi ? `DOI: ${item.doi}` : ''),
    description: details(item.volume ? `Vol. ${item.volume}` : '', item.issue ? `No. ${item.issue}` : '', item.pages)
  }
}

function formatPatent(item) {
  return {
    title: item.patentName,
    meta: details(item.patentNumber, item.patentType, item.status, item.authorizationDate || item.applicationDate),
    description: details(item.inventors, item.description)
  }
}

function formatCertificate(item) {
  return {
    title: item.certificateName,
    meta: details(item.certificateType, item.issuingAuthority, item.issueDate),
    description: item.description
  }
}

onMounted(loadPublicProfile)
</script>

<template>
  <main class="public-profile-page" v-loading="loading">
    <section v-if="notFound" class="empty-state">
      <h1>未找到公开简介</h1>
      <p>该教师简介不存在，或当前未开启公开展示。</p>
    </section>

    <template v-else-if="profileData">
      <header class="profile-header">
        <div class="header-inner">
          <div class="brand-line">
            <img :src="brandLogo" alt="" />
            <span>学术档案</span>
          </div>
          <div class="identity-wrap">
            <div class="avatar-wrap">
              <img v-if="avatarUrl" :src="avatarUrl" :alt="`${profile.displayName}头像`" />
              <span v-else>{{ profile.displayName?.slice(0, 1) || '师' }}</span>
            </div>
            <div class="identity">
              <h1>{{ profile.displayName }}</h1>
              <div class="identity-line">
                <span v-if="profile.title">{{ profile.title }}</span>
                <span v-if="profile.department">{{ profile.department }}</span>
              </div>
              <dl class="contact-grid">
                <div v-if="profile.phone">
                  <dt>联系电话</dt>
                  <dd>{{ profile.phone }}</dd>
                </div>
                <div v-if="profile.office">
                  <dt>办公室</dt>
                  <dd>{{ profile.office }}</dd>
                </div>
                <div v-if="profile.profileEmail">
                  <dt>电子信箱</dt>
                  <dd>{{ profile.profileEmail }}</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </header>

      <div class="content-shell">
        <section v-if="profile.biography" class="content-section">
          <h2>个人简介</h2>
          <p class="biography">{{ profile.biography }}</p>
        </section>

        <section
          v-for="section in sections"
          :key="section.key"
          class="content-section"
        >
          <h2>{{ section.title }}</h2>
          <ul class="item-list">
            <li v-for="item in section.items" :key="item.id">
              <h3>{{ section.formatter(item).title }}</h3>
              <p v-if="section.formatter(item).meta" class="item-meta">
                {{ section.formatter(item).meta }}
              </p>
              <p v-if="section.formatter(item).description" class="item-desc">
                {{ section.formatter(item).description }}
              </p>
            </li>
          </ul>
        </section>
      </div>

      <footer class="profile-footer">
        <div class="footer-brand">
          <img :src="brandLogo" alt="" />
          <span>学术档案</span>
        </div>
        <p>本页内容由本人维护，以最新发布的版本为准。</p>
      </footer>
    </template>
  </main>
</template>

<style scoped>
.public-profile-page {
  height: 100vh;
  height: 100dvh;
  overflow-y: auto;
  overflow-x: hidden;
  display: flex;
  flex-direction: column;
  background: var(--app-bg);
  color: var(--text-strong);
}

.public-profile-page::-webkit-scrollbar {
  width: 12px;
}

.public-profile-page::-webkit-scrollbar-track {
  background: transparent;
}

.public-profile-page::-webkit-scrollbar-thumb {
  background: rgba(15, 58, 95, 0.2);
  background-clip: padding-box;
  border: 3px solid transparent;
  border-radius: 999px;
}

.public-profile-page::-webkit-scrollbar-thumb:hover {
  background: rgba(15, 58, 95, 0.34);
  background-clip: padding-box;
}

/* 页头：藏青满铺 + 金色收边，是全站唯一的彩色区 */
.profile-header {
  position: relative;
  flex: none;
  background-color: var(--ink-academic);
  background-image: radial-gradient(120% 150% at 8% -30%, rgba(201, 162, 39, 0.14) 0%, rgba(201, 162, 39, 0) 58%);
  color: var(--on-ink);
  border-bottom: 4px solid var(--gold-academic);
}

.header-inner {
  width: min(1120px, calc(100% - 40px));
  margin: 0 auto;
  padding: 22px 0 36px;
}

/* 刊头用排印而非小图标：20px 的标识压在藏青上会糊成一团 */
.brand-line {
  display: flex;
  align-items: center;
  gap: 9px;
  margin-bottom: 26px;
  color: var(--on-ink-label);
  font-size: 13px;
  letter-spacing: 0.16em;
}

/* 标识墨底与刊头同为 --ink-academic，方角自然融掉，只留金脊与三条白线；
   1px 淡白描边把方角的“形”勾回来，避免只剩几根散线 */
.brand-line img {
  width: 24px;
  height: 24px;
  border-radius: 4.5px;
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.13);
  display: block;
}

.identity-wrap {
  display: grid;
  grid-template-columns: 140px minmax(0, 1fr);
  gap: 30px;
  align-items: center;
}

.avatar-wrap {
  width: 140px;
  aspect-ratio: 1;
  overflow: hidden;
  border-radius: 6px;
  background: var(--surface-plate);
  display: grid;
  place-items: center;
  font-size: 52px;
  font-weight: 700;
  color: var(--ink-academic);
  box-shadow:
    0 0 0 3px rgba(255, 255, 255, 0.92),
    0 0 0 4px rgba(201, 162, 39, 0.7),
    0 12px 28px rgba(0, 0, 0, 0.22);
}

.avatar-wrap img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.identity h1 {
  margin: 0 0 12px;
  font-size: 36px;
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: 0.01em;
}

.identity-line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  font-size: 16px;
  color: var(--on-ink-muted);
}

.identity-line span + span::before {
  content: '·';
  margin-right: 10px;
  color: var(--gold-academic-strong);
}

.contact-grid {
  margin: 26px 0 0;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px 28px;
  max-width: 760px;
}

.contact-grid div {
  min-width: 0;
}

.contact-grid dt {
  margin-bottom: 6px;
  font-size: 12px;
  letter-spacing: 0.06em;
  color: var(--on-ink-label);
}

.contact-grid dd {
  margin: 0;
  font-size: 15px;
  color: var(--on-ink-soft);
  overflow-wrap: anywhere;
}

.content-shell {
  width: min(1120px, calc(100% - 40px));
  margin: 28px auto 0;
  display: grid;
  gap: 16px;
}

.content-section {
  padding: 26px 30px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  box-shadow: 0 1px 2px rgba(15, 58, 95, 0.05);
}

.content-section h2 {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0 0 18px;
  font-size: 18px;
  font-weight: 700;
  line-height: 1.3;
  color: var(--ink-academic);
}

.content-section h2::before {
  content: '';
  flex: none;
  width: 3px;
  height: 16px;
  border-radius: 2px;
  background: var(--gold-academic);
}

.biography {
  margin: 0;
  font-size: 15px;
  line-height: 1.85;
  color: var(--text-body);
  white-space: pre-wrap;
}

.item-list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.item-list li {
  padding: 16px 0;
  border-top: 1px solid var(--border-hairline);
}

.item-list li:first-child {
  border-top: 0;
  padding-top: 0;
}

.item-list li:last-child {
  padding-bottom: 0;
}

.item-list h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  line-height: 1.55;
  color: var(--text-strong);
}

.item-meta,
.item-desc {
  margin: 6px 0 0;
  line-height: 1.7;
  overflow-wrap: anywhere;
}

.item-meta {
  font-size: 13px;
  color: var(--text-muted);
}

.item-desc {
  font-size: 14.5px;
  color: var(--text-body);
}

.profile-footer {
  width: min(1120px, calc(100% - 40px));
  margin: 44px auto 0;
  padding: 24px 0 40px;
  border-top: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px 24px;
  color: var(--text-muted);
  font-size: 12.5px;
}

.footer-brand {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--ink-academic);
  font-weight: 600;
  letter-spacing: 0.04em;
}

.footer-brand img {
  width: 18px;
  height: 18px;
  display: block;
}

.profile-footer p {
  margin: 0;
}

.empty-state {
  width: min(560px, calc(100% - 40px));
  margin: auto;
  padding: 44px 36px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  box-shadow: 0 1px 2px rgba(15, 58, 95, 0.05);
  text-align: center;
}

.empty-state h1 {
  margin: 0 0 12px;
  font-size: 22px;
  color: var(--ink-academic);
}

.empty-state::before {
  content: '';
  display: block;
  width: 24px;
  height: 2px;
  margin: 0 auto 20px;
  border-radius: 2px;
  background: var(--gold-academic);
}

.empty-state p {
  margin: 0;
  color: var(--text-muted);
  line-height: 1.65;
}

@media (max-width: 860px) {
  .header-inner,
  .content-shell,
  .profile-footer {
    width: calc(100% - 32px);
  }

  .public-profile-page::-webkit-scrollbar {
    width: 6px;
  }

  .public-profile-page::-webkit-scrollbar-thumb {
    border-width: 1px;
  }

  .brand-line {
    margin-bottom: 20px;
  }

  .identity-wrap {
    grid-template-columns: 1fr;
    gap: 20px;
    justify-items: start;
  }

  .avatar-wrap {
    width: 104px;
    font-size: 40px;
    box-shadow:
      0 0 0 3px rgba(255, 255, 255, 0.92),
      0 0 0 4px rgba(201, 162, 39, 0.7);
  }

  .identity h1 {
    font-size: 27px;
  }

  .contact-grid {
    grid-template-columns: 1fr;
    gap: 14px;
    margin-top: 20px;
  }

  .content-section {
    padding: 20px;
  }

  .empty-state {
    margin: 64px auto;
    padding: 32px 22px;
  }
}

@media (max-width: 480px) {
  .content-section {
    padding: 18px 16px;
  }

  .profile-footer {
    padding-bottom: 28px;
  }
}
</style>
