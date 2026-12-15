/* 后端校验失败时返回 "字段名: jakarta 默认英文提示"（如 "title: must not be blank"）。
   这里把字段名换成中文标签、把英文提示换成可执行的中文说明；
   已经是中文的提示原样保留，未识别的英文提示也原样保留，避免丢掉开发排查需要的原始信息。 */

const fieldLabels = {
  abstractText: '摘要',
  apiKey: 'API 密钥',
  authors: '作者',
  baseUrl: '服务地址',
  bibKey: 'BibTeX 标识',
  biography: '个人简介',
  booktitle: '会议或书名',
  certificateName: '证书名称',
  certificateType: '证书类型',
  className: '班级',
  confirmPassword: '确认密码',
  content: '内容',
  courseName: '课程名称',
  currentPassword: '当前密码',
  degree: '学位',
  department: '院系或部门',
  description: '说明',
  displayName: '显示名称',
  doi: 'DOI',
  editedContent: '编辑后的内容',
  eissn: 'eISSN',
  email: '邮箱',
  entryType: '条目类型',
  fileId: '文件',
  fundingAmount: '经费金额',
  hours: '学时',
  institution: '院校或单位',
  inventors: '发明人',
  issn: 'ISSN',
  issue: '期',
  issueDate: '颁发日期',
  issuingAuthority: '颁发机构',
  jcrDataYear: 'JCR 数据年度',
  jcrQuartile: 'JCR 分区',
  jcrSubject: 'JCR 学科',
  journal: '期刊',
  keywords: '关键词',
  major: '专业',
  manualCcfCategoryName: 'CCF 领域名称',
  manualCcfRank: 'CCF 等级',
  metricSourceDescription: '指标来源说明',
  metricSourceUrl: '指标来源 URL',
  modelName: '模型名称',
  name: '名称',
  number: '编号',
  office: '办公室',
  organization: '单位',
  pages: '页码',
  password: '密码',
  patentName: '专利名称',
  patentNumber: '专利号',
  patentStatus: '专利状态',
  patentType: '专利类型',
  phone: '手机号',
  position: '职位',
  profileEmail: '对外邮箱',
  projectName: '项目名称',
  providerName: '模型提供方',
  publicSlug: '公开主页标识',
  publicationName: '期刊/会议名称',
  publicationType: '成果类型',
  publishYear: '发表年份',
  publisher: '出版社',
  role: '承担角色',
  semester: '学期',
  source: '项目来源',
  status: '状态',
  teachingTarget: '授课对象',
  templateName: '模板名称',
  templateRequirement: '模板要求',
  title: '标题',
  url: '链接地址',
  username: '用户名',
  usernameOrEmail: '用户名或邮箱',
  venueAbbreviation: '标准简称',
  venueType: '发表载体',
  volume: '卷',
  year: '年度'
}

/* jakarta.validation 的默认提示，顺序即匹配顺序 */
const constraintRules = [
  [/^must not be blank$/i, () => '不能为空'],
  [/^must not be null$/i, () => '不能为空'],
  [/^must not be empty$/i, () => '不能为空'],
  [/^size must be between (\d+) and (\d+)$/i, (match) => `长度需在 ${match[1]}-${match[2]} 个字符之间`],
  [/^must be greater than or equal to (-?[\d.]+)$/i, (match) => `不能小于 ${match[1]}`],
  [/^must be less than or equal to (-?[\d.]+)$/i, (match) => `不能大于 ${match[1]}`],
  [/^must be greater than (-?[\d.]+)$/i, (match) => `必须大于 ${match[1]}`],
  [/^must be less than (-?[\d.]+)$/i, (match) => `必须小于 ${match[1]}`],
  [/^must be positive$/i, () => '必须为正数'],
  [/^must be a well-formed email address$/i, () => '邮箱格式不正确'],
  [/^must match ".*"$/i, () => '格式不符合要求'],
  [/^must be true$/i, () => '必须勾选'],
  [/^must be false$/i, () => '取值不被允许'],
  [/^numeric value out of bounds/i, () => '数值超出允许范围'],
  [/^must be a number/i, () => '必须填写数字']
]

/* 后端业务异常里剩余的英文文案。
   只覆盖教师日常操作会碰到的那一小组；完整的多语言应由后端提供，这里不做全量镜像。 */
const wholeMessageRules = [
  [/^Invalid username\/email or password$/i, () => '用户名或邮箱与密码不匹配'],
  [/^Account is disabled$/i, () => '账号已被停用，请联系管理员'],
  [/^Current password is incorrect$/i, () => '当前密码不正确'],
  [/^Email already exists$/i, () => '该邮箱已被注册'],
  [/^Invalid or expired token$/i, () => '登录状态已失效，请重新登录'],
  [/^Authentication required$/i, () => '请先登录'],
  [/^Internal server error$/i, () => '服务器处理出错，请稍后重试；如果持续出现请联系管理员'],
  [/^Request validation failed$/i, () => '提交的内容未通过校验'],
  [/^File size exceeds limit$/i, () => '文件超过大小上限'],
  [/^File is required$/i, () => '请选择文件'],
  [/^File not found$/i, () => '文件不存在或已被删除'],
  [/^Attachment not found$/i, () => '附件不存在或已被删除'],
  [/^Failed to store file$/i, () => '文件保存失败，请重试'],
  [/^Failed to generate Excel file$/i, () => '生成 Excel 文件失败，请重试'],
  [/^Failed to generate Word file$/i, () => '生成 Word 文件失败，请重试'],
  [/^Access request not found$/i, () => '该申请不存在或已被取消'],
  [/^Access grant not found$/i, () => '该授权不存在或已失效'],
  [/^Access request has already been decided$/i, () => '该申请已被处理，请刷新后查看'],
  [/^Authorization period must be between 1 and 365 days$/i, () => '授权有效期需在 1 到 365 天之间'],
  [/^Export template not found$/i, () => '导出模板不存在或已被删除'],
  [/^Unsupported export module: (.+)$/i, (match) => `不支持导出模块「${match[1]}」`],
  [/^Unsupported export field: (.+)$/i, (match) => `不支持导出字段「${match[1]}」`],
  [/^At least one field is required for module: (.+)$/i, (match) => `模块「${match[1]}」至少需要选择一个字段`],
  [/^At least one module is required$/i, () => '至少选择一个导出模块']
]

