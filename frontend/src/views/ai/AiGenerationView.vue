<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useRouter } from 'vue-router'

import {
  confirmAiTask,
  createAiTask,
  deleteAiTask,
  downloadAiWordTemplateExample,
  downloadAiWordTemplateTest,
  downloadAiPdf,
  downloadAiWord,
  getAiModules,
  getAiSourceTeachers,
  getAiTask,
  listAiTasks,
  updateAiResult,
  uploadAiWordTemplate
} from '../../services/aiGeneration'
import { getAiSettings } from '../../services/aiSettings'
import { getAiEligibleAttachments } from '../../services/access'
import {
  allowedWordTemplateAccept,
  deleteFile,
  downloadFile,
  listFiles
} from '../../services/files'
import {
  afterDeletingTemplate,
  downloadErrorMessage,
  runCustomTemplateUpload,
  taskWordTemplateLabel,
  templateValidationMessage
} from './aiWordTemplateRules'
import {
  canSelectAllSources,
  normalizeSourceTeacherSelection,
  reconcileSourceTeacherSelection,
  selectAllSourceIds,
  sourceTeacherOptionLabel
} from './aiSourceTeacherRules'
import { statusTone } from '../../utils/statusTone'

const loading = ref(false)
const aiConfigured = ref(false)
const generating = ref(false)
const savingDraft = ref(false)
const confirming = ref(false)
const wordExporting = ref(false)
const pdfExporting = ref(false)
const templateUploading = ref(false)
const templateTesting = ref(false)
const templateValidation = ref(null)
const modules = ref([])
const tasks = ref([])
const wordTemplates = ref([])
const currentTask = ref(null)
const sourceTeachers = ref([])
const aiAttachments = ref([])
const editedContent = ref('')
const router = useRouter()

const form = reactive({
  templateType: 'SYSTEM_GENERAL',
  templateFileId: null,
  templateRequirement: '',
  selectedModules: ['teacherProfile', 'papers', 'projects'],
  sourceTeacherIds: [],
  startYear: null,
  endYear: null,
  competitionCategories: [],
  selectedFields: {},
  outputMode: 'AI_DRAFT',
  selectedAttachmentIds: []
})
const fieldOptions = {
  teacherProfile: [['displayName', '姓名'], ['department', '部门'], ['title', '职称'], ['biography', '简介']],
  academicQualifications: [['degree', '学位/学历'], ['institution', '学校'], ['major', '专业'], ['startDate', '开始日期'], ['endDate', '结束日期'], ['description', '说明']],
  teachingAreas: [['name', '名称'], ['description', '说明']],
  researchAreas: [['name', '名称'], ['description', '说明']],
  professionalServices: [['title', '名称'], ['organization', '机构'], ['role', '角色'], ['startDate', '开始日期'], ['endDate', '结束日期'], ['description', '说明']],
  workingExperiences: [['organization', '单位'], ['position', '职位'], ['startDate', '开始日期'], ['endDate', '结束日期'], ['description', '说明']],
  projects: [['projectName', '项目名称'], ['source', '来源'], ['role', '角色'], ['startDate', '开始日期'], ['endDate', '结束日期'], ['fundingAmount', '经费'], ['status', '状态'], ['description', '说明']],
  teachingCourses: [['courseName', '课程'], ['semester', '学期'], ['className', '班级'], ['teachingTarget', '对象'], ['hours', '学时'], ['description', '说明']],
  papers: [['title', '标题'], ['authors', '作者'], ['publicationName', '出版物'], ['publicationType', '类型'], ['publishYear', '年份'], ['doi', 'DOI'], ['abstractText', '摘要'], ['keywords', '关键词']],
  patents: [['patentName', '名称'], ['patentNumber', '专利号'], ['patentType', '类型'], ['status', '状态'], ['applicationDate', '申请日'], ['authorizationDate', '授权日'], ['inventors', '发明人'], ['description', '说明']],
  certificates: [['certificateName', '名称'], ['certificateType', '类型'], ['competitionCategory', '赛事类别'], ['issuingAuthority', '颁发机构'], ['issueDate', '日期'], ['description', '说明']]
}

