# AI Agent 交接

## 2026-12-10 前端第 3 组（二）：权限开关即时保存、分页写法收敛、首页与工作台重写，并热更新进 Docker

### 本次已落地

- `AccessManagementView.vue`「我的附件权限」：去掉“先勾选、再点保存”的两段式操作，改为每个开关改动即写入（`savePolicy(row, field, value)`），单字段保存中禁用该开关并把状态列显示「保存中…」，成功后显示「已保存」，失败回滚开关并提示「保存附件权限失败，开关已还原」。删除了 `saveAttachmentPolicies` / `selectAttachmentPolicies` / `selectedAttachmentPolicies` 与整行选择列。同时把该表 `businessType` 由原始枚举改为中文（论文成果/专利/证书）。
- 分页写法收敛：`AccessManagementView` 8 处、`AdminView` 审计 1 处由 `:current-page` + `@current-change` 改为 `v-model:current-page`（EP 2.9 的唯一合法写法），`AdminView` 新增 `auditPage` 独立状态，避免接口返回替换对象后丢页码。
- `HomeView.vue` 重写：原「公开入口占位」页改为真实落地页（深藏青 `#0f3a5f` + 金 `#c9a227`，与 `PublicProfileView` 同一视觉语言），含定位说明、登录/注册入口、6 项已上线能力、公开简介与账号规则说明。
- `DashboardHomeView.vue` 重写：问候 + 日期 + 角色；读取 11 项档案（基本资料 + 5 个分块 + 5 类成果）算「已填写 N / 11 项」进度与未填项直达链接（单条失败记为「暂未读取」，不伪造为未填）；公开简介开关状态与跳转；8 个常用入口。
- Docker 热更新：`vite build` → `docker cp` 覆盖 `xu-shu-xitong-frontend-1:/usr/share/nginx/html` → `nginx -s reload`。**未重建镜像、未重启容器**。容器内旧版本已备份到 `/tmp/html-backup.tgz`，回滚：`docker exec ... sh -c 'rm -rf /usr/share/nginx/html/* && tar -xzf /tmp/html-backup.tgz -C /usr/share/nginx/html'`。

### 验证证据

- 前端 55 项测试全绿；`vite build` 通过（101 个产物文件，JS 920 kB / CSS 270 kB）。
- 单次开关点击只发一次 `PUT /api/access/policies`，载荷为 `{resourceType:'FILE_ATTACHMENT', resourceId, viewAllowed, downloadAllowed, aiUseAllowed}`（用桩服务记录写入验证：点击前后写入数 3→4）。
- 失败路径（桩服务返回 500）：开关先变更后被还原为原值，弹出「保存附件权限失败，开关已还原」，状态列不显示「已保存」。
- 分页：`/dashboard/access` 6 个 Tab 逐个切换，每页均渲染出 1094px 宽分页控件；`/dashboard/admin` 用户/审计两个 Tab 各渲染 1152px 控件；控制台 `[ElPagination] 已废弃用法` 告警**已消失**。
- 14 条路由（含 404）在 1440px 下 `scrollWidth === clientWidth`，控制台无 error/warning；390px 下工作台与授权页同样无横向溢出（面板宽 302）。
- 容器内实测：`/` 与 `/healthz` 均 200，`index.html` 引用新 bundle `assets/index-B74HkVaL.js`，静态资源 200，`/api/auth/me` 返回后端真实 401，说明 nginx 与后端代理正常。

### 遗留/已知问题

- 移动端侧边栏不收起（390px 下内容区仅 302px，菜单文字被裁成单字），属既有布局问题，本次未动。
- 工作台每次进入会并发 11 个 GET（列表接口无分页参数），数据量小可接受；若后续做服务端分页，可换成聚合接口。
- 首页/工作台的字体仍为系统栈，未自托管字体。
- 热更新只改容器内文件，`docker compose up --build` 重建容器会回到镜像内旧版本，届时需同步提交源码后重建。

## 2026-12-10 前端第 3 组（一）：首屏瘦身——路由懒加载 + Element Plus 按需引入

### 本次已落地

- `vite.config.js`：接入 `unplugin-auto-import` + `unplugin-vue-components`（`ElementPlusResolver`，`dts: false`），保留原 `server.proxy`。
- `router/index.js`：18 个视图与 `DashboardLayout` 全部改为 `() => import(...)` 常量，路由表本身一字未改。
- `main.js`：删除 `app.use(ElementPlus)` 与 `element-plus/dist/index.css`；改为显式引入 `message`、`message-box`、`loading` 三个服务式/指令样式，并用 `app.use(ElLoading)` 注册 `v-loading`（11 个文件依赖该指令，按需引入不会自动注册）。
- `App.vue`：用 `<el-config-provider :locale="zhCn">` 承载中文 locale（原先由 `app.use(ElementPlus, { locale })` 提供）。
- `ExportConfigView.vue`：`el-radio-button` 的 `label` 改为 `value`，与项目内其余 10 处写法一致，消掉 EP 2.9 的 label 废弃告警。
- 新增构建期依赖：`unplugin-auto-import@^21.1.0`、`unplugin-vue-components@^32.1.0`（均在 devDependencies，`package-lock.json` 同步更新）。

### 体积与加载实测（gzip，本地静态服务器 + CDP `transferSize`）

| 指标 | 改动前 | 改动后 |
| :--- | :--- | :--- |
| 入口 JS chunk | 1,296 kB（单文件，1726 模块） | 208 kB |
| 全部 JS 合计 | 1,296 kB | 912 kB |
| 全部 CSS 合计 | 378 kB | 265 kB |
| 登录页实际下载 | ≈469 kB（JS 417 + CSS 52） | **130 kB**（7 个文件） |
| 成果列表页实际下载 | ≈469 kB | **305 kB**（50 个文件） |
| 构建耗时 | ≈20 s | ≈10 s |

### 验证证据

- 前端 55 项测试全绿；`vite build` 通过（98 个 chunk）。
- `vite dev` 启动正常（1.5 s ready，根路径 200），且 `LoginView` 模块内已注入 `element-plus/es/components/form/style/css`，证明开发态按需生效。
- 逐页实测 11 个路由均正常渲染、控制台无未解析组件/指令告警；`el-input` 高度 30px、表格单元格边框 1px、`el-message` 背景 `rgb(253,246,236)`/圆角 4px，说明按需样式完整；分页显示「共 45 条 20条/页 1 2 3」，locale 仍生效。

### 遗留/已知问题

- 管理页出现 `[ElPagination] 你使用了一些已被废弃的用法` 告警。已用 `git stash` 在改动前产物上复现同一条告警（当时为英文 `Deprecated usages detected`），**属既有写法问题，与按需引入无关**；两个分页控件渲染正常（「共 0 条」）。根因是 `AdminView` / `AccessManagementView` 里 `:current-page` 与监听器搭配不符合 EP 2.9 的合法性判定。
- 首屏请求数上升（登录 2→7，成果页 2→50）。HTTP/2 下影响可忽略，HTTP/1.1 部署需注意。
- `ElMessage` / `ElMessageBox` 仍从 `element-plus` 根入口显式 import：生产构建能 tree-shake（入口 208 kB 已含 Vue+Router+Pinia），但**开发态会拉取整个 es 入口**，dev 首屏较慢。后续可改为从 `element-plus/es/components/message/index` 深路径导入。
- 未配置 `manualChunks`，`el-date-picker`(90 kB)、`el-table-column`(79 kB) 等公共块按访问路径拆分。
- `dayjs` 与 `sortablejs` 仍是未使用依赖（`package.json` 中存在但源码无引用）。

### 下一步待办

- 第 3 组剩余项：权限开关改行内即时保存、管理员列表分页写法收敛、首页/工作台重写。

## 2026-12-10 前端第 2 组：locale、壳体收敛、令牌、分页

### 本次已落地

- `main.js` 接入 `element-plus/es/locale/lang/zh-cn`，分页、空状态等组件文案转为中文（实测分页显示「共 45 条 20条/页」）。
- `main.css` 建立设计令牌：表面/文本/边框/链接 9 个颜色变量、`--content-max: 1200px`、`--radius`、间距 `--space-2..7`；字体栈由 `Arial` 优先改为 `"Segoe UI", "Microsoft YaHei", "PingFang SC"`，中英文基线对齐。
- 后台壳体上收到 `main.css`，8 个视图里重复的 `.page-panel` / `.page-header` / `h2` / `p` 规则删除（`.page-panel` 原被复制 10 份）；标题层级统一为 22px/700、描述 `--text-muted`、页头 `gap 20 / margin-bottom 24`（此前 `AiSettingsView` 无下边距、`AccessManagementView` 与 `OrganizationView` 用的是无 class 的 `<header>`，标题字号 24px、段落带默认外边距，均不一致）。
- 断点从 9 种（420/480/560/720/760/860/900/960/1200）收敛为 3 个语义档：1200 内容宽度、900 平板、720 手机；`860/960 → 900`、`760 → 720`、`480 → 720`，各视图媒体查询里的 `.page-header` 规则由全局接管。
- 硬编码色值从 108 处降到 24 处，剩余均为公开主页专属（`#0f3a5f`/`#c9a227`）、语义红（`#b91c1c`/`#dc2626`）与浅色底纹。
- `AcademicRecordListView.vue` 增加前端分页：页大小 20/50/100，`row-key="id"` + `reserve-selection` 保持跨页选择，序号按全局偏移计算，上移/下移的边界判断改用全局索引，删除/筛选后页码自动回夹。
- 验证证据：55 项测试全绿、`vite build` 通过；CDP 实测 45 条数据下首页渲染 20 行（序号 1–20），翻到第 2 页为 21–40，选中的行跨页保持（工具栏仍显示「已选择 1 条」）；7 个后台页在 390px 下 `scrollWidth === clientWidth`、页头竖排、`padding 20px 16px`；1440px 下 `.page-panel` 宽 1200 居中；800px 下页头 `flex-wrap` 折行不溢出；四页页头计算样式完全一致。

### 遗留/已知问题

- 分页是**前端切片**，不是服务端分页：`GET /api/teacher/{papers|patents|...}` 仍返回全量数组，首屏网络体积不变，只解决了 DOM 渲染量。要真正减少传输需后端加分页参数，属架构改动，本次未做。
- 389px 窄屏下 `el-table` 只剩 `fixed="right"` 的操作列可见（数据列被横向滚动挤出），且侧边栏未在移动端收起，内容区仅 266px。均为既有问题，第 3 组处理。
- 首屏单包仍 1.29 MB（JS）/378 kB（CSS），视图未懒加载、Element Plus 未按需引入。
- `DashboardHomeView` 内容宽度仍是 960px，与壳体 1200px 不一致，等待首页/工作台重写时一并处理。

### 下一步待办

- 第 3 组：视图懒加载 + Element Plus 按需引入（首屏瘦身）、权限开关行内即时保存、首页与工作台重写。

## 2026-12-10 前端第 1 组缺陷修复

### 本次已落地

- 纯前端改动，未触碰后端、数据契约与分层架构：
  - `LoginView.vue`：表单补 `@submit.prevent="handleSubmit"`，按钮改 `native-type="submit"` 并加 `:disabled="loading"`，回车可提交且防重复提交。
  - 新增 `NotFoundView.vue` 与 `/:pathMatch(.*)*` 兜底路由，未知路径不再白屏，提供返回首页/工作台与返回上一页。
  - `DashboardLayout.vue`：补 `Connection` 图标导入，侧边栏「课表教师映射」恢复图标。
  - `AdminView.vue` / `OcrTaskView.vue`：角色、用户状态、OCR 目标/识别方式/任务与结果状态改为中文标签，传值不变，映射依据后端 `UserRole`、`UserStatus`、`OcrTargetType` 与 `OcrService` 常量。
- 验证证据：前端 55 项测试全绿、`vite build` 通过；CDP 实测 390px 视口无横向溢出、回车提交落到 `/dashboard`、未知路径渲染 404、侧边栏 6 项菜单图标齐全、用户管理与 OCR 表格无英文枚举残留。

### 遗留/已知问题

- 首轮审查中“认证页移动端横向溢出”为误判：无头 Chrome 的 `--window-size` 存在最小视口限制，截图被裁切造成错觉。已还原 `LoginView.vue` / `RegisterView.vue` 的样式改动，保留原 `grid` 布局，避免无意义 diff。
- Element Plus 未配置中文 locale，分页等组件显示英文（如 `Total 3`）。
- 学术成果列表仍全量加载无分页；首屏单包约 1.29 MB 未拆包。

### 下一步待办

- 配置 Element Plus 中文 locale。
- 进入第 2 组：`.page-panel` 收敛到 `main.css`、统一响应式断点、抽设计令牌、成果列表加分页。

## 2026-12-08 本地与远程版本核对

### 本次已落地

- `git fetch origin` 成功。当前 `main` 为 `d883da2`，`origin/main` 为 `f8af1aa`；本地无独有提交，落后远端 4 个提交。
- 远端这 4 个提交删除了 `.specs/`、`.agents/`、`TASK.md` 和 `AGENTS.md`。
- 25 个未跟踪项是 2026-09-25 至 2026-10-02 的历史产物：9 月 25 日架构续接计划与 DGPT 登录/网络截图，9 月 29 日课表同步截图，9 月 30 日 SSO/课表页面快照、控制台日志及一次失败的 Python 探测，10 月 2 日课表公共空闲功能报告。
- `probe-error.txt` 记录的失败原因是 `urllib_path` 未定义；页面与控制台记录反映当时在检查 DGPT 登录和教师课表页面。
- 远端与本地业务代码、Docker、脚本和环境示例没有差异。前端 55 项测试、前端构建、备份校验脚本 19 项测试及 Compose 配置校验通过；前端构建有依赖注释和 bundle 体积警告，Compose 校验有本机 Docker 配置读取警告。

