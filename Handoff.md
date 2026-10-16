# Handoff — 调饮审查三项修复

> **暂停断点：2026-10-16，用户因额度不足明确要求暂停。** 当前只整理交接，不继续实现、测试、审查或启动新 agent。用户明确恢复后按下文接手；“从断点继续”即是恢复授权，无需重复确认。三个实施 agent 均已完成，没有仍在执行的子任务。

## 1. 先认清仓库与版本

| 项目 | 当前事实 |
| --- | --- |
| **真正需要继续的仓库** | **D:\CodeLibrary\QiongDiao-hzbj-20261016** |
| 当前分支 | `codex/mixing-review-fixes` |
| 当前 HEAD | `d4eb63ed8ccd163db85a6446607751e3ac4cf827` |
| 本轮起点 | `d826836b18c6474a7dd39d46e5e80c6332106b55`，已包含上轮 AI 参数/格式/日志修复 |
| 旧工作目录 | `D:\CodeLibrary\QiongDiao`，仍是旧后端分支 `codex/hainan-backend-round2@81c7c2e`；**不要在旧目录实施本轮修复** |
| GitHub | `https://github.com/Chan10years/QiongDiao.git` |
| 已推送回退点 | `origin/codex/hzbj-backend-integration@170e5cd00bf8c88e62b1e689b8d3e9ab0535edcd` |
| 尚未推送 | 上轮本地 AI 修复与本轮三项修复。本轮没有新的推送授权，不推 main，不覆盖远端回退点 |

暂停前当前修复仓库 `git status --short` 为空。本 Handoff.md 是暂停时新增的文档，未提交；不要当成别人无用的文件清理。旧工作目录另有既存未跟踪文档，包括竞赛调研报告，属于其他工作，勿改、勿删除、勿顺手提交。

本文件放在两个目录根部，方便从旧任务入口找到真实工作目录。后续更新以独立整合仓库的 Handoff.md 为准，避免两份混淆。

## 2. 用户本轮目标与约束

用户提供生产构建 + Playwright 审查失败报告，要求**派子 agent 并行修复、统一边界接口契约、完成后先自检再交付“交付报告”和“修改报告”**。用户已澄清“四项”为手误，**只有以下三项**，不用再问第四项：

1. **P1 并发冲突崩溃/丢草稿**：第二标签页新增或替换饮品，第一个标签页编辑用量，自动保存收到版本冲突，原 refresh 立即替换 session；新材料集合与旧草稿 ID 不一致触发 estimateMix 异常，状态改变还会卸载 Workbench。
2. **P2 AI 资料补齐失败无法重试**：初次 estimate-attributes 失败后，一次性 appearanceRequested 锁住自动补齐，点击 AI 直接 mix-proposals，缺风味不能生成建议。
3. **P2 超容量无法逐项减量**：over 同时禁用滑杆与确认按钮，只能整体缩减或换杯。

修复基于当前 hzbj 整合版，而非报告链接中的旧目录。相同缺陷逻辑在当前版中已核对，并由子 agent 的失败测试复现。保持 hzbj 视觉、农园六幕斑兰、之前两轮后端和 AI 修复；不改 DB schema、安全/容量/材料/版本校验，不换组件库、不新增依赖，不做教学。

## 3. 实施到哪里了（非常重要）

**三个 agent 的修复均已提交，并已由主 agent 串行 cherry-pick 到当前分支，无文本冲突。主 agent已核对容量、AI重试 diff，对P1/整合接口的自检只做了部分源码阅读。**

**尚未完成：合并后完整仓库的全量测试、完整类型/lint/格式检查、生产构建、真实浏览器总验收、整合后的完整自检、独立最终审查、两份最终报告、更新人工预览。不能声称本轮已修好或可交付。**

| 任务 | 子 agent 的原提交（隔离工作区） | 当前分支 cherry-pick 后提交 |
| --- | --- | --- |
| 超量编辑 | `7d930933f265fafb0e3a46c14f7081e411eb4225` | `13159f9e624f2204d83d29c0ead1579dd36c6def` |
| AI重试 | `1903619841f24e25a7270817a9680cd2d486ecb8` | `b46874affe84f8882fb8016bbd18573020818e47` |
| P1冲突恢复 | `9e9ccfb27ab10350b9a4b3a2b81830faa5d72eb2` | `d4eb63ed8ccd163db85a6446607751e3ac4cf827` |

