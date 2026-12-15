<script setup>
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search } from '@element-plus/icons-vue'

import { batchDeleteRecords, batchUpdateRecords, createRecord, listRecord, reorderRecords, updateRecord } from '../../services/academicRecords'
import { cancelOcrTask, confirmCertificateOcrTask, retryOcrTask, updateOcrResult, uploadCertificateOcr } from '../../services/ocrTasks'
import { buildBatchPatch, canReorderRecordCount, moveAdjacent, normalizeSelectedIds } from './achievementListRules'
import { EMPTY_PAPER_FILTER, applyPaperQuery, hasActivePaperFilter } from './achievementFilterRules'
import {
  confirmPaperRatings,
  getJournalMetricSuggestions,
  previewPaperRatings,
  searchPublicationVenues
} from '../../services/publicationRatings'
import {
  findBulkSelectedReference,
  filterBulkConfirmSelection,
  isValidImpactFactor,
  isValidMetricYear,
  sanitizePaperRatingPayload,
  shouldClearCcfSelection
} from './publicationRatingRules'
import { getResourcePolicies, updateResourcePolicies } from '../../services/access'
import {
  allowedFileAccept,
  deleteFile,
  downloadFile,
  listFiles,
  uploadFile
} from '../../services/files'
import { statusTone, visibilityTone } from '../../utils/statusTone'
import RecordFieldItem from './RecordFieldItem.vue'

/* 评级列只在这三种取值上有话说；色调由 statusTone 决定，文案留在这里 */
const metricStatusLabels = {
  MANUAL: 'JCR 人工填写',
  USER_CONFIRMED: '非官方参考已确认',
  SUGGESTED: '非官方参考待确认'
}

const route = useRoute()
const loading = ref(false)
const saving = ref(false)
const drawerVisible = ref(false)
const drawerRef = ref()
const editingId = ref(null)
const records = ref([])
const attachments = ref([])
const attachmentLoading = ref(false)
const attachmentUploading = ref(false)
const policies = ref({})
const venueMatches = ref([])
const venueSearchMessage = ref('')
const venueSearching = ref(false)
const metricSuggestions = ref([])
const bulkDialogVisible = ref(false)
const bulkPreview = ref({ total: 0, page: 1, size: 20, items: [] })
const bulkSelection = ref([])
const selectedVenueName = ref('')
const selectedVenueType = ref('')
const selectedRows = ref([])
const achievementTableRef = ref()
const page = ref(1)
const pageSize = ref(20)
const batchWorking = ref(false)
const reorderWorking = ref(false)
const deletingIds = ref(new Set())
const batchForm = reactive({ isPublic: null, viewAllowed: null, downloadAllowed: null, aiUseAllowed: null })
const quickOcrVisible = ref(false)
const quickOcrWorking = ref(false)
const quickOcrTask = ref(null)
const quickOcrForm = reactive({ certificateName: '', certificateType: '', issuingAuthority: '', issueDate: '', description: '', competitionCategory: 'SECOND_CLASS' })
let venueSearchTimer
const reorderSupported = computed(() => canReorderRecordCount(records.value.length))
/* 论文的筛选与排序只改展示顺序，records 保持后端返回的原样——上移下移按那个顺序提交 */
const paperFilter = reactive({ ...EMPTY_PAPER_FILTER })
const paperSort = reactive({ prop: '', order: '' })
const listIsQueried = computed(() => hasActivePaperFilter(paperFilter) || Boolean(paperSort.prop))
const visibleRecords = computed(() => recordType.value === 'papers'
  ? applyPaperQuery(records.value, paperFilter, paperSort)
  : records.value)
const totalPages = computed(() => Math.max(1, Math.ceil(visibleRecords.value.length / pageSize.value)))
const pagedRecords = computed(() => {
  const start = (page.value - 1) * pageSize.value
  return visibleRecords.value.slice(start, start + pageSize.value)
})
const sortableColumns = ['publishYear', 'journalImpactFactor', 'jcrQuartile']
/* 载体已经从独立一列并进「期刊/会议/出版物名称」单元格里的小标签，表格少一列 */
const visibleColumns = computed(() => (recordType.value === 'papers'
  ? config.value.columns.filter((column) => column !== 'venueType')
  : config.value.columns))
/* 列宽按内容分级：标题类给宽，指标类够放字符即可，宽表才不至于 2 倍横向滚动 */
const columnWidths = {
  title: 220,
  authors: 150,
  publicationName: 170,
  projectName: 200,
  courseName: 190,
  patentName: 190,
  certificateName: 170,
  issuingAuthority: 150,
  source: 130,
  className: 130
}
function columnWidth(column) {
  return columnWidths[column] ?? 120
}
/* 这三列在窄屏会落到横向滚动区外，筛选栏给一个等价入口；两边共用一个排序状态 */
const sortOptions = [
  { value: 'publishYear:descending', label: '年份：新→旧' },
  { value: 'publishYear:ascending', label: '年份：旧→新' },
  { value: 'journalImpactFactor:descending', label: '影响因子：高→低' },
  { value: 'jcrQuartile:ascending', label: 'JCR 分区：Q1 优先' }
]
const sortSelectValue = computed(() => (paperSort.prop ? `${paperSort.prop}:${paperSort.order}` : ''))