const currentResult = computed(() => currentTask.value?.result || null)
const canEdit = computed(() => currentResult.value?.status === 'DRAFT')
const canExport = computed(() => currentResult.value?.status === 'CONFIRMED')
const requirementLabel = computed(() => form.templateType === 'CUSTOM' ? '补充生成要求（可选）' : '本次生成要求')
const selfSourceTeacherId = computed(() => sourceTeachers.value.find((teacher) => teacher.self)?.teacherId ?? null)
const canSelectAllSourceTeachers = computed(() => canSelectAllSources(sourceTeachers.value))

async function loadPage() {
  loading.value = true
  try {
    const [moduleList, taskList, templateList, settings, directory, attachments] = await Promise.all([
      getAiModules(),
      listAiTasks(),
      listFiles('AI_WORD_TEMPLATE'),
      getAiSettings(),
      getAiSourceTeachers(),
      getAiEligibleAttachments()
    ])
    modules.value = moduleList
    tasks.value = taskList
    wordTemplates.value = templateList
    aiConfigured.value = settings.configured
    sourceTeachers.value = directory
    form.sourceTeacherIds = reconcileSourceTeacherSelection(form.sourceTeacherIds, directory)
    aiAttachments.value = attachments
  } catch (error) {
    ElMessage.error(error.response?.data?.message || '加载 AI 生成页面失败')
  } finally {
    loading.value = false
  }
}

async function refreshTasks() {
  tasks.value = await listAiTasks()
}

async function submitTask() {
  if (!aiConfigured.value) {
    ElMessage.warning('请先在 AI 模型设置中完成配置')
    router.push('/dashboard/ai-settings')
    return
  }
  if (form.templateType !== 'CUSTOM' && !form.templateRequirement.trim()) {
    ElMessage.warning('使用系统模板时，请填写本次生成要求')
    return
  }
  if (form.templateType === 'CUSTOM' && !form.templateFileId) {
    ElMessage.warning('请选择或上传一个自定义 Word 模板')
    return
  }
  if (!form.selectedModules.length) {
    ElMessage.warning('请至少选择一个数据范围')
    return
  }
  generating.value = true
  try {
    const task = await createAiTask({
      templateType: form.templateType,
      templateFileId: form.templateType === 'CUSTOM' ? form.templateFileId : null,
      templateRequirement: form.templateRequirement,
      selectedModules: form.selectedModules,
      sourceTeacherIds: normalizeSourceTeacherSelection(form.sourceTeacherIds, selfSourceTeacherId.value),
      startYear: form.startYear,
      endYear: form.endYear,
      competitionCategories: form.competitionCategories,
      selectedFields: form.selectedFields,
      outputMode: form.outputMode,
      selectedAttachmentIds: form.selectedAttachmentIds
    })
    await refreshTasks()
    await loadTask(task.id)
    if (task.status === 'FAILED') {
      ElMessage.warning(task.errorMessage || 'AI 生成失败')
    } else {
      ElMessage.success('AI 草稿已生成，请先预览并确认')
    }
  } catch (error) {
    ElMessage.error(error.response?.data?.message || '创建 AI 任务失败')
  } finally {
    generating.value = false
  }
}

async function uploadWordTemplate(options) {
  if (templateUploading.value) {
    return
  }
  templateUploading.value = true
  try {
    const outcome = await runCustomTemplateUpload(
      options.file,
      uploadAiWordTemplate,
      async () => {
        try {
          await ElMessageBox.confirm(
            '未检测到正文插入位置。是否将 AI 生成内容自动添加到文档末尾？',
            '确认模板插入位置',
            {
              confirmButtonText: '添加到文末并上传',
              cancelButtonText: '返回修改模板',
              type: 'warning'
            }
          )
          return true
        } catch {
          return false
        }
      }
    )
    const response = outcome.response
    templateValidation.value = response.validation
    if (outcome.cancelled) {
      ElMessage.info('未保存模板，可修改后重新上传')
      return
    }
    if (!response.file) {
      return
    }
    options.onSuccess?.(response.file)
    wordTemplates.value = await listFiles('AI_WORD_TEMPLATE')
    form.templateType = 'CUSTOM'
    form.templateFileId = response.file.id
    ElMessage.success(response.validation?.autoAppended
      ? '模板已添加正文位置、验证并上传'
      : 'Word 模板已验证、上传并选中')
  } catch (error) {
    if (error !== 'cancel') {
      options.onError?.(error)
      const validation = error.response?.data?.data
      if (validation?.code) {
        templateValidation.value = validation
      }
      ElMessage.error(templateValidationMessage(
        validation?.code,
        error.response?.data?.message || 'Word 模板上传失败'))
    }
  } finally {
    templateUploading.value = false
  }
}

