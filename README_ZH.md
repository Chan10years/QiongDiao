[English](./README.md) | 中文

# 琼调 QiongDiao

**从海南农园，到你的一杯风味。**

琼调是一款面向海南农产文化传播的移动端网页互动原型，用于全国大学生数字媒体科技作品及创意竞赛作品展示。用户从海岛地图进入农产体验，通过物件交互了解加工过程，带回虚拟原液，再使用手边饮品进行自由调饮、查看虚拟预览和制作指南。

当前首页以海南体验为主；旧版贵州白酒调饮流程保留在 `/legacy`，与海南会话分别运行。

## 当前体验

| 入口           | 内容                                             |
| -------------- | ------------------------------------------------ |
| `/`            | 海南地图、农产入口与文化阅读                     |
| `/farm/coffee` | 兴隆咖啡的采收、加工与冲泡简化体验               |
| `/farm/tea`    | 东山岭鹧鸪茶的采摘、揉团与冲泡简化体验           |
| `/farm/lychee` | 永兴荔枝的采收、处理与榨汁体验                   |
| `/farm/pandan` | 斑斓与椰奶原料体验，连接项目参考配方             |
| `/mix`         | 选择已解锁原液、拍照添加或手动补充饮品，进入调饮 |
| `/mix/{id}`    | 持久化会话，支持刷新恢复                         |
| `/legacy`      | 旧版黔调入口；旧会话使用 `/session/{id}`         |

主要流程：

```text
选择农产 → 参与关键工序 → 解锁虚拟原液
                                  ↓
手动添加 / 拍照确认饮品 → 选择材料 → 调整杯型和用量
                                  ↓
                         手动调饮 / AI 配比建议
                                  ↓
                         虚拟结果 → 制作指南
```

- 农产加工经过简化与时间压缩，互动动画不是实际生产工艺操作手册。
- 杯型支持 200 / 300 / 400 ml；超容量后可以逐项减量，也可以等比例缩小。
- AI 用于识别、补充饮品外观和风味资料、提供配比建议；建议须经过结构及用量校验。
- AI 资料补充失败后可在原页面重试，也可继续手动调饮。
- 版本冲突时保留本地草稿，提供重新应用或采用服务器内容的选择。
- 斑斓椰奶使用项目改编参考配方：斑斓原液与椰奶各 120 ml。它不是行业标准，未经实饮验证；来源和改编说明见 [配方定义](src/domain/agriculture/experience.ts)。
- 颜色和风味均为虚拟表现与定性预估，不代表真实口感测量。

## 本地运行

环境：Node.js **24.x**、pnpm **11.x**。数据库使用 SQLite，上传文件保存在本地磁盘。

### 1. 获取代码与依赖

```bash
git clone https://github.com/Chan10years/QiongDiao.git
cd QiongDiao
corepack enable
pnpm install --frozen-lockfile
```

若 Windows 无法执行 `corepack enable`，可通过 `corepack pnpm` 代替下文的 `pnpm`。

### 2. 配置环境

复制 [.env.example](.env.example) 为本地的 `.env.local`。PowerShell：

```powershell
Copy-Item .env.example .env.local
```

macOS / Linux 使用 `cp .env.example .env.local`。

默认 `AI_MODE=fallback` 无需模型密钥。**海南流程在此模式下可进行农产体验与手动调饮，但不会伪造识别结果或 AI 推荐。** 旧版黔调的确定性演示回退不等同于海南 AI 功能。

常用配置：

| 变量                 | 用途                                                  |
| -------------------- | ----------------------------------------------------- |
| `APP_BASE_URL`       | 应用地址，默认 `http://127.0.0.1:3000`                |
| `DATABASE_PATH`      | SQLite 路径，默认 `./data/app.db`                     |
| `UPLOAD_DIR`         | 本地上传目录，默认 `./data/uploads`，应在 public 之外 |
| `AI_MODE`            | `fallback` 或 `qwen`                                  |
| `MOBILE_DEV_ORIGINS` | 开发模式允许的局域网来源主机，逗号分隔、不含协议      |

其余上传限制、模型参数和日志配置以环境模板为准。真实密钥只放在本地环境或环境变量中。

### 3. 初始化、构建与启动

```bash
pnpm db:migrate
pnpm db:seed
pnpm build
pnpm start --hostname 0.0.0.0 --port 3000
```

电脑访问 `http://127.0.0.1:3000`。开发时可运行：

```bash
pnpm dev --hostname 0.0.0.0 --port 3000
```