const configs = {
  projects: {
    title: '科研项目',
    description: '维护科研项目名称、来源、角色、周期和经费等信息。',
    fields: [
      { key: 'projectName', label: '项目名称', required: true },
      { key: 'source', label: '项目来源' },
      { key: 'role', label: '承担角色' },
      { key: 'startDate', label: '开始日期', type: 'date' },
      { key: 'endDate', label: '结束日期', type: 'date' },
      { key: 'fundingAmount', label: '经费金额', type: 'number', precision: 2, step: 1000 },
      { key: 'status', label: '项目状态' },
      { key: 'description', label: '项目说明', type: 'textarea' }
    ],
    columns: ['projectName', 'source', 'role', 'status']
  },
  teachingCourses: {
    title: '授课记录',
    description: '维护课程、学期、班级、授课对象和学时等信息。',
    fields: [
      { key: 'courseName', label: '课程名称', required: true },
      { key: 'semester', label: '学期' },
      { key: 'className', label: '班级' },
      { key: 'teachingTarget', label: '授课对象' },
      { key: 'hours', label: '学时', type: 'number', precision: 2, step: 1 },
      { key: 'description', label: '说明', type: 'textarea' }
    ],
    columns: ['courseName', 'semester', 'className', 'hours']
  },
  papers: {
    title: '论文/学术成果',
    description: '维护论文、会议论文、书籍章节等学术成果基础信息。',
    /* more: true 的字段收进抽屉里的「更多信息」，避免 23 个输入框一次摊开 */
    fields: [
      { key: 'title', label: '成果标题', required: true },
      { key: 'authors', label: '作者', type: 'textarea' },
      { key: 'publicationName', label: '期刊/会议/出版物名称' },
      {
        key: 'venueType', label: '发表载体', type: 'select', defaultValue: 'UNKNOWN',
        options: [
          { value: 'UNKNOWN', label: '待确认' },
          { value: 'JOURNAL', label: '期刊论文' },
          { value: 'CONFERENCE', label: '会议论文' }
        ]
      },
      { key: 'publishYear', label: '发表年份', type: 'number', precision: 0, step: 1 },
      { key: 'publicationType', label: '成果类型', more: true },
      { key: 'venueAbbreviation', label: '标准简称', more: true },
      { key: 'doi', label: 'DOI', more: true },
      { key: 'volume', label: '卷', more: true },
      { key: 'issue', label: '期', more: true },
      { key: 'pages', label: '页码', more: true },
      { key: 'publisher', label: '出版社', more: true },
      { key: 'url', label: 'URL', more: true },
      { key: 'issn', label: 'ISSN', more: true, visibleWhen: (value) => value.venueType === 'JOURNAL' },
      { key: 'eissn', label: 'eISSN', more: true, visibleWhen: (value) => value.venueType === 'JOURNAL' },
      { key: 'jcrDataYear', label: 'JCR 数据年度', type: 'number', precision: 0, step: 1, more: true, visibleWhen: (value) => value.venueType === 'JOURNAL' },
      { key: 'journalImpactFactor', label: 'Journal Impact Factor', type: 'number', precision: 6, step: 0.1, more: true, visibleWhen: (value) => value.venueType === 'JOURNAL' },
      {
        key: 'jcrQuartile', label: 'JCR 分区', type: 'select', more: true, visibleWhen: (value) => value.venueType === 'JOURNAL',
        options: ['Q1', 'Q2', 'Q3', 'Q4'].map((value) => ({ value, label: value }))
      },
      { key: 'jcrSubject', label: 'JCR 学科', more: true, visibleWhen: (value) => value.venueType === 'JOURNAL' },
      { key: 'metricSourceDescription', label: '指标来源说明', more: true, visibleWhen: (value) => value.venueType === 'JOURNAL' },
      { key: 'metricSourceUrl', label: '指标来源 URL（后端不会访问）', more: true, visibleWhen: (value) => value.venueType === 'JOURNAL' },
      { key: 'abstractText', label: '摘要', type: 'textarea', rows: 5, more: true },
      { key: 'keywords', label: '关键词', more: true }
    ],
    columns: ['title', 'authors', 'publicationName', 'venueType', 'ccfRank', 'jcrQuartile', 'journalImpactFactor', 'publishYear']
  },
  patents: {
    title: '专利',
    description: '维护专利名称、专利号、类型、状态和发明人等信息。',
    fields: [
      { key: 'patentName', label: '专利名称', required: true },
      { key: 'patentNumber', label: '专利号' },
      { key: 'patentType', label: '专利类型' },
      { key: 'status', label: '状态' },
      { key: 'applicationDate', label: '申请日期', type: 'date' },
      { key: 'authorizationDate', label: '授权日期', type: 'date' },
      { key: 'inventors', label: '发明人', type: 'textarea' },
      { key: 'description', label: '说明', type: 'textarea' }
    ],
    columns: ['patentName', 'patentNumber', 'patentType', 'status']
  },
  certificates: {
    title: '证书',
    description: '维护证书名称、类型、颁发机构和颁发日期等信息。',
    fields: [
      { key: 'certificateName', label: '证书名称', required: true },
      { key: 'certificateType', label: '证书类型' },
      {
        key: 'competitionCategory',
        label: '赛事类别',
        type: 'select',
        options: [
          { value: 'FIRST_CLASS', label: '一类' },
          { value: 'SECOND_CLASS', label: '二类' }
        ],
        defaultValue: 'SECOND_CLASS'
      },
      { key: 'issuingAuthority', label: '颁发机构' },
      { key: 'issueDate', label: '颁发日期', type: 'date' },
      { key: 'description', label: '说明', type: 'textarea' }
    ],
    columns: ['certificateName', 'certificateType', 'competitionCategory', 'issuingAuthority', 'issueDate']
  }
}

const recordType = computed(() => route.meta.recordType)
const config = computed(() => configs[recordType.value])
/* 核心字段直接展开，「更多信息」默认收起；只有 papers 配了 more 标记 */
const coreFields = computed(() => config.value.fields.filter((field) => !field.more))
const moreFields = computed(() => config.value.fields.filter((field) => field.more))
const morePanels = ref([])
const attachmentBusinessTypes = {
  papers: 'PAPER',
  patents: 'PATENT',
  certificates: 'CERTIFICATE'
}
const accessResourceTypes = {
  projects: 'PROJECT',
  teachingCourses: 'TEACHING_COURSE',
  papers: 'PAPER',
  patents: 'PATENT',
  certificates: 'CERTIFICATE'
}
const supportsAttachments = computed(() => Boolean(attachmentBusinessTypes[recordType.value]))

const form = reactive({})
/* 提交前就地标注必填项，不再只靠顶部 toast 说一句「不能为空」 */
const fieldErrors = reactive({})
/* 判断抽屉关闭时是否存在未保存改动 */
const initialSnapshot = ref('')

function formSnapshot() {
  const data = {}
  for (const field of config.value.fields) data[field.key] = form[field.key] ?? ''
  return JSON.stringify({
    data,
    isPublic: form.isPublic,
    ccfReferenceId: form.ccfReferenceId,
    manualCcfRank: form.manualCcfRank,
    manualCcfCategoryId: form.manualCcfCategoryId,
    manualCcfCategoryName: form.manualCcfCategoryName
  })
}

const hasUnsavedChanges = computed(() => drawerVisible.value && formSnapshot() !== initialSnapshot.value)

function resetForm(record = null) {
  Object.keys(form).forEach((key) => delete form[key])
  Object.keys(fieldErrors).forEach((key) => delete fieldErrors[key])
  for (const field of config.value.fields) {
    form[field.key] = record?.[field.key] ?? field.defaultValue ?? (field.type === 'number' ? null : '')
  }
  form.isPublic = record?.isPublic ?? true
  form.ccfReferenceId = record?.ccfReferenceId ?? null
  form.ccfConfirmed = Boolean(record?.ccfConfirmedAt)
  form.manualCcfRank = null
  form.manualCcfCategoryId = null
  form.manualCcfCategoryName = null
  form.journalMetricReferenceId = null
  form.metricConfirmed = false
  editingId.value = record?.id ?? null
  venueMatches.value = []
  metricSuggestions.value = []
  selectedVenueName.value = record?.ccfReferenceId ? (record.publicationName || '') : ''
  selectedVenueType.value = record?.ccfReferenceId ? (record.venueType || '') : ''
  /* 编辑已有记录时展开「更多信息」，避免已填内容藏在折叠区里 */
  morePanels.value = record && moreFields.value.length ? ['more'] : []
  initialSnapshot.value = formSnapshot()
}

