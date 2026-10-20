/* eslint-disable @typescript-eslint/no-require-imports -- Launcher runs this CommonJS entry directly. */
const fs = require("node:fs");
const path = require("node:path");
const data = process.env.QIONGDIAO_DATA_DIR;
if (!data) throw new Error("Missing desktop data directory");
fs.mkdirSync(data, { recursive: true });
fs.mkdirSync(path.join(data, "uploads"), { recursive: true });
// Copy only the fresh seed on first launch; never replace the user's database.
const database = path.join(data, "app.db");
if (!fs.existsSync(database)) fs.copyFileSync(path.join(__dirname, "seed.db"), database);
process.loadEnvFile(path.join(__dirname, "desktop.env"));
Object.assign(process.env, {
  NODE_ENV: "production",
  HOSTNAME: "127.0.0.1",
  PORT: "43821",
  APP_BASE_URL: "http://127.0.0.1:43821",
  DATABASE_PATH: database,
  UPLOAD_DIR: path.join(data, "uploads"),
});
require("./server.js");
