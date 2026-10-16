# 调饮审查三项修复 —— 修改报告

> 日期：2026-10-16 ｜ 仓库：`D:\CodeLibrary\QiongDiao-hzbj-20261016` ｜ 分支：`codex/mixing-review-fixes`
> 基线：`d826836`（含上轮 AI 参数/格式/日志修复与 hzbj 整合版）
> 说明：本文件按用户生产构建 + Playwright 审查失败报告，逐项说明**现象 → 涉及的接口/契约 → 更改代码 → 复现与验证**。三项修复代码由此前的实施 agent 提交、由主 agent 串行 cherry-pick 合并；主 agent 已完成合并后自检、全量测试、生产构建与真实浏览器验收。范围之外的已知问题不在本文宣布解决。

## 0. 本轮三项修复的提交

| 项目 | 提交 |
| --- | --- |
| 修复起点（基线） | `d826836` |
| P2 超容量逐项减量 | `13159f9` |
| P2 AI 资料补齐重试 | `b46874a` |
| P1 并发冲突保草稿 | `d4eb63e` |
| 整合整理：格式化 | `95e5468` |
| 整合整理：E2E 启动超时 | `d9a0b52`（本轮 HEAD） |

本轮 diff（`d826836..HEAD`）共 10 文件：3 个业务组件 + 6 个测试文件 + `playwright.config.ts`（超时），其中大部分新增为测试。

---

## 1. P2 — 超出杯容量时无法逐项减量

### 现象
饮品总用量超出杯容量时（`over`），滑杆与「确认注入」键都被禁用，用户只能整体等比例缩减或换杯，无法把某一瓶单独减一点。

### 涉及接口/契约
`PortionControl` 新增可选字段（默认 `false`，其他调用者兼容）：

```ts
confirmDisabled?: boolean; // 仅锁「确认注入」，不锁滑杆
```

`disabled` 语义不变：仍同时锁编辑与确认。