function buildPayload() {
  const payload = {}
  for (const field of config.value.fields) {
    const value = form[field.key]
    payload[field.key] = value === '' ? null : value
  }
  payload.isPublic = form.isPublic ?? true
  payload.ccfReferenceId = form.ccfReferenceId
  payload.ccfConfirmed = Boolean(form.ccfConfirmed)
  payload.manualCcfRank = form.manualCcfRank
  payload.manualCcfCategoryId = form.manualCcfCategoryId
  payload.manualCcfCategoryName = form.manualCcfCategoryName
  payload.journalMetricReferenceId = form.journalMetricReferenceId
  payload.metricConfirmed = Boolean(form.metricConfirmed)
  return recordType.value === 'papers' ? sanitizePaperRatingPayload(payload, selectedVenueType.value) : payload
}

async function loadVenueMatches() {
  if (recordType.value !== 'papers' || !['JOURNAL', 'CONFERENCE'].includes(form.venueType)
      || !form.publicationName || form.publicationName.trim().length < 2) {
    venueMatches.value = []
    return
  }
  venueSearching.value = true
  try {
    const response = await searchPublicationVenues(form.publicationName.trim(), form.venueType)
    venueMatches.value = response.items || []
    venueSearchMessage.value = response.message || ''
  } catch {
    venueMatches.value = []
    venueSearchMessage.value = 'CCF 参考数据查询失败'
  } finally {
    venueSearching.value = false
  }
}

function selectVenueMatch(match) {
  selectedVenueName.value = match.standardName
  selectedVenueType.value = match.venueType || form.venueType
  form.ccfReferenceId = match.referenceId
  form.ccfConfirmed = true
  form.manualCcfRank = null
  form.manualCcfCategoryId = null
  form.manualCcfCategoryName = null
  form.publicationName = match.standardName
  form.venueAbbreviation = match.abbreviation || ''
  revealMoreFields()
}

async function loadMetricSuggestions() {
  try {
    metricSuggestions.value = await getJournalMetricSuggestions({
      issn: form.issn || undefined,
      eissn: form.eissn || undefined,
      journalName: form.publicationName || undefined,
      year: form.jcrDataYear || undefined
    })
    if (!metricSuggestions.value.length) {
      ElMessage.info('当前未内置符合许可要求的非官方 JCR 建议数据，请手工填写并自行核实')
    }
  } catch (error) {
    ElMessage.error(error.response?.data?.message || 'JCR 建议查询失败')
  }
}

function selectMetricSuggestion(suggestion) {
  form.journalMetricReferenceId = suggestion.referenceId
  form.jcrDataYear = suggestion.dataYear
  form.journalImpactFactor = suggestion.impactFactor
  form.jcrQuartile = suggestion.jcrQuartile
  form.jcrSubject = suggestion.subject || ''
  form.metricSourceDescription = suggestion.sourceName
  form.metricSourceUrl = suggestion.sourceUrl
  form.metricConfirmed = false
  revealMoreFields()
}

/* 采纳的建议值写在「更多信息」里，展开才看得见改动 */
function revealMoreFields() {
  if (moreFields.value.length && !morePanels.value.includes('more')) {
    morePanels.value = [...morePanels.value, 'more']
  }
}

async function openBulkPreview(page = 1) {
  try {
    bulkPreview.value = await previewPaperRatings(page, 20)
    bulkSelection.value = []
    bulkDialogVisible.value = true
  } catch (error) {
    ElMessage.error(error.response?.data?.message || '历史论文扫描失败')
  }
}

function chooseBulkCandidate(item, referenceId) {
  const existing = bulkSelection.value.find((selection) => selection.paperId === item.paperId)
  if (existing) existing.referenceId = referenceId
  else bulkSelection.value.push({ paperId: item.paperId, referenceId, status: item.status })
}

async function submitBulkConfirmation() {
  const selected = filterBulkConfirmSelection(bulkSelection.value)
  if (!selected.length) return ElMessage.warning('请先选择需要确认的匹配结果')
  try {
    await confirmPaperRatings(selected.map(({ paperId, referenceId }) => ({ paperId, referenceId })))
    ElMessage.success(`已确认 ${selected.length} 条 CCF 匹配结果`)
    bulkDialogVisible.value = false
    await loadRecords()
  } catch (error) {
    ElMessage.error(error.response?.data?.message || '批量确认失败')
  }
}

async function loadRecords() {
  loading.value = true
  try {
    const [recordList, policyList] = await Promise.all([
      listRecord(recordType.value),
      getResourcePolicies(accessResourceTypes[recordType.value])
    ])
    records.value = recordList
    if (page.value > totalPages.value) page.value = totalPages.value
    policies.value = Object.fromEntries(policyList.map((item) => [item.resourceId, item]))
    savingPolicyKeys.value.clear()
    savedPolicyKeys.value.clear()
  } catch (error) {
    ElMessage.error(error.response?.data?.message || `加载${config.value.title}失败`)
  } finally {
    loading.value = false
  }
}

/* 内部访问开关改动即写库，不再依赖顶部「保存内部权限」——少一步，也不会忘点后静默丢失 */
const policyFieldLabels = {
  viewAllowed: '查看权限',
  downloadAllowed: '下载申请开关',
  aiUseAllowed: 'AI 使用申请开关'
}
const savingPolicyKeys = ref(new Set())
const savedPolicyKeys = ref(new Set())

function policyKey(row, field) {
  return `${row.id}:${field}`
}

function isSavingPolicy(row, field) {
  return savingPolicyKeys.value.has(policyKey(row, field))
}

function isRowSaving(row) {
  return Object.keys(policyFieldLabels).some((field) => savingPolicyKeys.value.has(policyKey(row, field)))
}

function policyStatus(row) {
  const keys = Object.keys(policyFieldLabels).map((field) => policyKey(row, field))
  if (keys.some((key) => savingPolicyKeys.value.has(key))) return '保存中…'
  if (keys.some((key) => savedPolicyKeys.value.has(key))) return '已保存'
  return ''
}

async function savePolicy(row, field, nextValue) {
  const key = policyKey(row, field)
  if (savingPolicyKeys.value.has(key)) return
  const current = policies.value[row.id]
  if (!current) return
  savingPolicyKeys.value.add(key)
  savedPolicyKeys.value.delete(key)
  try {
    await updateResourcePolicies([{
      resourceType: accessResourceTypes[recordType.value],
      resourceId: row.id,
      viewAllowed: Boolean(current.viewAllowed),
      downloadAllowed: Boolean(current.downloadAllowed),
      aiUseAllowed: Boolean(current.aiUseAllowed)
    }])
    savedPolicyKeys.value.add(key)
    ElMessage.success(`${policyFieldLabels[field]}已更新`)
  } catch (error) {
    current[field] = !nextValue
    ElMessage.error(error.response?.data?.message || '保存内部访问权限失败，开关已还原')
  } finally {
    savingPolicyKeys.value.delete(key)
  }
}

function openCreateDrawer() {
  resetForm()
  attachments.value = []
  drawerVisible.value = true
}

function openEditDrawer(record) {
  resetForm(record)
  loadAttachments(record.id)
  drawerVisible.value = true
}

/* 必填项在前端先拦一道：省掉一次服务端往返，并且把问题标在输入框上。
   抽屉里的提示不用 toast——长提示会盖住抽屉标题，改为就地标红并滚动到第一个出错的字段。 */