**不要再次实现、再次派实施 agent 或重复 cherry-pick 这些提交。** 新 agent 从合并后检查/验收开始。

当前 diff（`git diff d826836..HEAD`）：9文件，主要是3个组件与6个独立测试文件，1337新增/35删除；大部分新增是测试。

### 已改业务代码

- `components/virtual/session-client.tsx`：冲突 GET 只拿快照，不立即 receive；保留旧渲染和当前版本直到用户明确恢复。读快照失败也保留冲突与草稿，提供重新读取能力。
- `components/virtual/workbench.tsx`：冲突保留草稿；选择采用服务器，或按材料ID重放真正修改过的字段。保留服务器新增材料/未改数量；移除的材料不暗中复活。只有服务器仍是 WORKBENCH 才能重新应用，其他状态须明确采用/再取快照，不强行确认材料。
- 同一 Workbench 中 AI 流程：等待初次补齐结束 → flush本地编辑 → 用共享 needsAttributes 检查并显式补齐一次 → 检查修订号/风味 → 使用返回会话的最新版本提议 → 模拟。保留原 ClientError 的冲突/安全/租约等元数据；失败保留手动配方。
- `components/virtual/portion-control.tsx`：分离编辑锁和确认锁。

### 已统一的接口契约

```ts
// 不变：成功返回已保存最新会话；失败不能在用户选择前破坏本地草稿。
type Execute = (action: string, body?: Record<string, unknown>) => Promise<VirtualSession>;

// ClientError 构造函数第四个可选参数，原前三个参数兼容。
ClientError.latestSession?: VirtualSession;

// ScreenProps 新增可选字段，其他调用者兼容。
conflictSession?: VirtualSession | null; // undefined=无冲突，null=冲突快照读取失败
onAdoptServer?: (latest: VirtualSession) => void; // 同步更新parent版本/ref并receive，再允许重试
onRefreshConflict?: () => Promise<VirtualSession>; // 仅读取，不receive

// PortionControl 新增可选字段，默认false。
confirmDisabled?: boolean;
```

- `disabled` 仍锁编辑与确认，保持 busy/conflict/injection/confirmed 锁。
- `confirmDisabled=over` 只锁确认注入；主“按配比调饮”仍在超量时禁用，回调也守卫 `!over`。
- `needsAttributes` 复用 `src/domain/virtual/attributes.ts`，与服务端保持缺失字段定义一致；不再用旧 provenance 前缀阻断显式重试。
- 正常同ID属性补齐仍应更新材料属性，不能把整个材料快照永久冻结。

## 4. 已有测试证据及其局限

证据目录（本地、git忽略）：
`D:\CodeLibrary\QiongDiao-hzbj-20261016\output\playwright\mixing-review-20261016`

其中 `contract.md` 为最初接口契约（后续新增的 null/onRefreshConflict 语义以本文为准），`progress.md` 为执行记录。暂停时还需补记P1已合并事实（本文已准确记录）。

| 任务 | agent 已执行证据 | 不能冒称的部分 |
| --- | --- | --- |
| 容量 | RED最初2/6失败；最终7/7；旧virtual components合计24/24；tsc/lint通过 | 新E2E只发现1项，未执行 |
| AI重试 | 原逻辑RED4/6失败；6个新组件测试 + 12个旧后端用例，共18/18；tsc/lint通过 | 新E2E只发现3项，未执行 |
| P1 | 最初5失败，复现INVALID_REQUEST/卸载；最终针对性8/8，含快照GET失败与排队编辑；tsc/lint通过 | 新E2E只发现3项，未执行 |
| P1隔离全量 | 在加入最后一个race测试前，101文件604通过/2跳过 | 不是合并后全量结果，不能作为最终数量 |

容量agent额外跑全量时，其 sparse checkout 缺 drizzle/meta/_journal.json，38文件失败/63通过；保留 `capacity-full-vitest.log`，属于缺少文件的环境失败，**不是通过证据，也不是已确定产品失败**。P1曾遇到同样问题，补齐本工作区 tracked drizzle/public/docs 后全量通过。主仓库有完整文件，应在主仓库重新运行，不要照搬这些数值。

现有新测试：

