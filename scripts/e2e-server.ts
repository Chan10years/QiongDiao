import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const directory = process.env.E2E_RUNTIME_DIRECTORY;
const distDir = process.env.NEXT_DIST_DIR;
if (!directory || !distDir) throw new Error("E2E requires isolated runtime and build directories");
mkdirSync(process.env.UPLOAD_DIR!, { recursive: true });
const configPath = path.join(directory, "tsconfig.json");
const root = process.cwd();
writeFileSync(
  configPath,
  JSON.stringify(
    {
      extends: path.join(root, "tsconfig.json"),
      compilerOptions: { incremental: false, baseUrl: root },
      include: [
        "next-env.d.ts",
        "app/**/*.ts",
        "app/**/*.tsx",
        "components/**/*.ts",
        "components/**/*.tsx",
        "src/**/*.ts",
        "scripts/**/*.ts",
        "tests/**/*.ts",
        "tests/**/*.tsx",
        "*.ts",
        "*.mts",
        `${distDir}/types/**/*.ts`,
      ].map((file) => path.join(root, file)),
      exclude: [path.join(root, "node_modules"), path.join(root, "output")],
    },
    null,
    2,
  ),
);
process.env.NEXT_TSCONFIG_PATH = path.relative(root, configPath);
process.env.NEXT_TELEMETRY_DISABLED = "1";
const nextEnvPath = path.join(root, "next-env.d.ts");
const originalNextEnv = existsSync(nextEnvPath) ? readFileSync(nextEnvPath) : undefined;
async function run(args: string[]): Promise<void> {
  const child = spawn(process.execPath, args, { stdio: "inherit", env: process.env });
  const stop = () => child.kill();
  process.once("SIGTERM", stop);
  process.once("SIGINT", stop);
  try {
    await new Promise<void>((resolve, reject) => {
      child.once("error", reject);
      child.once("exit", (code, signal) =>
        code === 0
          ? resolve()
          : reject(new Error(`E2E command failed (${code ?? signal}): ${args.join(" ")}`)),
      );
    });
  } finally {
    process.off("SIGTERM", stop);
    process.off("SIGINT", stop);
  }
}
await run(["--import", "tsx", "scripts/db-migrate.ts"]);
await run(["--import", "tsx", "scripts/db-seed.ts"]);
try {
  await run(["node_modules/next/dist/bin/next", "build", "--webpack"]);
} finally {
  // A fresh checkout lets Next generate this file; preserve any existing development declaration.
  if (originalNextEnv !== undefined) writeFileSync(nextEnvPath, originalNextEnv);
}
await run([
  "node_modules/next/dist/bin/next",
  "start",
  "--hostname",
  "127.0.0.1",
  "--port",
  process.env.PORT!,
]);
