# hzbj 视觉基准与已修后端整合 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. 此计划最初在只读验收后编写；用户随后授权执行，现已在独立整合分支完成代码整合，最终结果与边界见 [验收报告](../../backend-hzbj-integration-2026-10-16.md)。

**Goal:** 保留 hzbj 最新视觉与农园流程，整合完整两轮后端修复，并通过独立生产包的流程回归。

**Architecture:** 从 `feature/virtual-mixing@7510d93` 建立整合分支，合并 `codex/hainan-backend-round2@81c7c2e`。使用共同起点做三方合并，保留新版农业、斑兰和配方元数据；不将旧前端整目录覆盖过来。

**Tech Stack:** Node 24 / Next 16.3.2 / SQLite / Drizzle / Vitest / Playwright。仅复用两条分支现有依赖；后端带入的 uuid 为 MIT、无运行时依赖，处理浏览器和 HTTP IP 来源的 UUID 兼容。

**Spec:** [2026-10-16 实测报告](../../hzbj-acceptance-2026-10-16.md)，以及 [第二轮后端验收](../../backend-hainan-round2-2026-10-13.md)。用户要求新版作为视觉基调，先做整体流程验收，再规划整合。

## Global Constraints

- 新版视觉基准 SHA `7510d93246ffe5d2b00b8b37950e22040eb04431`；完整后端 SHA `81c7c2e99445772cc7c81c16e668e36e2e0f8f1b`；共同起点 `47eac8f581e5c4ffae78814b1424131fda70f9d4`。
- 原始视觉基准分支不修改；已使用整合分支 `codex/hzbj-backend-integration`，不推 main。执行时先确认远端是否更新，重新固定并记录 SHA。
- 保留新版地图、SVG／图片／CSS、手势、阅读往返、页面遮罩转场、六幕斑兰与工作台混合，不恢复旧“未开放斑兰”或旧第七幕。
- 手边饮品上限 50、目录液体 5、全部材料 55；会话 AI 租约 90 秒；上传额外请求开销 65536 字节；原文件上限 12582912 字节。
- 不使用真实密钥和个人数据做自动测试；不删除历史快照或图片。数据库升级在备份／临时副本上验证。
- 实际制作步骤恢复、旧白酒调整、自动清理、商业访问控制仍不借本次整合扩展实现。

## Review Focus

- 斑兰第 3 幕完成只解锁原液，第 6 幕才解锁椰奶与配方；重复提交不得重复推进。
- `initialRecipeId` 自动加载配方不丢失，旧的请求标识／UUID 修复不能使其重复加载或卡在空白页。
- 已编辑的草稿、实际注入和结果必须一致；固定 1:1 文案不能冒充当前配比。
- 历史体验的 flowVersions、未完成／已完成斑兰记录及既有结果，升级后按新版规则读取且不丢可信资料。
- 浏览器直接 HTTP IP 来源、AI 失败后重试、租约过期旧请求、无 Content-Length 上传和数据库实际写失败，仍保留已修行为。

## Task 1：建立可构建的整合分支

**Files:** 手工处理 `next-env.d.ts`、`tsconfig.json`、`playwright.config.ts`。核对自动带入的 `src/domain/id.ts`、`package.json`／锁文件、`app/api/sessions/**/route.ts`、`src/infrastructure/http/handlers/legacy/`、`scripts/e2e-server.ts`、`next.config.ts`。

**Interfaces:** 旧 route 仅导出合法 HTTP 方法，辅助构造函数保留在 handler；共享 `createRequestId(): RequestId` 可用于浏览器；已有 E2E 启动器提供独立数据库、上传目录、构建目录与生产服务。

