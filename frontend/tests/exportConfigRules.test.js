import test from 'node:test'
import assert from 'node:assert/strict'

import {
  buildModuleSelection,
  lastExportConfigKey,
  parseLastExportConfig,
  serializeLastExportConfig
} from '../src/views/export/exportConfigRules.js'

const definitions = [
  { key: 'teacherProfile', label: '基本资料', fields: [{ key: 'name', label: '姓名' }, { key: 'title', label: '职称' }] },
  { key: 'papers', label: '论文', fields: [{ key: 'title', label: '标题' }, { key: 'doi', label: 'DOI' }] }
]

test('module selection follows the stored field order and keeps the rest after it', () => {
  const selection = buildModuleSelection(definitions, new Map([['papers', ['doi']]]))

  assert.equal(selection[0].enabled, false)
  assert.deepEqual(selection[0].fields.map((field) => field.enabled), [true, true])
  assert.equal(selection[1].enabled, true)
  assert.deepEqual(selection[1].fields.map((field) => field.key), ['doi', 'title'])
  assert.deepEqual(selection[1].fields.map((field) => field.enabled), [true, false])
})

test('unknown modules and fields are ignored instead of breaking the page', () => {
  const selection = buildModuleSelection(definitions, new Map([['deletedModule', ['x']], ['papers', ['goneField', 'title']]]))

  assert.equal(selection.length, 2)
  assert.equal(selection[1].enabled, true)
  assert.deepEqual(selection[1].fields.map((field) => field.key), ['title', 'doi'])
})

test('storage key is scoped per teacher', () => {
  assert.equal(lastExportConfigKey(60), 'academic_profile_export_last:60')
  assert.equal(lastExportConfigKey(undefined), 'academic_profile_export_last')
})

test('serialized config round-trips into a module field map', () => {
  const raw = serializeLastExportConfig({
    exportType: 'WORD',
    modules: [{ moduleKey: 'papers', fields: ['title', 'doi'] }]
  })
  const parsed = parseLastExportConfig(raw)

  assert.equal(parsed.exportType, 'WORD')
  assert.deepEqual(parsed.moduleFieldMap.get('papers'), ['title', 'doi'])
})

test('garbage in storage is treated as no memory at all', () => {
  assert.equal(parseLastExportConfig(null), null)
  assert.equal(parseLastExportConfig(''), null)
  assert.equal(parseLastExportConfig('{not json'), null)
  assert.equal(parseLastExportConfig('{"modules":[]}'), null)
  assert.equal(parseLastExportConfig('{"modules":[{"moduleKey":123}]}'), null)
})

test('unknown export type falls back to Excel', () => {
  const parsed = parseLastExportConfig('{"exportType":"PDF","modules":[{"moduleKey":"papers","fields":["title"]}]}')
  assert.equal(parsed.exportType, 'EXCEL')
})