function validateRequired() {
  Object.keys(fieldErrors).forEach((key) => delete fieldErrors[key])
  let missing = 0
  for (const field of config.value.fields) {
    if (!field.required) continue
    if (field.visibleWhen && !field.visibleWhen(form)) continue
    if (String(form[field.key] ?? '').trim()) continue
    fieldErrors[field.key] = '此项必填'
    missing += 1
  }
  if (!missing) return true
  revealMoreFields()
  nextTick(focusFirstInvalid)
  return false
}

function focusFirstInvalid() {
  const root = drawerRef.value?.$el
  const scope = root?.querySelector ? root : document
  scope.querySelector('.el-form-item.is-error')?.scrollIntoView({ block: 'center', behavior: 'smooth' })
}

/* 关抽屉前先看有没有改动，避免误点遮罩把填了一半的内容丢掉 */
async function closeDrawer(done) {
  if (hasUnsavedChanges.value) {
    try {
      await ElMessageBox.confirm('抽屉里有还没保存的内容，关闭后会丢失。', '放弃这些修改？', {
        confirmButtonText: '放弃修改',
        cancelButtonText: '继续编辑',
        type: 'warning'
      })
    } catch {
      return
    }
  }
  if (typeof done === 'function') done()
  else drawerVisible.value = false
}

/* 保存后默认关闭。「保存并继续」留在抽屉并直接进入编辑态：
   带附件的记录常要接着传文件，省掉「关掉抽屉→重新打开这条」的两步。 */
async function saveRecord(keepOpen = false) {
  if (!validateRequired()) return
  saving.value = true
  try {
    if (recordType.value === 'papers') {
      if (!isValidImpactFactor(form.journalImpactFactor)) throw new Error('影响因子必须为非负有限数且最多 6 位小数')
      if (!isValidMetricYear(form.jcrDataYear)) throw new Error('JCR 数据年度不合法')
    }
    const payload = buildPayload()
    if (editingId.value) {
      await updateRecord(recordType.value, editingId.value, payload)
    } else {
      const created = await createRecord(recordType.value, payload)
      editingId.value = created?.id ?? null
      /* 未拿到 id 时不假装停在编辑态，否则附件按钮会出现但传不上去 */
      if (keepOpen && !editingId.value) keepOpen = false
    }
    initialSnapshot.value = formSnapshot()
    if (keepOpen) {
      ElMessage.success(supportsAttachments.value ? '已保存，可以继续上传附件' : '已保存，可继续修改')
      if (supportsAttachments.value && editingId.value) await loadAttachments(editingId.value)
      await loadRecords()
      return
    }
    ElMessage.success('保存成功')
    drawerVisible.value = false
    await loadRecords()
  } catch (error) {
    ElMessage.error(error.response?.data?.message || error.message || '保存失败')
  } finally {
    saving.value = false
  }
}

async function removeRecord(record) {
  if (deletingIds.value.has(record.id)) return
  try {
    await ElMessageBox.confirm('确认删除这条记录？关联附件将立即不可访问，历史安全审计仍会保留。', '删除确认', { type: 'warning' })
    deletingIds.value = new Set([...deletingIds.value, record.id])
    await batchDeleteRecords(recordType.value, [record.id])
    ElMessage.success('删除成功')
    await loadRecords()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error(error.response?.data?.message || '删除失败')
    }
  } finally {
    const next = new Set(deletingIds.value); next.delete(record.id); deletingIds.value = next
  }
}

async function moveRecord(row, direction) {
  if (reorderWorking.value) return
  if (!reorderSupported.value) {
    ElMessage.warning('当前成果超过 100 条，暂不支持页面调整顺序')
    return
  }
  const orderedIds = moveAdjacent(records.value.map((item) => item.id), row.id, direction)
  if (orderedIds.every((id, index) => id === records.value[index].id)) return
  reorderWorking.value = true
  try {
    await reorderRecords(recordType.value, orderedIds)
    await loadRecords()
  } catch (error) {
    ElMessage.error(error.response?.data?.message || '调整顺序失败')
  } finally { reorderWorking.value = false }
}

/* 上移/下移在操作列里收进「更多」：它们是低频动作，不该和编辑/删除抢同样的宽度 */
function canMove(row, index, direction) {
  if (!reorderSupported.value || listIsQueried.value || reorderWorking.value) return false
  const position = rowGlobalIndex(index)
  return direction < 0 ? position > 0 : position < visibleRecords.value.length - 1
}

function onMoveCommand(row, index, command) {
  if (!canMove(row, index, command === 'up' ? -1 : 1)) return
  moveRecord(row, command === 'up' ? -1 : 1)
}

function onSelectionChange(rows) { selectedRows.value = rows }
function onPaperSortChange({ prop, order }) {
  paperSort.prop = order ? prop : ''
  paperSort.order = order || ''
  page.value = 1
}

function onSortSelect(value) {
  if (!value) {
    clearPaperQuery()
    return
  }
  const [prop, order] = String(value).split(':')
  paperSort.prop = prop
  paperSort.order = order
  page.value = 1
  /* 让表头箭头与下拉保持一致；table.sort 会再发一次 sort-change，值相同不会抖动 */
  achievementTableRef.value?.sort?.(prop, order)
}

function clearPaperQuery() {
  Object.assign(paperFilter, EMPTY_PAPER_FILTER)
  paperSort.prop = ''
  paperSort.order = ''
  achievementTableRef.value?.clearSort?.()
  page.value = 1
}

function rowGlobalIndex(index) {
  return (page.value - 1) * pageSize.value + index
}

function clearSelection() {
  achievementTableRef.value?.clearSelection()
  selectedRows.value = []
}

async function applyBatch() {
  if (batchWorking.value) return
  try {
    const ids = normalizeSelectedIds(selectedRows.value)
    if (!ids.length) return
    const patch = buildBatchPatch(batchForm)
    if (!Object.keys(patch).length) return ElMessage.warning('请至少选择一项要修改的内容')
    batchWorking.value = true
    await batchUpdateRecords(recordType.value, { ids, ...patch })
    ElMessage.success(`已更新 ${ids.length} 条记录`)
    clearSelection()
    await loadRecords()
  } catch (error) { ElMessage.error(error.response?.data?.message || error.message || '批量修改失败') }
  finally { batchWorking.value = false }
}

async function deleteBatch() {
  if (batchWorking.value) return
  try {
    const ids = normalizeSelectedIds(selectedRows.value)
    if (!ids.length) return
    await ElMessageBox.confirm(`确认删除选中的 ${ids.length} 条记录？关联附件将立即不可访问，历史审计仍会保留。`, '批量删除确认', { type: 'warning' })
    batchWorking.value = true
    await batchDeleteRecords(recordType.value, ids)
    ElMessage.success(`已删除 ${ids.length} 条记录`)
    clearSelection()
    await loadRecords()
  } catch (error) { if (error !== 'cancel') ElMessage.error(error.response?.data?.message || '批量删除失败') }
  finally { batchWorking.value = false }
}

function openQuickOcr() {
  quickOcrTask.value = null
  Object.assign(quickOcrForm, { certificateName: '', certificateType: '', issuingAuthority: '', issueDate: '', description: '', competitionCategory: 'SECOND_CLASS' })
  quickOcrVisible.value = true
}

