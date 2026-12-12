import test from 'node:test'
import assert from 'node:assert/strict'

import {
  clampSidebarWidth,
  moduleAccentFor,
  readSidebarCollapsed,
  readSidebarWidth,
  saveSidebarCollapsed,
  saveSidebarWidth,
  sidebarWidth,
  SIDEBAR_COLLAPSED_WIDTH,
  SIDEBAR_EXPANDED_DEFAULT,
  SIDEBAR_EXPANDED_MAX,
  SIDEBAR_EXPANDED_MIN,
  SIDEBAR_WIDTH_KEY
} from '../src/layouts/dashboardLayoutRules.js'

test('invalid persisted sidebar values safely default to expanded', () => {
  assert.equal(readSidebarCollapsed(null), false)
  assert.equal(readSidebarCollapsed('invalid'), false)
  assert.equal(readSidebarCollapsed('true'), true)
  assert.equal(readSidebarCollapsed('false'), false)
})

test('sidebar state persists as a simple boolean and controls width', () => {
  const values = []
  saveSidebarCollapsed(true, (key, value) => values.push([key, value]))
  saveSidebarCollapsed(false, (key, value) => values.push([key, value]))
  assert.deepEqual(values.map((entry) => entry[1]), ['true', 'false'])
  assert.equal(sidebarWidth(false), `${SIDEBAR_EXPANDED_DEFAULT}px`)
  assert.equal(sidebarWidth(false, 300), '300px')
  assert.equal(sidebarWidth(true, 300), `${SIDEBAR_COLLAPSED_WIDTH}px`)
})

test('persisted width is clamped to the usable range', () => {
  assert.equal(clampSidebarWidth(120), SIDEBAR_EXPANDED_MIN)
  assert.equal(clampSidebarWidth(9999), SIDEBAR_EXPANDED_MAX)
  assert.equal(clampSidebarWidth('288'), 288)
  assert.equal(clampSidebarWidth(''), SIDEBAR_EXPANDED_DEFAULT)
  assert.equal(clampSidebarWidth(undefined), SIDEBAR_EXPANDED_DEFAULT)
})

test('narrow viewports keep room for the content area', () => {
  // 1024 * 0.42 ≈ 430 → 仍然受 400 上限约束
  assert.equal(clampSidebarWidth(400, 1024), 400)
  // 800 * 0.42 = 336
  assert.equal(clampSidebarWidth(400, 800), 336)
  // 480 * 0.42 ≈ 201.6 → 不小于最小值
  assert.equal(clampSidebarWidth(400, 480), SIDEBAR_EXPANDED_MIN)
})

test('readSidebarWidth tolerates missing or broken stored values', () => {
  assert.equal(readSidebarWidth(null), SIDEBAR_EXPANDED_DEFAULT)
  assert.equal(readSidebarWidth('oops'), SIDEBAR_EXPANDED_DEFAULT)
  assert.equal(readSidebarWidth('312', 1440), 312)
})

test('width persists as a rounded number string', () => {
  const entries = []
  saveSidebarWidth(287.6, (key, value) => entries.push([key, value]))
  assert.deepEqual(entries, [[SIDEBAR_WIDTH_KEY, '288']])
})

test('module accent follows the sidebar grouping', () => {
  assert.equal(moduleAccentFor('/dashboard/profile'), '--ink-academic')
  assert.equal(moduleAccentFor('/dashboard/papers'), '--gold-academic')
  assert.equal(moduleAccentFor('/dashboard/export'), '--celadon')
  assert.equal(moduleAccentFor('/dashboard/timetable-sync'), '--plum')
  // 未登记的路径保持中性，不做猜测
  assert.equal(moduleAccentFor('/dashboard'), null)
  assert.equal(moduleAccentFor('/dashboard/admin/organization'), null)
  assert.equal(moduleAccentFor('/profiles/lisi'), null)
  assert.equal(moduleAccentFor(undefined), null)
})

test('module accent ignores query strings and trailing segments', () => {
  assert.equal(moduleAccentFor('/dashboard/papers?page=2'), '--gold-academic')
  assert.equal(moduleAccentFor('/dashboard/access#tab-2'), '--celadon')
})
