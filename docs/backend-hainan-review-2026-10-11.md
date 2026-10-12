# 海南分支新增后端审查与测试

> 本文记录修复前的审查证据。2026-10-13 的升级执行与最终验收见 [海南后端升级记录](D:/CodeLibrary/QiongDiao/docs/backend-hainan-upgrade-2026-10-13.md)，下文的历史失败计数不代表修复后的结果。

审查日期：2026-10-11。分支：`feature/virtual-mixing`。提交：`47eac8f581e5c4ffae78814b1424131fda70f9d4`，提交者 hzbj。

本轮完成代码审查、现有测试、独立缺陷复现和升级方案，未修改业务源码。上一轮 main 的修复仍保存在 stash `74646c6c8878aab16ae570144766d1a20f81ba91`，没有混入本分支。

## 先看结论

两版的**分层思路相同**，都采用 Next.js 接口 → 应用业务 → 领域规则 → 数据库／AI。海南版在同一个项目中增加了独立业务模块，保留旧版黔调，因此并不是只改几项材料名称。

新增部分已经具备手动调饮、液体限制、农事解锁、配比保存、结果持久化、幂等重试和过期 AI 写入保护。现有测试通过不能覆盖全部可靠性问题；本轮还复现了上传冲突遗留数据、AI 重复材料 ID、输入校验和健康检查问题。

当前最先需要处理的是整体生产构建失败。之后应修补新增接口的边界，再建立稳定验收，最后整理历史兼容字段。没有证据要求重写整套后端。

## 旧版与海南版的区别

| 项目         | 旧版黔调                                                                                 | 海南版                                                                       |
| ------------ | ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| 页面入口     | `/legacy`、`/session/{id}`                                                               | `/`、`/farm/{presetId}`、`/mix`、`/mix/{id}`                                 |
| 主要接口     | `/api/sessions`                                                                          | `/api/virtual/experiences`、`/api/virtual/sessions`                          |
| 产品流程     | 偏好 → 拍照确认 → 三套配方 → 分步制作 → 反馈调整                                         | 农事解锁／自备饮料 → 液体确认 → 自由配比／首次 AI 建议 → 模拟结果 → 制作指南 |
| 业务组织     | 多个 application 用例、独立状态机                                                        | `VirtualSessionService` 集中处理 10 种动作；`ExperienceStore` 保存农事进度   |
| 数据组织     | 会话、原料、配方、反馈等分表                                                             | 会话／体验存 JSON 快照，另存请求、图片、结果                                 |
| AI           | 材料识别、三候选配方、后续调整                                                           | 材料识别、颜色与风味估算、首次配比建议                                       |
| AI 不可用    | 旧版支持确定性演示降级                                                                   | 新版明确返回不可用，保留手动调饮                                             |
| 反馈与 V2/V3 | 有实际流程                                                                               | 新接口已停用，只保留历史读取字段                                             |
| 复用部分     | 环境配置、SQLite／Drizzle、图片校验／Sharp、请求指纹、部分领域类型、安全规则、OpenAI SDK | 同左；业务数据和流程没有强行合并                                             |

“结构相近”意味着你仍然可以按相同顺序审查；不能把旧版测试通过，直接当成海南版通过。

## 结构与功能示意图

```mermaid
flowchart TD
  MAP[海岛地图与农事三幕] --> EA[体验接口 /api/virtual/experiences]
  EA --> ES[ExperienceStore<br/>顺序推进、最后一步解锁]
  ES --> ET[(experience_sessions<br/>进度与解锁集合)]
  UI[材料确认与调饮工作台] --> API[会话接口 /api/virtual/sessions]
  API --> RT[virtualRuntime<br/>组装配置、数据库、服务与 AI]
  RT --> SVC[VirtualSessionService<br/>确认、选择、草稿、建议、模拟、导航]
  SVC --> DOM[domain/virtual<br/>杯型、毫升、容量、颜色与酒精度估算]
  DOM --> SAFE[共享确定性安全规则]
  SVC --> AI[QwenVirtualProvider<br/>识别、属性估算、配比建议]
  AI --> MODEL[兼容 Chat Completions 的模型接口]
  SVC --> REPO[DrizzleVirtualRepository<br/>版本检查、请求重放、最终保存]
  REPO --> DB[(SQLite<br/>virtual_sessions / requests / results / images)]
  REPO --> ES
  API --> PHOTO[图片校验与 Sharp 标准化]
  PHOTO --> FILE[(本地上传目录)]
  LEGACY[保留的黔调页面] --> OLD[旧 /api/sessions 与旧业务用例]
  OLD --> SHARED[共享数据库基础设施与安全规则]
```