### 遗留/已知问题

- 工作区仍保留上述未跟踪历史产物。临时日志、截图、旧计划和探测错误已确认可清理，但删除命令三次被自动审批超时拦截（含用户明确确认后的重试），实际未删除；10 月 2 日功能验收报告保留。
- 后端定向测试未完成：在线依赖下载被网络权限拦截，离线编译又无法读取本机 `batik-svg-dom-1.17.jar`。Docker Engine 访问被拒，提升权限检查也因自动审批超时，未能验证镜像构建和运行健康状态。尚未在目标服务器做部署验收；仓库无 GitHub Actions 工作流。
- `docs/timetable-common-free.md` 仍写着 AI 课表占用功能未接入查询条件，与后续交接中任务 6 已落地的记录不一致。
- Linux 部署说明只提到 schema 15、16，未记录当前已落地的 V17、V18 课表迁移。
- 远端分支缺少 `.specs/`、`.agents/`、`TASK.md` 和 `AGENTS.md`。本次核对已更新本文件，当前工作区因此有一项文档修改。
- 本地 Git 对象库另有一条 2026-09-30 的悬空提交记录，含疑似口令文本，当前本地/远程分支均未引用；如对应凭据仍有效，应更换。

### 下一步待办

- 完成临时产物清理审批后，复核保留报告和交接文档；补齐后端与 Docker 验证，并统一 AI 课表功能文档。
- 同步前先审查远端删除的项目契约与任务文件。

## 2026-10-15 上线前自验收

### 本次已落地

- 已将课表同步、公共空闲查询、Excel 导出、教师映射、AI 课表占用采集、V17/V18 迁移及部署说明提交为 `4ada027`。
- 已排除截图、Playwright 日志、`output/`、`plans/`、探针和报告文档等临时产物。

### 遗留/已知问题

- 前端 `npm test`（55 条）和 `npm run build` 已通过。
- 后端课表/AI 定向测试已通过；后端全量测试中的集成测试因本机 MySQL 连接被拒绝未能全绿，需在数据库可用环境复测。
- 新服务器尚未提供连接、运行时、数据库和域名信息，尚未执行部署。

### 下一步待办

- 获取新服务器信息后，先备份并确认 Docker/数据库状态，再执行镜像构建、Flyway 迁移、健康检查和回滚演练。

## 本次已落地

- 现状基线仍在 `.specs/PRD.md`、`.specs/API.yaml`、`.specs/SCHEMA.sql`。业务代码未改。
- 已核实 DGPT 登录链：门户 POST `authserver.dgpt.edu.cn/authserver/login`；教务再经 `jw.dgpt.edu.cn/jsxsd/sso.jsp` 换票据，会话独立。
- 教师总表为 POST `/jsxsd/kbcx/kbxx_teacher_ifr`。一个学期可一次返回全校 `#kbtable`，约 760 名教师。
- 课表增量已改写：`.specs/timetable-PRD.md`、`.specs/timetable-API.yaml`、`.specs/timetable-SCHEMA.sql`、`TASK.md`。旧的手工粘贴任务已删除。

## 遗留/已知问题

- 本次使用的是学生端账号。全校教师总表能打开，但是否允许系统化抓取尚未得到学校确认。
- 总表没有稳定教师 ID，只能先按显示姓名映射。同名不能自动合并。
- 单元格不能区分调课、占位、实验课。后三个大节的时钟时间本次未看到，不能编造。
- 教务密码、Cookie、Session、票据都不得入库、写日志或进备份。
- `teaching_course` 仍是成果档案。一名教师当前只属于一个专业。

## 下一步待办

任务 1 至 6、以及 3d–3w 已落地（3n 已作废）。
2026-10-02 公共空闲查询的专业/教师下拉已上线：新增登录可访问的 GET `/api/timetable/common-free/options`，页面不再调超管专用的专业接口。
后端 jar 与前端静态文件已换入现运行容器，未重建镜像。数据库仍是 schema 18，数据卷未动。
下一步：强刷 http://localhost:8088 ，打开公共空闲查询，学期用 2026-2027-1，按教师选张挥与梁轰。

### 任务 3w（已落地）

登录不带 service 时只停在个人中心。登录链结束后，若最终地址不在 `/jsxsd/` 下，再访问一次 `jwSsoUrl`。
验证：本机对真实教务站取到的教师课表页含 kbjcmsid（约 32505 字符）；诊断用的临时真实登录测试已删除。
课表相关测试 125 条、0 失败。只重建后端，镜像 sha256:7f63f9f81da92bb083e6cd7b77b2338c4510eb91c1e76036f940c928f728cd08。

### 任务 3v（已落地）

修正 Cookie 归属：host-only 与带 Domain 彻底分开。

根因：`CookieJar` 把**所有**归属都当成域 Cookie 做后缀匹配，
于是认证站不带 Domain 的 `CASTGC` 会被误当作 `*.dgpt.edu.cn` 向外发，
再被教务同名 Cookie 覆盖。

改动：

- `CookieJar` 新增 `hostOnly` 归属集合；`putHostOnly(host, path, name, value)`
  只归当前主机，`cookiesDomainMatches` 对 host-only 键**仅精确匹配**，不外溢到父/子域。
- Cookie 存储键改为 `Path + "\n" + 名`，同名 Cookie 在不同 Path 下不再互相覆盖；
  `headerFor` 新增 RFC 6265 的 `pathMatches` 过滤。
- 父域先放、主机自身后放，后者同名时覆盖前者；**host-only 不会被同名父域 Cookie 覆盖**。
- `collectInto`：无 Domain → `putHostOnly(url.host(), parsed.path(), ...)`；
  有 Domain → `putFrom(domain, ...)`。
- `parseSetCookie` 新增 `path` 字段（`Domain` 后不再 `break`，否则拿不到 `Path`）。
- 带 Domain 的 Cookie 仍按其域及子域发送（原有行为不变）。

测试：`JsxsdTeacherTablePageTest` 22 → 26 条，新增 4 条：

- `hostOnlyCastgcStaysOnTheAuthHostAndNeverLeaksToAcademicAffairs`（你点名的验收）；
- `hostOnlyCookieNeverEscalatesToParentOrChildDomains`（旧代码真正出错处：下发到子域/父域）；
- `parentDomainCookieDoesNotOverwriteTheHostOnlyOne`（同名父域不得覆盖）；
- `hostOnlyCookiesAreKeptSeparatelyByPath`（按 Path 分开）。

原 `hostOnlyCookieIsNotSentToOtherHosts` 改用 `putHostOnly`（它原先用 `putFrom` 存，
本身就没覆盖到真正的 bug 场景）。

**反向验证（均已恢复，共 3 轮）**：

1. 去掉 host-only 短路 → `hostOnlyCookieNeverEscalatesToParentOrChildDomains` 失败；
2. 去掉 Path 过滤 → `hostOnlyCookiesAreKeptSeparatelyByPath` 失败；
3. 颠倒优先级 → 6 条失败（含同名覆盖与跨域发送）。

验证：`JsxsdTeacherTablePageTest` 26 tests / 0 failures；
后端子集 124 tests / 0 failures / BUILD SUCCESS；
全量 352 tests / 0 failures / 54 errors（均为既有 MySQL 连接环境错误，与本次无关）。

本次只动 3 个文件：`JsxsdClient.java`、`TimetableSyncAttemptStore.java`、
`JsxsdTeacherTablePageTest.java`。
登录字段、课表解析、`kbjcmsid`、HTTPS 基址、三个认证页地址、`sign` 字段均未动；
V1–V18、三份课表契约未动；Cookie 值不进日志/响应/数据库（两个 `toString` 只打印计数）。

> **踩坑记录**：本轮曾用 `git checkout --` 回滚反向验证的临时改动，
> 结果连带抹掉了尚未提交的正式修改（该文件从未提交过）。
> 已用备份重新应用并复测通过。**教训：本项目工作区长期未提交，
> 禁止用 git checkout/restore 回滚，一律用文件级备份。**

> **未验证项**：真实教务站仍未跑通。本次修复依浏览器诊断与本地 `HttpServer` 单元测试，
> 真实站的 `Set-Cookie` 究竟有无 `Domain`/`Path` 尚未逐条抓包确认。


### 任务 3t（已落地）

认证页三个地址的最终状态（以实测为准）：

```java
+ "/authserver/checkNeedCaptcha.htl?username="                          // 不带 /common/
+ "/authserver/common/openSliderCaptcha.htl?ts=" + ...                 // 带 /common/
+ "/authserver/common/verifySliderCaptcha.htl";                          // 带 /common/
```

- 3s 把 `checkNeedCaptcha` 也改成 `/common/` 是错的：实测带 `/common/` 返回 **404**，
  不带才 200。本轮改回不带 `/common/`，与契约 `.specs/timetable-API.yaml:41` 一致。
- **三个地址并不统一**，切勿再“顺手对齐”成一个前缀；逐个按实测为准。
- 打开滑块、校验滑块保持带 `/common/` 不变；`sign` 字段、`errorCode=1`、登录字段未动。

测试：`JsxsdSliderCaptchaTest` 的遍历用例更名为 `sliderPreparationUsesTheExpectedPaths`，
断言检查路径**恰为** `/authserver/checkNeedCaptcha.htl` 且**不含** `/common/`，
同时断言打开滑块路径**含** `/authserver/common/`、`VERIFY_PATH` **含** `/authserver/common/`。

**反向验证**：把 `checkNeedCaptcha` 改回 `/common/` → 2 条用例以 `HTTP 404` 失败（已恢复）。

验证：`JsxsdSliderCaptchaTest` 8 tests / 0 failures；
后端子集 120 tests / 0 failures / BUILD SUCCESS。

本次只动 2 个文件：`JsxsdClient.java`、`JsxsdSliderCaptchaTest.java`。
登录字段、课表解析、`kbjcmsid` 取值、HTTPS 基址、跳转、Cookie、字符集、表单作用域、
`application.yml`、V1–V18、三份课表契约均未动；timetable 包仍无任何日志语句。

> **已由用户真实站实测确认**：`checkNeedCaptcha` 不带 `/common/` 为 200、带 `/common/` 为 404。
> 打开/校验滑块两个 `/common/` 地址仍待真实站完整跑通验证。


### 任务 3s（已落地）

两个滑块准备地址都加上 `/common/`，与契约 `.specs/timetable-API.yaml:41` 一致：

```java
+ "/authserver/common/checkNeedCaptcha.htl?username="
+ "/authserver/common/openSliderCaptcha.htl?ts=" + System.currentTimeMillis();
```

至此**三个认证页地址全部带 `/common/` 前缀**（`checkNeedCaptcha`、`openSliderCaptcha`、
`verifySliderCaptcha`）。

- `sign` 字段、加密内容、`errorCode=1`、登录字段均未动。
- 仍不取 `getCaptcha.htl`（主代码里只剩一句说明注释）。

测试：`JsxsdSliderCaptchaTest` 新增 `sliderPreparationHitsTheCommonPathsOnly`，
用 `getRequestURI().getPath()` 断言两个完整路径依次为
`/authserver/common/checkNeedCaptcha.htl`、`/authserver/common/openSliderCaptcha.htl`；
新增私有助手 `recordJson` 同时记录路径并回包，另两条用例的桩地址收敛为常量
`CHECK_PATH` / `OPEN_SLIDER_PATH`。

**反向验证**：把两个地址都改回不带 `/common/` → 2 条用例以 `HTTP 404` 失败（已恢复）。

验证：`JsxsdSliderCaptchaTest` 8 tests / 0 failures；
后端子集 120 tests / 0 failures / BUILD SUCCESS。

本次只动 2 个文件：`JsxsdClient.java`、`JsxsdSliderCaptchaTest.java`。
登录字段、课表解析、`kbjcmsid` 取值、HTTPS 基址、跳转、Cookie、字符集、表单作用域、
`application.yml`、V1–V18、三份课表契约均未动；timetable 包仍无任何日志语句。

> **仍待真实站确认**：三个地址现已全部带 `/common/`（依你与契约）。真实教务站仍未连通，
> 所有验证均在本地 `HttpServer` 上完成。


### 任务 3r（已落地）

滑块校验地址修正为 `/authserver/common/verifySliderCaptcha.htl`。

```java
String url = trimTrailingSlash(properties.getAuthBaseUrl())
        + "/authserver/common/verifySliderCaptcha.htl";
```

- 3p 当时只改了字段名，没改路径；真实站要的是带 `/common/` 的地址。
- 契约 `.specs/timetable-API.yaml:64` 已写明该路径，本轮与契约一致。
- `sign` 字段、加密内容（`{canvasLength, moveLength, tracks}`）、`errorCode=1` 规则均未动。
- 另外两个认证页地址（`checkNeedCaptcha.htl`、`openSliderCaptcha.htl`）**未带 `/common/`，保持不变**。

测试：`JsxsdSliderCaptchaTest` 新增 `verificationHitsTheCommonVerifyPathOnly`，
用 `exchange.getRequestURI().getPath()` 断言完整路径恰为
`/authserver/common/verifySliderCaptcha.htl`；其余 3 条用例的桩地址同步改为常量
`VERIFY_PATH`，避免路径写多份。

**反向验证**：把地址改回不带 `/common/` → 4 条用例全部 404 失败（已恢复）。

验证：`JsxsdSliderCaptchaTest` 7 tests / 0 failures；
后端子集 119 tests / 0 failures / BUILD SUCCESS。

