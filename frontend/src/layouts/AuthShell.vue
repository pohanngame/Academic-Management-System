<script setup>
import { computed } from 'vue'
import { ArrowLeft } from '@element-plus/icons-vue'

const props = defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' }
})

const brandLogo = `${import.meta.env.BASE_URL}brand/logo.svg`
const year = computed(() => new Date().getFullYear())
</script>

<template>
  <main class="auth-shell">
    <aside class="auth-board">
      <router-link class="board-brand" to="/">
        <img :src="brandLogo" alt="" />
        <span>学术档案</span>
      </router-link>
      <p class="board-note">教师档案、成果与公开主页，<br />收在一处。</p>
      <div class="board-foot">
        <p>仅限学院内部使用</p>
        <p>© {{ year }}</p>
      </div>
    </aside>

    <section class="auth-panel">
      <div class="panel-inner">
        <router-link class="back-link" to="/">
          <el-icon aria-hidden="true"><ArrowLeft /></el-icon>
          <span>返回首页</span>
        </router-link>
        <h1>{{ props.title }}</h1>
        <p v-if="props.subtitle" class="panel-sub">{{ props.subtitle }}</p>
        <slot />
        <p class="panel-foot"><slot name="foot" /></p>
      </div>
    </section>
  </main>
</template>

<style scoped>
.auth-shell {
  min-height: 100vh;
  min-height: 100dvh;
  display: grid;
  grid-template-columns: minmax(0, 42%) minmax(0, 1fr);
  background: var(--surface);
  color: var(--text-strong);
}

/* 藏青板：与公开简介页头同一套语言——满铺藏青 + 4px 金边收口 */
.auth-board {
  position: sticky;
  top: 0;
  align-self: start;
  height: 100vh;
  height: 100dvh;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 32px 40px 36px;
  background-color: var(--ink-academic);
  background-image: radial-gradient(120% 120% at 10% -20%, rgba(201, 162, 39, 0.16) 0%, rgba(201, 162, 39, 0) 55%);
  color: var(--on-ink);
}

.board-brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  width: fit-content;
  color: var(--on-ink);
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-decoration: none;
}

/* 标识的墨底与板同色，会自然消失，只剩金脊与三条书页线——比垫白片干净 */
.board-brand img {
  width: 30px;
  height: 30px;
  border-radius: 6px;
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.16);
  display: block;
}

.board-brand:focus-visible {
  outline: 2px solid var(--gold-academic-strong);
  outline-offset: 4px;
}

.board-note {
  margin: 0;
  max-width: 380px;
  font-size: 21px;
  line-height: 1.62;
  font-weight: 600;
  letter-spacing: 0.01em;
  color: var(--on-ink);
}

.board-foot {
  margin-top: 0;
  display: flex;
  justify-content: space-between;
  gap: 16px;
  padding-top: 16px;
  border-top: 1px solid rgba(201, 162, 39, 0.42);
  font-size: 12.5px;
  color: var(--on-ink-label);
}

.board-foot p {
  margin: 0;
}

/* 表单侧 */
.auth-panel {
  --el-color-primary: var(--ink-academic);

  display: flex;
  align-items: center;
  justify-content: center;
  padding: 56px 40px;
  min-width: 0;
}

.panel-inner {
  width: min(400px, 100%);
}

.back-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 34px;
  color: var(--text-muted);
  font-size: 13px;
  text-decoration: none;
  transition: color 0.16s ease;
}

.back-link:hover {
  color: var(--ink-academic);
}

.back-link:focus-visible {
  outline: 2px solid var(--gold-academic);
  outline-offset: 3px;
  border-radius: 2px;
}

h1 {
  margin: 0;
  font-size: 27px;
  font-weight: 700;
  line-height: 1.25;
  letter-spacing: 0.01em;
  color: var(--ink-academic);
}

.panel-sub {
  margin: 10px 0 0;
  font-size: 14px;
  line-height: 1.6;
  color: var(--text-muted);
}

