/* 论文列表的筛选与排序都在前端完成：listRecord 已经返回当前教师的全量记录，
   后端没有分页与排序参数，这里只调整展示范围与顺序，不动接口形状。 */

export const EMPTY_PAPER_FILTER = { keyword: '', venueType: '', jcrQuartile: '', yearFrom: null, yearTo: null }

const isEmptyValue = (value) => value === null || value === undefined || value === ''

function hasYearBound(value) {
  return !isEmptyValue(value) && Number.isFinite(Number(value))
}

/* 只在这几个可读文本里找词：DOI、URL 之类不适合做检索入口 */
const KEYWORD_FIELDS = ['title', 'authors', 'publicationName', 'venueAbbreviation', 'keywords']

export function paperKeywordTerms(keyword) {
  return String(keyword ?? '').trim().toLowerCase().split(/\s+/).filter(Boolean)
}

export function hasActivePaperFilter(filter) {
  if (!filter) return false
  return paperKeywordTerms(filter.keyword).length > 0
    || Boolean(filter.venueType)
    || Boolean(filter.jcrQuartile)
    || hasYearBound(filter.yearFrom)
    || hasYearBound(filter.yearTo)
}

/* 多个词要求全部命中（词之间是「并且」），每个词在任一可检索字段里出现即可 */
export function matchesPaperKeyword(record, keyword) {
  const terms = paperKeywordTerms(keyword)
  if (!terms.length) return true
  const haystack = KEYWORD_FIELDS.map((field) => record?.[field] ?? '').join(' ').toLowerCase()
  return terms.every((term) => haystack.includes(term))
}

export function filterPapers(records, filter) {
  const list = records || []
  if (!hasActivePaperFilter(filter)) return list
  const from = hasYearBound(filter.yearFrom) ? Number(filter.yearFrom) : null
  const to = hasYearBound(filter.yearTo) ? Number(filter.yearTo) : null
  return list.filter((record) => {
    if (!matchesPaperKeyword(record, filter.keyword)) return false
    if (filter.venueType && record.venueType !== filter.venueType) return false
    if (filter.jcrQuartile && record.jcrQuartile !== filter.jcrQuartile) return false
    if (from === null && to === null) return true
    /* 只看某个年份区间时，没填年份的记录不属于这个区间，不参与展示 */
    const year = Number(record.publishYear)
    if (!Number.isFinite(year)) return false
    if (from !== null && year < from) return false
    if (to !== null && year > to) return false
    return true
  })
}

const NUMERIC_PROPS = new Set(['publishYear', 'journalImpactFactor'])

export function sortPaperRecords(records, sort) {
  const list = records || []
  if (!sort || !sort.prop || !sort.order) return list
  const direction = sort.order === 'descending' ? -1 : 1
  return [...list].sort((left, right) => {
    const leftValue = left?.[sort.prop]
    const rightValue = right?.[sort.prop]
    const leftEmpty = isEmptyValue(leftValue)
    const rightEmpty = isEmptyValue(rightValue)
    /* 空值恒定排在后面，不随升序/降序翻转——否则降序时未填的会跑到最前面 */
    if (leftEmpty || rightEmpty) {
      if (leftEmpty && rightEmpty) return 0
      return leftEmpty ? 1 : -1
    }
    if (NUMERIC_PROPS.has(sort.prop)) {
      const leftNumber = Number(leftValue)
      const rightNumber = Number(rightValue)
      const leftValid = Number.isFinite(leftNumber)
      const rightValid = Number.isFinite(rightNumber)
      if (!leftValid || !rightValid) return leftValid ? -1 : (rightValid ? 1 : 0)
      if (leftNumber === rightNumber) return 0
      return leftNumber < rightNumber ? -direction : direction
    }
    const leftText = String(leftValue)
    const rightText = String(rightValue)
    if (leftText === rightText) return 0
    return leftText < rightText ? -direction : direction
  })
}

export function applyPaperQuery(records, filter, sort) {
  return sortPaperRecords(filterPapers(records, filter), sort)
}