本次只动 2 个文件：`JsxsdClient.java`、`JsxsdSliderCaptchaTest.java`。
登录字段、课表解析、`kbjcmsid` 取值、HTTPS 基址、跳转、Cookie、字符集、表单作用域、
`application.yml`、V1–V18、三份课表契约均未动；timetable 包仍无任何日志语句。

> **待真实站确认**：`checkNeedCaptcha.htl` 与 `openSliderCaptcha.htl` 目前仍未带 `/common/`。
> 若真实站这两个也在 `/common/` 下，需下一轮补改（本轮未列入任务范围）。


### 任务 3p（已落地）

滑块校验字段名修正：`verifySliderCaptcha.htl` 提交 `sign`，不再提交 `captcha`。

```java
RequestBody form = new FormBody.Builder()
        .add("sign", encrypted)
        .build();
```

- 3o 误用了 `captcha`，认证页要的是 `sign`；契约 `.specs/timetable-API.yaml:64`
  已写明“以 sign 字段提交”。
- **登录表单的 `captcha` 字段保持不变**（那是门户登录，不是滑块校验）。

测试：`JsxsdSliderCaptchaTest.verificationBodyCarriesSignAndNeverCaptcha` 断言
请求体以 `sign=` 开头、含 `sign=`、**不含 `captcha`**，且仍无明文。

**反向验证**：把字段改回 `captcha` → 恰好只有该测试失败（已恢复）。

### 任务 3q（已落地）

同步页支持滑块：

- `timetableUiRules.js` 新增 `sliderRequired`、`sliderBackgroundSource`、`sliderPieceSource`、
  `buildSliderTracks`、`sliderPayload`、`sliderReady`；删除已死的 `captchaImageSource`。
- `TimetableSyncView.vue` 在 `sliderRequired=true` 时显示背景图 + 可拖动小图，
  用 pointer 事件记录轨迹；`sliderMove` 取**最后一次采样的 x**。
- `services/timetable.js` 的 `runSync` 仅在三个滑块字段**都非空**时才加入请求体，
  不需要滑块时完全不变。
- `buildSliderTracks` 把 `Math.round(-0.4)` 产生的 `-0` 归一成 `0`。

测试：`timetableUiRules.test.js` 51 → 55 条（新增 4 条：两图来源、
轨迹取整、需要滑块的荷载、不需要滑块时不发任何额外字段）。

**反向验证**（均已恢复）：
1. 让 `sliderPayload` 忽略 `sliderRequired` → 只有“不需要滑块时不发额外字段”失败。
2. 让 `runSync` 无条件写入三个滑块键 → 确认服务层门禁位置。

验证：`npm run build` ✓ built；`npm test` 55 pass / 0 fail；
后端子集 118 tests / 0 fail / BUILD SUCCESS。

本次只动 6 个文件：后端 2 个（`JsxsdClient.java`、`JsxsdSliderCaptchaTest.java`），
前端 4 个（`TimetableSyncView.vue`、`timetableUiRules.js`、`services/timetable.js`、
`timetableUiRules.test.js`）。
跳转、Cookie、登录字段、课表解析、`kbjcmsid` 取值、HTTPS 基址、字符集、表单作用域、
`application.yml`、V1–V18、三份课表契约均未动；timetable 包仍无任何日志语句。

> **待确认（真实站未验证）**：`verifySliderCaptcha.htl` 的路径带 `/common/` 前缀
> （用户描述为 `/authserver/common/verifySliderCaptcha.htl`），而代码与契约里是
> `/authserver/verifySliderCaptcha.htl`。本轮**未改路径**（不在任务范围内）；
> 若真实站确实在 `/common/` 下，需下一轮补改。

### 任务 3o（已落地）

认证页改为滑块验证：

- `checkNeedCaptcha.htl` 需要验证时改调 `openSliderCaptcha.htl`，
  返回 `bigImage`/`smallImage`；**已删除 `getCaptcha.htl` 调用**。
- `CaptchaResponse` 新增 `sliderRequired`、`sliderBackgroundBase64`、`sliderPieceBase64`；
  旧 `captchaImageBase64` 保留字段但固定为 null（不动前端契约）。
- `safeSecure` = 小图 Base64 解码后的**最后 16 字节**（不足 16 字节或非法 Base64 报 502，
  不静默降级），只存在本次尝试的内存（`Attempt.safeSecure`），`toString` 不输出。
- `SyncRequest` 新增 `sliderCanvasWidth`、`sliderMove`、`sliderTracks`；
  `tracks` 用 `List<Map<String,Object>>` 原样承接，避免固定字段丢页面新增字段。
- 同步时先调 `verifySliderCaptcha.htl`，提交体是
  `encryptPassword(JSON.stringify({canvasLength, moveLength, tracks}), safeSecure)` 的单密文；
  **只有 `errorCode=1` 才继续**，否则 400 且**绝不下发登录请求**。
- 登录保持原字段，不提交 `passwordText`、不提交原始密码（原始密码从不进入本链路）。

测试：新增 `JsxsdSliderCaptchaTest` 6 条（本机 `HttpServer` + Mockito 服务层）：

- 需要滑块时返回两张图，且 `safeSecure` 等于小图末 16 字节；
- **反向断言 `getCaptcha.htl` 未被访问**；
- `errorCode=1` 通过、`errorCode=0` 失败；
- 校验请求体只有密文，不含 `canvasLength`/`moveLength`/`tracks` 明文；
- 校验失败时 `verify(login, never())`；
- 校验成功后登录，断言传给 `login` 的是密文且不含原始密码。

同时修修：`TimetableSyncServiceTest` 里两条带滑块桩的用例补上
`verifySliderCaptcha→true`，让它们仍能测原本的登录行为；
`startAttemptReturnsAttemptIdAndCaptchaFlag` 改为断言两图字段、旧字段为 null；
`JsxsdClient` 构造函数新增 `ObjectMapper`（三个旧测试同步更新），
删除已死常量 `MAX_CAPTCHA_BYTES` 与已作废的 3n 测试文件 `JsxsdLoginFormTest`
（它断言已撤回的 `passwordText`，当时已红）。

**三轮反向验证（均已恢复）**：

1. 删掉 sync 的滑块门禁 → 只有 `failedSliderVerificationNeverSendsTheLoginRequest` 失败。
2. 让 `openSliderCaptcha` 打 `getCaptcha.htl` → 只有两图用例失败。
3. 把校验改成永远返回 true → 只有 `errorCode=0` 那条失败。

本次只动 timetable 包内 10 个文件（5 主 + 5 测）。
跳转、Cookie、课表解析、`kbjcmsid` 取值、HTTPS 基址、字符集、表单作用域、
`application.yml`、V1–V18、三份课表契约均未动；timetable 包仍无任何日志语句。

> **遗留提醒（前端未改）**：`frontend/src/views/timetable/timetableUiRules.js` 的
> `captchaImageSource` 仍在读旧的 `captchaImageBase64`（现恒为 null），
> 因此同步页再也显示不出验证图。不报错、构建与 51 条前端测试均绿，
> 但**滑块图片实际上不可见**，需下一轮给前端补两图 + 轨迹上报。

### 任务 3n（已落地）

登录提交与认证页对齐：`password` 只放加密结果，同时补一个值为空的 `passwordText`。

```java
FormBody.Builder form = new FormBody.Builder()
        .add("username", username)
        .add("password", encryptedPassword)
        .add("passwordText", "")
```

- `login(...)` 入参本就是 `encryptedPassword`，原始密码从不进入本方法，
  因此请求体天然不含明文；`passwordText` 恒为空串，只补齐字段、不承载任何值。
- 密码加密算法、`lt`/`execution` 取值、跳转链、Cookie、`captcha` 提交均未改。

测试：新增 `JsxsdLoginFormTest` 2 条（用本机 `HttpServer` 拓下真实请求体，
按 `application/x-www-form-urlencoded` 解码后断言）：

- `loginSubmitsEncryptedPasswordPlusEmptyPasswordText`：
  断言 `password` 与 `passwordText` 都存在、`passwordText` 为空、
  `password` 等于加密结果，且**原始密码不出现在请求体中**。
- `passwordTextIsAlwaysPresentAndEmpty`：断言恰好一个 `passwordText` 且为空，
  并确认 `captcha` 仍照常提交（不被该字段挤掉）。

**两轮反向验证（均已恢复）**：

1. 删掉 `.add("passwordText", "")` → 恰好两条都失败。
2. 把 `passwordText` 改成携带非空值 → 恰好两条都失败。

本次只动：`JsxsdClient.java`、`JsxsdLoginFormTest.java`。
密码加密算法、跳转、Cookie、课表解析、`kbjcmsid` 取值、HTTPS 基址、`application.yml`、
V1–V18、三份课表契约均未动；timetable 包仍无任何日志语句。

### 任务 3m（已落地）

认证页有多个登录表单且字段同名，`lt`/`execution` 只能取自包含 `id="pwdEncryptSalt"` 的账号登录表单。

- 旧 `parseHiddenInputs` 在**整页**上用 `INPUT_PATTERN` 扫描并 `putIfAbsent`，
  于是拿到的是**页面上第一个**同名 `lt`/`execution`（不一定是账号表单），
  与 `salt` 不配对，教务会拒绝登录。
- 新增 `FORM_PATTERN`（`<form\b[^>]*>(.*?)</form>`，DOTALL）与
  `findAccountLoginForm(html)`：逐表单查找含 `pwdEncryptSalt` 的那个；
  `parseHiddenInputs` 只在该表单内取 `lt`/`execution`。
- `extractSalt` 同步改为在该表单内取 salt（两个方法共用同一个“账号表单”定义，
  避免两份不一致的判定）。
- 找不到账号表单时 `parseHiddenInputs` 返回空 map、`extractSalt` 返回 null，
  `openAuthPage` 仍报原错 `did not provide pwdEncryptSalt`。

提交字段（`username`/`password`/`lt`/`execution`/`_eventId`/`cllt`/`dllt`）与密码加密均未改。

测试：新增 `JsxsdAuthPageTest` 4 条（该文件此前不存在，`openAuthPage` 一直只被 mock）：

- `ltAndExecutionComeFromTheFormThatCarriesPwdEncryptSalt`：
  样例页前面表单是 `e1s1`、账号表单是 `e2s2`，断言实际取到 `e2s2`。
- `valuesAreTakenRegardlessOfFormOrder`：账号表单在后时仍取对的值。
- `missingFieldsInTheAccountFormDoNotFallBackToOtherForms`：
  账号表单里没有这两个字段时取空串，**不退回其他表单**。
- `missingPwdEncryptSaltStillFails`：整页无账号表单时仍报原错。

**反向验证**：把 `parseHiddenInputs` 改回整页扫描后重跑，
恰好只有 `ltAndExecutionComeFromTheFormThatCarriesPwdEncryptSalt` 与
`missingFieldsInTheAccountFormDoNotFallBackToOtherForms` 失败（其余 2 条全过），
证明确实钉住了新行为（已恢复）。

本次只动：`JsxsdClient.java`、`JsxsdAuthPageTest.java`。
密码加密、跳转、Cookie、课表解析、`kbjcmsid` 取值、HTTPS 基址、`application.yml`、
V1–V18、三份课表契约均未动；timetable 包仍无任何日志语句。

### 任务 3l（已落地）

`JsxsdPasswordCipher` 的随机串字符集改为认证页字符集：

```java
private static final String ALPHABET =
        "ABCDEFGHJKMNPQRSTWXYZabcdefhijkmnprstwxyz2345678";
```

- 旧值 `A-Za-z0-9`（62 字符）**包含** `I、L、O、l、o、0、1、9`，
  会生成教务端可能不接受的随机串；新值 48 字符，不含上述九个字符。
- 新字符集是旧字符集的**真子集**（只删不加），64 位前缀与 16 位向量都用它。
- AES/CBC/PKCS5Padding（= PKCS7）、`pwdEncryptSalt` 作密钥、
  只提交单个 Base64 密文均**未改**；`PREFIX_LENGTH=64`、`IV_LENGTH=16` 未改。

测试：`JsxsdPasswordCipherTest` 3 → 5 条：

- `prefixAndIvOnlyUseTheAcademicAffairsAlphabet`：跑 200 轮，
  逐字符断言前缀与向量都在字符集内，且九个禁用字符均不出现。
- `decryptsToPrefixPlusPlainPasswordWithFixedRandomness`：
  用只返回固定值的 `SecureRandom` 把随机源变确定（`nextInt` 恒为 7 → `ALLOWED[7]='H'`），
  断言向量为 `"H"*16`、解密结果为 `"H"*64 + "Passw0rd!"`。

**两轮反向验证（均已恢复）**：

1. 字符集改回旧的 62 字符 → 恰好只有 `prefixAndIvOnlyUseTheAcademicAffairsAlphabet` 失败
  （`prefix char q must be in the alphabet`，`q` 已不属于新字符集）。
2. 保持 48 字符但**换顺序**（把 `H` 提到下标 0）→ 恰好只有
  `decryptsToPrefixPlusPlainPasswordWithFixedRandomness` 失败，说明固定随机源那条
  确实钉住了字符集本身，而不只是“长度 64”。

本次只动：`JsxsdPasswordCipher.java`、`JsxsdPasswordCipherTest.java`。
跳转、Cookie、课表解析、`kbjcmsid` 取值、HTTPS 基址、`application.yml`、V1–V18、
三份课表契约均未动；timetable 包仍无任何日志语句，密码与前缀不入库、不进响应。

### 任务 3k（已落地）

补 3j 的遗漏：**域级 Cookie 被错误地记在当前主机名下**。