async function refreshAuthorizedSources() {
  const [directory, attachments] = await Promise.all([
    getAiSourceTeachers(),
    getAiEligibleAttachments()
  ])
  sourceTeachers.value = directory
  form.sourceTeacherIds = reconcileSourceTeacherSelection(form.sourceTeacherIds, directory)
  aiAttachments.value = attachments
  const availableAttachmentIds = new Set(attachments.map((item) => item.id))
  form.selectedAttachmentIds = form.selectedAttachmentIds.filter((id) => availableAttachmentIds.has(id))
}

function refreshSourcesOnFocus() {
  refreshAuthorizedSources().catch(() => {})
}

async function downloadExampleTemplate() {
  try {
    await downloadAiWordTemplateExample()
  } catch (error) {
    ElMessage.error(error.response?.data?.message || '下载示例模板失败')
  }
}

async function downloadTemplateTest(template = null) {
  if (templateTesting.value) {
    return
  }
  const templateType = template ? 'CUSTOM' : form.templateType
  const templateFileId = template?.id || (templateType === 'CUSTOM' ? form.templateFileId : null)
  if (templateType === 'CUSTOM' && !templateFileId) {
    ElMessage.warning('请先选择一个自定义 Word 模板')
    return
  }
  templateTesting.value = true
  try {
    await downloadAiWordTemplateTest(templateType, templateFileId)
    ElMessage.success('测试效果已生成，不会产生 AI 调用费用')
  } catch (error) {
    ElMessage.error(error.response?.data?.message || '生成模板测试效果失败')
  } finally {
    templateTesting.value = false
  }
}

function changeTemplateType() {
  templateValidation.value = null
  if (form.templateType !== 'CUSTOM') {
    form.templateFileId = null
  }
}

async function downloadWordTemplate(file) {
  try {
    await downloadFile(file)
  } catch (error) {
    ElMessage.error(error.response?.data?.message || 'Word 模板下载失败')
  }
}

async function removeWordTemplate(file) {
  try {
    await ElMessageBox.confirm(
      `确认删除 Word 模板“${file.originalName}”？历史任务仍可在后台使用该模板导出。`,
      '删除确认',
      { type: 'warning' }
    )
    await deleteFile(file.id)
    const next = afterDeletingTemplate(form, file.id)
    form.templateType = next.templateType
    form.templateFileId = next.templateFileId
    wordTemplates.value = await listFiles('AI_WORD_TEMPLATE')
    ElMessage.success('Word 模板已删除')
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error(error.response?.data?.message || 'Word 模板删除失败')
    }
  }
}

function formatFileSize(size) {
  return `${Math.max(1, Math.ceil(size / 1024))} KB`
}

function formatCreatedAt(value) {
  return value ? new Date(value).toLocaleString('zh-CN') : ''
}

async function loadTask(id) {
  loading.value = true
  try {
    currentTask.value = await getAiTask(id)
    editedContent.value = currentTask.value.result?.editedContent || currentTask.value.result?.draftContent || ''
  } catch (error) {
    ElMessage.error(error.response?.data?.message || '加载 AI 历史失败')
  } finally {
    loading.value = false
  }
}

async function saveDraft() {
  if (!currentResult.value) {
    return
  }
  savingDraft.value = true
  try {
    await updateAiResult(currentResult.value.id, editedContent.value)
    await loadTask(currentTask.value.id)
    await refreshTasks()
    ElMessage.success('草稿已保存')
  } catch (error) {
    ElMessage.error(error.response?.data?.message || '保存草稿失败')
  } finally {
    savingDraft.value = false
  }
}

async function confirmDraft() {
  if (!currentTask.value) {
    return
  }
  confirming.value = true
  try {
    if (canEdit.value) {
      await updateAiResult(currentResult.value.id, editedContent.value)
    }
    await confirmAiTask(currentTask.value.id)
    await loadTask(currentTask.value.id)
    await refreshTasks()
    ElMessage.success('草稿已确认，可以导出 Word 或 PDF')
  } catch (error) {
    ElMessage.error(error.response?.data?.message || '确认草稿失败')
  } finally {
    confirming.value = false
  }
}

