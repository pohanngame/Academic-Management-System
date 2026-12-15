<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'

import {
  deleteExportTemplate,
  downloadExportFile,
  getExportFields,
  listExportTemplates,
  saveExportTemplate
} from '../../services/exports'
import {
  buildModuleSelection,
  lastExportConfigKey,
  parseLastExportConfig,
  serializeLastExportConfig
} from './exportConfigRules'
import { useAuthStore } from '../../stores/auth'

const authStore = useAuthStore()
const loading = ref(false)
const exporting = ref(false)
const savingTemplate = ref(false)
const fields = ref([])
const templates = ref([])
const selectedTemplateId = ref(null)
/* 是否用「上次导出的配置」铺的，只用于显示一行提示，不参与提交 */
const restoredFromLast = ref(false)
const lastConfigKey = ref('')
/* 字段顺序只有保存列序时才需要调，默认收起 78×2 个上移下移按钮 */
const sortMode = ref(false)

const form = reactive({
  exportType: 'EXCEL',
  templateName: '',
  modules: []
})

const selectedModules = computed(() => form.modules.filter((module) => module.enabled))

/* 一进页面只有一个模块、字段全靠手勾，等于没有起点；预设先把常见组合铺好 */
const presets = [
  { key: 'all', label: '全部资料', moduleKeys: null },
  {
    key: 'resume',
    label: '简历常用',
    moduleKeys: ['teacherProfile', 'academicQualifications', 'workingExperiences', 'projects', 'papers']
  },
  { key: 'papers', label: '仅论文成果', moduleKeys: ['papers'] }
]

function applyPreset(preset) {
  for (const module of form.modules) {
    module.enabled = preset.moduleKeys ? preset.moduleKeys.includes(module.key) : true
    if (module.enabled) {
      module.fields.forEach((field) => { field.enabled = true })
    }
  }
  restoredFromLast.value = false
  ElMessage.success(`已套用「${preset.label}」，可直接导出，也可继续调整`)
}

/* localStorage 不可用时（隐私模式、配额满）只是记不住上次配置，导出本身不受影响 */
function readStorage(key) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* 忽略：记忆失败不影响导出 */
  }
}

function removeStorage(key) {
  try {
    localStorage.removeItem(key)
  } catch {
    /* 忽略 */
  }
}

function restoreLastConfig() {
  lastConfigKey.value = lastExportConfigKey(authStore.user?.teacherId)
  const parsed = parseLastExportConfig(readStorage(lastConfigKey.value))
  if (!parsed) return
  form.exportType = parsed.exportType
  form.modules = buildModuleSelection(fields.value, parsed.moduleFieldMap)
  restoredFromLast.value = true
}

function rememberLastConfig(payload) {
  if (!lastConfigKey.value) lastConfigKey.value = lastExportConfigKey(authStore.user?.teacherId)
  writeStorage(lastConfigKey.value, serializeLastExportConfig(payload))
}

function resetToDefault() {
  form.exportType = 'EXCEL'
  form.templateName = ''
  selectedTemplateId.value = null
  initializeModules(fields.value)
  restoredFromLast.value = false
  removeStorage(lastConfigKey.value)
  ElMessage.success('已恢复默认配置')
}

function initializeModules(definitions) {
  form.modules = definitions.map((module) => ({
    key: module.key,
    label: module.label,
    enabled: module.key === 'teacherProfile',
    fields: module.fields.map((field) => ({
      key: field.key,
      label: field.label,
      enabled: true
    }))
  }))
}

async function loadPage() {
  loading.value = true
  try {
    const [fieldDefinitions, templateList] = await Promise.all([
      getExportFields(),
      listExportTemplates()
    ])
    fields.value = fieldDefinitions
    initializeModules(fieldDefinitions)
    restoreLastConfig()
    templates.value = templateList
  } catch (error) {
    ElMessage.error(error.response?.data?.message || '加载导出配置失败')
  } finally {
    loading.value = false
  }
}

function selectedFieldCount(module) {
  return module.fields.filter((field) => field.enabled).length
}

