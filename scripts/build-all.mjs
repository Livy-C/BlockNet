// One command to build everything a tester needs:
//   icons -> renderer -> Windows installer -> Android APK -> release/MANIFEST.txt
//
// Usage:
//   node scripts/build-all.mjs               # both platforms
//   node scripts/build-all.mjs --win-only    # installer only (skips Gradle)
//   node scripts/build-all.mjs --apk-only    # APK only
//   node scripts/build-all.mjs --skip-icons  # keep the committed build/ icons
//   node scripts/build-all.mjs --skip-typecheck
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";

const root = process.cwd();
const isWindows = process.platform === "win32";
const args = new Set(process.argv.slice(2));
const winOnly = args.has("--win-only");
const apkOnly = args.has("--apk-only");
const skipIcons = args.has("--skip-icons");
const skipTypecheck = args.has("--skip-typecheck");
const nodeBin = (name) => path.join(root, "node_modules", ".bin", isWindows ? name + ".cmd" : name);
const pkg = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));

function run(command, commandArgs, label, options = {}) {
  console.log("\n[all] == " + label);
  const result = spawnSync(command, commandArgs, {
    cwd: root,
    stdio: "inherit",
    shell: isWindows && !options.noShell,
    env: options.env || process.env,
  });
  if (result.error) {
    console.error("[all] " + label + " failed: " + result.error.message);
    process.exit(1);
  }
  if (result.status !== 0) {
    console.error("[all] " + label + " exited with code " + result.status);
    process.exit(result.status ?? 1);
  }
}

function childEnv() {
  const env = { ...process.env };
  // A globally exported ELECTRON_RUN_AS_NODE makes electron.exe behave like
  // plain node; every Electron-based step (smoke, shots, builder icon probe)
  // breaks with confusing errors, so strip it for children.
  delete env.ELECTRON_RUN_AS_NODE;
  if (!env.JAVA_HOME && existsSync("D:\\jdks\\17")) env.JAVA_HOME = "D:\\jdks\\17";
  // The local Gradle cache is preloaded and lives off the small system drive.
  if (!env.GRADLE_USER_HOME && existsSync("G:\\gradle-blocknet")) env.GRADLE_USER_HOME = "G:\\gradle-blocknet";
  return env;
}

function findPython() {
  const candidates = [
    process.env.PYTHON,
    "python",
    "python3",
    "C:\\Users\\Qiu\\.dsh\\dsh-runtimes\\dsh-primary-runtime\\dependencies\\python\\python.exe",
  ].filter(Boolean);
  for (const candidate of candidates) {
    // A path needs to be spawned directly: shell:true makes cmd.exe mangle the
    // quoted executable and the probe fails even though the interpreter works.
    const looksLikePath = candidate.includes("/") || candidate.includes("\\");
    const probe = spawnSync(candidate, ["-c", "import PIL; print(PIL.__version__)"], {
      cwd: root,
      encoding: "utf8",
      shell: isWindows && !looksLikePath,
    });
    if (probe.status === 0) return candidate;
  }
  return null;
}

function stepIcons() {
  if (skipIcons) {
    console.log("[all] icons skipped (--skip-icons)");
    return;
  }
  const python = findPython();
  if (!python) {
    console.warn("[all] ! Pillow/Python not found - reusing the icons already in build/");
    return;
  }
  run(python, ["scripts/make-icons.py"], "icons from assets/app-icon.png", { env: childEnv() });
}

function stepWin() {
  if (apkOnly) return;
  run(process.execPath, [path.join(root, "scripts", "pack-win.mjs"), ...(skipTypecheck ? ["--skip-typecheck"] : [])], "Windows installer (electron-builder)", { env: childEnv() });
}

function stepApk() {
  if (winOnly) return;
  run(process.execPath, [path.join(root, "scripts", "build-apk.mjs")], "Android APK (Gradle)", { env: childEnv() });
}

function sha256(file) {
  return createHash("sha256").update(readFileSync(file)).digest("hex");
}

function humanSize(bytes) {
  if (bytes > 1024 * 1024) return (bytes / 1024 / 1024).toFixed(1) + " MB";
  return (bytes / 1024).toFixed(0) + " KB";
}

function stepManifest() {
  const releaseDir = path.join(root, "release");
  if (!existsSync(releaseDir)) return;
  const artifacts = readdirSync(releaseDir)
    .filter((name) => /^BlockNet-.*\.(exe|apk)$/i.test(name))
    .map((name) => {
      const file = path.join(releaseDir, name);
      const stat = statSync(file);
      return { name, bytes: stat.size, hash: sha256(file), mtime: stat.mtime };
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  const git = spawnSync("git", ["rev-parse", "--short", "HEAD"], { cwd: root, encoding: "utf8" });
  const commit = git.status === 0 ? git.stdout.trim() : "unknown";
  const lines = [
    "BlockNet 构建清单",
    "版本: " + pkg.version,
    "构建时间: " + new Date().toLocaleString("zh-CN", { timeZone: "Asia/Shanghai" }),
    "提交: " + commit,
    "",
    "产物:",
  ];
  for (const item of artifacts) {
    lines.push("  " + item.name + "  " + humanSize(item.bytes) + "  sha256:" + item.hash);
  }
  lines.push(
    "",
    "安装说明:",
    "  Windows: 双击 BlockNet-" + pkg.version + "-setup.exe。未做代码签名，SmartScreen 可能提示",
    "            “Windows 已保护你的电脑”，点“更多信息”->“仍要运行”。安装程序可自选目录，",
    "            会创建桌面与开始菜单快捷方式，并注册 blr:// / blockrooms:// 协议。",
    "  Android: 安装 BlockNet-debug.apk（需允许安装未知来源应用）。minSdk 29 (Android 10+)。",
    "           这是 debug 签名，仅用于测试分发；正式发布请按 docs/RELEASE.md 配置签名。",
    "",
    "校验: certutil -hashfile <文件> SHA256   或   sha256sum <文件>",
  );
  const target = path.join(releaseDir, "MANIFEST.txt");
  writeFileSync(target, lines.join("\n") + "\n", "utf8");
  console.log("\n[all] manifest -> " + target);
  for (const item of artifacts) console.log("[all]   " + item.name + "  " + humanSize(item.bytes));
}

console.log("[all] BlockNet " + pkg.version + " - " + (apkOnly ? "APK" : winOnly ? "Windows" : "Windows + Android"));
stepIcons();
stepWin();
stepApk();
stepManifest();
console.log("\n[all] done. Artifacts are in release/");