/* eslint-disable @typescript-eslint/no-require-imports -- Node --require preloads CommonJS. */
const fs = require("node:fs");
const path = require("node:path");
const original = fs.promises.symlink.bind(fs.promises);
// Materialize pnpm links during packaging, including on Windows without link privileges.
// This affects only the build subprocess; project dependencies remain untouched.
fs.promises.symlink = async (target, destination, type) => {
  const absolute = path.resolve(path.dirname(destination), target);
  if (process.platform === "win32" && (await fs.promises.stat(absolute)).isDirectory()) {
    return fs.promises.cp(absolute, destination, { recursive: true, dereference: true });
  }
  return original(target, destination, type);
};