async function exportWord() {
  if (wordExporting.value) {
    return
  }
  wordExporting.value = true
  try {
    await downloadAiWord(currentTask.value)
    ElMessage.success('Word 已导出')
  } catch (error) {
    ElMessage.error(await downloadErrorMessage(error, '导出 Word 失败'))
  } finally {
    wordExporting.value = false
  }
}

async function exportPdf() {
  if (pdfExporting.value) {
    return
  }
  pdfExporting.value = true
  try {
    await downloadAiPdf(currentTask.value)
    ElMessage.success('PDF 已导出')
  } catch (error) {
    ElMessage.error(await downloadErrorMessage(error, '导出 PDF 失败'))
  } finally {
    pdfExporting.value = false
  }
}

function selectAllSourceTeachers() {
  if (!canSelectAllSourceTeachers.value) {
    ElMessage.warning('单次最多选择50人')
    return
  }
  form.sourceTeacherIds = selectAllSourceIds(sourceTeachers.value)
}

function clearSourceTeachers() {
  form.sourceTeacherIds = []
}

async function removeTask(task) {
  try {
    await ElMessageBox.confirm('确认删除这条 AI 生成历史？删除后页面不再显示。', '删除确认', { type: 'warning' })
    await deleteAiTask(task.id)
    if (currentTask.value?.id === task.id) {
      currentTask.value = null
      editedContent.value = ''
    }
    await refreshTasks()
    ElMessage.success('AI 生成历史已删除')
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error(error.response?.data?.message || '删除 AI 历史失败')
    }
  }
}

function moduleLabels(keys) {
  const map = new Map(modules.value.map((item) => [item.key, item.label]))
  return (keys || []).map((key) => map.get(key) || key).join('、')
}

function taskTemplateLabel(task) {
  return taskWordTemplateLabel(task)
}

onMounted(() => {
  loadPage()
  window.addEventListener('focus', refreshSourcesOnFocus)
})
onBeforeUnmount(() => window.removeEventListener('focus', refreshSourcesOnFocus))
</script>