- 认证站下发 `Set-Cookie: CASTGC=...; Domain=.dgpt.edu.cn`，
  旧代码 `collectInto` 总是 `jar.putAllFrom(url.host(), ...)`，
  CASTGC 被记在 `authserver.dgpt.edu.cn` 名下，访问 `jw.dgpt.edu.cn` 时带不上，
  教务始终是未登录状态。

改动（均在 timetable 包内）：

1. `JsxsdClient.collectInto` 改为逐条解析：新增 `parseSetCookie(String)` 与 `ParsedCookie(name, value, domain)`，
   有 `Domain` 就归该域名（去掉前导/尾部点并转小写），没有才归 `url.host()`。
2. `TimetableSyncAttemptStore.CookieJar.headerFor` 改为**按域名树匹配**：
   除主机自身外，还要带上能覆盖它的父域 Cookie（`dgpt.edu.cn` → `jw.dgpt.edu.cn`）；
   父域先放、主机后放，同名时主机覆盖。同时添加 `putFrom`、
   删除了已无调用者的 `collectCookies`（死代码）。
3. 新增 `CookieJar.domainsHolding(name)`（包级，仅返回域名集合、**不返回值**）供测试断言归属。

域名匹配边界：`xdgpt.edu.cn`、`other.edu.cn` **不得**拿到 `dgpt.edu.cn` 的 Cookie
（要求前置字符是 `.`，仅同后缀不算子域名）。

测试：`JsxsdTeacherTablePageTest` 17 → 22 条：

- `castgcFromAuthServerIsSentToTheAcademicAffairsHost`：CASTGC 在教务域必须带上，
  且 `other.edu.cn` / `xdgpt.edu.cn` 不得带上。
- `hostOnlyCookieIsNotSentToOtherHosts`：无 Domain 的 JSESSIONID 不发到教务域。
- `setCookieDomainAttributeDecidesTheOwningDomain`：解析层断言（带 Domain / 无 Domain / 大小写）。
- `loginFilesDomainScopedAndHostOnlyCookiesCorrectly`：**走真实 login 流程**，
  带 Domain 的归 `dgpt.edu.cn`、无 Domain 的归当前主机。
- `domainScopedCookieFlowStillFailsWhenTheTablePageHasNoKbjcmsid`：
  无 `#kbjcmsid` 仍报 `rejected the credentials or captcha`。

**两轮反向验证（均已恢复）**：

1. `headerFor` 改回精确主机匹配 → 恰好只有 `castgcFromAuthServerIsSentToTheAcademicAffairsHost` 失败（其余 20 条全过）。
2. `collectInto` 忽略 `Domain` 属性 → **一开始 21 条全过，没被测出来**；
   因为第一个用例用手工 `putFrom` 构造 jar，根本没走解析/归属逻辑。
   补上 `loginFilesDomainScopedAndHostOnlyCookiesCorrectly`（真实流程）后再验，
   才恰好只有它失败。**这是一个真实的测试覆盖缺口，已补。**

本次只动：`JsxsdClient.java`、`TimetableSyncAttemptStore.java`、`JsxsdTeacherTablePageTest.java`。
课表解析、`kbjcmsid` 取值、HTTPS 基址、`application.yml`、V1–V18、三份课表契约均未动；
timetable 包仍无任何日志语句，`CookieJar.toString` 只输域名数，Cookie 不入库、不进响应。

### 任务 3j（已落地）

补 3i 的遗漏。**真因不是“把 Location 当起点”，而是 3g 引入的自环守卫过于激进**：

- 统一认证成功后 302 回 `/jsxsd/sso.jsp?ticket=...`；该页（待换票形态）
  会先返回 200 + 指向**自己**的脚本跳转，再访一次才真正 302 到教务首页并下发 `JSESSIONID`。
- 旧守卫 `if (next.equals(url)) return;` 把“指向自己”当成自环**立即停下**，
  只访了一次 sso.jsp，导致教务 `JSESSIONID` 从未收到，
  总表页带着空 Cookie 出去。

改为只在**连续两次**拿到同一地址时才停下，允许重复一次：

```java
String previousUrl = null;
...
// 连续两次拿到同一地址才是真自环；只重复一次时不拦，否则会错过后续跳转。
if (next.equals(url) && next.equals(previousUrl)) {
    return;
}
previousUrl = url;
url = next;
```

无限循环仍由既有的 `MAX_REDIRECTS = 10` 兜底，**未另写第二套跳转逻辑**，
仍然只用 `followChainWithCookies`。脚本跳转、按域名保存 Cookie、
总表页 `#kbjcmsid` 成功标准均未变。

测试：`JsxsdTeacherTablePageTest` 15 → 17 条：

- `ticketSsoPageThatRedirectsToItselfIsFollowedUntilItStops`：
  登录 302 → `sso.jsp?ticket=abc`，第 1 次返回指向自己的脚本跳转，
  第 2 次 302 到教务首页并下发 `JSESSIONID`；断言 sso 被访 **2 次**、
  Cookie 已收到、总表页请求带上它。
- `ticketFlowStillFailsWhenTheTablePageHasNoKbjcmsid`：同一条链上
  总表页没有 `#kbjcmsid` 仍报 `rejected the credentials or captcha`。

**踩坑**：前两次用探针（临时 `Probe3j`，已删）模拟“普通 302 链”和
“ticket 页直接 302”，**都能跑通**，说明我一开始猜错了方向；
直到模拟“ticket 页 200 + 指向自己的脚本”才复现（`domains=0`、`TABLE cookie=` 为空），
确认问题在自环守卫而非 3i 的起点赋值。

**反向验证**：把守卫改回 `next.equals(url)` 后重跑，
恰好只有 `ticketSsoPageThatRedirectsToItselfIsFollowedUntilItStops` 失败（其余 16 条全过），
证明测试确实钉住了新行为（已恢复）。

本次只动：`JsxsdClient.java`、`JsxsdTeacherTablePageTest.java`。
课表解析、`kbjcmsid` 取值、HTTPS 基址、`application.yml`、V1–V18、三份课表契约均未动；
timetable 包仍无任何日志语句，Cookie 不入库、不进响应。

### 任务 3i（已落地）

补 3h 的遗漏：`login()` 虽然已关闭自动跳转，但只处理了登录这一次响应，
拿到 `Location` 仅用于查 `error`，**根本没从它继续走**。

- 新增局部变量 `chainStart`，默认仍是 `properties.jwSsoUrl()`；
  当登录响应是 301/302/303/307/308 且带 `Location` 时，
  用 `resolveLocation(authPage.loginUrl(), location.trim())` 把它作为跟随起点。
- **没有另写第二套跳转逻辑**，仍然只调 `followChainWithCookies(client, chainStart, cookies)`。
- 非成功响应且非跳转仍报 `BAD_GATEWAY`（否则带 Location 的 3xx 会被误判为失败）。
- 3h 的脚本跳转、按域名保存 Cookie、总表页 `#kbjcmsid` 成功标准均未变。

测试：`JsxsdTeacherTablePageTest` 13 → 15 条：

- `loginRedirectIsFollowedSoItsSetCookieReachesTheTeacherTablePage`：
  登录响应 302 到一个**旧逻辑永远不会访问**的中间地址（`credential-exchange`），
  该地址才下发 `LOGIN_HOP`；断言中间地址确实被访问、Cookie 收到，
  且随后总表页请求带着它。
- `loginRedirectChainContinuesHopByHop`：登录 302 → step1 → step2 → sso，
  断言途中的 `HOP_A` / `HOP_B` 都被收到。

**两轮踩坑（均仅测试代码问题，不是产品缺陷）**：

1. 第一版把中间地址仍写成 `/jsxsd/sso.jsp`，旧逻辑本来就会访问它，
   结果**反向验证时不报错**，测试根本没钉住新行为。改为指向専用中间地址后才真失败。
2. 中间地址返回 200（无脚本跳转）时链已正常结束，我曾错误断言它会继续跑到 sso。

**反向验证**：把“从登录 Location 继续”那段去掉后重跑，
恰好只有上述两条新用例失败（其余 13 条全过），证明确实钉住了新行为（已恢复）。

本次只动：`JsxsdClient.java`、`JsxsdTeacherTablePageTest.java`。
课表解析、`kbjcmsid` 取值、HTTPS 基址、`application.yml`、V1–V18、三份课表契约均未动；
timetable 包仍无任何日志语句，Cookie 不入库、不进响应。

### 任务 3h（已落地）

一次修正三处登录问题：

1. **门户登录也手工跟跳**：`login()` 用 `followRedirects(false)` 的 client，
   把登录响应也交给同一个 `followChainWithCookies(...)`，中间跳的 Set-Cookie 不再丢。
2. **脚本跳转**：`sso.jsp` 未登录时返回 200 + `window.location.href='...'`（不是 302）。
   新增 `SCRIPT_REDIRECT_PATTERN` 与 `extractScriptRedirect`，在 200 分支里把它当跳转继续访问；
   301/302/303/307/308 仍照旧跟随。加自环保护（地址不变则停）。
3. **Cookie 按域名隔离**：删除 `Map<String,String>` + `cookieHeader(...)`，
   新增 `TimetableSyncAttemptStore.CookieJar`（`byDomain: Map<host, Map<name,value>>`），
   `headerFor(url)` 只带该域名的 Cookie。两个站都有 `JSESSIONID` 再也不会互相覆盖。
   `JsxsdAuthPage.cookies()` 类型改为 `CookieJar`，`fetchTeacherTablePage` / `fetchTeacherTable`
   也改收 `CookieJar`（`TimetableSyncService` 只改了一行变量类型）。

成功标准不变：拿 Cookie 读总表页，含 `#kbjcmsid` 才算成功；没有则 `BAD_REQUEST` +
`Academic affairs rejected the credentials or captcha`。已删除 `xsMain` 判定（已于 3g 完成）。

测试：`JsxsdTeacherTablePageTest` 13 条（原 9 条），新增/改写：

- `cookieFromAnIntermediatePortalHopSurvivesTheFinalResponse`：门户 200 发 `PORTAL_HOP`，
  断言 sso.jsp 请求确实带上了它。
- `scriptRedirectOnSsoPageIsFollowed`：sso 返回 200 + 脚本，断言真的去访问了脚本里的地址。
- `sameCookieNameOnTwoHostsIsKeptSeparately`：两个域名各一个 `JSESSIONID`，互不污染。
- `twoHostsKeepTheirOwnJsessionidThroughTheRealFlow`：真跑一遍同名覆盖行为。

**反向验证**（两次，均已恢复）：把 CookieJar 换回“扁平合并”后，
只有域名隔离用例失败；把脚本跳转分支去掉后，只有脚本跳转用例失败。

**测试踩坑**：本机 `HttpServer` 下教务与认证都是 `127.0.0.1`，**同一个域名**，
无法用 HTTP 验证跨域隔离，所以域名隔离用纯单元测试锁住，
HTTP 用例只能验证同域内的覆盖顺序。

本次只动：`JsxsdClient.java`、`TimetableSyncAttemptStore.java`、`TimetableSyncService.java`（仅类型）、
`JsxsdTeacherTablePageTest.java`、`TimetableSyncServiceTest.java`。
课表解析、`kbjcmsid` 规则、HTTPS 基址、`application.yml`、V1–V18、三份课表契约均未动；
timetable 包仍无日志语句，`CookieJar.toString` 只输域名数，Cookie 值不入库、不进响应。

### 任务 3g（已落地）

教务换票改为**逐跳收集 Cookie**，并删除了 `xsMain` 那套旧规则：

- `login()` 不再用 `isAcademicAffairsHomePage` / `xsMain` / `<title>登录` 判断 sso 是否成功，二者已删除。
- `newClient()` 开着 `followRedirects(true)`，OkHttp 会自动跟跳并**丢掉中间响应**，
  中途下发的教务 Cookie 就永远拿不到。因此新增 `followSsoChainWithCookies(...)`：
  用 `client.newBuilder().followRedirects(false)` 手工跟跳，每跳都 `collectCookies(response)`，
  上限 `MAX_REDIRECTS = 10`，`Location` 用 `HttpUrl.resolve` 补相对路径。
- 登录成败改由**总表页**决定：没有 `#kbjcmsid` 时抛 `BAD_REQUEST`：
  `Academic affairs rejected the credentials or captcha`（原为 `BAD_GATEWAY` + “did not provide kbjcmsid”）。

测试：`JsxsdTeacherTablePageTest` 9 条。新增/改写：

- `cookieFromAnIntermediateHopIsCarriedToTheTeacherTablePage`：sso 先 302 下发 `JW_HOP`，
  最终 200 不再重发；断言它进了 Cookie 且**总表页请求确实带上了它**。
- `tablePageWithKbjcmsidContinues`（有下拉框则继续）、`httpOkLoginPageIsNotTreatedAsASuccessfulTicketExchange`、
  `homeMarkerNoLongerDecidesSuccess`（含 xsMain 也不再算成功）。
- 原有两条总表页用例改为断言 `rejected the credentials or captcha`。

**反向验证**：把手工跟跳换回自动跟跳后重跑，恰好只有 Cookie 链用例失败（中间跳的 Cookie 丢失），
证明该测试真的钉住了新行为（已恢复）。

本次只动：`JsxsdClient.java`、`JsxsdTeacherTablePageTest.java`。
课表解析、`kbjcmsid` 取值规则、HTTPS 基址、`application.yml`、V1–V18、三份课表契约均未动；
timetable 包仍无任何日志语句，Cookie 不入库、不进响应。

### 任务 3f（已落地）

教务换票不再只看 HTTP 200。`JsxsdClient.login` 在 `sso.jsp` 跟随跳转后读取最终页面：

