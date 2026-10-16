# 调饮审查三项修复 —— 交付报告

> 日期：2026-10-16 ｜ 仓库：`D:\CodeLibrary\QiongDiao-hzbj-20261016` ｜ 分支：`codex/mixing-review-fixes`
> 面向读者：本项目负责同学。**请把「已验证」「未验证」「需人工复测」区分清楚**，不要只看组件测试绿灯。

## 1. 版本与提交

| 项目 | 值 |
| --- | --- |
| 本轮基线 | `d826836` |
| 本轮 HEAD | `d9a0b52a3c484e02eac93664ee44f7cb0c4d1509` |
| 三项修复提交 | 超量 `13159f9` / AI 重试 `b46874a` / P1 冲突 `d4eb63e` |
| 整合整理 | 格式化 `95e5468` / E2E 启动超时 `d9a0b52` |
| 分支 | `codex/mixing-review-fixes`（未推送、未合并 main） |
| 已存在的远端回退点 | `origin/codex/hzbj-backend-integration@170e5cd` |

**可回退点（本地）**：
- 回到本轮之前：`git checkout d826836`
- 只回退整合整理：`git checkout d4eb63e`（保留三项修复、去掉格式化与超时调整）
- 相关证据目录（git 忽略）：`output/playwright/mixing-review-20261016`

## 2. 自检结果（主 agent，真实命令与退出码）

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| 类型 | `tsc --noEmit --incremental false` | 通过（EXIT=0） |
| Lint（改动范围 9 文件） | `eslint --max-warnings 0 <9 files>` | 通过（EXIT=0） |
| 格式化 | `prettier --check <9 files>` | `workbench.tsx` 与 1 个测试有差异，已格式化并提交 `95e5468`；其余 7 文件仅为行尾（LF/CRLF）差异，已还原，无内容变化 |
| 全量单测 | `vitest run`（103 文件 / 620 用例） | **617 通过 / 1 失败 / 2 跳过** |
| 生产构建 | 经 E2E 的 `e2e-server`（`next build --webpack`） | 构建并启动成功 |
| 真实浏览器验收 | Playwright 40 项 | **40/40 通过（11.1 分钟）** |

### 关于全量单测唯一的 1 项失败（重要，非本轮引入）
失败用例：`tests/integration/api/virtual-health-route.test.ts > makes a fresh deployment healthy after the seed startup command`（默认 5000ms 超时，测试内部 `execFileSync` 启动 `db-seed`）。
- **单独运行该文件：9/9 通过**（7.53s）。
- **在基线 `d826836` 上跑全量：同一用例同样失败**（596 通过 / 1 失败 / 2 跳过）。
- 结论：这是**与本次三项修改无关、且本就存在**的负载敏感环境失败（并行满载时 `db-seed` 子进程启动超过 5s），**不是产品失败**，也不是本轮引入。证据：`merged-full-vitest.log`、`merged-full-vitest-rerun.log`、`baseline-d826836-full-vitest.log`。

### 数量对照（合并前后一致）
| | 文件 | 用例 | 通过 | 失败 | 跳过 |
| --- | --- | --- | --- | --- | --- |
| 基线 `d826836` | 100 | 599 | 596 | 1（环境） | 2 |
| 合并后 HEAD | 103 | 620 | 617 | 1（环境） | 2 |

净增：3 个组件测试文件 / 21 个用例（8 + 6 + 7），与新增测试数完全吻合。

## 3. 真实浏览器验收（Playwright，生产模式）

命令（隔离端口 3201，Edge 通道，独立 DB/uploads/dist，`AI_MODE=fallback` 不调用外部真实 AI；webServer 自动 `migrate + seed + next build --webpack + start/stop`）：

```
E2E_PORT=3201  PLAYWRIGHT_CHANNEL=msedge
node node_modules/@playwright/test/cli.js test <14 spec> --reporter=list
```

结果：**40 passed (11.1m)**，`EXIT=0`。清单：
- 本轮新增 7 项：`workbench-concurrency` ×3、`workbench-ai-retry` ×3、`workbench-capacity` ×1 —— **全部通过**（日志序号 34–40）。
- 海南关键回归 33 项：agriculture、coffee-journey、coffee-table-transition、origin-journey、tea-journey、pandan-journey、farm-reading、map-transition、solid-materials、virtual-mixing、http-origin-session —— **全部通过**。
- 日志：`output/playwright/mixing-review-20261016/merged-e2e.log`。失败截图目录（本轮无失败）：`qa-20261016`。
- 说明：日志末尾 `TRAE Sandbox Error: hit restricted` 是沙箱对浏览器缓存文件的写入限制提示，**不影响用例结果**（退出码为 0，40 项全绿）。

