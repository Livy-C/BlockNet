# 打包与分发

## 一条命令出全部产物

```bash
pnpm dist                 # Windows 安装程序 + Android APK + MANIFEST.txt
pnpm dist:win             # 只出 Windows 安装程序（不跑 Gradle，最快）
pnpm dist:apk             # 只出 APK
pnpm dist -- --skip-icons      # 用 build/ 里已有的图标
pnpm dist -- --skip-typecheck  # 跳过 tsc（调试时快一点）
```

流程：`assets/app-icon.png` → 图标 → tsc 类型检查 → vite 打包 → electron-builder(NSIS) →
Capacitor + Gradle(APK) → `release/MANIFEST.txt`（大小 + SHA-256）。

产物（版本号取自 `package.json`）：

| 文件 | 说明 |
| --- | --- |
| `release/BlockNet-<版本>-setup.exe` | Windows 安装程序（NSIS，约 120 MB） |
| `release/win-unpacked/BlockNet.exe` | 免安装目录版（调试用） |
| `release/BlockNet-debug.apk` | Android 测试包（约 9.7 MB，Android 10+） |
| `release/MANIFEST.txt` | 本次构建的时间、提交号、每个产物的 SHA-256 |

## 安装程序设计

- **按用户安装**（`perMachine: false`），默认目录 `%LOCALAPPDATA%\Programs\BlockNet`，
  不需要管理员权限；安装时仍可改目录。
- 页面顺序：许可协议 → 选择目录 → 安装进度 → 完成。
  协议正文的源文件是 `build/license.txt`（UTF-8，方便改），`pnpm pack:win` / `pnpm dist`
  会先用 `scripts/make-license.mjs` 转成 `build/license.nsis.txt`（UTF-16LE + BOM）再交给
  NSIS——NSIS 的许可页只认 ANSI 或带 BOM 的 UTF-16，直接塞 UTF-8 会乱码。
- 创建桌面快捷方式与开始菜单项，完成后可直接勾选"运行 BlockNet"。
- 右上角 header、左侧 sidebar、安装/卸载图标都来自 `assets/app-icon.png`（见 [ICONS.md](ICONS.md)）。
- 安装时注册 `blr://` 与 `blockrooms://` 协议：聊天窗、记事本里的
  `blr://blockrooms.database?record=level-11` 可以直接唤起 BlockNet；旧的
  `blockrooms://` 仍可唤起，但旧 Level 页面已经下线。
- **卸载时**会弹一次询问：是否同时删除收藏与游戏存档（`%APPDATA%\BlockNet`）。
  选"否"则保留，重装后可以接着玩；`/S` 静默卸载不会弹窗，默认保留。
- 卸载会删除安装目录、桌面/开始菜单快捷方式、`HKCU\Software\BlockNet`
  以及 `HKCU\Software\Classes\blr`、`HKCU\Software\Classes\blockrooms`（自定义协议注册）。
  后两项由 `build/installer.nsh` 的 `customUnInstall` 负责——electron-builder 自带的
  卸载脚本不会回收协议注册，会留下指向上已删除 exe 的失效链接。

### 静默安装（批量部署 / 自动化测试）

```bat
BlockNet-0.1.1-setup.exe /S
BlockNet-0.1.1-setup.exe /S /D=G:\Games\BlockNet
```

- `/S` 之后不要任何交互；退出码 0 表示成功。
- `/D=` 必须是**最后一个参数**，路径**不能加引号**（含空格也只能裸写）。
- 卸载：`"<安装目录>\Uninstall BlockNet.exe" /S`。

## 版本号

`package.json` 的 `version` 决定安装包文件名、exe 版本资源与 MANIFEST 里的版本。
发版前改它，再跑 `pnpm dist`。

## 代码签名

### Windows

未签名的 exe 会触发 SmartScreen："Windows 已保护你的电脑" → "更多信息" → "仍要运行"。
正式对外分发建议买一张 OV/EV 代码签名证书，然后：

```bash
# 方案 A：证书装进 Windows 证书库，electron-builder 自动找
# electron-builder.yml -> win.certificateSubjectName: "你的证书主题"
# 方案 B：用 pfx 文件
set CSC_LINK=path\to\cert.pfx
set CSC_KEY_PASSWORD=******
pnpm dist:win
```

### Android

当前 `release/BlockNet-debug.apk` 是 debug 签名，只能测试分发（部分手机会提示"未知来源"）。
正式发布：

```bash
keytool -genkeypair -v -keystore blocknet-release.jks -alias blocknet ^
        -keyalg RSA -keysize 2048 -validity 10000
```

1. 把 `blocknet-release.jks` 放到 `android/app/`（已在 .gitignore 里）。
2. 新建 `android/keystore.properties`：
   ```properties
   storeFile=blocknet-release.jks
   storePassword=******
   keyAlias=blocknet
   keyPassword=******
   ```
3. 在 `android/app/build.gradle` 的 `android { }` 里加 `signingConfigs.release`
   并在 `buildTypes.release` 引用它（Capacitor 模板默认没有签名配置）。
4. `node scripts/build-apk.mjs --release` → `release/BlockNet-release.apk`。

## 校验

```bash
certutil -hashfile release\BlockNet-0.1.1-setup.exe SHA256
sha256sum release/BlockNet-debug.apk
```

## 持续集成

`.github/workflows/build.yml` 在两个 job 里分别产出 Windows 安装程序与 APK，
并作为 Actions artifact 上传。图标与 smoke 测试在 CI 上是 best-effort：
失败只记 warning，不会挡住安装包。