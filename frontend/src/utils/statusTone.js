/**
 * 状态胶囊的色调归属。
 *
 * 全站只允许四种结论，避免每个页面各自挑一种 Element 语义色：
 *   celadon  已落定且是好结果（已公开、已确认、已导入）
 *   amber    需要人再动一下（待确认、解析中、识别草稿）
 *   slate    中性事实，不构成状态（未公开、未配置、人工填写）
 *   danger   失败，属于错误而非状态
 *
 * 用法：<span class="pill" :class="'pill-' + statusTone(row.status)">…</span>
 */

export const TONE_CELADON = 'celadon'
export const TONE_AMBER = 'amber'
export const TONE_SLATE = 'slate'
export const TONE_DANGER = 'danger'

/** 后端状态字面量 → 色调。未登记的取值一律落到中性灰蓝，不猜。 */
const STATUS_TONES = {
  // 已落定
  SUCCEEDED: TONE_CELADON,
  CONFIRMED: TONE_CELADON,
  PARSED: TONE_CELADON,
  IMPORTED: TONE_CELADON,
  USER_CONFIRMED: TONE_CELADON,
  ACTIVE: TONE_CELADON,
  APPROVED: TONE_CELADON,
  AVAILABLE: TONE_CELADON,
  // 待处理 / 进行中 / 待确认
  PENDING: TONE_AMBER,
  QUEUED: TONE_AMBER,
  RUNNING: TONE_AMBER,
  PARSING: TONE_AMBER,
  SUGGESTED: TONE_AMBER,
  DRAFT: TONE_AMBER,
  POSSIBLE: TONE_AMBER,
  // 中性事实
  MANUAL: TONE_SLATE,
  IDLE: TONE_SLATE,
  DISABLED: TONE_SLATE,
  IGNORED: TONE_SLATE,
  NONE: TONE_SLATE,
  CANCELLED: TONE_SLATE,
  UNAVAILABLE: TONE_SLATE,
  // 失败
  FAILED: TONE_DANGER,
  ERROR: TONE_DANGER,
  REJECTED: TONE_DANGER
}

export function statusTone(status) {
  if (!status) {
    return TONE_SLATE
  }
  return STATUS_TONES[String(status).trim().toUpperCase()] || TONE_SLATE
}

/** 公开 / 隐藏 两态：开着的用青瓷，关着的不上色只留灰蓝。 */
export function visibilityTone(isPublic) {
  return isPublic ? TONE_CELADON : TONE_SLATE
}

/** 已配置 / 未配置 同一套逻辑。 */
export function configuredTone(isConfigured) {
  return isConfigured ? TONE_CELADON : TONE_SLATE
}
