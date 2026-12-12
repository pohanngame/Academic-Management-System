import dayjs from 'dayjs'

/**
 * 后端返回的是 ISO 串（2027-01-09T22:29:09），直接塞进表格会带 T 与秒，
 * 中文界面里读不出"这是几点"。日期与时刻分两个入口，别在模板里各写一遍。
 */

export function formatDateTime(value) {
  return value ? dayjs(value).format('YYYY-MM-DD HH:mm:ss') : '-'
}

export function formatDate(value) {
  return value ? dayjs(value).format('YYYY-MM-DD') : '-'
}