function moveField(module, index, direction) {
  const nextIndex = index + direction
  if (nextIndex < 0 || nextIndex >= module.fields.length) {
    return
  }
  const nextFields = [...module.fields]
  const current = nextFields[index]
  nextFields[index] = nextFields[nextIndex]
  nextFields[nextIndex] = current
  module.fields = nextFields
}

function buildPayload() {
  return {
    exportType: form.exportType,
    modules: selectedModules.value.map((module) => ({
      moduleKey: module.key,
      fields: module.fields
        .filter((field) => field.enabled)
        .map((field) => field.key)
    }))
  }
}

function validatePayload(payload) {
  if (!payload.modules.length) {
    ElMessage.warning('请至少选择一个导出模块')
    return false
  }
  const emptyModule = payload.modules.find((module) => !module.fields.length)
  if (emptyModule) {
    ElMessage.warning('每个导出模块至少选择一个字段')
    return false
  }
  return true
}

async function exportFile() {
  const payload = buildPayload()
  if (!validatePayload(payload)) {
    return
  }
  exporting.value = true
  try {
    await downloadExportFile(form.exportType, payload)
    rememberLastConfig(payload)
    restoredFromLast.value = false
    ElMessage.success('导出成功')
  } catch (error) {
    ElMessage.error(error.response?.data?.message || '导出失败')
  } finally {
    exporting.value = false
  }
}

async function saveTemplate() {
  if (!form.templateName.trim()) {
    ElMessage.warning('请输入模板名称')
    return
  }
  const payload = {
    templateName: form.templateName.trim(),
    ...buildPayload()
  }
  if (!validatePayload(payload)) {
    return
  }
  savingTemplate.value = true
  try {
    await saveExportTemplate(payload)
    ElMessage.success('模板已保存')
    templates.value = await listExportTemplates()
  } catch (error) {
    ElMessage.error(error.response?.data?.message || '保存模板失败')
  } finally {
    savingTemplate.value = false
  }
}

function applyTemplate(template) {
  form.exportType = template.exportType
  form.templateName = template.templateName
  selectedTemplateId.value = template.id
  form.modules = buildModuleSelection(fields.value, new Map(template.modules.map((module) => [module.moduleKey, module.fields])))
  restoredFromLast.value = false
}

async function removeTemplate(template) {
  try {
    await ElMessageBox.confirm(`确认删除模板“${template.templateName}”？`, '删除确认', { type: 'warning' })
    await deleteExportTemplate(template.id)
    ElMessage.success('模板已删除')
    templates.value = await listExportTemplates()
    if (selectedTemplateId.value === template.id) {
      selectedTemplateId.value = null
    }
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error(error.response?.data?.message || '删除模板失败')
    }
  }
}

onMounted(loadPage)
</script>