- `tests/components/virtual/workbench-conflict-recovery.test.tsx`（8）
- `tests/components/virtual/workbench-ai-retry.test.tsx`（6）
- `tests/components/virtual/workbench-capacity-adjustment.test.tsx`（7）
- `tests/e2e/workbench-concurrency.spec.ts`（3，真实双标签、真实API冲突）
- `tests/e2e/workbench-ai-retry.spec.ts`（3，真实应用API+本机模型夹具，初败后恢复/部分可信字段/重复失败与手动路径）
- `tests/e2e/workbench-capacity.spec.ts`（1，真实滑杆单独减量、超量API仍拒绝、减量后注入及结果）

不要只看 component GREEN。用户原报告是生产模式真实流程，必须跑新7项E2E及旧关键回归，捕获 pageerror/断言保存结果。

## 5. 恢复后的执行顺序

1. 在**真实主修复仓库**读本文件、`git status`、`git log -4`。确认HEAD/分支；Handoff.md未跟踪是预期。不要从旧目录继续，不要重做已合并任务。
2. 完整自检三个组件的整合代码，重点：保存/补齐的时序；冲突出现后停止排队写入；恢复时parent当前版本先同步；按ID保留服务器新增/未改字段；不能因状态改变卸载未保存草稿；AI错误包装不吞ClientError.latestSession/code；超量时只开放编辑，确认/执行仍禁用。
3. 对改动范围执行Prettier检查/必要格式化（P1 workbench 部分格式可能尚未统一），跑全量Vitest、完整tsc、改动范围ESLint。格式化如果产生差异，作为自己的整合整理提交，不要关闭规则。建议先查安装的Next文档；AGENTS明确要求遵循本地版本API。
4. 跑隔离生产E2E。下面列的是当前海南关键回归（原33项）+新7项，预计40项，**以实际发现/输出数量为准**。这不是仓库全部旧白酒E2E。
5. 如果失败，先保留日志/trace、定位是产品还是测试问题，修最小范围；相关agent已完成，但可followup已有任务名，勿重新派整套实施任务。修复有新行为时补RED/GREEN。
6. 主agent完成自检后，再派一个fresh-context只读最终reviewer，审 `d826836..最终代码HEAD` 与本文契约/用户三项要求，不能把未完成E2E当通过。优先修Critical/Important，记录所有Minor和declined-to-judge裁决；避免重复整分支审查。
7. 全部通过后生成**两份文档**：`docs/mixing-review-modifications-2026-10-16.md`（逐项现象→接口代码→重现→修改原因→验证），`docs/mixing-review-delivery-2026-10-16.md`（版本/提交/真实数量/证据/人工复测/限制）。目前这两份文件**还不存在**。
8. 精确提交源代码/测试/报告/本Handoff（若作为归档）；不要提交.env、DB、上传、node_modules、构建、临时工作区、日志。不自行推送/main合并。
9. 在用户恢复且本轮验证通过后，才更新3116人工生产预览。保留原DB和上传，先备份并确认无活动AI租约；只停止已核验的本任务3116进程。新包需来自本轮验证构建。保持原会话可继续复测。
10. 最后归档ledger/审查记录，谨慎清理**本轮**三个临时worktree及node_modules junction（见下），保留所需日志/trace。用户要交付报告，不要以“agent说通过”代替实际验证。

### 可直接使用的验证命令（PowerShell，cwd为真实修复仓库）

```powershell
node node_modules/vitest/vitest.mjs run --reporter=dot
node node_modules/typescript/bin/tsc --noEmit --incremental false
$reviewFiles = @(git diff --name-only --diff-filter=ACMR d826836 HEAD -- '*.ts' '*.tsx')
node node_modules/eslint/bin/eslint.js --max-warnings 0 @reviewFiles
node node_modules/prettier/bin/prettier.cjs --check @reviewFiles
$env:E2E_PORT = '3201'
$env:PLAYWRIGHT_CHANNEL = 'msedge'
# 先检查3201空闲；不要reuseExistingServer，不要复用3116人工数据。
node node_modules/@playwright/test/cli.js test tests/e2e/agriculture.spec.ts tests/e2e/coffee-journey.spec.ts tests/e2e/coffee-table-transition.spec.ts tests/e2e/origin-journey.spec.ts tests/e2e/tea-journey.spec.ts tests/e2e/pandan-journey.spec.ts tests/e2e/farm-reading.spec.ts tests/e2e/map-transition.spec.ts tests/e2e/solid-materials.spec.ts tests/e2e/virtual-mixing.spec.ts tests/e2e/http-origin-session.spec.ts tests/e2e/workbench-concurrency.spec.ts tests/e2e/workbench-ai-retry.spec.ts tests/e2e/workbench-capacity.spec.ts --reporter=list
```