async function uploadQuickOcr(options) {
  if (quickOcrWorking.value) return
  quickOcrWorking.value = true
  try {
    const task = await uploadCertificateOcr(options.file)
    quickOcrTask.value = task
    const candidate = task.results?.[0] || {}
    Object.assign(quickOcrForm, {
      certificateName: candidate.certificateName || '', certificateType: candidate.certificateType || '',
      issuingAuthority: candidate.issuingAuthority || '', issueDate: candidate.issueDate || '',
      description: candidate.description || '', competitionCategory: 'SECOND_CLASS'
    })
    options.onSuccess?.(task)
  } catch (error) { options.onError?.(error); ElMessage.error(error.response?.data?.message || '证书 OCR 识别失败，可重新上传或转为手工填写') }
  finally { quickOcrWorking.value = false }
}

async function confirmQuickOcr() {
  if (quickOcrWorking.value || !quickOcrTask.value?.results?.[0]) return
  quickOcrWorking.value = true
  try {
    const result = quickOcrTask.value.results[0]
    const { competitionCategory, ...certificateFields } = quickOcrForm
    await updateOcrResult(result.id, certificateFields)
    await confirmCertificateOcrTask(quickOcrTask.value.id, [result.id], quickOcrForm.competitionCategory)
    ElMessage.success('证书已创建，原文件已加密关联')
    quickOcrTask.value = null
    quickOcrVisible.value = false
    await loadRecords()
  } catch (error) { ElMessage.error(error.response?.data?.message || '确认 OCR 结果失败') }
  finally { quickOcrWorking.value = false }
}

async function cancelQuickOcr() {
  const taskId = quickOcrTask.value?.id
  quickOcrTask.value = null
  if (taskId) await cancelOcrTask(taskId).catch(() => {})
  quickOcrVisible.value = false
}

async function retryQuickOcr() {
  if (quickOcrWorking.value || !quickOcrTask.value?.id) return
  quickOcrWorking.value = true
  try {
    quickOcrTask.value = await retryOcrTask(quickOcrTask.value.id)
    const candidate = quickOcrTask.value.results?.[0]
    if (candidate) Object.assign(quickOcrForm, candidate, { competitionCategory: quickOcrForm.competitionCategory })
  } catch (error) { ElMessage.error(error.response?.data?.message || '重新识别失败') }
  finally { quickOcrWorking.value = false }
}

async function loadAttachments(recordId = editingId.value) {
  if (!supportsAttachments.value || !recordId) {
    attachments.value = []
    return
  }
  attachmentLoading.value = true
  try {
    attachments.value = await listFiles(attachmentBusinessTypes[recordType.value], recordId)
  } catch (error) {
    ElMessage.error(error.response?.data?.message || '加载附件失败')
  } finally {
    attachmentLoading.value = false
  }
}

async function uploadAttachmentFile(options) {
  if (!editingId.value) {
    ElMessage.warning('请先保存记录，再上传附件')
    return
  }
  attachmentUploading.value = true
  try {
    const uploaded = await uploadFile(
      options.file,
      attachmentBusinessTypes[recordType.value],
      editingId.value
    )
    options.onSuccess?.(uploaded)
    ElMessage.success(
      '附件已加密保存；查看默认开启，下载和 AI 使用申请默认关闭，可在“我的附件权限”中调整。')
    await loadAttachments()
  } catch (error) {
    options.onError?.(error)
    ElMessage.error(error.response?.data?.message || '附件上传失败')
  } finally {
    attachmentUploading.value = false
  }
}

async function downloadAttachment(file) {
  try {
    await downloadFile(file)
  } catch (error) {
    ElMessage.error(error.response?.data?.message || '附件下载失败')
  }
}

async function removeAttachment(file) {
  try {
    await ElMessageBox.confirm('确认删除这个附件？', '删除确认', { type: 'warning' })
    await deleteFile(file.id)
    ElMessage.success('附件已删除')
    await loadAttachments()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error(error.response?.data?.message || '附件删除失败')
    }
  }
}

function fieldLabel(key) {
  const ratingLabels = {
    ccfRank: 'CCF 等级',
    jcrQuartile: 'JCR 分区',
    journalImpactFactor: '影响因子'
  }
  return config.value.fields.find((field) => field.key === key)?.label || ratingLabels[key] || key
}

function fieldValue(row, key) {
  const field = config.value.fields.find((item) => item.key === key)
  if (key === 'venueType') return { JOURNAL: '期刊', CONFERENCE: '会议', UNKNOWN: '待确认' }[row[key]] || '待确认'
  return field?.options?.find((option) => option.value === row[key])?.label ?? row[key]
}

watch(recordType, () => {
  resetForm()
  clearPaperQuery()
  attachments.value = []
  page.value = 1
  loadRecords()
})

watch(pageSize, () => {
  if (page.value > totalPages.value) page.value = totalPages.value
})

/* 条件一变就回到第一页，否则页码可能停在一个已经不存在的页上 */
watch(() => [paperFilter.keyword, paperFilter.venueType, paperFilter.jcrQuartile, paperFilter.yearFrom, paperFilter.yearTo], () => {
  page.value = 1
})

watch(visibleRecords, () => {
  if (page.value > totalPages.value) page.value = totalPages.value
})

/* 填上内容就把红字撤掉，不必等下一次点保存 */
watch(form, () => {
  for (const key of Object.keys(fieldErrors)) {
    if (String(form[key] ?? '').trim()) delete fieldErrors[key]
  }
}, { deep: true })

watch(() => [recordType.value, form.publicationName, form.venueType], () => {
  if (form.ccfReferenceId && (
    (selectedVenueName.value && form.publicationName !== selectedVenueName.value)
    || shouldClearCcfSelection(selectedVenueType.value, form.venueType)
  )) {
    form.ccfReferenceId = null
    form.ccfConfirmed = false
    form.venueAbbreviation = ''
    selectedVenueName.value = ''
    selectedVenueType.value = ''
  }
  clearTimeout(venueSearchTimer)
  venueSearchTimer = setTimeout(loadVenueMatches, 350)
})

onMounted(() => {
  resetForm()
  loadRecords()
})
</script>