<template>
  <section class="page-panel" v-loading="loading">
    <header class="page-header">
      <div>
        <h2>导出</h2>
        <p>选择模块、字段和顺序，导出当前登录教师自己的资料。</p>
      </div>
      <div class="header-actions">
        <el-button :loading="savingTemplate" @click="saveTemplate">保存为模板</el-button>
        <el-button type="primary" :loading="exporting" @click="exportFile">导出文件</el-button>
      </div>
    </header>

    <div class="layout-grid">
      <section class="config-panel">
        <div class="form-row">
          <el-form-item label="导出类型">
            <el-radio-group v-model="form.exportType">
              <el-radio-button value="EXCEL">Excel</el-radio-button>
              <el-radio-button value="WORD">Word</el-radio-button>
            </el-radio-group>
          </el-form-item>
          <el-form-item label="模板名称">
            <el-input v-model="form.templateName" placeholder="例如 简历全部字段" />
          </el-form-item>
        </div>

        <div class="preset-row">
          <span class="preset-label">从预设开始</span>
          <el-button
            v-for="preset in presets"
            :key="preset.key"
            size="small"
            @click="applyPreset(preset)"
          >
            {{ preset.label }}
          </el-button>
          <span class="preset-hint">套用后仍可逐项勾选字段</span>
          <el-button size="small" :type="sortMode ? 'primary' : ''" plain class="sort-toggle" @click="sortMode = !sortMode">
            {{ sortMode ? '完成调整' : '调整字段顺序' }}
          </el-button>
          <span class="preset-hint">字段顺序即导出文件里的列序</span>
        </div>

        <p v-if="restoredFromLast" class="restored-hint">
          已按上次导出的配置恢复（{{ form.exportType === 'WORD' ? 'Word' : 'Excel' }}，
          {{ selectedModules.length }} 个模块）。
          <el-button link type="primary" @click="resetToDefault">恢复默认</el-button>
        </p>

        <el-collapse>
          <el-collapse-item
            v-for="module in form.modules"
            :key="module.key"
            :name="module.key"
          >
            <template #title>
              <div class="module-title">
                <el-checkbox v-model="module.enabled" @click.stop />
                <span>{{ module.label }}</span>
                <span class="pill pill-slate">{{ selectedFieldCount(module) }} 个字段</span>
              </div>
            </template>
            <div class="field-list">
              <div v-for="(field, index) in module.fields" :key="field.key" class="field-row">
                <el-checkbox v-model="field.enabled">{{ field.label }}</el-checkbox>
                <div v-if="sortMode" class="field-actions">
                  <el-button link :disabled="index === 0" @click="moveField(module, index, -1)">上移</el-button>
                  <el-button
                    link
                    :disabled="index === module.fields.length - 1"
                    @click="moveField(module, index, 1)"
                  >
                    下移
                  </el-button>
                </div>
              </div>
            </div>
          </el-collapse-item>
        </el-collapse>
      </section>

      <aside class="template-panel">
        <h3>常用模板</h3>
        <el-empty v-if="!templates.length" :image-size="72" description="还没有保存过模板">
          <p class="empty-hint">勾好模块和字段后点右上角「保存为模板」，下次一键套用。</p>
        </el-empty>
        <div v-for="template in templates" :key="template.id" class="template-item">
          <div>
            <strong>{{ template.templateName }}</strong>
            <span>{{ template.exportType }}</span>
          </div>
          <div class="template-actions">
            <el-button link type="primary" @click="applyTemplate(template)">使用</el-button>
            <el-button link type="danger" @click="removeTemplate(template)">删除</el-button>
          </div>
        </div>
      </aside>
    </div>
  </section>
</template>

<style scoped>
h3 {
  margin: 0 0 8px;
}

.header-actions,
.form-row {
  display: flex;
  gap: 12px;
  align-items: center;
}

.layout-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 280px;
  gap: 20px;
}

.config-panel,
.template-panel {
  min-width: 0;
}

.module-title {
  display: flex;
  align-items: center;
  gap: 10px;
}

.preset-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin: 2px 0 14px;
}

.preset-label,
.preset-hint {
  font-size: 13px;
  color: var(--text-muted);
}

.preset-hint {
  margin-left: 4px;
}

.sort-toggle {
  margin-left: auto;
}

.empty-hint {
  margin: 0;
  font-size: 12px;
  line-height: 1.6;
  color: var(--text-muted);
}

.restored-hint {
  margin: -6px 0 14px;
  font-size: 13px;
  color: var(--text-muted);
}

.field-list {
  display: grid;
  gap: 8px;
}

.field-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 10px;
  border: 1px solid var(--border);
  border-radius: 6px;
}

.field-actions,
.template-actions {
  display: flex;
  gap: 8px;
}

.template-item {
  padding: 12px 0;
  border-bottom: 1px solid var(--border);
}

.template-item strong,
.template-item span {
  display: block;
}

.template-item span {
  margin-top: 4px;
  font-size: 12px;
  color: var(--text-muted);
}

@media (max-width: 900px) {
  .header-actions,
  .form-row {
    flex-direction: column;
    align-items: stretch;
  }

  .layout-grid {
    grid-template-columns: 1fr;
  }
}
</style>