- 标题含「登录」→ 登录失败。
- 正文不含教务主页标记（PRD 指定的 `/jsxsd/framework/xsMain.jsp`，取 `xsMain` 作为标记）→ 登录失败。
- 两种情况都抛 `BAD_REQUEST`：`Academic affairs rejected the credentials or captcha`。
- 含主页标记的页面保持现有流程；失败时 `login(...)` 直接抛出，
  因此 `TimetableSyncService` 第 92 行的 `fetchTeacherTablePage` / `fetchTeacherTable` 根本不会被执行。

测试：`JsxsdTeacherTablePageTest` 增至 8 条（新增 HTTP 200 登录页失败、无标记页失败、有标记页继续）——
用本机 `HttpServer` 真跑 POST 登录 + GET sso 两次请求；
`TimetableSyncServiceTest` 增至 11 条（新增 `rejectedTicketExchangeStopsBeforeReadingTheTeacherTable`，
用 `verify(never())` 钉住失败后不读总表）。

**反向验证**：临时移除该检查后，恰好只有两条失败用例报错，“有标记页继续”仍通过（已恢复）。

**测试踩坑**：`HttpServer` 不读掉 POST 请求体会直接拒绝，`respond(...)` 已加 `readAllBytes()`。

本次只动：`JsxsdClient.java`、`JsxsdTeacherTablePageTest.java`、`TimetableSyncServiceTest.java`。
课表解析、`kbjcmsid` 取值规则、HTTPS 基址、V1–V18、三份课表契约均未动。

### 任务 3e（已落地）

教务基址改为 **https**（`: 01` 不再出现在任何地方）：

- `TimetableProperties.jwBaseUrl` 默认值 → `https://jw.dgpt.edu.cn`。
- `application.yml` 的 `TIMETABLE_JW_BASE_URL` 默认值 → 同上。
- `sso.jsp`、总表页 `kbxx_teacher`、总表数据 `kbxx_teacher_ifr` 三个地址都从这一个基址拼出，全部走 https。
- 总表页**跟随跳转**（`newClient()` 本来就开了 `followRedirects(true)`，四处调用点共用）。
- **新增守卫**：`fetchTeacherTablePage` 拿到最终响应后先查 `#kbjcmsid`，没有就报 `BAD_GATEWAY`，
  避免会话失效时把登录页交给 `extractKbjcmsid`。守卫只管“有没有下拉框”，取值规则仍归 `extractKbjcmsid`。

测试：`JsxsdTeacherTablePageTest`（新，5 条）用本机 `HttpServer` 真实跑 HTTP：跟随跳转到真总表页、
跳转到登录页失败、直接返回登录页失败、有下拉框但仍走取值规则、三个地址都是 https 前缀；
`JsxsdKbjcmsidTest` 增至 13 条（新增默认基址 https、无 `#kbjcmsid` 页面失败）。

**反向验证**：临时移除守卫后，恰好只有两条登录页用例失败，说明测试确实钉住了该行为（已恢复）。

本次只动：`JsxsdClient.java`、`TimetableProperties.java`、`application.yml`、
`JsxsdKbjcmsidTest.java`、`JsxsdTeacherTablePageTest.java`。
课表解析、登录加密、`kbjcmsid` 取值规则、V1–V18、三份课表契约均未动。

### 任务 3d（已落地）

`JsxsdClient.extractKbjcmsid` 改为**单遍扫描**，取值优先级：

1. 带 `selected` 的选项 → 用它（`selected` 与 `value` 先后顺序不限）。
2. 无选中项时，**只有当整个下拉框里恰好只有一个带 value 的选项**才用它。
3. 多个选项都没有 `selected` → 仍报 `BAD_GATEWAY`，**不取第一个、不回退成 0102**。
4. 找不到 `#kbjcmsid`、选项没有 value、页面为空 → 仍报错。

`JsxsdKbjcmsidTest` 从 7 条增至 11 条，新增：唯一选项成功、多选项无选中失败、
有 `selected` 时优先于前面的选项、唯一选项但无 value 仍报错。原 `noSelectedOptionFailsInsteadOfTakingTheFirst` 保留。

只动了 `JsxsdClient.java` 与 `JsxsdKbjcmsidTest.java`；登录、密码加密、课表解析、V1–V18、三份课表契约均未动。

### 部署（2026-09-27，已核实）

- 只重建后端与前端镜像并重启，未执行 `down -v`，数据库卷未动。
- Flyway 已校验 18 个迁移，并将 `academic_profile` 从 17 迁移到 `18 - create timetable import teacher`，成功。
- `timetable_import_teacher` 已存在；`user` 与 `teacher_profile` 各 63 行，未清空。
- 五个服务均 healthy。前端包内含 `timetable-sync`、`timetable-common-free`、课表同步。入口仍是 http://localhost:8088。

### 任务 6（已落地）

- 后端新增 `TimetableCommonFreeExcelService`：`GET /api/timetable/common-free/excel`，
  **直接复用 `TimetableCommonFreeService.query(...)`**，筛选与判定与查询接口完全一致；
  产出真 xlsx，三张表（空闲总览 / 占用明细 / 未参与判断），只借用 `ExportFile` 这个 DTO，未复用成果导出服务。
- AI 新增 `timetableOccupancy` 模块（已入 `moduleMap`）：只有本次请求选中时才采集，
  未选中时载荷不含课表，且**不会去调课表服务**（已有测试钉住）。
  `AiGenerationRequest` 新增 `timetableQuery`；缺参数时返回空行，不回退到任何默认范围。
- 查询页新增“导出 Excel”按钮，走带鉴权的 blob 下载（不把 token 拼到 URL）。

### 踩过的坑

- `AiDataCollector.selectedFields` 用 `ALLOWED_FIELDS` 做模块白名单，新增模块必须同步补字段集，
  否则直接报 `Invalid AI material module`。已补 `timetableOccupancy` 的七个字段。

### 任务 3b（已落地）

- 新增 `V18__create_timetable_import_teacher.sql`，与 `.specs/timetable-SCHEMA.sql` 末尾 V18 表逐字一致；未改 V1–V17。
- 新增 `TimetableImportTeacher` + `TimetableImportTeacherMapper`（复合主键 `(batch_id, teacher_id)`）。
- 同步时**已映射且出现在总表中的教师一律写入该表**，整学期无课也写；空单元格仍不入 `timetable_cell`。
- 替换同学期旧批次时，连同旧的导入教师记录一起删除。

### 任务 3c（已落地）

- `scripts/verify-backup.py` 的 `DEFAULT_MAX_SCHEMA` 由 17 改为 18，仍是唯一写死版本号的地方。
- `restore-backup.sh` 不写死版本（从 `verify-backup.py --help` 解析），未改。

### 任务 4（已落地）

`GET /api/timetable/common-free` 按教师分类参与空闲判断，`timetable_import_teacher` 是关键依据：

- 无课表映射 → `NO_TIMETABLE_MAPPING`，不参与判断。
- 已映射但本批次无导入记录 → `ABSENT_FROM_IMPORT`，不参与判断。
- 有导入记录 → 参与判断；整学期无单元格也算空闲。
- 无批次时 `missingImport=true`，42 格全部 `free=false`（已映射教师标 `ABSENT_FROM_IMPORT`）。
- 任一参与教师占用则该格不空闲；`majorId`/`teacherIds` 二选一，不存在的教师仍 404。

对应测试 `mappedButAbsentFromImportIsExcluded` 已启用，另补 `importedTeacherWithoutCellsCountsAsFree`。

### 任务 5b（已落地）

- 同步**仅成功时**清空教务密码与验证码；失败（含验证码错误、教务拒绝）一律保留，便于直接重试。
  判定抽到 `timetableUiRules.js` 的 `shouldClearSecrets` / `secretsAfterSync`，页面实际调用的就是被测试的函数。
- 超级管理员侧栏“系统管理”分组新增“课表教师映射”入口，指向既有 `/dashboard/admin/organization`，**未新建页面**。
  该入口 `index` 与“专业与业务角色”不同（否则两项会同时高亮），跳转靠 `openTeacherMapping`。

### 任务 5（已落地）

前端新增三个文件：`src/services/timetable.js`、`src/views/timetable/TimetableSyncView.vue`、`CommonFreeView.vue`、
加纯逻辑 `timetableUiRules.js` 与测试 `tests/timetableUiRules.test.js`。

- 路由 `/dashboard/timetable-sync`、`/dashboard/timetable-common-free`，侧栏新增“课表”分组，**两种角色都可见**。
- 教师姓名映射仍在组织管理页，未新开映射页。
- 查询页展示 `missingImport` 警告、7x6=42 格结果、`excludedTeachers` 及其 `reason`（两种 reason 分开标注）。
- 同步页两步走：`/timetable/sync/captcha` → 需要时显示验证码 → `/timetable/sync`；口令只存内存，提交后立即清空。
- 页面无 localStorage/sessionStorage/cookie/console 调用，口令不落盘。

**踩过的坑**：`roleNavigation.js` 原先把 `/dashboard` 下非 `admin` 的路径全部视为教师专属，
导致 SUPER_ADMIN 被挡在两页之外。已新增共享名单 `SHARED_DASHBOARD_PATHS`，不影响原有的角色隔离。

**另一个坑**：JS 会把 `'0102'` 这类数字样式字符串键当整数下标提前，
`Object.keys(SLOT_LABELS)` 会把 `'1112'` 排到首位。已改用显式 `SLOT_ORDER` 数组。

### 环境（已解除）

此前 Docker Desktop 停止时无法实跑 Flyway。2026-09-27 已在运行中的库上迁移到 18 并核实表与旧数据仍在。依赖真实库的集成测试仍未重跑，不影响这次迁移。

---

## 前端外壳改造（2026-12-10）

侧边栏 / 品牌区 / 移动端导航，涉及 3 个文件 + 1 个资产：

- `src/layouts/DashboardLayout.vue`：外壳。品牌区、可拖拽分隔条、`el-drawer` 移动端抽屉。
- `src/layouts/DashboardMenu.vue`：菜单本体。侧边栏与抽屉共用同一组件，避免两份 DOM 走样。
  折叠态提示改用 `el-menu-item` 的 `#title` 插槽（Element Plus 只在存在该插槽时才渲染竖排 tooltip）。
- `src/layouts/dashboardLayoutRules.js`：宽度的读写与夹取（`clampSidebarWidth`），纯函数，单测覆盖。
- `public/brand/logo.svg`：**换 logo 只替换这个文件**。布局用 `import.meta.env.BASE_URL` 拼路径，无需改代码；
  同一文件兼作 favicon（`index.html`）。收起态只显示该标识，悬停淡出换成右箭头提示可展开。

宽度交互：默认 248px，范围 208–400（视口窄时按 42% 让位），`localStorage` 键 `academic_profile_sidebar_width`；
拖动实时生效、松手才写盘；双击分隔条恢复 248；分隔条可聚焦，方向键 ±8（Shift ±32）、Home/End 到两端、Enter 折叠/展开。
折叠态宽度固定 64，分隔条 `pointer-events: none`，不做拖拽。

**坑**：Element Plus 折叠态会在菜单项里塞一层 `.el-menu-tooltip__trigger`，默认 `position: absolute; padding: 0 20px`。
64px 轨道扣掉这 40px 内边距，图标会被顶出边界、只露半截——必须把该层 `padding: 0` 并 `justify-content: center`。
`scrollbar-gutter: stable` 同样会吃掉轨道宽度，已移除，改为自绘滚动条（Windows 默认滚动条带箭头，与整体质感冲突）。

移动端（≤720px）不再保留 64px 图标轨道，改用顶栏菜单按钮 + 抽屉，390px 视口下内容区从 302px 恢复到 378px。

### 公开简介页对齐新外壳（2026-12-10）

`src/views/public/PublicProfileView.vue` 只调版式，**配色未动**：页头仍是 `--ink-academic` 藏青满铺 + 4px `--gold-academic` 金边，
各栏标题仍是金色竖线。改动集中在：

- 刊头加"金线 + 学术档案"字标（排印，不用 20px 位图标识——墨底标识压在藏青上会糊成一团）。
- 头像 140px + 白 3px / 金 1px 双层描边，姓名 36px，职称与院系用金色中点分隔，联系方式三列、标签 12px 半透明。
- 内容卡片改为 `--border` + `--radius` + 极淡投影，栏目标题 18px 藏青，正文 15px / 行高 1.85。
- 加页脚（标识 + 免责说明），空状态整屏居中（`margin: auto`）并带金色短线。
- 滚动从 `html` 移到页面容器（`height: 100dvh; overflow-y: auto`），自绘 12px 细滚动条；≤860px 收窄到 6px。
- 内容宽度 1120px，与后台 `--content-max: 1200px` 同一数量级；断点 860 / 480。

`index.html` 的 `<title>` 同步为「学术档案」，favicon 仍是 `brand/logo.svg`。

### 登录 / 注册 / 落地页（2026-12-10）

- `src/layouts/AuthShell.vue`（新）：登录与注册共用外壳。左侧 42% 藏青板（品牌、标语、脚注三段 `space-between`），
  右侧白底表单；只暴露 `title` / `subtitle` 与默认插槽、`#foot` 插槽。桌面 ≥980px 双栏，以下折成"顶部藏青条 + 表单"。
- `views/auth/LoginView.vue`、`views/auth/RegisterView.vue`：只剩表单主体，样式全部收进 AuthShell。
- `HomeView.vue`：`h1` 由系统全名改为「学术档案」（clamp 40–64px），`appName` 不再参与落地页；lede 17px、`max-width: 620px`。
- `assets/main.css`：补 `::selection` 藏青底白字。

