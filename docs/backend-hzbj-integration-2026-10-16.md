# hzbj 新版与后端修复整合验收报告

> 后续人工测试发现的 AI 建议问题已另行定位与修复；当前预览版本、日志位置与验证结果见 [AI修复报告](./backend-ai-reliability-2026-10-16.md)。本文保留前次整合交付时的记录。

日期：2026-10-16。状态：本轮后端整合、补齐验收与自检完成，可开始人工测试；保留已知前端问题与未测范围。

## 交付版本与范围

- 工作目录：`D:\CodeLibrary\QiongDiao-hzbj-20261016`。
- 整合分支：`codex/hzbj-backend-integration`；代码与测试提交：`d0898fabead8c5fc0fb34594eada378b56eb51db`。
- 视觉基准：hzbj 的 `feature/virtual-mixing@7510d93246ffe5d2b00b8b37950e22040eb04431`。
- 合入后端：完整两轮 `codex/hainan-backend-round2@81c7c2e99445772cc7c81c16e668e36e2e0f8f1b`，包含第一轮 `backend-fixed` 的修复。
- 本轮保留本地整合分支，供人工验收；未推送、未合并 main。原仓库 `D:\CodeLibrary\QiongDiao` 仍在后端分支 `81c7c2e`。

这是后端整合与验收交付；下文列出的已有前端问题仍需后续处理，不作为整体产品已经可以正式发布的结论。

## 整合了什么

| 部分                     | 原问题与整合结果                                                                                                                                          | 主要位置                                                                                                |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| 生产构建、手机 HTTP 入口 | 共享 UUID 的 Node 专用依赖进入浏览器，旧 route 导出辅助函数导致类型检查失败；复用已修 UUID 与合法 HTTP handler 分层，生产模式验证 IP 来源创建、命令、上传 | `src/domain/id.ts`、`app/api/sessions/`、`src/infrastructure/http/handlers/legacy/`                     |
| 上传、请求与结果校验     | 保留实际请求字节上限、图片校验和失败补偿，阻止非法命令、固体材料以及材料数量超限；结果保留材料 ID 和配方来源                                              | `app/api/virtual/sessions/`、`src/infrastructure/uploads/read-multipart.ts`、`src/application/virtual/` |
| AI 失败恢复与并发        | 保留按新请求重试补齐缺失资料、只填缺失字段、数据库租约和过期请求隔离，避免并发覆盖                                                                        | `src/domain/virtual/attributes.ts`、`src/infrastructure/virtual/repository.ts`                          |
| 健康检查                 | 实际数据库插入后回滚、上传目录写入后删除探针；只检查配置存在不再被当作可写证明                                                                            | `src/infrastructure/health/get-health.ts`                                                               |
| 新版农业与斑斓契约       | 保留六幕、第三幕原液解锁、第六幕椰奶与配方解锁、工作台混合、配方来源与历史版本读取                                                                        | `src/domain/agriculture/`、`src/infrastructure/virtual/experience-store.ts`                             |
| 隔离验收                 | 测试使用独立数据库、上传目录和生产构建；不复用开发服务，不调用真实外部模型                                                                                | `playwright.config.ts`、`scripts/e2e-server.ts`                                                         |

农园组件、农业/地图/全局 CSS、`public` 图片资源、农业领域逻辑、目录与体验存储，相对 hzbj 基准的 Git diff 为空。只处理三处实际配置冲突：`next-env.d.ts`、`tsconfig.json`、`playwright.config.ts`；生成的 next-env 不再跟踪。没有将旧版前端整目录覆盖进来。

没有为本轮新增另一套通用组件或依赖；复用后端已引入的 `uuid@14.0.3`（MIT、无运行时依赖）。

## 新增验证与结果

新增验收用例用于确认整合契约；这些用例初次运行即通过的部分，不声称是本轮新修复的问题。

