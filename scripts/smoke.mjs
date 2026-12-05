// Runs the end-to-end smoke test in Electron.
// Usage: node scripts/smoke.mjs   (run "node scripts/build" / "pnpm build" first)
import { spawn } from "node:child_process";
import path from "node:path";
import process from "node:process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const electronPath = require("electron");
const root = process.cwd();

const env = { ...process.env };
delete env.ELECTRON_RUN_AS_NODE;
delete env.VITE_DEV_SERVER_URL;

const child = spawn(electronPath, [path.join("scripts", "smoke-main.cjs")], {
  cwd: root,
  stdio: "inherit",
  env,
});

child.on("exit", (code) => process.exit(code ?? 1));