> 注：本轮 E2E 首次执行前，`webServer` 启动超时（生产构建在负载下超过旧的 180s）导致一次假失败；已把 `playwright.config.ts` 的 `webServer.timeout` 提到 600s（提交 `d9a0b52`），随后 40/40 通过。

## 4. 独立最终审查（fresh-context 只读 reviewer）

审 `d826836..HEAD` 与本文契约/用户三项要求。结论：**无 Critical / 阻塞问题**，逐条核对时序、冲突停写、恢复同步、按 ID 保留、卸载保护、AI 错误保留、超量锁分离等均符合契约。记录的 Minor（非阻塞、本轮不改）见第 6 节。

## 5. 需人工复测（建议，用户是新手，按步骤即可）

自动 E2E 用的是本机模型夹具，**未外发真实 AI**。若要在真实环境确认，可按下述最小步骤（请在自己浏览器操作，勿替他人外发真实会话）：
1. 双标签页：标签 A 进入调饮台并调整用量；标签 B 新增/替换一瓶。回到 A 改一个用量，应看到**保存冲突**提示且**草稿仍在**；点「采用服务器内容」或「将保留的本地编辑重新应用」，确认不崩溃、不丢草稿。
2. AI 重试：让首次资料补齐失败（如临时填错 AI 配置），再点「AI 一键调饮」，应能**重试补齐**后再出建议；失败也应保留手动草稿。
3. 超量减量：设两瓶总量超过杯容量，确认滑杆**仍可拖动单独减量**、确认注入/主按钮禁用；减到不超量后可正常注入出结果。

## 6. 已知 Minor（非阻塞，本轮保留）

| 位置 | 问题 | 裁决 |
| --- | --- | --- |
| `workbench.tsx` save() | 仅 `simulate` 会 `await appearanceRunning`，`save()` 未等待；实际由 `busy` 锁兜底 | 保持现状（无实际竞态窗口） |
| `workbench.tsx` 杯型/「重新调配」 | 冲突态仍可点击并静默清空注入进度 | 保持现状（`edit` 已拦截，无写入；仅体验） |
| `workbench.tsx` 重新应用 | 若 `receive(latest)` 拒绝更旧版本，`setDraft(next)` 仍切换，可能短暂不一致 | 保持现状（预期不会发生） |
| `workbench.tsx` 风味校验 | `needsAttributes` 视 `flavors: []` 为已补全，显式校验视空数组为不完整 | 保持现状（服务端不会返回空数组） |
| `workbench.tsx` 冲突置位 | `PROPOSAL_STALE` 下 `conflictRef` 经 effect 异步置位 | 保持现状（该窗口 `busy=true`） |

## 7. 未验证 / 限制（务必据实看待）

- **不声称全局无问题**：仅证明本轮三项修复在合并后通过全量单测（含 1 项预存环境失败）、生产构建与 40 项真实浏览器验收。
- 全量单测里 1 项失败为**预存环境问题**，已用基线对照证明非本轮引入；若要彻底消除需另行调高该测试超时或减轻并行负载，不在本轮范围。
- 真实外部 AI 未在本轮自动流程中调用（用本机夹具）；真实模型表现沿用上轮基线，不在本轮结论内。
- 范围外已知问题（固定 1:1/120ml 提示、桌面地图入口在首屏外、制作中间步骤刷新恢复）**未处理、未宣布解决**。
- 未推送远端、未合并 main；`3116` 人工预览仍是上轮生产包，**未更新为本轮修复**（按交接要求，待用户确认后再更新，保留原 DB/上传并先备份）。该预览进程在会话切换时已停止，详见第 8 节。

## 8. 人工预览（3116）现状

- 本轮会话开始时 3116 仍在监听（PID 64488，上轮 AI 修复包，**不是本轮三项修复**）；到本轮结束时**该进程已不在运行**（已核实 PID 64488 不存在，3100–3300 无监听）。
- 主 agent **未主动停止、未覆盖** 3116，也未读写其数据；推测该进程属于上一会话的终端，会话切换时被清理。以上为实测事实，非人为停止。
- 其生产包与 DB 仍在磁盘：DB `data/manual-integration-20261016/app.db`，uploads 同目录，已有备份 `app-before-ai-fix-20261016.db`。
- 若需重新提供人工预览，见交接步骤：以本轮验证构建的新包启动，先备份、确认无活动 AI 租约，只停已核验的本任务进程。