- 数据迁移：在旧 schema 写入真实六幕斑斓进度、图片、已载入配方和 120+120=240 ml 结果，再应用 0009；四类原始记录逐字节不变，新租约表为空。
- HTTP 整链新增 8 项：六幕逐步解锁、拒绝跳步、重放幂等、跨体验隔离、未解锁配方 403、用户编辑 100+120=220/300 ml 的实际结果及配方来源，以及六类历史 flowVersions 的读取兼容。幂等指重复提交不会重复推进或重复奖励。
- 浏览器补齐：真实六幕手势至工作台、结果刷新后数量/来源一致、未解锁配方直链被拒绝后仍可手动录入；保留保存失败重试、中断、窄屏、阅读往返等流程。
- 咖啡旧测试原来检查内层 SVG 的 filter 属性，新版已改为按钮 CSS 高亮；改为断言实际可见 drop-shadow，保留抓取、加工和转场的操作断言。另修正新测试的严格定位器及可选 ID 夹具守卫，未改业务代码来迎合测试。

| 验证                                   | 恢复断点后的实际结果                               | 本地证据                                            |
| -------------------------------------- | -------------------------------------------------- | --------------------------------------------------- |
| Vitest 全量                            | **98 个文件，581 通过，2 跳过，exit 0**            | `suite-resume.log`、`checks-resume-result.json`     |
| 全源码 TypeScript                      | **exit 0**；未关闭类型检查                         | `typecheck-resume.log`、`checks-resume-result.json` |
| 相对视觉基准改动范围 ESLint            | **0 错误、0 警告，exit 0**                         | `lint-resume.log`、`checks-resume-result.json`      |
| 隔离 Webpack 生产构建及 11 个 E2E 文件 | **31/31 通过，6.8 分钟，exit 0；包含生产构建成功** | `e2e-resume.log`、`e2e-resume-result.json`          |
| 人工测试预览首页与健康检查             | **HTTP 200 / HTTP 200**，数据库与上传目录均 ok     | `manual-health-resume.json`                         |
| 视觉与农业范围                         | 与 `7510d93` 比较的上述范围 diff 为空              | Git 核对及截图                                      |

两项跳过是既有真实目录符号链接在 Windows 环境无法创建的用例，未将新失败用例改为跳过。测试中注入的 AI/SQLite 错误及模拟 503 是故障恢复覆盖；不表示健康检查失败。

31 项 E2E 范围是本次选定的 11 个海南新版/HTTP 入口文件，**并非仓库所有旧版 E2E**。覆盖地图、四类农园、茶/咖啡/荔枝/斑斓实际交互、阅读、保存重试、松手停止、中断退出、材料确认、受控 AI、容量、结果刷新和制作入口。320/360/390 px 与桌面尺寸由相应用例分别覆盖，不代表每个页面都检查了全部尺寸。

证据目录：`D:\CodeLibrary\QiongDiao-hzbj-20261016\output\playwright\integration-20261016`。第一次 29 通过、2 个测试断言失败的日志与 trace 保留在 `e2e-full-attempt2.log` 和 `failed-attempt2/`，纠正原因如上，不隐去失败记录。完整变更文件清单为 `changed-files.txt`。生产版地图和斑斓首幕补拍在 `production-map-390.png`、`production-pandan-{320,360,390,1280}.png`，斑斓首幕四个宽度均为文档宽度等于视口宽度，见 `responsive-resume.log`；没有将首幕截图扩称全旅程视觉比对。

## 自检与仍需处理的问题

一次独立的整分支只读审查覆盖 `7510d93..d0898fa`：未发现新引入的阻断/重要/一般整合缺陷。主执行者复核了视觉 diff、旧 schema 迁移测试、租约/上传/健康检查以及最终验证结果；以下已有边界仍保留。

1. **P2，斑斓数量提示写死。** 工作台上方仍显示 1:1、120/120 ml；把滑杆改成 100/120 后，后端保存和结果是 220 ml，但提示未跟随。位置：`components/virtual/workbench.tsx:314,323,324`。这是计划 Review Focus 中尚未满足的前端项，不能将后端正确解释为界面也已修好。
2. **P2，桌面入口在首屏以下。** 1280×900 地图“自由调饮”需要向下滚动；已有基准测得 top=2119 px。位置：`app/agriculture.css` 的地图高度与菜单定位。本轮保持视觉基准，因此未改布局。
3. 普通拍照入口的模型设置可达性、缺失属性的前端自动重试策略，仍需前端对接；后端重试能力已经合入。
4. 实际制作“做到第几步”只在前端内存，刷新不承诺恢复。旧白酒调整完整流程、自动清理、访问控制未在本轮扩展或完整验收。
5. 实体手机相机权限/手感、低端机帧率、弱网、真实外部 AI 质量与时延、Docker/Linux 部署未测。本地健康状态中的 qwen 标记只说明配置的提供方，不证明外部模型连通或效果。