/* Element 表单对齐到这里的手感：标签更小、字段更松、输入框更高 */
.panel-inner :deep(.el-form) {
  margin-top: 28px;
}

.panel-inner :deep(.el-form-item) {
  margin-bottom: 18px;
}

.panel-inner :deep(.el-form-item__label) {
  padding: 0 0 6px;
  font-size: 13px;
  font-weight: 500;
  line-height: 1.4;
  color: var(--text-body);
}

.panel-inner :deep(.el-input__wrapper) {
  padding: 0 12px;
  min-height: 42px;
  border-radius: 6px;
  box-shadow: 0 0 0 1px var(--border-strong) inset;
  background: var(--surface);
  transition: box-shadow 0.16s ease;
}

.panel-inner :deep(.el-input__wrapper:hover) {
  box-shadow: 0 0 0 1px var(--border-hover) inset;
}

.panel-inner :deep(.el-input__wrapper.is-focus) {
  box-shadow:
    0 0 0 1px var(--ink-academic) inset,
    0 0 0 3px rgba(15, 58, 95, 0.1);
}

.panel-inner :deep(.el-input__inner) {
  font-size: 14.5px;
  color: var(--text-strong);
  caret-color: var(--ink-academic);
}

.panel-inner :deep(.el-input__inner::placeholder) {
  color: var(--text-muted);
}

.panel-inner :deep(.el-form-item__error) {
  padding-top: 5px;
  font-size: 12.5px;
}

/* slot 里的按钮带的是页面组件的 scope id，必须走 :deep 才命中 */
.panel-inner :deep(.submit-button.el-button--primary) {
  width: 100%;
  height: 44px;
  margin-top: 6px;
  border: 0;
  border-radius: 6px;
  background: var(--gold-academic);
  color: var(--ink-academic);
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 0.02em;
}

.panel-inner :deep(.submit-button.el-button--primary:hover),
.panel-inner :deep(.submit-button.el-button--primary:focus) {
  background: var(--gold-academic-strong);
  color: var(--ink-academic);
}

.panel-inner :deep(.submit-button.el-button--primary:active) {
  background: var(--gold-academic-active);
}

.panel-inner :deep(.submit-button.el-button--primary.is-disabled),
.panel-inner :deep(.submit-button.el-button--primary.is-loading) {
  background: var(--gold-academic-disabled);
  color: rgba(15, 58, 95, 0.65);
}

.panel-inner :deep(.submit-button:focus-visible) {
  outline: 2px solid var(--ink-academic);
  outline-offset: 2px;
}

.panel-foot {
  margin: 20px 0 0;
  font-size: 13.5px;
  color: var(--text-muted);
}

.panel-foot :deep(a) {
  color: var(--ink-academic);
  font-weight: 600;
  text-decoration: underline;
  text-decoration-color: rgba(15, 58, 95, 0.35);
  text-underline-offset: 3px;
}

.panel-foot :deep(a:hover) {
  text-decoration-color: var(--ink-academic);
}

.panel-foot :deep(a:focus-visible) {
  outline: 2px solid var(--gold-academic);
  outline-offset: 3px;
  border-radius: 2px;
}

@media (max-width: 980px) {
  .auth-shell {
    grid-template-columns: 1fr;
    /* 不加这行，stretch 会把两行平均拉高，藏青条与表单之间空出一大块 */
    grid-template-rows: auto 1fr;
  }

  .auth-board {
    position: static;
    height: auto;
    flex-direction: row;
    align-items: center;
    padding: 16px 20px;
    border-right: 0;
    border-bottom: 4px solid var(--gold-academic);
    background-image: none;
  }

  .board-note,
  .board-foot {
    display: none;
  }

  .auth-panel {
    align-items: safe center;
    padding: 32px 20px 56px;
  }

  .back-link {
    margin-bottom: 26px;
  }

  h1 {
    font-size: 24px;
  }
}
</style>