**坑**（这次的三个）：
1. **scoped + slot**：AuthShell 里写 `.submit-button` 不生效——插槽内容带的是页面组件的 scope id。必须 `:deep(.submit-button.el-button--primary)`，否则按钮退回 Element 默认样式（藏青小按钮）。
2. **grid 行拉伸**：移动端 `grid-template-columns: 1fr` 后两行被 `stretch` 平均分配，藏青条与表单之间空出 141px。要显式 `grid-template-rows: auto 1fr`。
3. **藏青底上的 logo**：垫白色底片反而糊成一团；去掉底片后墨块与板同色自然消失，只剩金脊与三条白线，干净。
   侧栏与抽屉是白底，24px 直接放实心墨块即可，不需要底片。

**标识用法（2026-12-10 定稿，`brand/logo.svg` 不再改）**：

| 位置 | 尺寸 | 底色 | 处理 |
| --- | --- | --- | --- |
| 侧栏 / 移动抽屉 | 24px | 白 | 直接放，墨块自带对比 |
| 公开页页脚 | 18px | 浅灰 | 同上 |
| 登录 / 注册左板 | 30px | 藏青 | 不垫底片，`0 0 0 1px rgba(255,255,255,.16)` 勾方角 |
| 公开页刊头 | 24px | 藏青 | 同上，边用 13%；原“金短线 + 字标”改为“标识 + 字标”，金短线撤掉（金脊已承担） |

规则一句话：**浅底用实心墨块，藏青底用压印 + 1px 淡白边**。藏青底不加那圈边时，缩到 20px 左右会只剩几根散线，认不出是枚方印。

表单细节：`--el-color-primary` 在面板作用域内覆盖为藏青（输入框 focus 边框与外圈）、按钮金色 `--gold-academic` + 藏青字、
placeholder `#6b7b8a`（≥4.5:1）。左侧藏青板**没有**加金色竖分隔条——`impeccable detect` 判为 `side-tab` 反模式，
改为底部署名线用 1px 金色。

### 操作按钮配色（2026-12-10 晚）

系统内部（工作台、列表、表单、抽屉）原本全是 Element 默认配色：主按钮 `#409eff` 亮蓝、危险按钮粉底白字、
行内链接一片亮蓝，跟藏青金外壳没有任何关系。这轮在 `assets/main.css` 建立元件色板，**只改颜色，不改任何交互与结构**。

- **主色 = 藏青 `#0f3a5f`**：`--el-color-primary` 及 light-3/5/7/8/9、dark-2 全套按混色公式重算，
  开关、复选框、单选、标签页下划线、分页、输入框 focus 一并跟着变。
- **语义色压暗**：danger `#b42318`、success `#157a4d`、warning `#a9761b`（向金靠）、info `#5b6b7f`，
  每个的 light-3…9 / dark-2 同样重算。原来的 `#f56c6c`、`#67c23a`、`#e6a23c` 在白底上过亮，和墨蓝不在一个明度带。
- **层级**：主按钮深底白字，hover **加深**（`#16496f`）而不是 Element 默认的变浅——深色主色变浅会像发灰的蓝；
  破坏性操作在工具栏一律 **白底红边**（新增 `.is-plain`），只有确认动作才实心红。
- **行内链接按钮**：hover 从"变浅"改成 **保持本色 + 下划线**（`text-underline-offset: 3px`）；
  一列十几个"申请权限"时，变浅会被读成失效。
- **金色不进操作区**：只留在品牌层（登录页 CTA、刊头、进度条外的强调）。系统里每页都闪金会廉价，
  这也是登录页金色按钮与工作台藏青按钮看起来"不一样"的原因——一个在藏青板上，一个在白底上。
- 圆角 `--el-border-radius-base: 6px`（卡片 8px），按钮字号 13px / 字重 500；抽屉与表格的滚动条改成细的藏青条。

**坑**：
1. **变量被顶掉**：按需引入的组件 CSS 可能晚于 `main.css` 加载，同特异性的 `:root` 会互相覆盖。
   主题变量写在 `html:root` 里提高特异性，实测 `getComputedStyle` 拿到 `rgb(15,58,95)`。
2. **禁用态盖过自定义**：`.el-button--danger.is-plain.is-disabled` 要单独写，且直接落 `background-color` 等属性，
   只给 `--el-button-disabled-*` 变量会被 Element 更具体的规则吃掉（粉底就是这么回来的）。
3. **改按钮别只改变量**：批量删除原本是 `type="danger"` 实心，禁用时 Element 给它一块浅粉底，比主按钮还抢眼。
   改成 `type="danger" plain` 才走白底红边的分支。

**已知未做**：`ElMessageBox.confirm` 的确认按钮走 `primary`（现藏青）。删除类确认里它应该是红，
但要逐个调用处传 `confirmButtonClass`，共 17 处，留待统一处理。

### 辅助色体系（2026-12-10 夜）

**问题**：全站只有藏青 + 金 + 灰，颜色不承担任何信息，模块之间只能靠文字分辨。

**色相关系**：金的色相 46°，藏青 208°，两者相差 162°，本来就接近互补——所以「再加一个互补色」没有空间，
真正缺的是**冷邻**与**暖邻**。最终取四色，色相围成一圈：

| 名称 | token | 色值 | 色相 | 用途 |
| --- | --- | --- | --- | --- |
| 墨 | `--ink-academic` | `#0f3a5f` | 208° | 主色：操作、标题、资料模块 |
| 青瓷 | `--celadon` | `#2f7069` | 174° | 资料录入 / 工具模块 |
| 金 | `--gold-academic` | `#c9a227` | 46° | 成果模块、完成态 |
| 藕荷 | `--plum` | `#6b5175` | 283° | 课表 / 对外协作模块 |
| 朱砂 | `--danger` | `#b42318` | 4° | 危险操作（原有） |

对比度（白底）：青瓷 5.77、藕荷 6.86、墨 11.73，均可作正文色。**金只有 2.42:1**，
只能做色块与描边；需要「金色文字」时用 `--gold-deep #8a6a14`（4.6:1）。

**四处落地，都只表达「这是什么」，不做装饰**：

1. **侧栏分组色点**：`DashboardMenu.vue` 给 `el-menu-item-group` 加 `class="grp grp-ink|gold|celadon|plum"`，
   class 会透传到根 `li`；`DashboardLayout.vue` 无作用域样式块里用 `--grp-dot` 给标题前画一条 10×2px 短横。
   折叠态标题整行隐藏，色点随之消失，不需要额外处理。
2. **模块页顶边**：`moduleAccentFor(path)` 是纯函数（`dashboardLayoutRules.js`，含单测），
   布局把结果作为 `--module-accent` 内联到 `el-main`，`main.css` 里
   `.content .page-panel { border-top: 2px solid var(--module-accent, var(--border)) }`。
   未登记的路径（工作台、系统管理）保持灰边。
3. **常用入口图标**（`DashboardHomeView.vue`）：30px 圆角色块 + 16px 图标，四组「浅底 + 深字」；
   金色块内用 `--gold-deep` 描字，对比度 4.6:1。比批量染整个按钮克制，也让八张卡片不再一模一样。
4. **状态胶囊**：只给正向状态上色（`公开简介已开启` 青瓷浅底），未开启保持中性文字，避免两个色块对撞。

**顺手统一**：`TimetableSyncView` / `CommonFreeView` 原本是裸 `div` 直接铺在灰底上，与其余页面的卡片壳不一致；
改为 `section.page-panel`，课表两页才有卡片与藕荷色顶边。

**边界**：公开简介页、登录/注册、落地页**没有动**。那三处是品牌层，藏青 + 金已经成立，
进去加辅助色会稀释刊头。辅助色只在工作台内部承担「你在哪一科」。

**验证**：工作台 1440/1024/390、论文 1440、导出 1440、教师资料 1440、课表 1440、折叠轨道、移动抽屉各截一遍；
`getComputedStyle` 实测四条顶边依次为 `rgb(201,162,39)` / `rgb(47,112,105)` / `rgb(107,81,117)` / `rgb(15,58,95)`；
折叠态分组标题 `display:none`、图标命中区仍 48×42；390 无横向溢出；console 干净；
`impeccable detect` 为空；61 项单测全绿。

## 状态胶囊统一（2026-12-10 晚）

**问题**：状态标签散落在 7 个页面、各自挑 Element 语义色（success / warning / info / primary），
同一件事在不同页面颜色不同；且 `el-tag` 的浅底饱和各不相同，一屏里能出现四五种灰蓝。
OCR 结果状态 `DRAFT` 文案是「待确认」，颜色却走 success，语义与外观互相打架。

**做法**：把「状态该是什么色」收敛成一张表，而不是逐处挑色。

1. 新增 `frontend/src/utils/statusTone.js`，只导出三个函数：
   `statusTone(status)`、`visibilityTone(isPublic)`、`configuredTone(isConfigured)`。
   四种结论：`celadon` 已落定｜`amber` 需要人再动一下｜`slate` 中性事实｜`danger` 失败。
   未登记的状态字面量一律落 `slate`，不猜；匹配时忽略大小写与首尾空格。
2. `main.css` 新增 `.pill` 基底 + `-celadon / -amber / -slate / -danger` 四个修饰符，
   用 `--pill-fg/bg/line` 三个局部变量切换，形制为全圆、19px 高、12px 字、1px 压印边。
   同格两颗胶囊交给 `.pill-group`（flex + `gap: 4px 6px`），换行时按行距走，
   不再用 `margin-left` 缩进第二颗。
3. 六个页面改用 `<span class="pill" :class="'pill-' + statusTone(...)">`，
   并删掉各自的 `statusType()/duplicateType()` 局部函数（共 4 处死代码）。
   `DashboardHomeView` 原有局部 `.pill/.pill-on` 收归全局，只留 `margin-left` 与 `vertical-align`。

**琥珀为什么偏橙（27°）**：金色是 46°，若琥珀也贴 46°，「金」就同时意味着强调与待确认，
金色会失去「只给主操作」的独占性。取 `#9a4d12` 既保住「提醒」的暖，又与金拉开一档。

**验证**：论文页四种状态全覆盖（待确认 / 已确认 / 人工填写 / 无评级 × 公开 / 隐藏），
实测文字色 `rgb(154,77,18)` / `rgb(47,112,105)` / `rgb(85,100,122)`；
对比度 青瓷 5.07 / 琥珀 5.35 / 灰蓝 5.31 / 朱砂 5.81，均 ≥ 4.5:1；
导出页 11 颗「N 个字段」、AI 设置页「未配置」、公开/隐藏列均正常；console 干净；
`impeccable detect` 为空；单测 61 → 67 项全绿（新增 6 项覆盖四个色调与容错）。

**未做**：BibTeX 与 AI 生成两页的状态列仍显示原始枚举（`PARSED` / `SUCCEEDED`），
只有颜色被统一了；要中文化需要另加 `statusLabels` 映射，属文案改动，未纳入本次。

### 巡检补做（同一晚，第二轮）

第一次替换漏了几处状态展示，巡检时补齐：

1. `BibtexImportView` 的「导入任务」表状态列原本是裸文本（同页「候选条目」已是胶囊，一页两种写法）；
   补成胶囊。
2. `AccessManagementView` 的「我的申请」状态列（待审批 / 已批准 / 已拒绝 / 已取消）补成胶囊。
3. `OrganizationView` 的「启用 / 停用」列补成胶囊（用 `configuredTone`）。
4. `statusTone` 映射补齐 `APPROVED` / `AVAILABLE` / `UNAVAILABLE` / `REJECTED`；
   并纠正一处判断：`CANCELLED` 从 danger 改为 slate —— 取消是关闭，不是失败。

`AdminView` 的状态列是 `el-select`（可编辑），不是状态展示，未改；
`AcademicRecordListView` 的批量预览表状态仍是裸枚举，取值域未知，留给后续。

**两处"文案问题"的结论**（详见下一节）：
`resourceTypeLabel` 其实不缺 `PROFILE` —— 后端 `ResourceType` 枚举里根本没有这个值，
当时是自造的测试数据造出的假象，前端 10 个枚举已全覆盖；
ISO 串未格式化是真的，已抽出 `utils/dateFormat.js` 修掉，并顺带修了管理页同类三处。

## 灰阶收口、课表配色、日期文案（2026-12-10 夜）

### 一、灰阶收口：41 个硬编码 hex → 0

审计里"浅底次要文字并存四种灰、藏青底弱化白并存三档"的病根，是没人给这些灰起名字。
这次把令牌补成体系，`.vue` 里一个 hex 都不剩（剩余的 `rgba()` 是渐变与描边的刻意透明叠加）。

新增令牌（`main.css` `:root`）：

| 组 | 令牌 | 值 | 用途 |
|---|---|---|---|
| 表面 | `--surface-muted` | `#f3f4f6` | 空态底、空图底 |
| | `--surface-plate` | `#d8dee6` | 空头像占位板，比上者深一档，压藏青上不发白 |
| | `--surface-hover` | `#f4f7fa` | 菜单/可点区块悬停 |
| | `--surface-active` | `#e4ecf4` | 菜单选中项 |
| 描边 | `--border-hairline` | `#eef1f5` | 列表内分隔，比 `--border` 更轻 |
| | `--border-hover` | `#b9c4d1` | 输入框悬停描边 |
| 藏青底 | `--on-ink` / `--on-ink-soft` / `--on-ink-muted` / `--on-ink-label` | 白 100% / 92% / 82% / 62% | 姓名标题 / 数据值 / 次要信息 / 字段名 |
| 金色派 | `--gold-academic-active` / `-disabled` / `-focus` | `#bd961f` / `#e0cf92` / `#f0d98a` | 按下、禁用、焦点环 |
| 墨色派 | `--ink-academic-hover` / `-active` | `#16496f` / `#0a2740` | 主按钮悬停/按下 |

