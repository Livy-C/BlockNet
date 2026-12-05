# 图标：换成你自己的

整个应用只认一张源图：`assets/app-icon.png`。

```
assets/app-icon.png   正方形 PNG（推荐 1024 x 1024；允许透明，小图会被放大）
        │  pnpm icons
        ├─ build/icon.ico              Windows exe + 安装/卸载程序图标（16–256）
        ├─ build/icon.png              512 预览图
        ├─ build/icon-48.png           48 小预览
        ├─ build/installerHeader.bmp   150×57   安装向导右上角
        ├─ build/installerSidebar.bmp  164×314  安装向导欢迎/完成页左侧
        ├─ build/uninstallerSidebar.bmp 164×314 卸载向导左侧
        ├─ public/favicon.png          64      网页预览标签页
        └─ android/.../mipmap-*/       ic_launcher(.png/_round/_foreground)
```

## 换图标的三步

1. 准备一张正方形的 PNG（推荐 **1024×1024**，比 512 小的图会被放大、略软；透明背景可直接用）。建议四周留 8% 安全边距，圆角画在图形里而不是靠透明裁切。
2. 覆盖 `assets/app-icon.png`。
3. 重新构建：

```bash
pnpm icons      # 只重生成 build/、public/、android/ 里的图标文件
pnpm dist       # 重打包 exe + apk（图标会被嵌入产物）
```

> Windows 会缓存 exe 图标。重建后如果任务栏/资源管理器还是旧图标，卸载旧版再安装，
> 或结束 explorer.exe 后重启它（`taskkill /f /im explorer.exe && start explorer`）。

## 自动处理的细节

- **Windows .ico**：从 1024 源图逐尺寸重采样到 16/24/32/48/64/128/256，16px 也保持可读。
- **安装程序配色**：header/sidebar 位图由源图 + 固定文案生成，深色底与"受控网络"品牌一致。
- **Android 自适应图标**：`mipmap-anydpi-v26/ic_launcher.xml` 用
  `@mipmap/ic_launcher_foreground` + `@color/ic_launcher_background`。
  `ic_launcher_foreground.png` 按 108dp 画布、60% 居中绘制（72dp 安全区之内）；
  背景色自动取源图顶部中央像素，写进 `values/ic_launcher_background.xml`。
  想手动指定背景色，直接改这个 XML；但下次 `pnpm icons` 会重新采样覆盖它。
- **favicon**：给了网页预览和"分享链接"一个像样的标签页图标。

## 常见问题

| 现象 | 原因 / 处理 |
| --- | --- |
| `Pillow is required` | 系统 Python 没装 Pillow，且没找到随附运行时。`python -m pip install pillow`，或先激活 DSH 自带 Python。 |
| 生成后 APK 图标没变 | 只跑了 `pnpm icons`。图标写进了 `android/`，需要 `pnpm dist`（或 `pnpm android:apk`）重新打包。 |
| 图标被裁掉一圈 | 源图内容太靠边。自适应图标只保证中间 72/108 可见，四周请留白。 |
| 提示 non-square | 源图不是正方形，脚本会按中心裁成正方形并打印警告。请直接提供 1:1 图。 |