<template>
  <section class="page-panel" v-loading="loading">
    <header class="page-header">
      <div>
        <h2>AI 模板生成</h2>
        <p>可选择包含单一内容占位符的 Word 模板，或继续使用文字要求生成。草稿必须人工确认后才能导出。</p>
      </div>
      <el-button :loading="loading" @click="loadPage">刷新</el-button>
    </header>

    <el-alert
      class="privacy-alert"
      type="warning"
      show-icon
      :closable="false"
      title="模板中提取出的正文结构和所选教师资料会发送给 AI；Word 文件本身不会发送。请只选择确实需要的数据范围。"
    />

    <el-alert
      v-if="!aiConfigured"
      class="settings-alert"
      type="warning"
      show-icon
      :closable="false"
      title="当前教师尚未配置 AI 模型，完成设置后才能创建新的 AI 任务。"
    >
      <el-button type="primary" link @click="router.push('/dashboard/ai-settings')">
        前往 AI 模型设置
      </el-button>
    </el-alert>

    <section class="create-panel">
      <el-form label-position="top">
        <el-alert
          class="template-protocol-alert"
          type="info"
          show-icon
          :closable="false"
          title="推荐使用系统模板。上传自己的 DOCX 时，可指定正文位置；未指定时也可以确认后自动添加到文末。"
        />

        <el-form-item label="输出样式">
          <div class="output-style-grid">
            <el-radio-group v-model="form.templateType" @change="changeTemplateType">
              <el-radio-button value="SYSTEM_GENERAL">系统通用模板（推荐）</el-radio-button>
              <el-radio-button value="TEACHER_ACHIEVEMENT">教师成果汇总模板</el-radio-button>
              <el-radio-button value="SIMPLE_REPORT">简洁报告模板</el-radio-button>
              <el-radio-button value="CUSTOM">上传自己的 Word</el-radio-button>
            </el-radio-group>
            <el-button
              v-if="form.templateType !== 'CUSTOM'"
              :loading="templateTesting"
              @click="downloadTemplateTest()"
            >
              下载测试效果
            </el-button>
          </div>
          <div class="form-hint">
            系统模板无需上传文件；使用系统通用模板时，填写下方“本次生成要求”即可。
          </div>
        </el-form-item>

        <div v-if="form.templateType === 'CUSTOM'" class="custom-template-panel">
          <div class="template-selector">
            <el-select v-model="form.templateFileId" clearable placeholder="选择已上传的模板">
              <el-option
                v-for="template in wordTemplates"
                :key="template.id"
                :label="template.originalName"
                :value="template.id"
              />
            </el-select>
            <el-upload
              :show-file-list="false"
              :http-request="uploadWordTemplate"
              :accept="allowedWordTemplateAccept"
              :disabled="templateUploading"
            >
              <el-button :loading="templateUploading">上传 DOCX</el-button>
            </el-upload>
            <el-button @click="downloadExampleTemplate">下载示例模板</el-button>
            <el-button
              :disabled="!form.templateFileId"
              :loading="templateTesting"
              @click="downloadTemplateTest()"
            >
              下载测试效果
            </el-button>
          </div>

          <el-alert
            v-if="templateValidation"
            class="template-validation"
            :type="templateValidation.code === 'VALID_EXACT_PLACEHOLDER' ? 'success' : 'warning'"
            :closable="false"
            show-icon
          >
            <template #title>{{ templateValidationMessage(templateValidation.code, templateValidation.message) }}</template>
            文件格式：{{ templateValidation.code === 'VALID_EXACT_PLACEHOLDER' ? '正常' : '需要处理' }}；
            有效占位符：{{ templateValidation.validPlaceholderCount }}；
            插入位置：{{ templateValidation.insertionLocation }}；
            {{ templateValidation.autoAppended ? '已由系统按确认追加' : '未自动修改' }}
          </el-alert>

          <el-collapse class="advanced-template-help">
            <el-collapse-item title="高级模板说明" name="advanced">
              精确插入时，请在正文或普通表格单元格中放置且只放置一个
              <code v-text="'{{aiContent}}'" />。不支持页眉、页脚、文本框、批注、修订、内容控件、复杂域、
              DOC、DOCM、RTF 或任意复杂 Word 模板；系统不会执行宏或访问外部资源。
            </el-collapse-item>
          </el-collapse>

          <div v-if="wordTemplates.length" class="template-list">
            <div v-for="template in wordTemplates" :key="template.id" class="template-item">
              <div>
                <strong>{{ template.originalName }}</strong>
                <span>{{ formatFileSize(template.fileSize) }} · {{ formatCreatedAt(template.createdAt) }}</span>
              </div>
              <div class="template-actions">
                <el-button link type="primary" @click="form.templateFileId = template.id">选中</el-button>
                <el-button link type="primary" :loading="templateTesting" @click="downloadTemplateTest(template)">测试</el-button>
                <el-button link type="primary" @click="downloadWordTemplate(template)">下载</el-button>
                <el-button link type="danger" @click="removeWordTemplate(template)">删除</el-button>
              </div>
            </div>
          </div>
        </div>

        <el-form-item :label="requirementLabel">
          <el-input
            v-model="form.templateRequirement"
            type="textarea"
            :rows="7"
            :placeholder="form.templateType === 'CUSTOM'
              ? '可补充语气、篇幅或重点要求；留空时按模板结构和教师资料生成。'
              : '例如：请生成一份项目申报用个人学术简介，突出研究方向、代表论文和科研项目。'"
          />
        </el-form-item>
        <el-form-item label="数据范围">
          <el-checkbox-group v-model="form.selectedModules" class="module-grid">
            <el-checkbox v-for="module in modules" :key="module.key" :label="module.key">
              {{ module.label }}
            </el-checkbox>
          </el-checkbox-group>
        </el-form-item>
        <el-form-item label="资料来源人员（留空表示仅使用本人）">
          <el-select v-model="form.sourceTeacherIds" multiple :multiple-limit="50" filterable clearable placeholder="本人或已获得 AI_USE 授权的教师">
            <el-option v-for="teacher in sourceTeachers" :key="teacher.teacherId" :label="sourceTeacherOptionLabel(teacher)" :value="teacher.teacherId" />
          </el-select>
          <div class="source-actions">
            <el-button link type="primary" :disabled="!canSelectAllSourceTeachers" @click="selectAllSourceTeachers">选择全部可用人员</el-button>
            <el-button link @click="clearSourceTeachers">清空选择</el-button>
            <span v-if="!canSelectAllSourceTeachers" class="form-hint">单次最多选择50人</span>
          </div>
          <div class="form-hint">
            这里只显示本人和当前已向你授予 AI 使用权限的教师。选择教师不代表可以使用其全部资料，系统只会读取已获 AI_USE 授权且当前仍有效的具体资料。
          </div>
          <div v-if="sourceTeachers.length === 1" class="form-hint">当前没有其他可用的 AI_USE 授权人员。</div>
        </el-form-item>
        <el-form-item label="已授权附件文本（最多 20 个）">
          <el-select v-model="form.selectedAttachmentIds" multiple filterable clearable collapse-tags placeholder="仅使用明确选择且 OCR 已确认的附件">
            <el-option
              v-for="file in aiAttachments"
              :key="file.id"
              :value="file.id"
              :disabled="!file.ocrConfirmed"
              :label="`${file.fileName} · ${file.ownerDisplayName} · ${file.resourceType}${file.ocrConfirmed ? '' : '（尚未确认 OCR）'}`"
            />
          </el-select>
          <div class="form-hint">附件正文不会缓存到浏览器；未完成 OCR 确认的附件不能用于 AI。</div>
        </el-form-item>
        <div class="form-row">
          <el-form-item label="开始年份"><el-input-number v-model="form.startYear" :min="1900" :max="2100" /></el-form-item>
          <el-form-item label="结束年份"><el-input-number v-model="form.endYear" :min="1900" :max="2100" /></el-form-item>
        </div>
        <el-form-item label="赛事类别">
          <el-checkbox-group v-model="form.competitionCategories"><el-checkbox value="FIRST_CLASS">一类</el-checkbox><el-checkbox value="SECOND_CLASS">二类</el-checkbox></el-checkbox-group>
        </el-form-item>
        <el-form-item label="输出字段（留空表示该模块全部允许字段）">
          <div class="field-groups">
            <div v-for="module in modules.filter((item) => form.selectedModules.includes(item.key))" :key="module.key">
              <strong>{{ module.label }}</strong>
              <el-checkbox-group v-model="form.selectedFields[module.key]">
                <el-checkbox v-for="[value, label] in fieldOptions[module.key] || []" :key="value" :value="value">{{ label }}</el-checkbox>
              </el-checkbox-group>
            </div>
          </div>
        </el-form-item>
        <el-form-item label="输出形式">
          <el-radio-group v-model="form.outputMode"><el-radio-button value="DETAIL">明细</el-radio-button><el-radio-button value="COUNT">数量统计</el-radio-button><el-radio-button value="AI_DRAFT">AI 整理稿</el-radio-button></el-radio-group>
        </el-form-item>
        <div class="create-actions">
          <span class="create-actions-hint">
            {{ aiConfigured ? '生成后用下方草稿预览检查，再导出 Word / PDF' : '先在「AI 模型设置」完成配置才能创建任务' }}
          </span>
          <el-button type="primary" :loading="generating" :disabled="!aiConfigured" @click="submitTask">
            创建 AI 任务
          </el-button>
        </div>
      </el-form>
    </section>

    <div class="layout-grid">
      <section class="history-panel">
        <h3>生成历史</h3>
        <el-empty v-if="!tasks.length" description="暂无 AI 生成历史" />
        <div v-for="task in tasks" :key="task.id" class="task-item">
          <div class="task-main">
            <strong>#{{ task.id }} {{ task.modelName }}</strong>
            <span class="pill" :class="'pill-' + statusTone(task.status)">{{ task.status }}</span>
          </div>
          <p v-if="task.templateRequirement">{{ task.templateRequirement }}</p>
          <span>Word 模板：{{ taskTemplateLabel(task) }}</span>
          <span>{{ moduleLabels(task.selectedModules) }}</span>
          <span v-if="task.errorMessage" class="error-text">{{ task.errorMessage }}</span>
          <div class="task-actions">
            <el-button link type="primary" @click="loadTask(task.id)">查看</el-button>
            <el-button link type="danger" @click="removeTask(task)">删除</el-button>
          </div>
        </div>
      </section>

      <section class="draft-panel">
        <template v-if="currentTask">
          <div class="section-header">
            <div>
              <h3>草稿预览 #{{ currentTask.id }}</h3>
              <p>状态：{{ currentTask.status }} / {{ currentTask.result?.status || '无草稿' }}</p>
              <p>Word 模板：{{ taskTemplateLabel(currentTask) }}</p>
            </div>
            <div class="actions">
              <el-button :disabled="!canEdit" :loading="savingDraft" @click="saveDraft">保存草稿</el-button>
              <el-button type="primary" :disabled="!canEdit" :loading="confirming" @click="confirmDraft">
                确认草稿
              </el-button>
              <el-button :disabled="!canExport" :loading="wordExporting" @click="exportWord">导出 Word</el-button>
              <el-button :disabled="!canExport" :loading="pdfExporting" @click="exportPdf">导出 PDF</el-button>
            </div>
          </div>
          <el-alert
            v-if="currentTask.errorMessage"
            type="error"
            show-icon
            :closable="false"
            :title="currentTask.errorMessage"
          />
          <el-input
            v-else
            v-model="editedContent"
            type="textarea"
            :rows="22"
            :disabled="!canEdit"
          />
        </template>
        <el-empty v-else description="请选择一条生成历史查看草稿" />
      </section>
    </div>
  </section>