藏青底文字改用 alpha 而不是写死的浅蓝：刊头有金色径向渐变，半透明白会随底色自然过渡，
写死的 `#eef4f9` 在渐变上会显出灰斑。实测 `--on-ink-label` 5.52:1、`-muted` 8.45:1、`-soft` 10.16:1。

被合并掉的三个灰：`#5b6b7d`（表单标签）→ `--text-body`；`#6b7b8a`（占位符）→ `--text-muted`；
`#8b95a5`（侧栏分组标题）→ `--text-muted`。最后一处顺带修了无障碍问题：
分组标题原为 2.9:1，现 4.83:1，过 AA。

同时把 Element 的 `--el-color-*` 主色与 `--el-text-color-*` 接回令牌（`var(--ink-academic)` 等），
改主色不必再改两处。派生的 light-3…9 仍是字面值——那是一张算好的梯度表，不拆。

### 二、课表页：Tailwind 薄荷绿/正红退场

`CommonFreeView` 原是 `#ecfdf5/#047857` 与 `#fef2f2/#b91c1c`，亮度远高于全站压暗过的语义色，
而这一页的顶边恰好是藕荷。改法不是把红绿换成令牌，而是重排三档强度：

- 空闲：`--celadon-soft` 底 + `--celadon` 字 + 1px `--celadon-border` 内描边（5.07:1）
- 有课：不着色，`--text-body` 字（7.56:1）
- 不可用：`--surface-muted` 底 + `--text-muted` 字

理由：用户来这一页只找一件事——哪格空。给"有课"上色等于把每格都喊成结论；
红绿对撞在文字密集的课表格里还会读成"出错"。现在只有空闲是色块，一眼就能定位。

### 三、日期不再吐 ISO 串

新增 `utils/dateFormat.js`（`formatDate` / `formatDateTime`，空值统一 `-`），替换 8 处：
授权页「希望到期时间」「到期时间」「时间」，管理页「注册时间」「上传时间」「自动过期时间」
「审计时间」「CCF 导入时间」。原先 `2027-01-09T22:29:09` 直接上屏。

⚠️ 更正上一节的判断：`resourceTypeLabel` **不缺** `PROFILE`。后端 `ResourceType` 只有 10 个值
（外加 `FILE_ATTACHMENT`），前端已全覆盖；当时看到的英文 `PROFILE` 是我自己 `insert` 的测试数据
造出的假象。教训：用自造数据审计之前，先确认该值在枚举里合法。

### 验收

68 项单测全绿；`impeccable detect` 为空；`.vue` 内 hex 计数 0；
1440 复核落地页/登录/公开简介/工作台/论文/教师资料/导出/AI 生成/授权/管理页；
课表页用真实数据（2026-2027-1 第 5 周，教师 231+456）跑出 7×6 网格；
390 无横向溢出；console 干净。镜像已 `build + up -d` 固化，`docker diff` 静态目录为空；
临时账号与样例数据全部删除（user / teacher_profile / role / request 计数均 0）。

### 顺带发现（未修，属后端）

空闲查询选中**没有课表数据**的教师时，接口返回 500 `Internal server error`；选 231/456 正常。
应在服务端把"该教师无导入记录"降级成 `missingImport` 提示，而不是抛异常。

## 空闲查询 500 修复（2026-12-11）

上面那条"顺带发现"已定位并修掉，改动只在 `TimetableCommonFreeService` 的两处空集合前置判断：

- `classify(...)` 之后若 `teacherIds` 为空（所选教师全被 `NO_TIMETABLE_MAPPING` /
  `ABSENT_FROM_IMPORT` 排除），直接返回 `unavailableSlots()` + `excluded`。
- `loadProfiles(...)` 在 `ids` 为空时直接返回空映射（专业下没有任何教师时会走到）。

根因不是业务判断，而是把空集合交给 MyBatis-Plus：`.in(column, emptyList)` 与
`selectBatchIds(emptySet)` 都会拼出 `IN ()`，MySQL 8.4 报 `1064`，最终表现成 500。
已用 `select ... where teacher_id in ()` 在库上复现过这条语法错。

没有改的：接口签名、`CommonFreeResponse` 字段、`missingImport` 语义（有批次就是 false）、
前端 `CommonFreeView.vue`（42 格"不可用" + 下方"未参与判断的教师"表已经足够说明原因）。
Excel 导出复用同一个 `query(...)`，一并修好。

验收：`2026-2027-1` 第 5 周选教师 1（无课表映射）修复前 `HTTP 500`、修复后 `HTTP 200`
（`missingImport=false`、42 格 `free=false`、`excluded=[测试教师/NO_TIMETABLE_MAPPING]`）；
教师 58（有 11 条课程）200；`2099-2100-1`（无批次）200 且 `missingImport=true`；
缺参 400、未登录 401。单元测试新增
`allExcludedTeachersSkipCellQueryAndReturnUnavailableSlots`、`majorWithoutTeachersSkipsQueries`，
该类 14 项全绿。




## 账号清理与安全检查（2026-12-12）

### 一、清掉的账号

库里原有 65 个账号，其中 59 个是历史验证残留（`stage2a*`/`pub_*`/`bib_*`/`ocr_*`/`ai_*`/`a2*`/`a3*`/`compose_smoke`/`wrap_ui`/`123`/`789`/`1593578989`/乱码名等）。
删除前用 `information_schema` 导了外键图，按「孙表 → 任务父表 → 叶子数据 → 身份 → 账号」五层顺序，单事务执行；删前 `mysqldump` 全库到
`.workbuddy/backup/academic_profile-before-cleanup-20261211.sql`（340K）。

保留 6 个：`admin`（唯一 SUPER_ADMIN，教师 456）、`ellen`（231，课表批次 16 的 created_by）、
`pohanngame@gmail.com`（真实邮箱注册）、`张三四`（张四）、`梁老师`（梁轰）、`张老师`（张挥）。中文用户名账号一律保留。

删完：user / teacher_profile 各 59 行、paper 27、file_metadata 27、policy 73、grant 8→1、
request 7→2、role_assignment 60、课程单元格 0（202/203 的课表属于保留账号，未动）。
`admin_audit_log` 与 `resource_access_audit` 刻意保留，允许指向已删账号，属历史留痕。

### 二、文件与数据一致性

删前导出 27 条 `storage_path`，逐个核对发现物理文件早已不存在（早期清理删过宿主机 `data/`），
所以只删元数据，另外清掉 1 个指向已删教师的孤儿文件。剩 19 条元数据 / 14 个物理文件，
其中教师 38 的 5 条记录没有物理文件，是历史遗留，不影响业务。

### 三、安全项

- 依赖：axios 1.18.1 → 1.22.0、vue 3.5.39 → 3.5.47、vite 6.0.7 → 6.4.6，`npm audit` 由 7 high 降到 0。
- 响应头：nginx 补 `X-Content-Type-Options: nosniff`、`X-Frame-Options: SAMEORIGIN`、
  `Referrer-Policy: strict-origin-when-cross-origin`；注意 nginx 的 `add_header` 不继承，
  `/index.html` 的 location 里重复写了一次。
- 复核过的既有机制：JWT 密钥强制 ≥32 字符且启动即校验；过滤器每次请求回库校验
  `authVersion` 与 `ACTIVE` 状态；`/api/admin/**` 要求 `ROLE_SUPER_ADMIN`；BCrypt 存口令；
  上传有 MIME 白名单 + 路径 `normalize()`；配置全走环境变量，仓库内无口令、无密钥、无 `.env`。
- 尚未做（按需）：登录失败限流、Swagger/`v3/api-docs` 对公网开放、JWT 存 localStorage。

### 四、GitHub 推送准备

`.gitignore` 补 `.workbuddy/`、`plans/`、`docs/*.docx`。上游 `f8af1aa` 已从公开仓库删除
`AGENTS.md`，本地保留该文件仅用于本机协作，通过 `.git/info/exclude` 忽略（该文件不随仓库分发），
因此 `.gitignore` 不再包含相关条目。本地 `main` 已变基到 `origin/main`，推送时只更新远端已有的
路径，不新增 `AGENTS.md`、`TASK.md`、`.specs/`、`.agents/` 这类本地产物。

## 使用流程优化（2026-12-12 下午）

UX 走查（Nielsen 十项 + 23 页实跑）得 23/40，本次只处理四项最高性价比的改动，**全部在前端**，
后端零改动、接口形状与 DTO 均未触碰。

### 一、错误文案可读（新增 `src/utils/errorMessage.js`，挂在 axios 响应拦截器上）

后端 `GlobalExceptionHandler` 返回的是 `字段名: jakarta 默认提示`，浏览器带 `zh-CN` 时
Hibernate Validator 会把提示本地化成中文，于是界面出现 `title: 不能为空` 这种中英混排。

- `friendlyApiMessage()`：识别 `标识符: 内容` 形式的段，字段名查 `fieldLabels`（77 个真实校验字段）
  换成中文标签，内容按 jakarta 英文模板翻译；多字段以「；」连接。
- 已经是中文的整句原样返回；表里没有的英文也原样返回，不猜、不吞。
- 顺带覆盖 24 条教师会碰到的英文业务异常（登录失败、账号停用、当前密码错误、附件/文件、
  申请与授权、导出模块与字段），其余英文异常留给后端 i18n，前端不做全量镜像。
- 拦截器原地改写 `data.message`，原文留在 `data.rawMessage`；网关返回非 JSON 时补一条按状态码的兜底。
  各视图的 `error.response?.data?.message || '…'` 因此一行不用改。

### 二、论文抽屉 23 个输入框收成「核心 5 项 + 更多信息」

- 新增 `views/achievements/RecordFieldItem.vue`，把单字段控件渲染抽出来（核心区与折叠区共用，
  避免同一段 40 行模板写两遍）；`configs.papers.fields` 给 18 个字段加 `more: true`。
- 核心：成果标题、作者、期刊/会议名称、发表载体、发表年份。其余 18 项收进
  `el-collapse`「更多信息（选填 18 项）」。
- 编辑已有记录时折叠区默认展开；采纳 CCF 期刊匹配或 JCR 建议值时自动展开，避免写进去的值看不见。
- `buildPayload` / `resetForm` 仍遍历 `config.fields`，提交结构与校验完全不变。

### 三、导出页给起点

新增三个预设按钮（全部资料 / 简历常用 / 仅论文成果），套用后勾选状态立即就绪，可直接导出。

### 四、授权页 7 个页签并为 3 组

申请权限（可申请人员 + 职责范围资料 + 我的申请）、审批与授权（待我审批 + 授权记录）、
权限与记录（我的附件权限 + 我的资料访问记录）。合并只做模板重排，`el-table`/`el-table-column`/
`el-pagination`/按钮数量与改动前逐项对齐；段间用 `--border-hairline` 分隔，待审批数量以角标显示。

### 验证

`npm test` 79 项全绿（新增 10 项覆盖文案翻译）；`npm run build` 通过；产物推进运行中的前端容器后
用无头浏览器实跑：登录失败显示「用户名或邮箱与密码不匹配」，空标题保存显示「「标题」不能为空」，
证书/项目抽屉控件与必填标记无回归，预设与页签切换符合预期，控制台无报错。

### 已知未做

- 全局 toast 固定在顶部居中，抽屉打开时会压住抽屉标题（Element Plus 默认行为，本次未改全局位置）。
- 后端仍有约 130 条英文业务异常（管理端、备份、OCR、AI 等），建议后端做 i18n 而不是前端镜像。
- UX 走查里 P2 的「空状态无 CTA」未处理（多个表格空态只有「暂无数据」）。

## UX A 档修复（2026-12-12 傍晚）

上一轮遗留的高性价比项，全部只改 `frontend/src`，后端零改动。

### 1. 抽屉内必填校验改为就地标注（原计划是"改 toast 位置"，实测后换方案）

复拍证据推翻了上一轮的判断：短提示（「标题」不能为空）与抽屉标题只是相邻 30px，
但长提示（"还有 1 项必填没有填写，已在对应输入框下方标出"）**确实盖住了抽屉标题**，
截图里只剩一个「果」字露在外面。

但直接改 toast 位置不可行：Element Plus 用内联 `top` 累计实现多条消息堆叠，
一旦用 `!important` 覆盖成固定值，两条消息同时出现就会重叠。

最终方案：抽屉内不再用 toast 报校验错误。

- `RecordFieldItem.vue` 新增 `error` prop，透传给 `el-form-item`；
- `AcademicRecordListView.vue` 新增 `fieldErrors` 响应式表，`validateRequired()`
  在提交前检查全部 `required` 字段（尊重 `visibleWhen`），命中即写「此项必填」，
  然后 `nextTick` 滚动到第一个出错的字段；
- `watch(form, deep)` 在字段被填上后自动撤掉红字，不必等下一次点保存；
- 保存按钮因此少一次服务端往返，错误位置也就在输入框下面。

### 2. 关抽屉前拦一次

`formSnapshot()` 只取用户可改的字段（表单字段 + 公开状态 + 手工 CCF 三项），
`resetForm()` 结束时存快照，`hasUnsavedChanges` 比较当前值。

`el-drawer` 加 `:before-close="closeDrawer"`，页脚「取消」也走同一函数：
有改动 → 弹「放弃这些修改？/ 继续编辑 / 放弃修改」；无改动 → 直接关。
保存成功仍走 `drawerVisible = false`，不触发确认。

### 3. 空状态给出下一步

- 记录列表（5 种类型）：`#empty` 插槽 → 「还没有{标题}」+ 一句说明 + 「新增第一条」按钮；
  说明文案按 `supportsAttachments` 区分是否提附件。
