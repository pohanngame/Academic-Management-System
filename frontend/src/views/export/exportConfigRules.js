/* 导出页「记住上次配置」：只把类型与已选模块/字段顺序存在 localStorage，
   不落库、不动后端。字段定义始终以服务端返回为准，未知键在这里被丢掉。 */

const LAST_CONFIG_PREFIX = 'academic_profile_export_last'

export function lastExportConfigKey(teacherId) {
  return teacherId ? `${LAST_CONFIG_PREFIX}:${teacherId}` : LAST_CONFIG_PREFIX
}

/* 把「模块键 → 字段键数组」铺回当前字段定义上；模板套用与上次配置恢复共用这一份映射 */
export function buildModuleSelection(definitions, moduleFieldMap) {
  return (definitions || []).map((definition) => {
    const selectedFields = moduleFieldMap?.get?.(definition.key)
    const orderedKeys = selectedFields || definition.fields.map((field) => field.key)
    const fieldMap = new Map(definition.fields.map((field) => [field.key, field]))
    const orderedFields = [
      ...orderedKeys.filter((key) => fieldMap.has(key)).map((key) => fieldMap.get(key)),
      ...definition.fields.filter((field) => !orderedKeys.includes(field.key))
    ]
    return {
      key: definition.key,
      label: definition.label,
      enabled: Boolean(selectedFields),
      fields: orderedFields.map((field) => ({
        key: field.key,
        label: field.label,
        enabled: selectedFields ? selectedFields.includes(field.key) : true
      }))
    }
  })
}

export function serializeLastExportConfig(payload) {
  return JSON.stringify({
    exportType: payload?.exportType === 'WORD' ? 'WORD' : 'EXCEL',
    modules: (payload?.modules || []).map((module) => ({
      moduleKey: module.moduleKey,
      fields: module.fields || []
    }))
  })
}

export function parseLastExportConfig(raw) {
  if (!raw) return null
  let parsed
  try {
    parsed = JSON.parse(raw)
  } catch {
    return null
  }
  const modules = Array.isArray(parsed?.modules) ? parsed.modules : []
  const moduleFieldMap = new Map()
  for (const module of modules) {
    if (!module || typeof module.moduleKey !== 'string') continue
    moduleFieldMap.set(
      module.moduleKey,
      Array.isArray(module.fields) ? module.fields.filter((key) => typeof key === 'string') : []
    )
  }
  if (!moduleFieldMap.size) return null
  return {
    exportType: parsed?.exportType === 'WORD' ? 'WORD' : 'EXCEL',
    moduleFieldMap
  }
}