<template>
  <section class="page-panel">
    <header class="page-header">
      <div>
        <h2>{{ config.title }}</h2>
        <p>{{ config.description }}</p>
        <p class="header-hint">行内「查看 / 下载 / AI」开关改动后立即保存；关闭权限会撤销对应的有效授权。</p>
      </div>
      <div>
        <el-button v-if="recordType === 'papers'" @click="openBulkPreview()">历史论文智能补全</el-button>
        <el-button v-if="recordType === 'certificates'" type="success" @click="openQuickOcr">上传证书并 OCR 识别</el-button>
        <el-button type="primary" @click="openCreateDrawer">新增</el-button>
      </div>
    </header>

    <div v-if="recordType === 'papers'" class="paper-filter">
      <el-input
        v-model="paperFilter.keyword"
        clearable
        placeholder="搜索标题、作者、期刊、关键词"
        class="paper-filter-keyword"
      >
        <template #prefix><el-icon><Search /></el-icon></template>
      </el-input>
      <el-select v-model="paperFilter.venueType" placeholder="全部载体" clearable class="paper-filter-select">
        <el-option label="期刊论文" value="JOURNAL" />
        <el-option label="会议论文" value="CONFERENCE" />
        <el-option label="待确认" value="UNKNOWN" />
      </el-select>
      <el-select v-model="paperFilter.jcrQuartile" placeholder="全部 JCR 分区" clearable class="paper-filter-select">
        <el-option v-for="quartile in ['Q1', 'Q2', 'Q3', 'Q4']" :key="quartile" :label="quartile" :value="quartile" />
      </el-select>
      <el-select
        :model-value="sortSelectValue"
        placeholder="排序"
        clearable
        class="paper-filter-select"
        @update:model-value="onSortSelect"
      >
        <el-option v-for="option in sortOptions" :key="option.value" :label="option.label" :value="option.value" />
      </el-select>
      <el-input-number
        v-model="paperFilter.yearFrom"
        :min="1950"
        :max="2100"
        :controls="false"
        placeholder="起始年"
        class="paper-filter-year"
      />
      <span class="paper-filter-dash">—</span>
      <el-input-number
        v-model="paperFilter.yearTo"
        :min="1950"
        :max="2100"
        :controls="false"
        placeholder="截止年"
        class="paper-filter-year"
      />
      <span class="paper-filter-count">筛出 {{ visibleRecords.length }} / 共 {{ records.length }} 条</span>
      <el-button v-if="listIsQueried" link type="primary" @click="clearPaperQuery">清除筛选与排序</el-button>
      <span v-if="listIsQueried" class="paper-filter-hint">筛选或排序生效时不能调整顺序</span>
    </div>

    <div v-if="selectedRows.length" class="batch-toolbar">
      <strong>已选择 {{ selectedRows.length }} 条</strong>
      <el-select v-model="batchForm.isPublic" clearable placeholder="公开状态">
        <el-option label="公开" :value="true" /><el-option label="隐藏" :value="false" />
      </el-select>
      <el-select v-model="batchForm.viewAllowed" clearable placeholder="查看权限">
        <el-option label="开启" :value="true" /><el-option label="关闭" :value="false" />
      </el-select>
      <el-select v-model="batchForm.downloadAllowed" clearable placeholder="下载申请">
        <el-option label="开启" :value="true" /><el-option label="关闭" :value="false" />
      </el-select>
      <el-select v-model="batchForm.aiUseAllowed" clearable placeholder="AI 使用申请">
        <el-option label="开启" :value="true" /><el-option label="关闭" :value="false" />
      </el-select>
      <el-button :disabled="!selectedRows.length" :loading="batchWorking" @click="applyBatch">批量修改</el-button>
      <el-button type="danger" plain :disabled="!selectedRows.length" :loading="batchWorking" @click="deleteBatch">批量删除</el-button>
      <el-button :disabled="!selectedRows.length" @click="clearSelection">清空选择</el-button>
    </div>

    <el-alert
      v-if="!reorderSupported"
      title="当前成果超过 100 条，暂不支持页面调整顺序；批量操作仍为单次最多 100 条。"
      type="warning"
      :closable="false"
      show-icon
      class="reorder-limit-alert"
    />

    <el-table ref="achievementTableRef" class="achievement-table" v-loading="loading" :data="pagedRecords" row-key="id" border @selection-change="onSelectionChange" @sort-change="onPaperSortChange">
      <el-table-column type="selection" width="48" reserve-selection :selectable="(row) => selectedRows.some((item) => item.id === row.id) || selectedRows.length < 100" />
      <el-table-column type="index" label="序号" width="70" :index="(index) => (page - 1) * pageSize + index + 1" />
      <el-table-column
        v-for="column in visibleColumns"
        :key="column"
        :prop="column"
        :label="fieldLabel(column)"
        :min-width="columnWidth(column)"
        :sortable="sortableColumns.includes(column) ? 'custom' : false"
      >
        <template #default="{ row }">
          <span v-if="column === 'publicationName'" class="venue-cell">
            <span class="pill pill-slate">{{ fieldValue(row, 'venueType') }}</span>
            {{ row.publicationName || '—' }}
          </span>
          <template v-else>{{ fieldValue(row, column) }}</template>
        </template>
      </el-table-column>
      <el-table-column label="状态" min-width="180">
        <template #default="{ row }">
          <div class="pill-group">
            <span class="pill" :class="'pill-' + visibilityTone(row.isPublic)">
              {{ row.isPublic ? '公开' : '隐藏' }}
            </span>
            <template v-if="recordType === 'papers'">
              <span v-if="row.ccfConfirmedAt" class="pill" :class="'pill-' + statusTone(row.ccfSource === 'MANUAL_USER_ENTRY' ? 'MANUAL' : 'USER_CONFIRMED')">
                {{ row.ccfSource === 'MANUAL_USER_ENTRY' ? 'CCF 人工填写' : 'CCF 用户确认' }}
              </span>
              <span v-if="row.metricStatus" class="pill" :class="'pill-' + statusTone(row.metricStatus)">
                {{ metricStatusLabels[row.metricStatus] || row.metricStatus }}
              </span>
            </template>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="内部访问" min-width="250">
        <template #default="{ row }">
          <div v-if="policies[row.id]" class="policy-switches">
            <el-switch
              v-model="policies[row.id].viewAllowed"
              :loading="isSavingPolicy(row, 'viewAllowed')"
              :disabled="isSavingPolicy(row, 'viewAllowed')"
              active-text="查看"
              @change="value => savePolicy(row, 'viewAllowed', value)"
            />
            <el-switch
              v-model="policies[row.id].downloadAllowed"
              :loading="isSavingPolicy(row, 'downloadAllowed')"
              :disabled="isSavingPolicy(row, 'downloadAllowed')"
              active-text="可申请下载"
              @change="value => savePolicy(row, 'downloadAllowed', value)"
            />
            <el-switch
              v-model="policies[row.id].aiUseAllowed"
              :loading="isSavingPolicy(row, 'aiUseAllowed')"
              :disabled="isSavingPolicy(row, 'aiUseAllowed')"
              active-text="可申请 AI"
              @change="value => savePolicy(row, 'aiUseAllowed', value)"
            />
            <span v-if="policyStatus(row)" class="policy-state" :class="{ saving: isRowSaving(row) }">
              {{ policyStatus(row) }}
            </span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="150" fixed="right">
        <template #default="{ row, $index }">
          <el-button link type="primary" @click="openEditDrawer(row)">编辑</el-button>
          <el-button link type="danger" :loading="deletingIds.has(row.id)" @click="removeRecord(row)">删除</el-button>
          <el-dropdown v-if="reorderSupported" trigger="click" class="row-more" @command="(command) => onMoveCommand(row, $index, command)">
            <el-button link>更多</el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="up" :disabled="!canMove(row, $index, -1) || listIsQueried">上移</el-dropdown-item>
                <el-dropdown-item command="down" :disabled="!canMove(row, $index, 1) || listIsQueried">下移</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </template>
      </el-table-column>
      <template #empty>
        <div v-if="listIsQueried" class="table-empty">
          <p class="table-empty-title">没有符合筛选条件的记录</p>
          <p class="table-empty-hint">当前共 {{ records.length }} 条，换个条件或清除筛选再看。</p>
          <el-button plain @click="clearPaperQuery">清除筛选</el-button>
        </div>
        <div v-else class="table-empty">
          <p class="table-empty-title">还没有{{ config.title }}</p>
          <p class="table-empty-hint">{{ supportsAttachments ? '每条记录可单独设置公开状态与内部访问权限，保存后可继续上传附件。' : '每条记录可单独设置公开状态与内部访问权限。' }}</p>
          <el-button type="primary" plain @click="openCreateDrawer">新增第一条</el-button>
        </div>
      </template>
    </el-table>

    <div v-if="records.length" class="list-pagination">
      <el-pagination
        v-model:current-page="page"
        v-model:page-size="pageSize"
        :total="records.length"
        :page-sizes="[20, 50, 100]"
        layout="total, sizes, prev, pager, next"
        background
      />
    </div>

    <el-drawer
      ref="drawerRef"
      v-model="drawerVisible"
      :title="editingId ? `编辑${config.title}` : `新增${config.title}`"
      size="680px"
      :before-close="closeDrawer"
    >
      <el-form label-position="top">
        <RecordFieldItem
          v-for="field in coreFields"
          :key="field.key"
          :field="field"
          :form="form"
          :error="fieldErrors[field.key]"
        />
        <el-collapse v-if="moreFields.length" v-model="morePanels" class="more-fields">
          <el-collapse-item :title="`更多信息（选填 ${moreFields.length} 项）`" name="more">
            <RecordFieldItem
              v-for="field in moreFields"
              :key="field.key"
              :field="field"
              :form="form"
              :error="fieldErrors[field.key]"
            />
          </el-collapse-item>
        </el-collapse>
        <section v-if="recordType === 'papers'" class="rating-panel">
          <el-alert
            title="CCF 数据来自甲方指定的 2026 年第三方整理快照，不是 CCF 官网实时接口。"
            type="info"
            :closable="false"
            show-icon
          />
          <div v-loading="venueSearching" class="venue-matches">
            <div v-for="match in venueMatches" :key="match.referenceId" class="venue-match">
              <div>
                <strong>{{ match.standardName }}</strong>
                <span>{{ match.abbreviation || '无简称' }} · CCF {{ match.ccfRank }} · {{ match.categoryName }}</span>
              </div>
              <el-button size="small" :type="form.ccfReferenceId === match.referenceId ? 'success' : 'primary'" @click="selectVenueMatch(match)">
                {{ form.ccfReferenceId === match.referenceId ? '已选择并确认' : (match.confirmationRequired ? '选择并确认' : '采用匹配') }}
              </el-button>
            </div>
            <p v-if="form.publicationName && !venueSearching && !venueMatches.length">
              {{ venueSearchMessage || '未找到 CCF 匹配，可继续保存基本信息或手工填写。' }}
            </p>
          </div>
          <el-collapse>
            <el-collapse-item title="未找到：手工填写 CCF 快照" name="manual-ccf">
              <div class="manual-ccf-grid">
                <el-select v-model="form.manualCcfRank" clearable placeholder="CCF 等级">
                  <el-option v-for="rank in ['A', 'B', 'C']" :key="rank" :label="rank" :value="rank" />
                </el-select>
                <el-input-number v-model="form.manualCcfCategoryId" :min="0" :max="999" placeholder="领域编号" />
                <el-input v-model="form.manualCcfCategoryName" maxlength="255" placeholder="领域名称" />
                <el-checkbox v-model="form.ccfConfirmed">我已核实以上手工 CCF 信息</el-checkbox>
              </div>
            </el-collapse-item>
          </el-collapse>
          <template v-if="form.venueType === 'JOURNAL'">
            <el-alert
              title="JCR 分区和影响因子由用户手工填写并自行核实；SJR、中科院分区不等同于 JCR。"
              type="warning"
              :closable="false"
              show-icon
            />
            <el-button class="metric-suggestion-button" @click="loadMetricSuggestions">查询非官方参考建议</el-button>
            <div v-for="suggestion in metricSuggestions" :key="suggestion.referenceId" class="venue-match">
              <div>
                <strong>{{ suggestion.journalName }}</strong>
                <span>{{ suggestion.dataYear }} · {{ suggestion.jcrQuartile }} · IF {{ suggestion.impactFactor }} · 非官方整理</span>
              </div>
              <el-button size="small" @click="selectMetricSuggestion(suggestion)">采用为待确认值</el-button>
            </div>
            <el-checkbox v-if="form.journalMetricReferenceId" v-model="form.metricConfirmed">
              我已结合当年度权威数据核实该非官方建议
            </el-checkbox>
          </template>
        </section>
        <div class="form-row">
          <el-form-item label="公开状态">
            <el-switch v-model="form.isPublic" active-text="公开" inactive-text="隐藏" />
          </el-form-item>
        </div>
      </el-form>

      <section v-if="supportsAttachments" class="attachment-panel">
        <el-divider />
        <div class="attachment-header">
          <div>
            <h3>附件</h3>
            <p>支持 PDF、JPG、PNG、WEBP。附件仅后台本人可访问。</p>
          </div>
          <el-upload
            v-if="editingId"
            :show-file-list="false"
            :http-request="uploadAttachmentFile"
            :accept="allowedFileAccept"
          >
            <el-button :loading="attachmentUploading">上传附件</el-button>
          </el-upload>
        </div>
        <el-alert
          v-if="!editingId"
          title="先点「保存并继续上传附件」，保存后不用关抽屉就能传文件。"
          type="info"
          show-icon
          :closable="false"
        />
        <el-table v-else v-loading="attachmentLoading" :data="attachments" border>
          <el-table-column prop="originalName" label="文件名" min-width="220" show-overflow-tooltip />
          <el-table-column prop="fileExt" label="类型" width="90" />
          <el-table-column prop="fileSize" label="大小" width="120">
            <template #default="{ row }">
              {{ Math.ceil(row.fileSize / 1024) }} KB
            </template>
          </el-table-column>
          <el-table-column label="操作" width="150" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" @click="downloadAttachment(row)">下载</el-button>
              <el-button link type="danger" @click="removeAttachment(row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
      </section>

      <template #footer>
        <el-button @click="closeDrawer()">取消</el-button>
        <el-button :loading="saving" @click="saveRecord(true)">
          {{ supportsAttachments ? '保存并继续上传附件' : '保存并继续' }}
        </el-button>
        <el-button type="primary" :loading="saving" @click="saveRecord(false)">保存</el-button>
      </template>
    </el-drawer>

    <el-dialog v-model="quickOcrVisible" title="证书 OCR 快速录入" width="620px" :close-on-click-modal="false" @closed="cancelQuickOcr">
      <el-alert title="OCR 结果仅作为候选，确认前可修改；上传文件会使用现有附件加密机制保存。" type="info" :closable="false" />
      <el-upload v-if="!quickOcrTask" drag :show-file-list="false" :http-request="uploadQuickOcr" accept=".pdf,.jpg,.jpeg,.png,.webp">
        <div>选择或拖入证书 PDF/图片</div>
        <template #tip>无需先创建证书；支持 PDF、JPG、JPEG、PNG、WEBP。</template>
      </el-upload>
      <el-form v-else label-position="top" class="quick-ocr-form">
        <el-alert v-if="quickOcrTask.status === 'FAILED'" :title="quickOcrTask.errorMessage || '识别失败，请取消后重新上传或转为手工新增'" type="error" :closable="false" />
        <el-form-item label="证书名称" required><el-input v-model="quickOcrForm.certificateName" /></el-form-item>
        <el-form-item label="证书类型"><el-input v-model="quickOcrForm.certificateType" /></el-form-item>
        <el-form-item label="赛事类别"><el-select v-model="quickOcrForm.competitionCategory"><el-option label="一类" value="FIRST_CLASS" /><el-option label="二类" value="SECOND_CLASS" /></el-select></el-form-item>
        <el-form-item label="颁发机构"><el-input v-model="quickOcrForm.issuingAuthority" /></el-form-item>
        <el-form-item label="颁发日期"><el-date-picker v-model="quickOcrForm.issueDate" type="date" value-format="YYYY-MM-DD" /></el-form-item>
        <el-form-item label="说明"><el-input v-model="quickOcrForm.description" type="textarea" :rows="3" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button :disabled="quickOcrWorking" @click="cancelQuickOcr">取消</el-button>
        <el-button v-if="quickOcrTask?.status === 'FAILED'" :loading="quickOcrWorking" @click="retryQuickOcr">重新识别</el-button>
        <el-button v-if="quickOcrTask?.status === 'FAILED'" @click="cancelQuickOcr(); openCreateDrawer()">转为手工填写</el-button>
        <el-button v-if="quickOcrTask?.results?.length" type="primary" :loading="quickOcrWorking" :disabled="!quickOcrForm.certificateName" @click="confirmQuickOcr">确认并创建证书</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="bulkDialogVisible" title="历史论文 CCF 智能补全" width="860px">
      <el-alert title="扫描只生成建议；只有明确选择并确认的论文才会更新，已有确认结果默认不会覆盖。" type="warning" :closable="false" />
      <el-table :data="bulkPreview.items" border class="bulk-preview-table">
        <el-table-column prop="title" label="论文" min-width="180" />
        <el-table-column prop="venueName" label="期刊/会议" min-width="180" />
        <el-table-column prop="status" label="状态" width="130" />
        <el-table-column label="候选" min-width="260">
          <template #default="{ row }">
            <el-select
              v-if="row.candidates.length"
              :model-value="findBulkSelectedReference(bulkSelection, row.paperId)"
              placeholder="选择并确认候选"
              @change="(value) => chooseBulkCandidate(row, value)"
            >
              <el-option
                v-for="candidate in row.candidates"
                :key="candidate.referenceId"
                :value="candidate.referenceId"
                :label="`${candidate.standardName} · CCF ${candidate.ccfRank}`"
              />
            </el-select>
            <span v-else>无候选</span>
          </template>
        </el-table-column>
      </el-table>
      <el-pagination
        v-model:current-page="bulkPreview.page"
        :page-size="bulkPreview.size"
        :total="bulkPreview.total"
        layout="prev, pager, next, total"
        @current-change="openBulkPreview"
      />
      <template #footer>
        <el-button @click="bulkDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitBulkConfirmation">确认所选结果</el-button>
      </template>
    </el-dialog>
  </section>