读代码时先从对应接口进入，跟到业务服务，再检查仓库或 AI；不需要一次读完所有文件。

| 功能                | 主要文件                                                                                            | 要理解的职责                                               |
| ------------------- | --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| 农事进度、解锁      | [experience-store.ts](D:/CodeLibrary/QiongDiao/src/infrastructure/virtual/experience-store.ts:39)   | 按顺序保存三幕；最后一幕授予原液；重放不重复授予           |
| 新建、读取调饮记录  | [repository.ts](D:/CodeLibrary/QiongDiao/src/infrastructure/virtual/repository.ts:24)               | 保存快照，重放同一 requestId，读取兼容后的副本             |
| 材料确认与自由配比  | [session-service.ts](D:/CodeLibrary/QiongDiao/src/application/virtual/session-service.ts:123)       | 检查当前步骤和解锁，修改草稿，生成不可变结果               |
| 杯型与数据约定      | [model.ts](D:/CodeLibrary/QiongDiao/src/domain/virtual/model.ts:6)                                  | 200／300／400 ml 杯型，材料、配比、状态与返回数据          |
| 配比估算与限制      | [estimate.ts](D:/CodeLibrary/QiongDiao/src/domain/virtual/estimate.ts:62)                           | 拒绝固体、错误用量、空杯、超容量；估算视觉与酒精度         |
| AI 识别、属性和建议 | [provider.ts](D:/CodeLibrary/QiongDiao/src/infrastructure/virtual/provider.ts:79)                   | 模型请求、20 秒超时、输出校验与一次修复；不伪造可用结果    |
| 图片上传与读取      | [images/route.ts](D:/CodeLibrary/QiongDiao/app/api/virtual/sessions/[sessionId]/images/route.ts:13) | 文件限制、真实图片处理、保存记录、按会话读取图片           |
| 旧记录兼容          | [compatibility.ts](D:/CodeLibrary/QiongDiao/src/domain/virtual/compatibility.ts:5)                  | 读取副本归一化；失效材料提示重新开始；不在读取时删除旧记录 |
| 对外错误与响应      | [http.ts](D:/CodeLibrary/QiongDiao/src/infrastructure/virtual/http.ts:12)                           | 把校验和业务错误转换为 HTTP 状态与用户提示                 |
| 运行组装            | [runtime.ts](D:/CodeLibrary/QiongDiao/src/infrastructure/virtual/runtime.ts:12)                     | 初始化目录和数据库，应用迁移，创建仓库和模型服务           |

## 已确认的问题

### 1. P1：保留的旧版代码阻止整个项目生产打包

实际执行 `next build --webpack` 失败，导入链为：`components/home/start-session-button.tsx` → `src/domain/api.ts` → `src/domain/id.ts` → `node:crypto`。浏览器包不能使用该 Node 模块。

位置：[id.ts](D:/CodeLibrary/QiongDiao/src/domain/id.ts:1)。这是继承问题，不是海南业务新增的问题；但生产构建会同时处理保留的旧页面，所以海南版也无法通过当前构建。

建议复用上一轮“移除共享领域层 Node 专用导入”的修复思路，但结合下文 HTTP 手机访问问题，采用统一的浏览器兼容 UUID 入口，再用全新输出目录重新构建。不能直接应用整份 main stash，因为海南分支已有自己的页面、测试和新业务。

### 2. P2：失败的并发上传仍然保存图片和记录

两个不同 requestId 同时以相同版本上传，各自通过准备阶段。上传回调先写文件并调用 `saveImage`，之后仓库才检查租约和会话版本并提交。

