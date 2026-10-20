import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync } from "node:fs";
import path from "node:path";

if (process.platform !== "win32" || process.arch !== "x64")
  throw new Error("Build this Windows x64 package on Windows x64.");
const root = process.cwd();
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const output = path.join(root, "dist", `QiongDiao-Windows-x64-${stamp}`);
const app = path.join(output, "app");
function run(command, args, env = {}) {
  const result = spawnSync(command, args, {
    cwd: root,
    stdio: "inherit",
    env: { ...process.env, ...env },
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${command} failed: ${result.status}`);
}
if (!process.argv.includes("--reuse-build"))
  run(process.execPath, ["node_modules/next/dist/bin/next", "build", "--webpack"], {
    DESKTOP_BUILD: "1",
    NODE_OPTIONS: `--require="${path.join(root, "desktop/windows-build.cjs").replaceAll("\\", "/")}"`,
  });
mkdirSync(app, { recursive: true });
// Never distribute developer env files, user data, or project symlinks.
function copyDirectory(source, destination) {
  // Robocopy handles pnpm's long Windows paths without Node's recursive-copy limit.
  const result = spawnSync(
    "robocopy.exe",
    [
      source,
      destination,
      "/E",
      "/XJ",
      "/XF",
      ".env*",
      "/XD",
      ".git",
      "data",
      "/R:1",
      "/W:1",
      "/NFL",
      "/NDL",
      "/NJH",
      "/NJS",
      "/NP",
    ],
    { stdio: "inherit" },
  );
  if (result.error || result.status === null || result.status >= 8)
    throw result.error ?? new Error(`Copy failed: ${result.status}`);
}
copyDirectory(path.join(root, ".next/standalone"), app);
// Materialized pnpm links no longer inherit sibling dependencies. Expose traced
// packages at the ordinary node_modules resolution root, rejecting version conflicts.
const versions = new Map();
const store = path.join(root, ".next/standalone/node_modules/.pnpm");
for (const bucket of readdirSync(store)) {
  const modules = path.join(store, bucket, "node_modules");
  if (!existsSync(modules)) continue;
  const names = readdirSync(modules).flatMap((name) =>
    name.startsWith("@")
      ? readdirSync(path.join(modules, name)).map((child) => `${name}/${child}`)
      : [name],
  );
  for (const name of names) {
    const manifest = path.join(modules, name, "package.json");
    if (!existsSync(manifest)) continue;
    const { version } = JSON.parse(readFileSync(manifest, "utf8"));
    if (versions.has(name)) {
      if (versions.get(name) !== version)
        throw new Error(`Conflicting desktop dependency: ${name}`);
      continue;
    }
    versions.set(name, version);
    copyDirectory(path.join(modules, name), path.join(app, "node_modules", name));
  }
}
copyDirectory(path.join(root, ".next/static"), path.join(app, ".next/static"));
copyDirectory(path.join(root, "public"), path.join(app, "public"));
copyDirectory(path.join(root, "drizzle"), path.join(app, "drizzle"));
cpSync(path.join(root, "desktop/bootstrap.cjs"), path.join(app, "desktop.cjs"));
writeFileSync(path.join(app, "desktop.env"), readFileSync(".env.example", "utf8"));
run(process.execPath, ["--import", "tsx", "scripts/db-seed.ts"], {
  DATABASE_PATH: path.join(app, "seed.db"),
  UPLOAD_DIR: path.join(output, "build-uploads"),
});
mkdirSync(path.join(output, "runtime"), { recursive: true });
cpSync(process.execPath, path.join(output, "runtime/node.exe"));
const nodeLicense = path.join(path.dirname(process.execPath), "LICENSE");
if (existsSync(nodeLicense)) cpSync(nodeLicense, path.join(output, "runtime/LICENSE"));
const compiler = path.join(process.env.WINDIR, "Microsoft.NET/Framework64/v4.0.30319/csc.exe");
run(compiler, [
  "/nologo",
  "/target:winexe",
  "/optimize+",
  "/reference:System.Windows.Forms.dll",
  "/reference:System.Drawing.dll",
  `/out:${path.join(output, "琼调.exe")}`,
  path.join(root, "desktop", "Launcher.cs"),
]);
writeFileSync(
  path.join(output, "使用说明.txt"),
  [
    "琼调 Windows x64 本地版",
    "",
    "1. 解压整个文件夹到普通可写目录，双击“琼调.exe”。无需安装 Node.js。",
    "2. 启动窗口会自动打开默认浏览器；关闭启动窗口即退出本地服务。",
    "3. exe、app、runtime 必须保留在同一文件夹，不能只复制 exe。",
    "4. 体验记录、上传和日志位于 %LOCALAPPDATA%\\QiongDiao，更新程序不会覆盖。",
    "5. 农产体验与手动调饮可离线运行。AI 需要联网，并在页面中配置模型。",
    "6. 本机地址为 http://127.0.0.1:43821，不对局域网开放。",
    "7. 适用于 Windows 10/11 x64（需要系统内置的 .NET Framework 4.x）。",
    "8. 遇到问题查看用户数据目录下 desktop.log。此程序未进行商业代码签名。",
  ].join("\r\n"),
  "utf8",
);
writeFileSync(path.join(root, "dist/latest-desktop.json"), JSON.stringify({ output }, null, 2));
console.log(`Desktop package: ${output}`);
