// Build the Windows installer: typecheck, bundle the renderer, then package with electron-builder.
import { spawnSync } from "node:child_process";
import path from "node:path";
import process from "node:process";

const root = process.cwd();
const isWindows = process.platform === "win32";
const bin = (name) => path.join(root, "node_modules", ".bin", isWindows ? name + ".cmd" : name);
const passthrough = process.argv.slice(2);
const unpackedOnly = passthrough.includes("--dir");
const skipTypecheck = passthrough.includes("--skip-typecheck");

// Electron binaries misbehave when the host exports ELECTRON_RUN_AS_NODE=1.
const env = { ...process.env };
delete env.ELECTRON_RUN_AS_NODE;

// electron-builder downloads the Electron zip and its NSIS/winCodeSign helpers on
// first packaging. GitHub Releases is the default source and times out on many
// networks, so fall back to npmmirror mirrors unless the caller chose otherwise.
if (!env.ELECTRON_MIRROR) env.ELECTRON_MIRROR = "https://npmmirror.com/mirrors/electron/";
if (!env.ELECTRON_BUILDER_BINARIES_MIRROR) {
  env.ELECTRON_BUILDER_BINARIES_MIRROR = "https://npmmirror.com/mirrors/electron-builder-binaries/";
}

function run(command, args, label) {
  console.log("[pack] " + label);
  const result = spawnSync(command, args, { cwd: root, stdio: "inherit", shell: isWindows, env });
  if (result.error) {
    console.error("[pack] " + label + " failed: " + result.error.message);
    process.exit(1);
  }
  if (result.status !== 0) {
    console.error("[pack] " + label + " exited with code " + result.status);
    process.exit(result.status ?? 1);
  }
}

if (!skipTypecheck) run(bin("tsc"), ["--noEmit"], "typecheck");
run(bin("vite"), ["build"], "renderer build");
run(process.execPath, [path.join(root, "scripts", "make-license.mjs")], "license page");

const builderArgs = ["--win", "nsis", "--x64"];
if (unpackedOnly) {
  builderArgs.splice(0, builderArgs.length, "--win", "--dir", "--x64");
}
// CI=true makes electron-builder v26 attempt an implicit GitHub release publish.
// These builds are distributed as Actions artifacts, so never publish.
builderArgs.push("--publish", "never");
run(bin("electron-builder"), builderArgs, "electron-builder");

console.log("[pack] done -> release/");
