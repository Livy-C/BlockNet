// Dev runner: start Vite, wait for it, then launch Electron against it.
import { spawn } from "node:child_process";
import path from "node:path";
import process from "node:process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const electronPath = require("electron");
const root = process.cwd();
const port = Number(process.env.PORT || 5173);
const url = "http://127.0.0.1:" + port;
const probeUrls = [url, "http://localhost:" + port, "http://[::1]:" + port];
const extraArgs = process.argv.slice(2);

const viteBin = path.join(root, "node_modules", "vite", "bin", "vite.js");
const vite = spawn(process.execPath, [viteBin, "--port", String(port), "--strictPort"], {
  cwd: root,
  stdio: ["ignore", "pipe", "pipe"],
  env: process.env,
});

vite.stdout.on("data", (chunk) => process.stdout.write(chunk));
vite.stderr.on("data", (chunk) => process.stderr.write(chunk));
vite.on("exit", (code) => {
  if (code && code !== 0) {
    console.error("[dev] vite exited with code " + code);
    process.exit(code);
  }
});

async function waitForServer(timeoutMs) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    for (const probe of probeUrls) {
      try {
        const res = await fetch(probe);
        if (res.ok) return true;
      } catch {
        // not listening yet on this spelling
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  return false;
}

const ready = await waitForServer(30000);
if (!ready) {
  console.error("[dev] vite did not start in time");
  vite.kill();
  process.exit(1);
}

console.log("[dev] launching electron at " + url);
// Some toolchains export ELECTRON_RUN_AS_NODE=1 globally; that turns the binary
// into plain Node and the main process never gets the electron module.
const electronEnv = { ...process.env, VITE_DEV_SERVER_URL: url };
delete electronEnv.ELECTRON_RUN_AS_NODE;
const electron = spawn(electronPath, [".", ...extraArgs], {
  cwd: root,
  stdio: "inherit",
  env: electronEnv,
});

electron.on("exit", (code) => {
  vite.kill();
  process.exit(code ?? 0);
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    electron.kill();
    vite.kill();
    process.exit(0);
  });
}