- [x] 固定两端 SHA，保持原版基准，在新整合分支执行三方合并；不使用全局 ours/theirs 覆盖冲突。
- [x] 使用现有失败证据作为 RED：Webpack 客户端 `node:crypto`、14 处 route 导出类型错误；保留日志，避免先禁用类型检查。
- [x] 人工解决三处配置冲突：next-env 不跟踪；类型覆盖当前源码／测试／生成目录；Playwright 使用隔离生产启动并保留新增 E2E。
- [x] 阅读当前已安装 Next 文档后核对导出和生成类型，运行 `node node_modules/next/dist/bin/next typegen`、`node node_modules/typescript/bin/tsc --noEmit --incremental false`、`node node_modules/next/dist/bin/next build --webpack`。预期全部 exit 0。
- [x] 跑已有 `tests/components/virtual/http-session-start.test.tsx` 和 `tests/e2e/http-origin-session.spec.ts`；直接 HTTP IP 页面应能创建会话、执行命令和上传。
- [x] 检查农业 CSS、美术和布局目录无意外 diff，再提交这项整合结果。

## Task 2：核对后端五项修复与新版数据契约

**Files:** `src/application/virtual/session-service.ts`、`src/domain/virtual/model.ts`／`attributes.ts`／`compatibility.ts`、`src/infrastructure/virtual/repository.ts`／`provider.ts`、`src/repositories/virtual-repository.ts`、海南 images／recognition 路由、`src/infrastructure/uploads/read-multipart.ts`、`src/infrastructure/health/get-health.ts`、`src/infrastructure/db/schema.ts`、`drizzle/0009_hainan_ai_leases.sql` 和生成元数据。

**Interfaces:** `mutate(..., operation, options?: { ai?: boolean })` 保留；`MixResult.referenceRecipe?: {name:string; sourceUrl:string|null; sourceNote?:string}` 保留；配方载入命令继续使用原 requestId、expectedVersion、recipeId；新 AI 租约表只新增，不改写历史结果。

- [x] 核对自动合并服务同时包含 `needsAttributes`／只填缺失资料、会话 AI 锁、材料总上限，以及新版 `makeResult(..., recipes)` 的来源元数据。
- [x] 保留新版 `src/domain/agriculture/{experience,presets,stories}.ts`、`src/domain/virtual/catalog.ts`、`experience-store.ts` 的中途液体解锁和 flowVersions 兼容。
- [x] 运行已有五项修复测试：attributes-retry、ai-concurrency、image-routes、material-limit、health-route；不以降低数量限制、延长无限等待或跳过错误测试使其通过。
- [x] 扩展 `tests/integration/db/virtual-ai-migration.test.ts`：迁移前写入当前六幕斑兰记录、既有图片和结果，应用 0009 后原始内容不变，租约表为空。
- [x] 扩展后端整链用例，断言结果仍保留 `referenceRecipe`，每个 portion.materialId 能对应原材料，120+120=240 且小于 300 ml。
- [x] 测试全部通过后提交；不重写已工作的农业服务或复制旧目录覆盖新功能。

## Task 3：补齐斑兰与旧数据结合处的回归

**Files:** 扩展 `tests/integration/api/virtual-flow-recovery.test.ts`、`tests/unit/virtual/pandan-experience.test.ts`、`tests/e2e/pandan-journey.spec.ts`、`farm-reading.spec.ts`、`virtual-mixing.spec.ts`；必要时新增小型专用用例文件，避免重建业务实现。

**Interfaces:** `POST /api/virtual/experiences {id,originId:"pandan",step:0..5}`；第 2 步完成解锁 `hainan-pandan-liquid`，第 5 步完成新增 `hainan-coconut-milk` 和 `pandan-coconut`。`/mix?preset=pandan&recipe=pandan-coconut` 只请求载入，服务端验证解锁。