</template>

<style scoped>
.achievement-table :deep(.cell) {
  white-space: normal;
  overflow: visible;
  text-overflow: clip;
  overflow-wrap: anywhere;
  word-break: break-word;
  line-height: 1.5;
}

.achievement-table :deep(.el-table__cell) {
  vertical-align: top;
}
.policy-switches { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; }
.policy-state { font-size: 12px; color: var(--text-muted); }
.policy-state.saving { color: var(--link); }
.header-hint { margin: 6px 0 0; font-size: 12px; color: var(--text-muted); }
.rating-panel { display: grid; gap: 12px; margin: 12px 0 20px; }
.venue-matches { display: grid; gap: 8px; min-height: 24px; }
.venue-match { display: flex; justify-content: space-between; gap: 12px; padding: 10px; border: 1px solid var(--border); border-radius: 6px; }
.venue-match span { display: block; margin-top: 4px; color: var(--text-muted); font-size: 13px; }
.metric-suggestion-button { justify-self: start; }
.more-fields { margin: 2px 0 10px; border-top: 1px solid var(--border-hairline); border-bottom: none; }
.more-fields :deep(.el-collapse-item__header) { font-size: 14px; color: var(--text-muted); }
.more-fields :deep(.el-collapse-item__content) { padding-bottom: 0; }
.manual-ccf-grid { display: grid; grid-template-columns: 130px 130px 1fr; gap: 10px; align-items: center; }
.manual-ccf-grid .el-checkbox { grid-column: 1 / -1; }
.bulk-preview-table { margin: 14px 0; }
.batch-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 14px; }
.reorder-limit-alert { margin-bottom: 14px; }
.list-pagination { display: flex; justify-content: flex-end; margin-top: 16px; }
.batch-toolbar .el-select { width: 130px; }
.quick-ocr-form { margin-top: 16px; }