实测两个请求返回 200、409，但数据库留下 **2 条图片记录、2 个 JPG 文件**，当前会话只引用获胜请求的一张图。会话版本保护有效，图片副作用没有随失败回滚。

位置：[images/route.ts](D:/CodeLibrary/QiongDiao/app/api/virtual/sessions/[sessionId]/images/route.ts:43)、[repository.ts](D:/CodeLibrary/QiongDiao/src/infrastructure/virtual/repository.ts:132)、[saveImage](D:/CodeLibrary/QiongDiao/src/infrastructure/virtual/repository.ts:177)。

建议把图片记录与会话更新放在同一最终事务中；数据库提交失败时清理本次临时写入的文件。先用这个并发场景验证，再扩展到数据库提交失败。

### 3. P2：AI 属性响应的重复 ID 没有被拒绝

`estimateAttributes` 比较去重后的集合大小，没有要求返回数组长度等于输入数，也没有拒绝重复 ID。一个输入材料、两条相同 ID 的响应，实际被正常接受。后续 Map 覆盖会让最后一条结果生效。

位置：[provider.ts](D:/CodeLibrary/QiongDiao/src/infrastructure/virtual/provider.ts:133)。这违反该函数提示词中的“每个输入 ID 恰好返回一次”。

建议同时验证数组长度、唯一 ID 数和完整 ID 集合，非法结果进入现有修复流程；再次失败保持手动路径。

### 4. P2：健康检查没有检查实际数据库与上传目录

健康接口只解析配置，随后把数据库和上传目录写成 `ok`。实测数据库文件内容为无效文本时，仍返回 **HTTP 200 / status=ok**。Docker Compose 正在使用该接口作为健康检查，因此部署故障可能被掩盖。

位置：[health/route.ts](D:/CodeLibrary/QiongDiao/app/api/health/route.ts:12)。同样是继承问题。

建议复用上一轮健康探针思路，但本分支检查应覆盖实际海南表 `virtual_sessions` 和 `experience_sessions`，并测试上传目录可写。数据库坏了返回 503；模型未配置仍应允许手动功能。

### 5. P3：两个输入边界的返回不符合约定

- 上传 `expectedVersion` 使用 `z.coerce.number()`；缺失字段 `null` 被转成 0。隔离测试中，一个处于 SCAN、版本 0 的会话缺少该字段仍返回 200。当前正常界面会先导航增加版本，因此普通用户流程通常表现为版本冲突；字段缺失仍应明确返回 400。
- 动作判断使用 `action in commands`。`toString` 这样的继承属性通过检查，随后调用不存在的 `.parse`，实际返回 500。一般未知动作能正确返回 404。

位置：[images/route.ts](D:/CodeLibrary/QiongDiao/app/api/virtual/sessions/[sessionId]/images/route.ts:21)、[session-service.ts](D:/CodeLibrary/QiongDiao/src/application/virtual/session-service.ts:133)。建议严格校验表单原始字符串，并检查对象自身的动作属性。这两项修复范围很小，可随接口边界补强一起处理。

### 6. P2（局域网 HTTP 演示时）：浏览器 UUID 调用可能阻止请求发出