审查对上述已有前端问题和未测范围没有给出通过判断；本报告接受后端整合结果，同时明确保留这些限制。后续应独立处理前端问题，不扩大本轮合并范围。

## 供你人工测试

入口：**http://127.0.0.1:3116/**。这是生产预览，沿用已验证代码 `d0898fa` 的独立构建 `.next-e2e-3198-61308`。人工数据库为 `data/manual-integration-20261016/app.db`，上传目录在该文件夹下的 `uploads`，与自动测试和原仓库数据隔离，继续保留已有人工记录。

预览只在进程中读取原仓库 `.env.local`，没有复制或提交密钥。你点击需要模型的功能时会按现有配置请求外部服务；自动验收使用 fallback/受控响应，没有消耗真实 AI 调用。

建议按这个顺序测试：

1. 打开地图，进入任一农园，操作中打开“了解这一幕”并返回；确认可以继续，刷新进度不丢。
2. 完成斑斓六幕，进入工作台；120+120 时结果应为 240/300 ml，刷新结果页仍一致。
3. 再尝试改成 100+120，确认保存和结果为 220 ml；留意上方固定提示仍是已列出的前端问题。
4. 自由调饮里试手动补充、替换材料、容量上限，再进入结果和制作指南；制作中间步骤刷新不在恢复承诺内。
5. 如测试拍照/AI，观察真实服务是否可用；失败后检查手动路径仍可进入。桌面首页找不到入口时先向下滚动。

如果浏览器沿用以前此端口的标签页并出现“会话不存在”，请新开标签页从地图进入，避免沿用其他数据库的旧 sessionStorage；不需要删除数据库。

## 本轮提交

- `f6ceadd`：合并完整后端与新版视觉，人工解决三处冲突。
- `96183c0`：迁移前后真实斑斓与结果保持验证。
- `d9cd91b`：HTTP 解锁/历史兼容及浏览器刷新与拒绝绕过验证。
- `d0898fa`：按新版真实界面校准验收断言。
- 本报告与验收计划的文档提交随后记录于当前分支 Git 历史；代码验证范围仍是上面的 `d0898fa`。

## 复验命令

在独立整合仓库运行；Node 24，依赖按锁文件安装。自动测试不读取人工预览数据。

```powershell
node node_modules/vitest/vitest.mjs run --reporter=dot
node node_modules/typescript/bin/tsc --noEmit --incremental false
$lintFiles = @(git diff --name-only --diff-filter=ACMR 7510d93 HEAD -- '*.ts' '*.tsx' '*.mts')
node node_modules/eslint/bin/eslint.js --max-warnings 0 @lintFiles
$env:E2E_PORT = '3198'
$env:PLAYWRIGHT_CHANNEL = 'msedge'
node node_modules/@playwright/test/cli.js test tests/e2e/agriculture.spec.ts tests/e2e/coffee-journey.spec.ts tests/e2e/coffee-table-transition.spec.ts tests/e2e/origin-journey.spec.ts tests/e2e/tea-journey.spec.ts tests/e2e/pandan-journey.spec.ts tests/e2e/farm-reading.spec.ts tests/e2e/map-transition.spec.ts tests/e2e/solid-materials.spec.ts tests/e2e/virtual-mixing.spec.ts tests/e2e/http-origin-session.spec.ts --reporter=list
```

最后一条命令由现有 E2E 启动器自动迁移、seed、执行 `next build --webpack`、启动隔离生产服务并在退出后停止。运行测试需要本机安装 Edge，或改为已安装的 Playwright 浏览器。
