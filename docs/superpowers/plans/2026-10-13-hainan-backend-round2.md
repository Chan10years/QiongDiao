# 海南后端第二轮局部修复 Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans to implement task-by-task. User explicitly requests completed implementation and verification, so proceed without another plan approval.

**Goal:** 在现有海南流程上修复资料补齐、会话 AI 并发、上传总大小、饮品数量和数据库可写性，并验证正常流程。

**Architecture:** 保留现有 HTTP 输入输出及页面流程；使用原有 SQLite、Drizzle、原生 Request 流及图片校验。AI 锁落在数据库，支持多进程；读取兼容不改写历史结果。

**Tech Stack:** 已安装 Node 24 / Next 16.3.2 / Vitest / Playwright / better-sqlite3 / Drizzle / Sharp / Zod，不增加依赖。

**Spec:** 本轮用户目标：仅后端、数据库和测试；海南优先，旧白酒调整另列；制作步骤恢复须前端对接；旧数据清理和商业访问控制延期。基线 `311d86f3cc9a20885d3aa07878feb004efc07844`，远端 backend-fixed 与本地一致。修复分支 `codex/hainan-backend-round2`。

## Global Constraints

- 不改前端页面、组件、动效、操作顺序和接口用法。
- 保留手边饮品上限 50、目录选项上限 5、调饮总条目上限 55；确认和识别合计不能超过手边饮品上限。
- 资料未知保持 null，可用新 requestId 重试；成功请求重放仍返回原响应。
- AI 等待不占用长数据库事务；租约沿用 90 秒，过期旧请求不能覆盖新结果。
- 上传文件上限沿用 MAX_UPLOAD_BYTES，总请求额外最多 65536 字节，边读边统计。
- 所有验证使用临时数据和受控 AI；生产构建必须真实通过。

## Review Focus

- 部分已知和旧 provenance 标记不能阻止重试或覆盖可信值。
- 两个数据库连接、不同 AI 动作、过期抢占和旧失败清理不能绕过会话锁。
- 无 Content-Length、虚报大小、额外字段、多文件、损坏 multipart 和图片解码错误。
- 确认后补拍和手动添加的合计上限，不截断，不丢旧材料。
- 可读但写入失败、数据库忙和写入回滚不留检查数据。

### Task 1: 资料补齐与旧记录

Files: `src/application/virtual/session-service.ts`, `src/infrastructure/virtual/provider.ts`, `src/domain/virtual/compatibility.ts`, 新 `src/domain/virtual/attributes.ts`；测试 `tests/integration/api/virtual-attributes-retry.test.ts`、已有 provider 测试。
Interfaces: `needsAttributes(drink: Drink): boolean`；补齐按缺失字段决定，保留已有非 null 值；未知响应不写成功 provenance。兼容仅清除全未知的旧 AI 标记。

- [x] RED：未知后新请求能补齐；部分已知保留；旧未知标记读取兼容且原始记录不改；失败可重试。
- [x] 实现并 GREEN，成功请求重放不重复处理，完整资料不再调用 AI。
- [x] 记录测试证据并提交。

### Task 2: 会话级 AI 租约

Files: `src/infrastructure/db/schema.ts`, 新 Drizzle migration；`src/repositories/virtual-repository.ts`、实现 repository、service、recognition route；新 `tests/integration/api/virtual-ai-concurrency.test.ts`。
Interfaces: `mutate(..., operation, options?: { ai?: boolean }): Promise<VirtualSession>`；数据库 `virtual_ai_leases` 按 sessionId 唯一、owner 和 expiresAt，与请求租约在短事务中领取/检查/释放。

- [x] RED：不同 requestId 和不同 AI 动作同会话只允许一项；不同会话独立；成功/失败释放，过期恢复，旧成功/失败不能提交或清除新锁。
- [x] 实现 migration 与租约，保留正常草稿变更及 CAS 过期保护；GREEN。
- [x] 验证从旧数据库升级保留记录，记录并提交。

### Task 3: 实际上传总大小

Files: 海南 images route 和复用现有上传读流模块；扩展 `tests/integration/api/virtual-image-routes.test.ts`。
Interfaces: 按收到字节限制请求总大小，拒绝 413 并取消剩余流；现有 multipart 和图片接口不变。

- [x] RED：无/假 Content-Length 的超大附加字段被拒绝，错误 multipart 返回 400。
- [x] 实现有限读取，错误文件 415、坏图片 422、像素/文件超限 413，所有失败无照片/会话副作用。
- [x] GREEN：含正常流、上传重放和原并发补偿；记录并提交。

### Task 4: 统一数量上限

Files: model/provider schemas/service/recognition route；新 `tests/integration/api/virtual-material-limit.test.ts`。
Interfaces: 共享手边饮品上限 50；新识别与已确认饮品一起计数；超限 INVALID_REQUEST / 400，已有快照与照片保留。

- [x] RED：确认 49 项后识别 2 项拒绝；识别 1 项成功；满额时手动添加拒绝。
- [x] 用统一常量替代相关散落值；识别前后检查，保留资料数组和配比的既有 55 项合同；GREEN。
- [x] 记录并提交。

### Task 5: 可撤销的数据库写探针

Files: `src/infrastructure/health/get-health.ts` 和 `tests/integration/api/virtual-health-route.test.ts`。
Interfaces: probeDatabase 读写打开、必须存在、短写事务插入临时海南行并回滚；失败 error / HTTP503，清理自身事务并关闭。

- [x] RED：数据库实际写失败不能健康；成功检查不留行、原会话不变；写锁时 503。
- [x] 实现小写入和 finally 回滚；GREEN。
- [x] 记录并提交。

### Task 6: 全流程验证与交付

Files: 必要后端集成测试、`docs/backend-hainan-round2-2026-10-13.md`。

- [x] 咖啡/茶/荔枝三幕进度、解锁、重放和未解锁拒绝；拍照到结果、失败和刷新恢复；材料/用量/容量一致。
- [x] 完整 Vitest、全源码类型检查、改动范围 lint、独立生产构建和海南浏览器回归。
- [x] 一次全分支独立只读复审；重要发现先 RED 后修复，完整回归。
- [x] 交付文件清单、实际测试证据、前端制作步骤最小对接和下一轮待办；没有独立实测的检查如实标注。

## 完成记录

六项工作已完成。全量 565 项通过、2 项现有符号链接环境限制跳过；18 项生产模式浏览器测试通过；类型检查、范围 lint 和生产构建通过。一次独立只读复审没有确认的缺陷。边界与逐项证据见 [第二轮验收报告](../../backend-hainan-round2-2026-10-13.md)。