长输出重定向到本轮证据目录，再读tail；记录真实退出码。已有Playwright配置会自动独立DB/uploads/tsconfig/dist，migrate+seed+webpack生产build+启动/停止测试服务。成功截图可按测试已有支持设置VIRTUAL_QA_DIR（目录先建好）；失败保留trace/screenshot。不要在暂停期间运行这些命令。

## 6. 当前预览/数据/权限

- 暂停时3116仍监听（当时PID64488，**恢复时重新核对PID，不要直接按旧PID停进程**）。用户未要求停止本地应用，所以未关闭人工服务。
- **3116仍是上轮AI修复的生产包 `.next-e2e-3199-62164`，代码88b7177（文档HEAD d826836），不是本轮三项修复。** 当前源码已经前进，但生产包不会自动变化。本轮没有启动3201，也没有当前生产构建。
- DB：`D:\CodeLibrary\QiongDiao-hzbj-20261016\data\manual-integration-20261016\app.db`，uploads在同目录 `uploads`。已有上轮备份 `app-before-ai-fix-20261016.db`。
- 老预览日志：`output/playwright/ai-reliability-20261016/manual-preview.log`。不要把它当本轮新验收日志。
- 原浏览器会话ID曾是 `4baec9c6-3d42-49bb-b165-d75e7890f032`，以后以当前状态为准；不可替用户点击真实AI并外发实际会话。外部诊断此前只允许虚构数据，一次真实会话外发曾被自动审批拒绝。自动E2E用本机夹具，不调用真实外部AI。
- 配置只在进程中读取旧仓库 `.env.local`；不打印、不复制/提交密钥。此前默认Qwen密钥有效，不是空Key问题。
- 默认可写目录仍是旧cwd；对独立clone/worktree的写入、Git与启动测试通常需 exec_command `sandbox_permissions=require_escalated`，附明确任务理由。无提权git偶尔报must be run in a work tree，不要误判仓库损坏。
- Windows递归删除/移动前核对绝对目标处于本轮预期目录。不要跨shell拼删除命令，不要kill所有node。网络此前偶遇TLS EOF，可命令级 `git -c http.sslBackend=schannel ...` 重试，禁止关闭证书验证。

## 7. 三个实施agent与工作区

现有任务名 `/root/fix_conflict`、`/root/fix_ai_retry`、`/root/fix_capacity` 均已completed。如新agent无法访问旧协作句柄，以Git提交和测试文件为准，不依赖旧agent存活。

独立工作区均在：
`D:\CodeLibrary\QiongDiao-hzbj-20261016\output\playwright\mixing-review-20261016\worktrees\{conflict,retry,capacity}`

这是手工Git sparse worktree，非App managed worktree。其 `node_modules` 是指向真实主仓库依赖的Windows **junction**，只读复用。不要在这里安装依赖或运行主仓库全套生产构建。任务均已commit、工作区干净，暂保留便于交接；还未清理。

未来清理时从真实主仓库执行：先核验worktree绝对路径与junction目标，**仅移除junction本身（非递归遍历目标）**，再对准确的已完成worktree执行 `git worktree remove`。不要`git clean -fdx`，不要递归删除共享node_modules目标。先归档需要的日志/证据，不碰别的任务目录。

## 8. 不要混淆的历史结果/边界

- 上轮AI修复：597测试通过/2跳过、12相关E2E通过、真实模型虚构材料7.8秒成功。那是d826836之前的结果，**不证明当前三项修复组合通过**。
- 更早整合版581/2、31E2E同样只作历史基线。
- 原已知固定1:1/120ml提示、桌面地图入口在首屏外、制作中间步骤刷新恢复，仍不在本次三项范围；不顺带宣布解决。
- 最终报告不能写“没有问题”或“全流程已过”，除非本轮合并后真正拿到构建/E2E/自检/独立review证据。用户是新手，报告应清楚区分已完成、未验证和需人工测试；不要把大量实现细节当教学一次塞给用户。