海南客户端新建会话、执行动作和上传图片直接调用 `crypto.randomUUID()`。用 Chromium 拦截出的 HTTP IP 测试页验证：`isSecureContext=false`、`crypto.randomUUID` 为 undefined、`crypto.getRandomValues` 可用。W3C 将 `randomUUID` 定义为安全上下文 API。[Web Crypto 规范](https://www.w3.org/TR/webcrypto/#crypto-interface)

因此，若按旧 README 的 `http://局域网IP` 方式在手机演示，调用可能在到达后端之前失败。localhost 的浏览器通过结果不能覆盖这一访问方式。本轮验证的是浏览器来源策略，没有声称完成实体手机测试。

位置：[session-client.tsx](D:/CodeLibrary/QiongDiao/components/virtual/session-client.tsx:81)、[capture-confirm.tsx](D:/CodeLibrary/QiongDiao/components/virtual/capture-confirm.tsx:41)。方案已评估 `uuidjs/uuid`：MIT、无运行时依赖、提供 Node／浏览器入口，浏览器 v4 使用原生 randomUUID 或 getRandomValues 退路。建议统一复用它，替换浏览器直接调用；本轮只评估，未安装此库。来源、兼容性与引入风险见升级方案。

## 冗余与历史遗留的判断

| 内容                                                                                        | 证据与判断                                                                                           | 建议                                                                         |
| ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| 整套旧 `/api/sessions`                                                                      | `/legacy` 和旧会话仍有入口；属于兼容产品                                                             | 暂时保留，不能因为海南首页不用就删除                                         |
| 海南 `TASTE_FEEDBACK`、`TASTE_PROPOSAL`、`TasteFeedback`、`feedbackHistory`、结果版本链字段 | 新动作已明确停用；字段用于历史快照读取，新结果版本固定 1、关联反馈为 null                            | 将历史兼容类型与当前输出类型分开，保留读取能力；之后才考虑停止写入空字段     |
| 克数、干熟状态字段                                                                          | 新配比拒绝克数和固体；兼容代码仍检查旧字段                                                           | 归入历史兼容结构，不能直接删除对旧数据的检查                                 |
| `virtual_results` 独立结果表                                                                | 当前生产代码写入，未发现历史列表／结果读取消费者；当前页面从会话快照取结果，已有测试验证旧结果仍保存 | 是尚无用户入口的历史存储，暂不删数据；后续决定是否提供历史功能或停止重复写入 |
| `portionAmount`、`portionUnit`、`preparationPortions`、`shrinkToCapacity`                   | 实际被配比控制、动画、制作指南调用                                                                   | 当前有用，不能仅因实现简单认定冗余                                           |
| 一个 447 行业务服务                                                                         | 10 个动作集中在 switch，业务逻辑有效；校验与处理混杂，阅读成本较高                                   | 缺陷修复后再抽出命令校验和确认／配比逻辑；先保持对外接口稳定                 |
| `load-recipe` 与斑兰条目                                                                    | 产品要求待核验；只有合成夹具验证加载合同，正式斑兰配方未开放                                         | 属于受控预留能力，不补造用量，不按“没开放”直接删除                           |

没有发现证据支持整套业务重写、替换 SQLite 或增加账号系统。对当前演示项目，数据一致性、可打包和清晰验收比扩大架构更优先。

## 本轮测试结果与边界

所有测试使用隔离数据。未调用真实外部模型，未修改已有真实体验进度。

| 检查                                  | 本次结果                              | 能证明什么                                                                                                               |
| ------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| 现有 Vitest 全集                      | **85 文件通过，496 项通过，2 项跳过** | 当前已有单元、组件、数据库和旧 API 集成用例通过；海南部分所谓 unit 用例也实际使用了 SQLite                               |
| 新增后端范围 ESLint                   | **通过，exit 0**                      | 新接口、领域、服务、仓库与 provider 的静态规范检查通过                                                                   |
| 普通根目录类型检查                    | 失败                                  | 包含旧 `.next` 缓存生成文件；不能直接归因海南源码                                                                        |
| 全新 Next 路由类型 + 完整源码类型检查 | **通过，exit 0**                      | 用 `next typegen` 新输出，显式包含 app/components/src/scripts/tests 和根配置，排除旧缓存及审查工具；没有掩盖源码类型错误 |
| 生产构建                              | **失败，exit 1**                      | 真实打包阻塞是旧前端导入 `node:crypto`；尚未证明修复后能部署                                                             |
| 海南浏览器测试：3 个文件、7 用例      | **2 通过、5 失败**                    | 手动液体调饮／容量缩减／刷新／制作指南，及识别未配置后手动补充流程通过；不能宣称整条海南浏览器链通过                     |
| 独立审查探针：11 用例                 | **6 通过、5 失败**                    | 真实路由处理函数、真实 SQLite、真实 Sharp，注入隔离 runtime；6 个正向检查通过，5 个失败断言复现本文缺陷                  |

浏览器失败的具体区分：

- 地图体验 2 条、固体录入 1 条、上传识别链 1 条遇到 Next 开发运行问题。日志包含路由初始化、客户端引用 manifest 缺失、JSON manifest 解析错误；trace 显示实际接口／页面返回 500。尚未确认这些错误的全部根因，不能把它们都当成业务逻辑问题，也不能忽略它们宣称通过。
- “无拍照使用已解锁液体”测试还写着 `step < 5`，当前咖啡是三幕；第四步实际返回 409。这一项测试期望已落后于当前产品定义，需要修正到三幕，并保留越界 409 的独立断言。
- 独立处理器测试确认：第三幕才解锁、重复最后一幕不重复授予、新体验隔离；手动完整流程可保存读取结果、同请求重放、旧版本拒绝；未配置识别返回 503 时，已上传照片保留且失败请求占位清理。

AI 重复 ID 复现使用受控 SDK 输出，不代表真实模型准确率。浏览器 AI 场景使用本地受控模型服务，相关整链本轮没有通过；也未验收实体手机的相机权限或 Docker 实际运行。

补齐了锁文件要求的本地 `lucide-react@1.48.0`，安装包 SHA-512 与 lockfile 一致，没有改包清单或锁文件。pnpm 的整体目录重建未执行。

## 可复核证据

本轮日志和独立探针位于 `D:/CodeLibrary/QiongDiao/output/playwright/hainan-review/`，由本地 Git exclude 忽略，不属于业务源码修改：

- `vitest-final.log`：现有全集最终结果。
- `lint.log`、`typecheck-fresh.log`、`typegen.log`：静态检查与新生成类型。
- `build.log`：生产构建的真实导入链。
- `probes.log`、`probe-results.json`、`audit-probes.test.ts`、`vitest.audit.config.ts`：5 项缺陷和 6 项正向处理器验证。
- `e2e.log`、`e2e-results.json`、`e2e-artifacts/`：浏览器结果、截图和 trace。
- `playwright.audit.config.ts`：隔离数据、Webpack 开发服务配置；生产构建已经失败，所以该结果不能代表生产环境通过。
- `http-origin-crypto.log`：离线 HTTP IP 页面中的浏览器能力检查。

关键命令（在仓库根目录执行；node CLI 与项目依赖版本一致）：

```powershell
node node_modules/vitest/vitest.mjs run
node node_modules/eslint/bin/eslint.js app/api/virtual src/application/virtual src/domain/virtual src/domain/agriculture src/infrastructure/virtual src/providers/virtual-provider.ts src/repositories/virtual-repository.ts
$env:NEXT_DIST_DIR = '.next-e2e-hainan-review-types'
node node_modules/next/dist/bin/next typegen
node node_modules/typescript/bin/tsc --project output/playwright/hainan-review/tsconfig.audit.json --noEmit --incremental false
node node_modules/vitest/vitest.mjs run --config output/playwright/hainan-review/vitest.audit.config.ts
node node_modules/@playwright/test/cli.js test --config output/playwright/hainan-review/playwright.audit.config.ts
$env:NEXT_DIST_DIR = '.next-e2e-hainan-review-build'
node node_modules/next/dist/bin/next build --webpack
```

Next 运行自动修改的 `tsconfig.json` 与 `next-env.d.ts` 已恢复本轮运行前字节内容。检查旧缓存不能代替全新生成类型；审查失败不能直接用上一轮 main 的通过结果覆盖。

## 升级次序

1. **恢复生产打包与手机入口**：共享 ID 的浏览器兼容，并覆盖 HTTP IP 访问；全新构建和原有入口回归。先获得可测试的生产包。
2. **修复实际后端缺陷**：上传提交一致性、AI 重复 ID、真实健康检查、严格输入边界。
3. **建立可依赖的验收**：把探针中的失败场景转成正式回归；修正三幕测试；在生产服务上跑海南主流程，继续定位现有开发运行异常。
4. **整理结构和遗留数据**：保持新旧边界，逐步分离兼容类型；再决定结果历史表和业务服务拆分范围。

具体文件、接口和验收要求见 [升级实施方案](D:/CodeLibrary/QiongDiao/docs/superpowers/plans/2026-10-11-hainan-backend-upgrade.md)。本轮交付的是方案，不是已完成的修复。