</template>

<style scoped>
.section-header,
.task-main,
.task-actions,
.actions {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
}

h3 {
  margin: 0 0 8px;
}

.privacy-alert {
  margin-bottom: 18px;
}

.settings-alert {
  margin-bottom: 18px;
}

.template-protocol-alert {
  margin-bottom: 18px;
}

.template-protocol-alert code {
  font-weight: 700;
}

.create-panel,
.history-panel,
.draft-panel {
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 20px;
  background: var(--surface-subtle);
}

.create-panel {
  margin-bottom: 20px;
}

/* 设置项加起来近 1.5 屏，主按钮吸在视口底部，不用滚到底才能提交 */
.create-actions {
  position: sticky;
  bottom: 0;
  z-index: 2;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 8px 16px;
  margin-top: 4px;
  padding: 12px 0 4px;
  background: var(--surface-subtle);
  border-top: 1px solid var(--border);
}

.create-actions-hint {
  margin-right: auto;
  font-size: 13px;
  color: var(--text-muted);
}

.layout-grid {
  display: grid;
  grid-template-columns: minmax(280px, 0.85fr) minmax(0, 1.5fr);
  gap: 20px;
}

.module-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px 14px;
}

.template-selector {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
}

.output-style-grid {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  width: 100%;
}

.output-style-grid .el-radio-group {
  display: flex;
  flex-wrap: wrap;
}

