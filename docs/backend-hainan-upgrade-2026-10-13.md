# 海南后端升级与验收记录

这次执行了此前确认的六项升级任务，基于 hzbj 的海南提交 `47eac8f`，保存在本地 `codex/hainan-backend-reliability` 分支。没有推送、合并或上线；旧 main 修改仍保存在原 stash 中，没有整体套用。

## 改了哪些功能

| 项目           | 现在的行为                                                                                          | 主要阅读入口                                                                                       |
| -------------- | --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| 打包与手机入口 | 共享 UUID 能在普通 HTTP IP 页面生成；旧 API 路由只导出 Next 允许的 HTTP 方法；生产打包通过          | `src/domain/id.ts`、`src/infrastructure/http/handlers/legacy/`                                     |
| 图片上传       | 图片记录和会话一起提交；并发失败、过期或提交失败清理本次文件；成功重放不会重复写图片                | `app/api/virtual/sessions/[sessionId]/images/route.ts`、`src/infrastructure/virtual/repository.ts` |
| 请求与 AI 校验 | 缺失／空白版本拒绝为 400；未知或继承动作名为 404；AI 材料 ID 必须完整且不重复，错误保留一次修复机会 | `src/application/virtual/commands.ts`、`src/infrastructure/virtual/provider.ts`                    |
| 健康检查       | 实际读取海南表并尝试写入、删除上传临时文件；失败为 503；首次启动准备上传目录                        | `src/infrastructure/health/get-health.ts`、`scripts/db-seed.ts`                                    |
| 生产回归       | 隔离数据、缓存和类型配置，构建后启动生产服务；咖啡按三幕验收，第四步拒绝为 409                      | `playwright.config.ts`、`scripts/e2e-server.ts`                                                    |
| 历史兼容       | 当前五种状态与旧口感类型分开；读旧记录不改写原文；保留历史字段与结果表                              | `src/domain/virtual/legacy-snapshot.ts`、`src/domain/virtual/compatibility.ts`                     |

## 后端结构示意图

```mermaid
flowchart TD
  UI[海南页面：农园、选材料、拍照、调饮、结果] --> API[app/api/virtual：接收 HTTP 请求]
  API --> Service[session-service.ts：执行调饮流程]
  Service --> Commands[commands.ts：检查动作与输入]
  Service --> Domain[domain/virtual：液体目录、容量、估算与安全规则]
  Service --> Provider[provider.ts：识别、补充资料、首次 AI 配比]
  Service --> Repo[repository.ts：版本、幂等、事务和快照]
  API --> Image[图片校验与标准化：Sharp]
  Image --> Repo
  Repo --> DB[(SQLite：体验、会话、请求、图片和结果)]
  Repo --> Compatibility[compatibility.ts：读取旧记录副本]
  Compatibility --> Legacy[legacy-snapshot.ts：旧口感和固体信息类型]
  FarmAPI[app/api/virtual/experiences：农事请求] --> Experience[experience-store.ts：三幕进度与解锁]
  UI --> FarmAPI
  Experience --> DB
  Health[api/health：检查数据库与上传目录] --> DB
  Health --> Uploads[本地上传目录]
  Image --> Uploads
  OldUI[legacy：保留的旧页面] --> Old[保留的 api/sessions]
  Old --> Handlers[普通模块中的旧 HTTP 处理函数]
```

先看 [commands.ts](D:/CodeLibrary/QiongDiao/src/application/virtual/commands.ts) 了解接口能做什么，再看 [session-service.ts](D:/CodeLibrary/QiongDiao/src/application/virtual/session-service.ts) 中对应分支理解流程；数据库保存、图片处理与 AI 接入分别在基础设施层。历史文件负责兼容已有数据，不能作为当前产品还支持口感迭代或固体调饮的证据。

## 冗余代码的处理结论

- 已删除无消费者的旧运行时校验与无用导入；命令校验移到独立文件，减少业务服务的阅读负担。
- 旧口感、克数和干熟字段属于历史数据兼容，已集中标注和分离类型；旧 API 与 `/legacy` 仍有实际入口，继续保留。
- `virtual_results` 是当前写入但页面不读取的重复结果存储，已经记录；删除它会涉及历史数据和功能范围，本次保留。
- 容量缩放、份量换算、制作指南辅助函数有实际调用；斑斓待核验条目是受控预留能力，均未按“看起来没用”删除。

更详细的修复前证据见 [原审查报告](D:/CodeLibrary/QiongDiao/docs/backend-hainan-review-2026-10-11.md)。

## 已取得的验收证据

