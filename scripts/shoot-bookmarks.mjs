// Usage: node scripts/shoot-bookmarks.mjs
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);
const electronPath = require("electron");
const child = spawn(electronPath, [path.join(process.cwd(), "scripts", "bookmark-shots-main.cjs")], {
  cwd: process.cwd(),
  stdio: "inherit",
  env: (() => {
    const env = { ...process.env };
    delete env.ELECTRON_RUN_AS_NODE;
    return env;
  })(),
});
child.on("exit", (code) => process.exit(code ?? 1));