- [x] 写参数化 HTTP 断言：步骤 0／1 不解锁，第 2 步只解锁原液，第 3／4 步没有整杯配方，第 5 步解锁椰奶与配方；重放不多推进，未解锁直接载入被拒绝。
- [x] 用新版已有 flowVersions 缺失、v1 中途、v1 已完成、v2 已完成夹具，验证升级兼容、刷新及重新体验不撤回合法解锁。发现差异先保留失败测试再作最小修复。
- [x] 将当前“保存 503 → 重试 → 继续椰奶”、阅读往返和草稿／结果刷新脚本的断言加入正式回归，不能用直接 POST 全部步骤替代主要手势旅程。
- [x] 保留咖啡／茶／荔枝三幕测试，不使用过时的五步循环直接解锁；选择与当前 presets.steps.length 一致的边界。
- [x] 在 320／360／390 与桌面视口核对无横向溢出、按钮可达、转场结束可操作；重新拍摄不含录制面板的视觉基线。
- [x] 通过后提交测试；业务行为已正确时只补验证。

## Task 4：生产模式总验收与交付

**Files:** `playwright.config.ts`、`scripts/e2e-server.ts`、相关测试与验收文档。所有业务修复完成后进行这一项，不把本轮开发模式结果当成整合后结果。

- [x] 运行全量 Vitest；记录最终真实数量、失败和环境跳过，不预填“原 565 + 新 503”的相加数。
- [x] 跑全源码类型检查、改动范围 lint、隔离生产构建并启动；全部 exit 0，health 实际数据库写检查正常。
- [x] 运行新版农园、coffee-table-transition、pandan、farm-reading、map-transition、solid-materials、virtual-mixing，以及 HTTP IP 回归。正常、模拟 AI、失败重试、容量、刷新都须经过真实浏览器。
- [x] 生产包再检查转场、连续拖动、松手停止和菜单／阅读滚动；用 trace／截图记录问题，真实设备体验与模拟浏览器分开报告。
- [x] 做一次整合结果审查，确认新版美术与布局未退回旧版、迁移不丢数据、旧业务未被误接入海南。
- [x] 交付提交号、文件清单、证据、未测范围。按用户要求先保留本地整合分支供人工测试；后续推送仍待授权，不合并 main。

## 前端协作边界

- **本轮确认的数量提示问题**：`components/virtual/workbench.tsx:314,323,324` 的 1:1 和 120 ml 应绑定当前草稿，或明确区分固定参考配方与当前用量。先加“滑杆 100、草稿 100，引导不得声称当前 120”的组件失败测试，再由前端局部处理；不重做视觉。
- 普通拍照入口的模型配置可达性，以及缺失属性重试入口，需要前端确认交互策略。已有后端新 requestId 重试能力不等于这些界面已经对接。
- 桌面地图首屏适配：当前 1280×900 时菜单按钮 top=2119 px。新增桌面用例要求主入口在首屏可见、可点击，同时保持手机视觉基准；由前端调整容器适配，不替换美术资产。
- 实际制作步骤恢复若另立任务，需绑定 sessionId + resultId + expectedVersion 保存进度，并由前端在打开指南时读取；本计划不将它计为已实现。

## 计划自检

- [x] 两端提交、三处冲突、发布阻塞均有实际证据。
- [x] 覆盖视觉基调、已有后端修复、斑兰新增契约、数据兼容与生产回归。
- [x] 每项有明确文件、接口、测试与完成条件；没有新增未经确认的产品功能。
- [x] 前端协作、未测设备和延期事项独立列出；没有将自动文本合并当成运行成功。

## 执行收尾记录

2026-10-16 晚从断点继续，源码与测试保持 d0898fa。全量 Vitest 581 通过 / 2 项既有 Windows 符号链接环境跳过；全源码 tsc、改动范围 lint 均 exit 0；隔离生产构建与 31 项选定 E2E 全部通过（6.8 分钟）。另补拍地图与斑兰首幕生产截图，四宽度文档不横向溢出；不代表所有页面全尺寸检查。独立整分支审查及主执行者裁决已完成。Review Focus 的固定数量提示仍为已知前端 P2，桌面首屏入口等边界也保留，详见最终报告；勾选表示本轮范围完成，不表示这些前端待办已修复。
