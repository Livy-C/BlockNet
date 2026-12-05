// Build the Android APK with the system WebView shell.
import { spawnSync } from "node:child_process";
import { existsSync, copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";

const root = process.cwd();
const isWindows = process.platform === "win32";
const bin = (name) => path.join(root, "node_modules", ".bin", isWindows ? name + ".cmd" : name);
const androidDir = path.join(root, "android");
const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT || "C:\\Users\\Qiu\\AppData\\Local\\Android\\Sdk";
const javaHome = process.env.JAVA_HOME || (existsSync("D:\\jdks\\17") ? "D:\\jdks\\17" : "");

const env = { ...process.env, ANDROID_HOME: sdk, ANDROID_SDK_ROOT: sdk };
if (javaHome) env.JAVA_HOME = javaHome;
// The local Gradle cache is preloaded and lives off the small system drive.
if (!env.GRADLE_USER_HOME && existsSync("G:\\gradle-blocknet")) env.GRADLE_USER_HOME = "G:\\gradle-blocknet";

function run(command, args, label, cwd = root) {
  console.log("[apk] " + label);
  const result = spawnSync(command, args, { cwd, stdio: "inherit", env, shell: isWindows });
  if (result.error) {
    console.error("[apk] " + label + " failed: " + result.error.message);
    process.exit(1);
  }
  if (result.status !== 0) {
    console.error("[apk] " + label + " exited with code " + result.status);
    process.exit(result.status ?? 1);
  }
}

run(bin("vite"), ["build"], "renderer build");

if (!existsSync(androidDir)) {
  run(bin("cap"), ["add", "android"], "capacitor add android");
} else {
  run(bin("cap"), ["sync", "android"], "capacitor sync android");
}

// Gradle needs to know where the SDK lives; keep it out of version control.
writeFileSync(path.join(androidDir, "local.properties"), "sdk.dir=" + sdk.replace(/\\/g, "/") + "\n");

const gradlew = path.join(androidDir, isWindows ? "gradlew.bat" : "gradlew");
const release = process.argv.includes("--release");
const task = release ? "assembleRelease" : "assembleDebug";
run(gradlew, [task, "--no-daemon"], "gradle " + task, androidDir);

const apkName = release ? "app-release.apk" : "app-debug.apk";
const apkPath = path.join(androidDir, "app", "build", "outputs", "apk", release ? "release" : "debug", apkName);
if (!existsSync(apkPath)) {
  console.error("[apk] expected APK not found: " + apkPath);
  process.exit(1);
}

mkdirSync(path.join(root, "release"), { recursive: true });
const target = path.join(root, "release", release ? "BlockNet-release.apk" : "BlockNet-debug.apk");
copyFileSync(apkPath, target);
console.log("[apk] done -> " + target);