- 导出页模板区：`el-empty` 换成「还没有保存过模板 / 勾好模块和字段后点右上角「保存为模板」，下次一键套用」。
- 授权页「我的申请」：空态提示去「可申请人员」点「申请权限」发起。

### 4. 未翻译词条变成可观测

`errorMessage.js` 内部 `translateConstraint` / `translateWhole` 未命中改为返回 `null`，
新增 `localizeMessage()` 返回 `{ message, untranslated }`；`friendlyApiMessage()` 是它的薄封装，
开发期（`import.meta.env.DEV`）对未收录的英文段 `console.warn` 一次（模块级 Set 去重）。
界面行为不变：未收录仍是原样展示，不猜不吞。

### 验证

`npm test` **81 项全绿**（新增 2 项：未翻译上报、中文不误报）；`npm run build` 通过；
产物推进运行中的前端容器后用无头浏览器实跑：

- 空标题点保存 → 无 toast、输入框红框 +「此项必填」、抽屉标题完整可见；
- 填入标题 → 红字自动消失；
- 点取消（有改动）→ 弹确认；「继续编辑」留在抽屉；「放弃修改」抽屉与遮罩都消失、未产生记录；
- 新建后在关抽屉（无改动）→ 不弹确认；
- 填标题保存 → 成功 toast、抽屉关闭、列表 1 行；删除后回到空态；
- 控制台无报错；设计检测器对 5 个文件返回空结果。

### 已知未做（A 档之外）

- 附件上传成功的 toast 仍是长句，抽屉打开时会压住标题；它带安全默认值说明，未改。
- 其余页面（管理端、AI、OCR）的空态仍是「暂无数据」。
- 后端约 130 条英文异常仍需后端 i18n。

## UX B 档三项（2026-12-12 晚）

全部只改 `frontend/src`，后端零改动、接口形状不变。

### B10 论文列表排序与筛选

- 新增 `views/achievements/achievementFilterRules.js`（纯函数）：`filterPapers` / `sortPaperRecords` / `applyPaperQuery`。
  空值恒定排后不随升降翻转；指定年份区间时未填年份的记录不参与。
- `AcademicRecordListView` 新增 `paperFilter` / `paperSort`，`visibleRecords` 只用于展示，
  `records` 仍是后端返回的原样——上移下移按那个顺序提交，所以**筛选或排序生效时禁用上移下移**。
- 筛选栏（仅 papers）：载体 / JCR 分区 / 排序下拉 / 年份区间 / 「筛出 N / 共 M 条」/ 清除；
  表头 `publishYear`、`journalImpactFactor`、`jcrQuartile` 三列支持 `sortable="custom"`，
  与排序下拉共用同一份状态。
- 筛选后无结果时，空态换成「没有符合筛选条件的记录 + 清除筛选」，不再显示"去新增"。

### B6 侧边栏分组折叠

`DashboardMenu.vue`：教师的 4 个 `el-menu-item-group` 改成 `el-sub-menu`（简介资料 / 学术成果 /
导出与共享 / 课表），顶层入口从 20 项降到 5 项（工作台 + 4 组）。
分组归属不新造映射表，复用已测的 `moduleAccentFor()` 反查；路由变化时 `menuRef.open(group)`
展开当前分组（`default-openeds` 只在初始化生效）。折叠成图标轨道时标题退回图标。
管理端「系统管理」仍是分组，共 6 项，未动。

### B8 导出记住上次配置

- 新增 `views/export/exportConfigRules.js`：`buildModuleSelection`（模板套用与配置恢复共用同一份映射）、
  `serializeLastExportConfig` / `parseLastExportConfig`、`lastExportConfigKey(teacherId)`。
- 导出成功后把「类型 + 已启用模块与字段顺序」写 `localStorage['academic_profile_export_last:<teacherId>']`；
  回到页面自动套用并显示「已按上次导出的配置恢复（Excel，N 个模块）· 恢复默认」。
- localStorage 不可用（隐私模式、配额满）时静默降级，不影响导出；脏数据/未知模块与字段一律忽略。
- 「恢复默认」清掉记忆并回到初始态（仅基本资料启用）。

### 过程中修掉的两个真问题

1. **表头排序点了没反应**：列是 `v-for` 通用渲染，没传 `prop`，`sort-change` 里的 `prop` 是
   `undefined`，排序键丢失。补 `:prop="column"` 后生效。
2. **三个可排序列落在横向滚动区外**（1440 宽下 8 列 + 固定操作列超宽），表头点不到。
   增加「排序」下拉作为等价入口，与表头箭头双向同步。

### 验证

`npm test` **95 项全绿**（新增 22 项：筛选/排序 8 项、导出配置 6 项、错误文案 2 项等）；
`npm run build` 通过；产物推进容器后用无头浏览器实跑：

- 排序：年份升/降、影响因子、JCR 分区顺序均正确；排序下拉与表头 `aria-sort` 同步；清除后回到原顺序；
- 筛选：期刊 6/8、会议 1/3、年份 ≥2021 → 4/8；筛选生效时上移下移禁用、提示出现；清除后恢复可用；
- 菜单：顶层 5 项，当前分组自动展开（学术成果含 7 项）；折叠成图标轨道显示 4 个分组图标无溢出；
- 导出：点导出文件 → `POST /api/export/excel` + 写入 `academic_profile_export_last:214`；
  重新进页面显示恢复提示与 5 个模块；「恢复默认」后提示消失、只剩 1 个模块、key 被删除；
- 测试数据全部清理（论文回到 0 条），控制台无报错；设计检测器对改动文件返回空结果。

### 已知未做

- 管理端菜单（SUPER_ADMIN）未实跑：没有可用的 admin 口令，只做了代码层同构改动。
- 筛选栏的「筛选或排序生效时不能调整顺序」提示会单独折到第二行，窄屏更明显。
- 表格 12 列在 1440 下必然横向滚动，JCR 分区/影响因子/发表年份仍在右半区。

## UX 简化第一批（2026-12-14，审计 1–4 项）

全部只改 `frontend/src`，后端零改动（`git status` 中无 `backend/`）。

### 1. 导出页：排序按钮默认收起

每字段行原本常驻「上移/下移」，全页 78+78=156 个按钮。新增 `sortMode` 开关（预设行右侧「调整字段顺序 / 完成调整」），
`field-actions` 加 `v-if="sortMode"`。实测：默认展开论文模块后可见排序按钮 **0**；开启后 **21+21**；
点「上移」后字段序变化，导出请求 payload 同步为 `["authors","title","publicationName"]`。

### 2. AI 生成页：主按钮吸底

设置区高约 1497px，「创建 AI 任务」原本 top=1782（视口 802）。改为 `.create-actions` 吸底
（`position: sticky; bottom: 0`）+ 一行状态说明。实测 scrollTop=0 时按钮 746–778，已在视口内；滚到底部仍可见。

### 3. 论文列表：批量栏按需出现

`.batch-toolbar` 加 `v-if="selectedRows.length"`。0 选中时 8 个控件（含 3 个禁用按钮）不再占位；
勾选 1 行后 8 个控件（已选择 1 条 / 4 个下拉 / 批量修改 / 批量删除 / 清空选择）恢复。

### 4. 内部权限开关改为即时保存（两处）

`AcademicRecordListView.vue`、`ProfileBlockListView.vue` 都去掉了页头「保存内部权限」按钮与
批量 `savePolicies`（它会把所有行一起写回）。改为与授权页一致的逐开关保存：

- `savingPolicyKeys` / `savedPolicyKeys`（`id:field` 去重），保存中禁用并显示「保存中…」，成功后「已保存」；
- 失败把开关还原为 `!nextValue` 并提示，避免界面与库内不一致；
- 请求只带本行：`{ resourceType, resourceId, viewAllowed, downloadAllowed, aiUseAllowed }`；
- 页头补一行说明「开关改动后立即保存；关闭权限会撤销对应的有效授权」，`loadRecords` 时清空状态集。

实测：论文 `PAPER/943`、学历 `ACADEMIC_QUALIFICATION/17` 各触发 1 次 `/api/access/policies`，
toast「查看权限已更新」、状态「已保存」，控制台 0 错误。

### 验证

`npm test` **95 项全绿**；`npm run build` 通过并 `docker cp` 进运行中的前端容器；
无头浏览器实跑 导出 / 论文 / AI 生成 / 研究方向 / 授权 五页，`problems: []`（无 console.error、无未捕获异常）；
设计检测器对 4 个改动文件返回空结果。

临时数据已清理：论文 943、学历 17 已删除，`paper where teacher_id=214` 为 0，其权限行 0 条。

### 本轮发现（未改后端）

**删除记录不会级联删除 `resource_access_policy`**：删掉学历 17 后仍留 1 行 `resource_id=17`，
说明权限行按资源 id 存放、不随记录删除。测试产生的孤儿行已手工删除，但这是真实的数据残留路径，
建议后端在删除记录事务里一并清理，或在策略查询时过滤已删除资源。

## UX 简化第二批（2026-12-14，审计 5–8 项）

全部只改 `frontend/src`，后端零改动、接口形状与 DTO 不变。

### 5. 保存后不必关抽屉再开

抽屉页脚从「取消 / 保存」变成「取消 / 保存并继续上传附件（无附件类型为「保存并继续」）/ 保存」。
新路径 `saveRecord(keepOpen)`：保存不改关闭行为，`keepOpen` 为真时把 `editingId` 落成新记录 id、
刷新 `initialSnapshot`、加载附件列表并留在抽屉里，标题从「新增」变「编辑」，附件上传按钮随即出现。
拿不到 id 时降级成关闭，避免出现「按钮在但传不上去」。取消仍走 `closeDrawer()`，保存过就没有未存改动确认。

### 6. 论文关键词搜索

`achievementFilterRules.js` 新增 `keyword`（`EMPTY_PAPER_FILTER` 增加该键）、`paperKeywordTerms`、
`matchesPaperKeyword`：在 `title / authors / publicationName / venueAbbreviation / keywords`
里做小写包含匹配，空格分词后要求**全部命中**。DOI/URL 故意不参与，避免噪声命中。
筛选栏首个控件换成带搜索图标的 `el-input`（260px），与载体/分区/年份区间/排序共用同一份 `paperFilter`，
`watch` 把 `page` 重置到第一页，「清除筛选与排序」一并清掉关键词。

### 7. 论文表格列瘦身

- 「公开」与「评级状态」合并成一列「状态」，公开胶囊在前、CCF/JCR 胶囊在后（14 列 → 13 列）。
- 「发表载体」不再单独成列，改成「期刊/会议/出版物名称」单元格前的 `pill-slate` 小标签（13 列 → 12 列）。
- 上移/下移从操作列收进 `el-dropdown`「更多」，`canMove(row, index, direction)` 统一判断
  超 100 条 / 筛选生效 / 正在调序，操作列宽 270 → 150。
- 列宽按字段分级（`columnWidths`），标题 220、作者 150、载体 170、指标 120。
- 实测 1440×900：表头 11 个可见列、`clientWidth = scrollWidth = 1072`，**横向滚动消失**（原内容宽 2158）。

### 8. OCR 与 BibTeX 弹窗分组

- `OcrTaskView.vue`：候选编辑弹窗拆成核心区（论文 4 项 / 专利 3 项 / 证书 3 项）+「更多字段」折叠
  （DOI、卷、期、页码、出版社、URL、关键词、类型、日期、发明人、摘要、说明）。`MORE_FIELDS`
  任一有值就默认展开，避免识别出的值藏在折叠区。实测 论文：展开 13 项 / 769px，收起 4 项 / 386px。
- `BibtexImportView.vue`：15 个英文字段键全部改成中文标签（原键名保留在括号里，如「条目类型（@article 等）」
  「引用键（bibKey）」「期号」「会议论文集」），技术项收进「更多字段（BibTeX 原始项，通常不用改）」，
  同样按「已有值就展开」处理。

### 验证

`npm test` **98 项全绿**（新增 3 项关键词检索用例）；`npm run build` 通过并 `docker cp` 进运行中的前端容器；
无头浏览器 1440×900 实跑，`problems: []`（无 console.error、无未捕获异常）：

- 论文：3 条测试记录 → 表头 11 列、无横向滚动；关键词 `alpha`、`李四` 各筛出 1 条，`王五 2024` 筛 0 条
  （年份不参与关键词，符合设计），清空回到 3 条；首行「更多」里上移禁用、下移可用；状态列显示「公开 JCR 人工填写」。
- 保存并继续：新增→填标题→点「保存并继续上传附件」→抽屉不关、标题变「编辑论文/学术成果」、
  提示「已保存，可以继续上传附件」、附件上传按钮出现；点取消直接关，无未保存确认。
- OCR：任务 26 候选弹窗核心 4 项 + 折叠「更多字段」，展开 13 项 / 769px ↔ 收起 4 项 / 386px。
- BibTeX：新建候选（任务 9902）编辑弹窗 15 个标签全中文、折叠标题中文、有值时默认展开。
- 设计检测器对 4 个改动文件返回空结果。

临时数据已清理：论文 952–955 已删（`paper where teacher_id=214` 为 0）、BibTeX 测试任务 9902 与条目 18
已从库里删除（item 总数回到 5），容器内临时 SQL 文件与 `Temp/uxverify2`、Chrome profile 均已删除。

### 已知未做

- 「保存并继续新增」没做：页脚再加第三个保存按钮会把「保存并继续」压成次要选项，暂留单一入口。
- 内部访问三开关仍在表格里（一列 250px），没搬进抽屉——搬走会丢掉刚做的「拨了即存」。
- 管理端菜单与论文 >100 条的调序路径未实跑（无 admin 口令、无 100+ 条数据）。