const statusMessages = {
  400: '提交的内容未通过校验，请检查后重试',
  401: '登录状态已失效，请重新登录',
  403: '当前账号没有这个操作的权限',
  404: '目标内容不存在或已被删除',
  409: '数据状态已变化，请刷新后重试',
  413: '文件超过大小上限',
  429: '操作过于频繁，请稍后再试',
  500: '服务器处理出错，请稍后重试',
  502: '服务暂时不可用，请稍后重试',
  503: '服务暂时不可用，请稍后重试'
}

const CJK_PATTERN = /[\u4e00-\u9fa5]/

/* 命中规则返回译文，未命中返回 null——把"没翻译出来"和"翻译成同一个词"区分开 */
function translateConstraint(text) {
  for (const [pattern, replace] of constraintRules) {
    const match = pattern.exec(text)
    if (match) return replace(match)
  }
  return null
}

function translateWhole(segment) {
  for (const [pattern, replace] of wholeMessageRules) {
    const match = pattern.exec(segment)
    if (match) return replace(match)
  }
  return null
}

/* 只有 "纯标识符: 提示" 才当作字段校验错误；
   "Unsupported export module: xxx" 前半段带空格，按整句翻译。
   漏网的词条塞进 untranslated，由调用方决定怎么处置。 */
function localizeSegment(segment, untranslated) {
  const match = /^([A-Za-z][A-Za-z0-9]*): (.+)$/.exec(segment)
  if (!match) {
    const whole = translateWhole(segment)
    if (whole) return whole
    untranslated.push(segment)
    return segment
  }
  const label = fieldLabels[match[1]]
  if (!label) untranslated.push(match[1])
  const content = translateConstraint(match[2])
  if (content) return `「${label || match[1]}」${content}`
  /* 浏览器已把 jakarta 提示本地化成中文时走这里，中文内容不动；
     仍然是英文说明既没收录规则、也没收录字段名，一并记下来 */
  if (!CJK_PATTERN.test(match[2])) untranslated.push(match[2])
  return `「${label || match[1]}」${match[2]}`
}

/* 未收录的英文按原样展示，用户读不懂但至少不吞错误。
   开发期把漏掉的词条打出来，补表就有据可依，不用翻后端源码。 */
const reportedSegments = new Set()

function reportUntranslated(untranslated) {
  if (!untranslated.length || !import.meta.env?.DEV) return
  for (const segment of untranslated) {
    if (reportedSegments.has(segment)) continue
    reportedSegments.add(segment)
    console.warn('[errorMessage] 未收录的后端提示，界面会原样显示：', segment)
  }
}

/* 浏览器带 zh-CN 时，jakarta 的提示本身已由 Hibernate Validator 本地化成中文，
   但字段名仍是 Java 属性名（"title: 不能为空"），所以中英混合也要走字段替换。 */
const FIELD_PREFIX_PATTERN = /(^|; )(?:[A-Za-z][A-Za-z0-9]*): /

export function localizeMessage(rawMessage, status, hasResponse = true) {
  const text = typeof rawMessage === 'string' ? rawMessage.trim() : ''
  if (!text) {
    if (!hasResponse) return { message: '网络连接失败，请检查网络后重试', untranslated: [] }
    return { message: statusMessages[status] || '操作失败，请稍后重试', untranslated: [] }
  }
  if (!FIELD_PREFIX_PATTERN.test(text) && CJK_PATTERN.test(text)) {
    return { message: text, untranslated: [] }
  }
  const untranslated = []
  const message = text.split('; ').map((segment) => localizeSegment(segment, untranslated)).join('；')
  return { message, untranslated }
}

export function friendlyApiMessage(rawMessage, status, hasResponse = true) {
  const { message, untranslated } = localizeMessage(rawMessage, status, hasResponse)
  reportUntranslated(untranslated)
  return message
}

/* 供 axios 拦截器调用：原地把后端英文提示换成中文，保留原文到 rawMessage */
export function localizeApiError(error) {
  const response = error?.response
  if (!response) return error
  const data = response.data
  if (data && typeof data === 'object' && typeof data.message === 'string') {
    const raw = data.message
    data.rawMessage = raw
    data.message = friendlyApiMessage(raw, response.status, true)
    return error
  }
  if (!data || typeof data === 'string') {
    /* 网关或反代返回了非 JSON 内容，视图层拿不到 message，这里补一条可读提示 */
    response.data = { success: false, message: friendlyApiMessage('', response.status, true) }
  }
  return error
}