手机与电脑连接同一 Wi-Fi 或热点后，用电脑的局域网 IPv4 地址访问，例如 `http://192.168.1.5:3000`。Windows 可通过 `ipconfig` 查询；手机上的 localhost 指向手机自身。

## Windows exe 本地版

在 Windows x64、Node.js 24.x 环境运行 `pnpm package:desktop`，生成目录见
`dist/latest-desktop.json`。再运行 `node scripts/verify-desktop.mjs` 验证实际发布包。

将生成目录整体压缩分发，接收者解压后双击“琼调.exe”，无需安装 Node.js。
启动器会打开默认浏览器，关闭启动窗口会停止服务。exe 必须与 `app`、`runtime`
文件夹一起保留。支持 Windows 10/11 x64，使用系统 .NET Framework 4.x。
数据与日志写入 `%LOCALAPPDATA%\\QiongDiao`，发布包只包含新初始化的数据库，
不会复制开发环境的 `.env.local`、用户记录或上传。AI 仍需联网并通过页面配置。
本地服务仅绑定 `127.0.0.1:43821`；端口被占用时会报告启动失败。

## 配置真实 AI

服务端默认模型通过 `.env.local` 配置：

```env
AI_MODE=qwen
DASHSCOPE_API_KEY=<local-secret>
QWEN_BASE_URL=https://dashscope.aliyuncs.com/compatible-mode/v1
QWEN_RECIPE_MODEL=<available-text-model>
QWEN_VISION_MODEL=<available-vision-model>
```

使用前确认账号支持所填模型。拍照识别需要可处理图片的模型；文字模型可用于资料补齐和配比建议。

页面的“配置 AI 模型”也可设置 OpenAI 兼容接口。当前界面配置保存在该浏览器标签页的 sessionStorage 中，并随相应请求交给服务端调用。请勿将真实密钥写入仓库、录屏或公开截图。

外部模型的认证、网络、响应格式或超时均可能导致 AI 请求失败。页面保留当前配方并提示重试；本地受控模型的自动化成功不等于真实外部模型稳定性保证。

## 验证

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm exec playwright install chromium
pnpm test:e2e
pnpm build
```

- Vitest 覆盖领域、API、数据库、应用逻辑与组件。
- Playwright 覆盖农产交互、地图切换、调饮、刷新恢复、资料重试、容量调整及并发恢复等场景。
- E2E 会重新生产构建并使用独立数据库与上传目录；默认端口为 3187，`reuseExistingServer=false`。
- 可通过 `E2E_PORT` 指定空闲端口。PowerShell 示例：

```powershell
$env:E2E_PORT = "3237"
pnpm test:e2e
```

模型故障注入使用测试响应，不应写成真实 AI 识别准确率或外部服务可用性的验证。

### 已知限制

- 两个页面操作同一会话，且新增材料的 AI 资料尚未补齐时，“重新应用本地编辑”的保存与自动资料补齐可能互相触发第二次冲突。配方已保存、页面不会因此整页崩溃，再选择“采用服务器内容”可继续；此 P2 暂留后续处理。
- 本项目以本地演示和竞赛原型为范围，未提供账户体系、多租户、多实例共享存储或公网服务的运行保证。
- 农产来源、改编配方、虚拟预估与真实用户效果应分别说明，不将原型能力表述为已验证的产业或教育成效。

## 技术与目录

技术栈：Next.js 16.3.2、React 19、TypeScript、Tailwind CSS 4、Drizzle、SQLite / better-sqlite3、Zod、Sharp、Vitest 与 Playwright。

```text
app/                         页面、样式与 API
components/agriculture/      地图、文化阅读与农产交互
components/virtual/          材料确认、调饮、虚拟结果和制作指南
src/domain/agriculture/     产地资料、体验进度与参考配方
src/domain/virtual/         配比、杯型、材料及状态模型
src/application/virtual/    会话命令与流程
src/infrastructure/virtual/ AI 接口、体验存储与持久化
src/safety/                 规则检查
drizzle/                    数据库迁移
scripts/                    数据库、构建与素材工具
tests/                      自动化测试
系统策划案/                  项目策划资料
```

详细实现与资料来源可参阅 [海南实施说明](docs/hainan-implementation.md)、[产地预设](src/domain/agriculture/presets.ts) 和 [参考配方](src/domain/agriculture/experience.ts)。

## 旧版黔调

`/legacy` 保留贵州白酒调饮原型：口味偏好、材料确认、候选配方、分步调制及饮后反馈。其会话路径、API 和演示回退与海南虚拟调饮分别运行；旧版候选 A/B/C 与 V2 调整不是当前海南首页的操作流程。