.custom-template-panel {
  margin-bottom: 18px;
  padding: 16px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--surface);
}

.template-validation,
.advanced-template-help {
  margin-top: 12px;
}

.template-selector .el-select {
  flex: 1;
}

.template-list {
  width: 100%;
  margin-top: 12px;
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 0 12px;
}

.template-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 0;
  border-bottom: 1px solid var(--border);
}

.template-item:last-child {
  border-bottom: 0;
}

.template-item strong,
.template-item span {
  display: block;
}

.template-item span {
  margin-top: 2px;
  font-size: 12px;
  color: var(--text-muted);
}

.template-actions {
  display: flex;
  gap: 8px;
}

.task-item {
  padding: 14px 0;
  border-bottom: 1px solid var(--border);
}

.task-item p {
  margin: 6px 0;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.task-item span {
  display: block;
  font-size: 12px;
  color: var(--text-muted);
}

.error-text {
  color: var(--danger) !important;
}

.task-actions {
  justify-content: flex-start;
  margin-top: 8px;
}

.actions {
  flex-wrap: wrap;
  justify-content: flex-end;
}

@media (max-width: 900px) {
  .section-header,
  .layout-grid {
    display: block;
  }

  .history-panel {
    margin-bottom: 20px;
  }

  .module-grid {
    grid-template-columns: 1fr;
  }

  .template-selector {
    align-items: stretch;
    flex-direction: column;
  }

  .output-style-grid,
  .output-style-grid .el-radio-group {
    align-items: stretch;
    flex-direction: column;
  }
}
</style>
