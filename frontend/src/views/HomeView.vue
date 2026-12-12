<script setup>
const capabilities = [
  {
    title: '档案分块维护',
    desc: '学历、教学方向、研究方向、专业服务、工作经历各自成块，改一块不会牵动其他内容。'
  },
  {
    title: '学术成果归档',
    desc: '论文、专利、证书、科研项目、授课记录统一登记，可逐条排序与批量修改。'
  },
  {
    title: '批量与识别录入',
    desc: '用 BibTeX 一次导入多条论文；扫描件经 OCR 识别后逐条确认，再写入成果库。'
  },
  {
    title: '公开简介',
    desc: '生成对外展示的简介页，展示哪些字段、是否公开联系方式，由教师本人开关。'
  },
  {
    title: '逐项资料授权',
    desc: '查看、下载、AI 使用是三项独立权限；谁在什么时候看过什么，都进审计记录。'
  },
  {
    title: '课表与空闲时间',
    desc: '导入学期课表，查看本人课表，并查询多人可共同使用的空闲时段。'
  }
]
</script>

<template>
  <main class="home-page">
    <header class="masthead">
      <div class="masthead-inner">
        <h1>学术档案</h1>
        <p class="lede">
          把分散在表格、Word 和邮箱里的教师档案收进一处：成果、项目、授课与简介。
          对外分享时，谁能看、能否下载、能否用于 AI，逐项由本人决定。
        </p>
        <div class="actions">
          <RouterLink class="cta cta-primary" to="/login">教师登录</RouterLink>
          <RouterLink class="cta cta-ghost" to="/register">注册账号</RouterLink>
        </div>
      </div>
    </header>

    <section class="band">
      <div class="band-inner">
        <div class="band-head">
          <h2>系统里能做什么</h2>
          <p>以下功能均已上线，登录后可在左侧导航逐项使用。</p>
        </div>
        <dl class="capability-list">
          <div v-for="item in capabilities" :key="item.title" class="capability">
            <dt>{{ item.title }}</dt>
            <dd>{{ item.desc }}</dd>
          </div>
        </dl>
      </div>
    </section>

    <section class="band band-plain">
      <div class="band-inner note-inner">
        <h2>关于公开简介</h2>
        <p>
          公开简介只通过教师本人分享的链接打开，系统不提供对外可检索的教师名录。
          访问者在简介页看到的每一块内容，都来自档案中已填写且被允许展示的部分。
        </p>
        <p>
          教师可自助注册账号；账号的角色与状态由学院管理员调整，调整后旧登录凭证立即失效。
        </p>
      </div>
    </section>

    <footer class="site-foot">
      <p>本系统面向学院内部使用，未登录时仅可访问本页与教师分享的公开简介。</p>
    </footer>
  </main>
</template>

<style scoped>
.home-page {
  min-height: 100vh;
  background: var(--app-bg);
  color: var(--text-strong);
  display: flex;
  flex-direction: column;
}

.masthead {
  background-color: var(--ink-academic);
  background-image: radial-gradient(120% 140% at 8% -30%, rgba(201, 162, 39, 0.15) 0%, rgba(201, 162, 39, 0) 56%);
  color: var(--on-ink);
  border-bottom: 4px solid var(--gold-academic);
}

.masthead-inner {
  width: min(1120px, calc(100% - 40px));
  margin: 0 auto;
  padding: 80px 0 64px;
}

h1 {
  margin: 0;
  font-size: clamp(40px, 5.6vw, 64px);
  font-weight: 700;
  line-height: 1.12;
  letter-spacing: 0.05em;
  color: var(--on-ink);
}

.lede {
  margin: 26px 0 0;
  max-width: 620px;
  font-size: 17px;
  line-height: 1.8;
  color: var(--on-ink-muted);
  text-wrap: pretty;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 32px;
}

.cta {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 128px;
  padding: 12px 26px;
  font-size: 15px;
  font-weight: 600;
  text-decoration: none;
  border-radius: 2px;
  transition: background-color 0.18s ease, border-color 0.18s ease, color 0.18s ease;
}

.cta-primary {
  background: var(--gold-academic);
  color: var(--ink-academic);
}

.cta-primary:hover {
  background: var(--gold-academic-strong);
}

.cta-ghost {
  border: 1px solid var(--on-ink-label);
  color: var(--on-ink);
}

.cta-ghost:hover {
  border-color: var(--on-ink);
  background: rgba(255, 255, 255, 0.08);
}

.cta:focus-visible {
  outline: 2px solid var(--gold-academic-focus);
  outline-offset: 3px;
}

.band {
  background: var(--surface);
  border-bottom: 1px solid var(--border);
}

.band-inner {
  width: min(1120px, calc(100% - 40px));
  margin: 0 auto;
  padding: 52px 0;
}

.band-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px 24px;
  padding-bottom: 18px;
  border-bottom: 2px solid var(--ink-academic);
}

h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
  color: var(--ink-academic);
}

.band-head p {
  margin: 0;
  font-size: 14px;
  color: var(--text-muted);
}

.capability-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 56px;
  margin: 0;
}

.capability {
  padding: 22px 0 20px;
  border-bottom: 1px solid var(--border);
}

.capability dt {
  font-size: 15px;
  font-weight: 600;
  color: var(--ink-academic);
}

.capability dd {
  margin: 8px 0 0;
  font-size: 14px;
  line-height: 1.75;
  color: var(--text-body);
}

.band-plain {
  background: var(--app-bg);
}

.note-inner {
  padding: 44px 0 48px;
}

.note-inner h2 {
  margin-bottom: 14px;
}

.note-inner p {
  margin: 0 0 12px;
  max-width: 72ch;
  font-size: 14px;
  line-height: 1.85;
  color: var(--text-body);
}

.site-foot {
  margin-top: auto;
  border-top: 1px solid var(--border);
  background: var(--surface);
}

.site-foot p {
  width: min(1120px, calc(100% - 40px));
  margin: 0 auto;
  padding: 20px 0;
  font-size: 13px;
  color: var(--text-muted);
}

@media (max-width: 900px) {
  .capability-list {
    grid-template-columns: 1fr;
    gap: 0;
  }
}

@media (max-width: 720px) {
  .masthead-inner {
    padding: 48px 0 40px;
  }

  .lede {
    font-size: 15px;
  }

  .cta {
    flex: 1 1 auto;
  }

  .band-inner {
    padding: 36px 0;
  }
}
</style>
