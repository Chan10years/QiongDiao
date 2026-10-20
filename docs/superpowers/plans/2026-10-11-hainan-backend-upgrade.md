# 海南后端可靠性升级 Implementation Plan

执行状态：六项本地升级已实施，提交与验收见 [升级记录](D:/CodeLibrary/QiongDiao/docs/backend-hainan-upgrade-2026-10-13.md)。勾选代表本地步骤已完成；Docker、真实外部模型、实体手机仍未实测。

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** 让海南分支可打包、可从手机进入，并修复本轮已复现的后端一致性与校验缺陷，建立可信的自动验收。

**Architecture:** 保持旧 `/api/sessions` 与新 `/api/virtual` 的业务边界，复用现有数据库、图片和安全基础设施。先修复真实失败，再整理兼容类型；继续采用本地 SQLite 与单机部署。下面保留原实施步骤，实际调整与测试结论记录在升级记录中。

**Tech Stack:** 现有 Node 24、Next.js 16.3.2、React 19.2.8、TypeScript、Zod、Drizzle／SQLite、Sharp、Vitest、Playwright；UUID 入口已复用 `uuid@14.0.3`，兼容与回归检查完成。

**Spec:** [本轮审查报告](D:/CodeLibrary/QiongDiao/docs/backend-hainan-review-2026-10-11.md)、[当前功能策划](D:/CodeLibrary/QiongDiao/系统策划案/11_农业赛道四款海南饮品预设与全流程互动策划.md)、[实施说明](D:/CodeLibrary/QiongDiao/docs/hainan-implementation.md)。审查基线为 `47eac8f`。

## Global Constraints

- 用户确认执行后，按此方案完成本地修复与测试；没有推送、合并或发布。
- 保留 `/legacy`、旧会话和旧 API；不整体应用 main stash `74646c6c8878aab16ae570144766d1a20f81ba91`。
- 所有新配比统一为整数毫升；杯型容量维持 200／300／400 ml。
- 咖啡、茶、荔枝均为三幕，最后一幕才授予原液；重放不重复授予，新体验会话隔离。
- 斑斓配方待核验，不补造材料、用量、步骤或正式来源。
- AI 不可用时保留手动路径；受控响应测试与真实外部模型、实体手机验收分别记录。
- 不增加账号系统，不迁移云数据库，不修改视觉设计；旧记录读取不删除原始数据。
- 写 Next 代码前读取当前安装版本 `node_modules/next/dist/docs/` 的相关指南；完整源码检查必须使用当前分支新生成的类型。
- 优先现有实现和成熟小依赖开源库；本方案不要求增加其他业务依赖。

## Review Focus

- 浏览器构建混入 Node 模块，以及 HTTP IP 来源无法使用 `crypto.randomUUID`：任务 1 覆盖打包和来源测试。
- 并发上传、过期租约或保存失败留下图片副作用：任务 2 覆盖胜负请求、租约和提交失败。
- AI 返回重复、遗漏或外来材料 ID：任务 3 覆盖一次修复与最终失败。
- 参数缺失／空值与继承动作名称：任务 3 覆盖 400／404 和无副作用。
- 数据库损坏或上传目录不可写却健康检查成功：任务 4 覆盖真实依赖与 503。

## 开源实现评估