- 最终完整 Vitest：90 个文件，530 项通过、2 项跳过，无失败。日志：`output/playwright/hainan-upgrade/suite-final.log`。
- 当前分支新生成的 Next 类型与完整源码 TypeScript 检查：exit 0。日志：`typegen-final.log`、`typecheck-final.log`。
- 改动范围 ESLint：exit 0；抽取 schema 后的无用导入已清理，最终启动修复与新增测试也通过。日志：`lint-first.log`、`lint-legacy.log`、`startup-lint.log`。
- 生产浏览器首轮：9 项通过，包括实际 HTTP IP 来源、照片上传、手动／受控 AI 调饮、容量、刷新、制作指南、解锁与旧入口。日志：`e2e-first.log`。
- 核心 4 项流程连续运行三次：12／12 通过，未依赖失败重试。日志：`e2e-repeat.log`。
- 历史整理后生产构建与 9 项浏览器验收：全部通过。最终又在根目录没有 `next-env.d.ts` 的真实冷启动条件下构建并启动，9／9 通过，exit 0。日志：`e2e-final.log`、`e2e-cold-start.log`。
- 独立只读代码复审：0 个 Critical、1 个 Important、0 个 Minor。Important 是测试脚本在新检出时提前读取不存在的类型文件，已修复；新增 3 项测试覆盖缺失、已有文件恢复、失败时恢复。先取得 ENOENT 失败，再全部通过，并通过上述真实冷启动验收。日志：`startup-red.log`、`startup-green.log`。

以上日志都在 `output/playwright/hainan-upgrade/`。失败回归先在旧实现上确认，再在修复后转绿；上传用例使用真实 SQLite 与图片文件，健康用例使用真实临时数据库和目录，外部 AI 使用受控响应。启动脚本单元测试模拟耗时子进程，真实构建由浏览器验收另行覆盖。旧版开发模式失败的 trace 仍在 `output/playwright/hainan-review/`，没有把生产通过解释为开发模式已经修复。

## 保留的边界与实施判断

- 在用户指定的本地目录建立独立修复分支，保留已配置的依赖路径；没有迁移到另一个工作目录。
- 新生产构建实际生成了严格的路由导出检查，因此额外迁移了 14 个旧路由的辅助实现。接口未重写；代价是多了一批文件移动。
- 为保留现有跨目录依赖，pnpm 11.19.0 更新并验证冻结锁文件，只补装与锁文件 SHA512 一致的 `uuid@14.0.3` 包。新机器／CI 仍须执行全新冻结安装。这是本地依赖布局的限制。
- `uuid` 来源为 [uuidjs/uuid](https://github.com/uuidjs/uuid)，MIT、无运行时依赖；条件入口已通过实际浏览器打包及 HTTP 来源测试。
- 未批量删除旧记录或结果表。`virtual_results` 当前只写入，当前页面读取会话快照；历史列表是否开发需另行决定。
- 文件删除被操作系统拒绝时会记录失败；不能保证磁盘或进程故障时立即清理所有孤立文件。
- 最终复审后只补修启动缺陷，没有扩大到新的业务功能。新检出允许 Next 留下它正常生成的忽略文件；已有类型文件在构建成功或失败后均恢复原内容。

实体手机相机、真实外部模型和 Docker 容器没有实测。Docker CLI 检测时引擎未启动。当前结果支持本地生产模式验收结论。

## 本地使用与交付

已有项目依赖的环境可以执行 `pnpm db:seed`、`pnpm build`、`pnpm start`。完整浏览器验收执行 `pnpm test:e2e tests/e2e/virtual-mixing.spec.ts tests/e2e/agriculture.spec.ts tests/e2e/solid-materials.spec.ts tests/e2e/http-origin-session.spec.ts`，会自动使用隔离数据构建生产包。

`next-env.d.ts` 是 Next 自动生成文件，按当前安装版本指南忽略并停止跟踪；本地文件仍保留，`next typegen` 或构建会重新生成。个人数据和模型配置不进入提交。

## 本地提交记录

| 提交      | 内容                                         |
| --------- | -------------------------------------------- |
| `639c43e` | 恢复浏览器 UUID 与生产路由导出               |
| `aec540c` | 上传事务和失败文件补偿                       |
| `ee55bd9` | 请求动作及 AI 材料 ID 校验                   |
| `a2d99da` | 真实健康检查与首次目录准备                   |
| `53353d6` | 隔离生产浏览器回归                           |
| `d1188cc` | 分离当前命令和历史快照                       |
| `de07df8` | 修复全新检出的生产测试启动，保护已有类型文件 |

本文随后的文档提交可用 `git log` 查看。工作目录保留在 `D:\CodeLibrary\QiongDiao`，当前分支保留供后续审查。
