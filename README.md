English | [中文](./README_ZH.md)

# QiongDiao (琼调)

**[Run the Local Demo](#run-the-local-demo)** · No model API key required for the farm activities and manual mixing.

QiongDiao is a mobile web prototype that introduces Hainan crops through short processing activities and virtual drink mixing. The project was listed for a provisional Third Prize at the national finals of the 2026 National College Digital Media Technology and Creativity Competition. [Official provisional results, p. 369](https://www.cmit.cn/uploadfile/2026/1129/2026%E5%B9%B4%E7%AC%AC%E5%8D%81%E5%9B%9B%E5%B1%8A%E5%85%A8%E5%9B%BD%E5%A4%A7%E5%AD%A6%E7%94%9F%E6%95%B0%E5%AD%97%E5%AA%92%E4%BD%93%E7%A7%91%E6%8A%80%E4%BD%9C%E5%93%81%E5%8F%8A%E5%88%9B%E6%84%8F%E7%AB%9E%E8%B5%9B%E5%85%A8%E5%9B%BD%E6%80%BB%E5%86%B3%E8%B5%9B%E6%8B%9F%E8%8E%B7%E5%A5%96%E4%BD%9C%E5%93%81%E5%85%AC%E7%A4%BA%E5%90%8D%E5%8D%95.pdf#page=369)

**Core workflow.** An interactive map leads to crop activities that unlock virtual ingredients. Users add drinks by hand or confirm photo-based suggestions, then mix manually or request AI ratios. The Next.js backend validates suggestions and stores session and recipe state in SQLite.

**My Role & Scope.** I worked on backend and AI integration, including session persistence, checks on suggested ratios and cup volumes, and a manual path when model calls fail. Implementation used AI-assisted prototyping. Recognition and suggestions call external model APIs.

## Current Limitations

- The demo uses local SQLite and file storage. Live recognition and ratio suggestions require a configured model provider and network access.
- Predicted flavor and color are qualitative previews. Real-world taste and educational outcomes remain unvalidated.

## Run the Local Demo

Use Node.js 24.x and pnpm 11.x. In a local checkout, run the following from the repository root. On macOS and Linux, use `cp .env.example .env.local` for the copy step.

```powershell
corepack enable
pnpm install --frozen-lockfile
Copy-Item .env.example .env.local
pnpm db:migrate
pnpm db:seed
pnpm build
pnpm start --hostname 127.0.0.1 --port 3000
```

Open [the local demo](http://127.0.0.1:3000/) and start with a crop activity, then try the mixer at `/mix`. The [environment template](./.env.example) defaults to `AI_MODE=fallback`. For mobile access over a trusted Wi-Fi network, or to enable live model calls, see the [Chinese setup guide](./README_ZH.md#本地运行).

## Code Map

- **Crop activities and source material.** [Hainan implementation notes](./docs/hainan-implementation.md) · [Crop data](./src/domain/agriculture/presets.ts) · [Reference recipes](./src/domain/agriculture/experience.ts)
- **Application and storage.** Next.js routes call the session service, and the repository stores state through Drizzle and SQLite. [Session service](./src/application/virtual/session-service.ts) · [Session repository](./src/infrastructure/virtual/repository.ts)
- **Optional model access.** The provider handles external recognition and recipe requests. [Provider adapter](./src/infrastructure/virtual/provider.ts)