已通过 GitHub 检查 [uuidjs/uuid](https://github.com/uuidjs/uuid)：main 最新提交 `993ff7b64a289ef7f921ccafc8bb98ef9461d214` 为 2026-10-10 发布 14.0.3，仓库未归档；[MIT 许可证](https://github.com/uuidjs/uuid/blob/993ff7b64a289ef7f921ccafc8bb98ef9461d214/LICENSE.md) 清晰。

[包清单](https://github.com/uuidjs/uuid/blob/993ff7b64a289ef7f921ccafc8bb98ef9461d214/package.json) 没有运行时依赖，提供 ESM、TypeScript 类型及 Node／默认浏览器条件入口；项目已有 ESM 与 Node 24，结构兼容。[浏览器 v4 实现](https://github.com/uuidjs/uuid/blob/993ff7b64a289ef7f921ccafc8bb98ef9461d214/src/v4.ts) 会检查原生 randomUUID，[退路 RNG](https://github.com/uuidjs/uuid/blob/993ff7b64a289ef7f921ccafc8bb98ef9461d214/src/rng.ts) 使用 getRandomValues。

与直接改用原生 randomUUID 相比，这个实现能覆盖本轮验证的 HTTP IP 环境；与自写 UUID 位运算相比，它减少协议实现和维护工作。修改范围是包清单／锁文件、共享 ID 工厂和两处海南客户端，不修改服务器专用 UUID 调用或数据库字段。

潜在风险：新增一个直接依赖、条件入口在构建中的解析、测试中原先的 crypto mock 需要对应调整、极旧浏览器仍缺少安全随机数接口。已引入锁定版本并通过实际构建和 HTTP IP 来源检查；不降级到 Math.random。现有依赖链接未整体重装，全新 CI 冻结安装仍须单独执行。

## 第一阶段：让代码可交付

### Task 1：统一兼容浏览器的 UUID 入口，恢复生产构建

**Files:**

- Modify: [package.json](D:/CodeLibrary/QiongDiao/package.json)、[pnpm-lock.yaml](D:/CodeLibrary/QiongDiao/pnpm-lock.yaml)
- Modify: [id.ts](D:/CodeLibrary/QiongDiao/src/domain/id.ts)、[session-client.tsx](D:/CodeLibrary/QiongDiao/components/virtual/session-client.tsx)、[capture-confirm.tsx](D:/CodeLibrary/QiongDiao/components/virtual/capture-confirm.tsx)
- Test: [id.test.ts](D:/CodeLibrary/QiongDiao/tests/unit/domain/id.test.ts)（沿用已有用例，并增加不安全来源能力退路检查）
- Create: `D:/CodeLibrary/QiongDiao/tests/e2e/http-origin-session.spec.ts`

**Interfaces:** 保留 `createSessionId(): SessionId`、`createRequestId(): RequestId`、`createRecipeId(): RecipeId` 和现有 Zod UUID 校验。工厂使用 `uuid` 的 v4；海南客户端使用共享 `createRequestId()`，HTTP 协议仍是 UUID 字符串。服务器专用代码可以继续使用 Node randomUUID。

- [x] 添加来源回归：HTTP IP 页面中原生 randomUUID 缺失时，共享工厂仍生成 Zod 接受的 v4 ID；正常来源也有效。同一网络重试复用原 requestId。
- [x] 先运行回归并记录当前失败：生产包仍含 node:crypto，海南客户端直接调用在 HTTP IP 测试来源不可用。用离线路由拦截检查来源能力；实际局域网手机另行验收。
- [x] 按上面的来源、许可证、兼容性和风险说明引入锁定 `uuid@14.0.3`，替换共享领域层 Node 导入及两处客户端直接调用。保持现有类型品牌和协议。
- [x] 用项目要求的 pnpm 11.19.0 安装冻结依赖；在全新 Next 输出目录执行 `pnpm build`，要求 exit 0。先解决实际导入阻塞；如果构建继续暴露新的错误，逐条定位，不把旧缓存中的路由工厂报错当成已确认缺陷。
- [x] 在生产服务检查海南 `/`、`/mix` 和保留的 `/legacy`；运行既有 ID、旧会话 API、海南用例，要求不退化。
- [x] 在本地 `codex/` 修复分支保存独立提交；提交不等于推送或发布。

**交付物：** 可用的生产包、统一请求 ID 入口、来源能力回归。只有此门通过，才把生产服务作为后续浏览器验收基线。

## 第二阶段：修复有证据的后端缺陷

### Task 2：让上传与会话提交一致

**Files:**

- Modify: [virtual-repository.ts](D:/CodeLibrary/QiongDiao/src/repositories/virtual-repository.ts)、[repository.ts](D:/CodeLibrary/QiongDiao/src/infrastructure/virtual/repository.ts)
- Modify: [images/route.ts](D:/CodeLibrary/QiongDiao/app/api/virtual/sessions/[sessionId]/images/route.ts)
- Create: `D:/CodeLibrary/QiongDiao/tests/integration/api/virtual-image-routes.test.ts`

**Interfaces:** 在 repository 接口定义 `VirtualMutationResult = { session: VirtualSession; image?: { imageId: string; objectKey: string } }`。`mutate` 的 operation 允许返回现有 `VirtualSession` 或该结果，`mutate` 对外仍返回 `Promise<VirtualSession>`。既有业务动作继续返回原会话；上传回调返回包含待提交图片的结果，不先调用独立 `saveImage`。

- [x] 把审查探针中的并发上传转为正式测试：两个 requestId、同一 expectedVersion，结果为一个 200、一个 409；只有一条图片记录和一个最终 JPG，与会话 imageId 对应。
- [x] 增加租约过期和最终数据库事务失败的用例：会话不更新、图片记录不新增、本次写出的文件被补偿清理；同一 requestId 的成功重放不重复处理图片。
- [x] 在现有代码上运行并确认失败，保留状态码、记录数和文件数证据。
- [x] 保持文件标准化与写入在短数据库事务之外；把图片记录插入与 CAS 更新、结果／请求响应保存放在同一个最终事务中。失败时仅清理本次操作创建的文件；删除失败记录必要的诊断，不删除其他会话图片。
- [x] 更新该实现中的 `saveImage` 接口用途或删除脱离事务的调用入口，其他消费者依引用检查处理。不得通过放宽版本检查让两个请求都成功。
- [x] 运行新集成测试、海南仓库测试和真实上传浏览器流程；确认错误状态、重试和读取所属会话图片均正常，然后保存独立提交。

**交付物：** 并发失败不产生可避免的孤立图片。文件系统无法与 SQLite 形成单一 ACID 事务，因此采用明确的提交与补偿边界，不承诺操作系统永久拒绝删除时也能立即清理。

### Task 3：完善 AI 输出及请求入口校验

**Files:**

- Modify: [provider.ts](D:/CodeLibrary/QiongDiao/src/infrastructure/virtual/provider.ts)、[session-service.ts](D:/CodeLibrary/QiongDiao/src/application/virtual/session-service.ts)
- Modify: [images/route.ts](D:/CodeLibrary/QiongDiao/app/api/virtual/sessions/[sessionId]/images/route.ts)
- Test: [virtual-appearance-provider.test.ts](D:/CodeLibrary/QiongDiao/tests/unit/virtual/virtual-appearance-provider.test.ts)
- Create: `D:/CodeLibrary/QiongDiao/tests/integration/api/virtual-command-routes.test.ts`

**Interfaces:** `estimateAttributes(materials: Drink[]): Promise<AppearanceOutput>` 不变。`execute(id, action, body)` 对自身动作返回现有数据，对任何未知动作返回 `VirtualError(NOT_FOUND, ..., 404)`。multipart `expectedVersion` 必须是存在、非空、合法非负整数的字符串，再转换为数字，禁止 null／空串转换为 0。

- [x] 写测试覆盖 AI 重复 ID、缺失 ID、外来 ID；第一次错误、第二次合法则成功，两次错误则 503，原草稿不被覆盖。保留 known/unknown 属性语义。
- [x] 写测试覆盖上传缺失／空白／非整数 expectedVersion 为 400、合法 0 可解析；`toString`、`constructor`、`__proto__` 和普通未知动作均为 404，不写入会话或请求记录。
- [x] 运行并确认本轮已复现的重复 ID、缺失版本和继承属性用例失败。
- [x] 同时核验返回数组长度、唯一 ID 数和完整输入 ID 集合；继续使用已有一次修复和超时逻辑。动作检查使用 `Object.hasOwn(commands, action)`；表单字段用严格原始字符串校验后转换。
- [x] 运行正式用例、原有海南用例和范围 ESLint；所有通过后保存独立提交。无需引入新验证库，复用现有 Zod。

### Task 4：让健康检查反映真实可用性

**Files:**

- Modify: [get-health.ts](D:/CodeLibrary/QiongDiao/src/infrastructure/health/get-health.ts)、[health/route.ts](D:/CodeLibrary/QiongDiao/app/api/health/route.ts)
- Create: `D:/CodeLibrary/QiongDiao/tests/integration/api/virtual-health-route.test.ts`
- Verify: [compose.yaml](D:/CodeLibrary/QiongDiao/compose.yaml)

**Interfaces:** 在现有健康快照数据类型不变的前提下，增加 `probeDatabase(databasePath: string): LocalHealthStatus` 和 `probeUploads(uploadDir: string): Promise<LocalHealthStatus>`。GET 改为异步，调用真实探针后仍返回相同健康字段；失败返回 503，不泄漏真实路径或模型密钥。

- [x] 写真实临时目录／数据库用例：正常海南迁移可用、数据库缺失或损坏、缺少海南表、上传路径是普通文件、上传目录可写。AI_MODE=fallback 下正常本地依赖仍应返回 200。
- [x] 当前损坏数据库应出现“期待 503、收到 200”的失败，确认测试没有仅 mock 字段。
- [x] 以只读、必须存在模式打开数据库，查询 `virtual_sessions` 与 `experience_sessions`，关闭句柄；上传目录进行带随机文件名的写入／删除探针。复用 better-sqlite3 与现有文件 API，不新增服务。
- [x] 运行新健康集成用例；在可用 Docker 环境再核验 Compose 健康状态与手动功能。没有 Docker 实测时保留明确的未验证标记。
- [x] 全部本地回归通过后保存独立提交。

## 第三阶段：让验收结果可信

### Task 5：更新三幕测试并使用生产服务验收

**Files:**

- Modify: [virtual-mixing.spec.ts](D:/CodeLibrary/QiongDiao/tests/e2e/virtual-mixing.spec.ts)、[playwright.config.ts](D:/CodeLibrary/QiongDiao/playwright.config.ts)
- Verify: [agriculture.spec.ts](D:/CodeLibrary/QiongDiao/tests/e2e/agriculture.spec.ts)、[solid-materials.spec.ts](D:/CodeLibrary/QiongDiao/tests/e2e/solid-materials.spec.ts)
- Test: 任务 1–4 的正式用例

**Interfaces:** 外部路由和请求合同不改。测试的农事步骤数读取 `farmPresets`，三幕之外的请求保留 409 断言；Playwright webServer 在隔离数据库／上传目录上构建并启动生产包，保证不复用已有用户会话。

- [x] 先把 `step < 5` 修正为当前咖啡三幕，增加越界第四步的独立 409 检查。不能放宽服务端推进规则迎合旧测试。
- [x] 在完成任务 1 后配置独立生产构建与 next start；每次运行使用独立缓存和数据。避免 Windows 退出时在服务句柄仍占用目录时递归清理，清理目标必须验证位于本次隔离目录。
- [x] 运行现有 85 文件全集及新增集成测试；再运行海南主流程：解锁、无照片选原液、手动材料、真实图片上传、受控识别与 AI 配比、固体拒绝、容量、结果刷新、实际制作指南、旧操作 404。
- [x] 对首次确认通过的核心调饮流程连续运行 3 次，记录每次结果；不把失败重试后的偶然成功写成稳定通过。
- [x] 保留本轮开发模式 500 的 trace，记录完整栈与发生边界。生产环境通过只能支持生产环境结论；开发环境是否修复需单独复现，不能删掉失败证据。
- [x] 完整检查类型时生成新 Next 类型，排除旧分支缓存；不启用 ignoreBuildErrors，不删除必要断言。保存配置／测试修正的独立提交。

**最终验收门：** 生产 build exit 0、完整源码类型与相关 lint exit 0、正式单元／集成零失败、海南核心浏览器流程零失败且重复运行稳定；真实模型、Docker、实体手机按实际是否执行分别标注。

## 第四阶段：降低阅读成本（可靠性门通过后）

### Task 6：分开当前业务与历史兼容，不删除已有记录

**Files:**

- Modify: [model.ts](D:/CodeLibrary/QiongDiao/src/domain/virtual/model.ts)、[compatibility.ts](D:/CodeLibrary/QiongDiao/src/domain/virtual/compatibility.ts)、[session-service.ts](D:/CodeLibrary/QiongDiao/src/application/virtual/session-service.ts)
- Create: `D:/CodeLibrary/QiongDiao/src/domain/virtual/legacy-snapshot.ts`、`D:/CodeLibrary/QiongDiao/src/application/virtual/commands.ts`
- Test: [virtual-mixing.test.ts](D:/CodeLibrary/QiongDiao/tests/unit/virtual/virtual-mixing.test.ts) 的历史兼容／状态用例

**Interfaces:** 当前业务 `State` 只保留 SCAN、CONFIRM、LOCAL_SELECTION、WORKBENCH、RESULT；`LegacyVirtualSessionSnapshot` 保存历史口感状态、克数与反馈字段，`normalizeSession(input)` 在读取边界映射为可用当前记录或 recoveryRequired。第一步保持 HTTP 返回字段兼容，暂不删空字段或迁移数据库。命令校验集中导出 `VirtualCommandSchemas`，execute 对外签名不变。

- [x] 固定历史快照夹具：反馈状态映射、固体／克数提示重启、读取不改写原始数据库；固定当前手动及 AI 流程返回数据。
- [x] 运行现有夹具，确认基线，再将历史类型移到单独文件，把命令 schema 从长 switch 文件抽出。暂不拆成大量类，不引入新的状态机依赖。
- [x] 运行夹具和正式接口测试；要求当前数据合同与历史恢复行为不退化，然后保存独立提交。
- [x] 在开发说明中记录 `virtual_results` 当前仅写入的事实。本方案选择保留表和现有历史数据；结果历史 UI 或停止重复写入属于另一个功能决定，不能顺手删表。

## 工作划分与迁移边界

你负责确认产品范围和阅读验收结论；实现、定位、测试维护由助手配合完成。每个任务交付一组可解释的行为和证据，你不需要先学会独立定位整个后端。

上一轮可借鉴的修复：共享 ID 的 Node／浏览器边界、真实健康探针思路。不能照搬的部分：旧 API 错误 schema、旧 provider 租约测试、旧路由工厂迁移、旧 Playwright 场景与 UI 文案。海南 API 的错误体和新业务不同，应按本分支回归结果调整。

本轮审查产生的日志、独立探针和浏览器 trace 已作为修复起点保留。六项实施任务完成，正式回归先确认失败再验证修复。最终复审另发现全新检出缺少 `next-env.d.ts` 时测试启动失败，已补充三项回归并修复；最终证据与限制见升级记录。
