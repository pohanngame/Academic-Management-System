import test from 'node:test'
import assert from 'node:assert/strict'

import { friendlyApiMessage, localizeApiError, localizeMessage } from '../src/utils/errorMessage.js'

test('field validation errors name the field in Chinese', () => {
  assert.equal(friendlyApiMessage('title: must not be blank', 400), '「标题」不能为空')
  assert.equal(
    friendlyApiMessage('abstractText: size must be between 0 and 20000', 400),
    '「摘要」长度需在 0-20000 个字符之间'
  )
  assert.equal(
    friendlyApiMessage('jcrDataYear: must be greater than or equal to 1900', 400),
    '「JCR 数据年度」不能小于 1900'
  )
})

test('multiple field errors are joined with a Chinese separator', () => {
  assert.equal(
    friendlyApiMessage('title: must not be blank; authors: size must be between 0 and 5000', 400),
    '「标题」不能为空；「作者」长度需在 0-5000 个字符之间'
  )
})

test('unknown field keys keep their name instead of disappearing', () => {
  assert.equal(friendlyApiMessage('mysteryField: must not be blank', 400), '「mysteryField」不能为空')
})

test('sentences with a space before the colon are not treated as field names', () => {
  assert.equal(
    friendlyApiMessage('Unsupported export module: papers', 400),
    '不支持导出模块「papers」'
  )
  assert.equal(friendlyApiMessage('File size exceeds limit', 413), '文件超过大小上限')
})

test('teacher-facing business errors are readable', () => {
  assert.equal(
    friendlyApiMessage('Invalid username/email or password', 401),
    '用户名或邮箱与密码不匹配'
  )
  assert.equal(friendlyApiMessage('Account is disabled', 403), '账号已被停用，请联系管理员')
  assert.equal(friendlyApiMessage('Current password is incorrect', 400), '当前密码不正确')
})

test('messages that are already Chinese pass through untouched', () => {
  const chinese = '该成果已存在，请勿重复提交'
  assert.equal(friendlyApiMessage(chinese, 400), chinese)
})

test('zh-CN Hibernate messages keep the Chinese text but replace the field key', () => {
  assert.equal(friendlyApiMessage('title: 不能为空', 400), '「标题」不能为空')
  assert.equal(
    friendlyApiMessage('authors: 长度需在 0-5000 之间; doi: 不能为空', 400),
    '「作者」长度需在 0-5000 之间；「DOI」不能为空'
  )
})

test('translations the table does not know keep the original English', () => {
  const unknown = "Duplicate entry 'x' for key 'uk_title'"
  assert.equal(friendlyApiMessage(unknown, 400), unknown)
})

test('empty messages fall back to the HTTP status', () => {
  assert.equal(friendlyApiMessage('', 403), '当前账号没有这个操作的权限')
  assert.equal(friendlyApiMessage('', 500), '服务器处理出错，请稍后重试')
  assert.equal(friendlyApiMessage('', undefined), '操作失败，请稍后重试')
  assert.equal(friendlyApiMessage('', undefined, false), '网络连接失败，请检查网络后重试')
})

test('localizeApiError rewrites the response in place and keeps the original', () => {
  const error = { response: { status: 400, data: { success: false, message: 'title: must not be blank' } } }
  localizeApiError(error)
  assert.equal(error.response.data.message, '「标题」不能为空')
  assert.equal(error.response.data.rawMessage, 'title: must not be blank')
})

test('localizeApiError covers non-JSON gateway responses', () => {
  const error = { response: { status: 502, data: '<html>Bad Gateway</html>' } }
  localizeApiError(error)
  assert.equal(error.response.data.message, '服务暂时不可用，请稍后重试')
})

test('untranslated segments are reported so the table can be filled in later', () => {
  const whole = localizeMessage('Something went sideways', 400)
  assert.equal(whole.message, 'Something went sideways')
  assert.deepEqual(whole.untranslated, ['Something went sideways'])

  const picked = localizeMessage('title: must not be blank; unknownKey: must be weird', 400)
  assert.equal(picked.message, '「标题」不能为空；「unknownKey」must be weird')
  assert.deepEqual(picked.untranslated, ['unknownKey', 'must be weird'])
})

test('already-Chinese text is never reported as untranslated', () => {
  assert.deepEqual(localizeMessage('标题不能为空', 400).untranslated, [])
  assert.deepEqual(localizeMessage('title: 不能为空', 400).untranslated, [])
  assert.deepEqual(localizeMessage('', 500).untranslated, [])
})
