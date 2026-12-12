export const SIDEBAR_COLLAPSED_KEY = 'academic_profile_sidebar_collapsed'
export const SIDEBAR_WIDTH_KEY = 'academic_profile_sidebar_width'

// 展开态由用户拖拽决定，收起态固定为图标轨道宽度。
export const SIDEBAR_EXPANDED_MIN = 208
export const SIDEBAR_EXPANDED_DEFAULT = 248
export const SIDEBAR_EXPANDED_MAX = 400
export const SIDEBAR_COLLAPSED_WIDTH = 64

export function readSidebarCollapsed(value) {
  return value === 'true'
}

export function saveSidebarCollapsed(collapsed, setItem = localStorage.setItem.bind(localStorage)) {
  setItem(SIDEBAR_COLLAPSED_KEY, String(Boolean(collapsed)))
}

/**
 * 把宽度夹在可用区间内：既不能让侧边栏窄到菜单文字折行，
 * 也不能宽到把内容区挤成一条（视口窄时按比例让位）。
 */
export function clampSidebarWidth(width, viewportWidth = Infinity) {
  const numeric = Number(width)
  const base = Number.isFinite(numeric) && numeric > 0 ? numeric : SIDEBAR_EXPANDED_DEFAULT
  const viewportMax = Number.isFinite(viewportWidth)
    ? Math.max(SIDEBAR_EXPANDED_MIN, Math.floor(viewportWidth * 0.42))
    : SIDEBAR_EXPANDED_MAX
  const upper = Math.min(SIDEBAR_EXPANDED_MAX, viewportMax)
  return Math.min(upper, Math.max(SIDEBAR_EXPANDED_MIN, Math.round(base)))
}

export function readSidebarWidth(value, viewportWidth) {
  if (value === null || value === undefined || value === '') {
    return clampSidebarWidth(SIDEBAR_EXPANDED_DEFAULT, viewportWidth)
  }
  return clampSidebarWidth(value, viewportWidth)
}

export function saveSidebarWidth(width, setItem = localStorage.setItem.bind(localStorage)) {
  setItem(SIDEBAR_WIDTH_KEY, String(Math.round(Number(width))))
}

export function sidebarWidth(collapsed, expandedWidth = SIDEBAR_EXPANDED_DEFAULT) {
  return collapsed ? `${SIDEBAR_COLLAPSED_WIDTH}px` : `${Math.round(expandedWidth)}px`
}

/**
 * 模块色：与侧栏分组同一套语义，只用来标出「现在在哪一科」。
 * 返回 CSS 变量名，页面顶边取该色；未登记的路径给 null，保持中性边线。
 */
export const MODULE_ACCENTS = [
  { accent: '--ink-academic', paths: ['profile', 'academic-qualifications', 'teaching-areas', 'research-areas', 'professional-services', 'working-experiences'] },
  { accent: '--gold-academic', paths: ['papers', 'projects', 'patents', 'certificates', 'teaching-courses', 'bibtex-import', 'ocr'] },
  { accent: '--celadon', paths: ['export', 'ai-generation', 'ai-settings', 'access'] },
  { accent: '--plum', paths: ['timetable-sync', 'timetable-common-free'] }
]

export function moduleAccentFor(path) {
  const match = /^\/dashboard\/([^/?#]+)/.exec(String(path || ''))
  if (!match) return null
  const segment = match[1]
  const hit = MODULE_ACCENTS.find(group => group.paths.includes(segment))
  return hit ? hit.accent : null
}