### 更改代码
- [portion-control.tsx](file:///d:/CodeLibrary/QiongDiao-hzbj-20261016/components/virtual/portion-control.tsx#L47-L55)：确认键 `disabled={disabled || confirmDisabled || confirmed || quantity === 0}`。
- [workbench.tsx](file:///d:/CodeLibrary/QiongDiao-hzbj-20261016/components/virtual/workbench.tsx#L275-L291)：`disabled={busy || Boolean(injection) || conflict}`（**不再含 `over`**，滑杆在超量时仍可编辑），新增 `confirmDisabled={over}`；`onConfirm` 回调加 `!over` 守卫。
- [workbench.tsx](file:///d:/CodeLibrary/QiongDiao-hzbj-20261016/components/virtual/workbench.tsx#L539-L551)：主「按配比调饮」按钮 `disabled` 仍含 `over`，「AI 一键调饮」保持可用。

### 复现与验证
- 组件 RED/GREEN：`tests/components/virtual/workbench-capacity-adjustment.test.tsx`（7 项，先失败后通过）。
- 真实浏览器：`tests/e2e/workbench-capacity.spec.ts`（1 项）——真实滑杆单独减量、超量时后端仍以 `CAPACITY_EXCEEDED` 拒绝、减量后确认注入并产出结果。**已执行：通过。**

### 修改原因与边界
编辑锁与确认锁本应分离：超量是「暂时不能执行」，不是「不能调整」。原料编辑保持开放，注入/执行仍被禁用，服务端容量校验不变。

---

## 2. P2 — AI 资料补齐失败后无法重试

### 现象
初次 `estimate-attributes`（饮品外观/风味属性补齐）失败后，一次性标记 `appearanceRequested` 锁死了自动补齐；此时点击 AI 会直接进入 `mix-proposals`，因缺少风味而无法生成建议，也没有重试补齐的路径。

### 涉及接口/契约
- 复用 [`needsAttributes`](file:///d:/CodeLibrary/QiongDiao-hzbj-20261016/src/domain/virtual/attributes.ts#L3-L8)，与服务端缺失字段定义一致，不再用旧 provenance 前缀阻断显式重试。
- `Execute` 成功仍返回**已保存的最新会话**，失败不得破坏本地草稿。

### 更改代码（[workbench.tsx](file:///d:/CodeLibrary/QiongDiao-hzbj-20261016/components/virtual/workbench.tsx#L73-L202)）
- 初次补齐改为记录在飞请求 `appearanceRunning`，并在其完成后把返回值写回 `sessionRef`。
- 显式 AI 流程 `simulate(true)`：先 `await appearanceRunning`（序列化，避免与初次请求并发）→ `flush()` 本地编辑 → 用 `sessionRef.current.materials.some(needsAttributes)` 判断并**显式补齐一次** → 检查 `revision` 与风味 → 用返回会话的最新 `draft.version` 发起 `mix-proposals` → 模拟。
- 错误包装：AI 补齐失败时，除 `PROVIDER_UNAVAILABLE`/`INTERNAL_ERROR` 会改写为用户可读提示外，其余错误（含 `VERSION_CONFLICT`、安全警告、租约等 `ClientError` 元数据）**原样抛出**，不吞 `code`/`latestSession`。

### 复现与验证
- 组件 RED/GREEN：`tests/components/virtual/workbench-ai-retry.test.tsx`（6 项）。
- 真实浏览器（真实应用 API + 本机模型夹具，不调用外部真实 AI）：`tests/e2e/workbench-ai-retry.spec.ts`（3 项）——初败后恢复、部分可信字段保留、重复失败与手动路径。**已执行：通过。**

### 修改原因
自动补齐只做一次「尽力而为」，之后**只有用户显式点击 AI 才重试**，避免失败被永久锁死，也避免无用户意图的重复外呼。

---

## 3. P1 — 并发冲突崩溃 / 丢草稿

### 现象
第二个标签页新增或替换饮品后，第一个标签页编辑用量触发自动保存，收到版本冲突（`VERSION_CONFLICT`）。旧逻辑在冲突时立即 `refresh()` → `receive()` 替换 session：新材料集合与旧草稿 ID 不一致触发 `estimateMix` 异常；状态改变还会卸载 Workbench，导致未保存草稿丢失。

### 涉及接口/契约（本轮统一）
```ts
// ClientError 第 4 个可选参数，前三参数兼容：
ClientError.latestSession?: VirtualSession;

// ScreenProps 新增可选字段，其他调用者兼容：
conflictSession?: VirtualSession | null;   // undefined=无冲突；null=冲突快照读取失败
onAdoptServer?: (latest: VirtualSession) => void;      // 同步 parent 版本/ref 并 receive，再允许重试
onRefreshConflict?: () => Promise<VirtualSession>;     // 仅读取，不 receive
```

### 更改代码
- [session-client.tsx](file:///d:/CodeLibrary/QiongDiao-hzbj-20261016/components/virtual/session-client.tsx#L104-L180)：`execute` 拆分「只读快照」`fetchSession` 与 `refresh`。冲突且当前态为 `WORKBENCH` 时，**只 GET 快照、不 receive**，保留旧渲染与当前版本直到用户明确恢复；读快照失败也保留冲突与草稿（`conflictSession=null`），提供重新读取。`pendingConflict` 守卫使冲突未决期间任何写入 `execute` 直接抛错。
- [workbench.tsx](file:///d:/CodeLibrary/QiongDiao-hzbj-20261016/components/virtual/workbench.tsx#L41-L54) 与 [冲突面板](file:///d:/CodeLibrary/QiongDiao-hzbj-20261016/components/virtual/workbench.tsx#L458-L536)：`edit`/`save`/`flush` 均以 `conflictRef` 拦截并停掉自动保存定时器。
  - **重新应用**：按材料 ID 把本地**真正改过**的用量、改过的杯型映射到服务器最新草稿；服务器新增材料与未改数量保留；被服务器移除的材料**不暗中复活**；只有服务器仍是 `WORKBENCH` 才允许重新应用，否则须明确「采用服务器内容」或再取快照。
  - **采用服务器内容**：`onAdoptServer(latest)` 先同步 parent 版本/ref 并 receive，再更新本地 `draft/sessionRef/baseDraft`，同一 React 事件内完成，避免撕裂渲染。
- 状态改变（第二个标签页把会话移出调饮台）不会卸载未保存草稿：`WORKBENCH` 冲突分支不 receive，Workbench 保持挂载。

### 复现与验证
- 组件 RED/GREEN：`tests/components/virtual/workbench-conflict-recovery.test.tsx`（8 项，含快照 GET 失败与排队编辑）——最初复现 `INVALID_REQUEST`/卸载，最终 8/8 通过。
- 真实浏览器：`tests/e2e/workbench-concurrency.spec.ts`（3 项）——真实双标签页、真实 API 冲突、reapply/adopt 与状态变更不丢草稿。**已执行：通过。**

### 修改原因
草稿属于其原始材料与状态；冲突时不应由库层悄悄替换 session。应把「版本冲突」变成一个**用户可见、可选择、不丢数据**的恢复流程。

---

## 4. 合并后自检结论

对三组件整合代码逐点核对（保存/补齐时序、冲突后停止排队写入、恢复时 parent 当前版本先同步、按 ID 保留服务器新增/未改字段、状态改变不卸载草稿、AI 错误不吞 `latestSession/code`、超量只开放编辑而确认/执行仍禁用），与契约一致。详见交付报告。

## 5. 不在本轮范围（不宣布解决）

- 原已知固定 1:1 / 120ml 提示、桌面地图入口在首屏外、制作中间步骤刷新恢复等，均不变。
- 不改 DB schema、安全/容量/材料/版本校验，不换组件库、不新增依赖，不做教学。
- 独立最终 review 记录的 Minor（非阻塞）见交付报告第 6 节。