/* 空表格给出下一步，而不是只有一句「暂无数据」 */
.table-empty { padding: 28px 16px; text-align: center; }
.table-empty-title { margin: 0 0 6px; font-size: 15px; color: var(--text-strong); }
.table-empty-hint { margin: 0 0 16px; font-size: 13px; color: var(--text-muted); }

/* 论文筛选栏：只调展示范围，不产生额外请求 */
.paper-filter { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 12px; }
.paper-filter-keyword { width: 260px; }
.paper-filter-select { width: 150px; }
.paper-filter-year { width: 110px; }
.paper-filter-dash { color: var(--text-muted); }
.paper-filter-count { font-size: 13px; color: var(--text-muted); }
.paper-filter-hint { font-size: 12px; color: var(--text-muted); }

/* 载体标签跟着期刊名一起读，比单独一列省 160px 宽度 */
.venue-cell { display: inline-flex; align-items: baseline; gap: 6px; flex-wrap: wrap; }
.row-more { margin-left: 12px; vertical-align: middle; }

h2 {
  margin: 0 0 8px;
  font-size: 22px;
}

p {
  margin: 0;
  color: var(--text-muted);
}

.form-row {
  display: flex;
  gap: 24px;
  align-items: center;
}

.attachment-panel {
  margin-top: 10px;
}

.attachment-header {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: flex-start;
  margin-bottom: 14px;
}

.attachment-header h3 {
  margin: 0 0 6px;
  font-size: 16px;
}

@media (max-width: 720px) {
  .form-row,
  .attachment-header {
    flex-direction: column;
    align-items: stretch;
  }
}
</style>
