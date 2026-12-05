# BlockNet

一个**虚构的浏览器**，用来拍 ARG（另类实境游戏）和伪纪录影像。

它不是真的浏览器：不加载真实网页，地址栏里的一切都由本项目自己"扮演"。唯一的例外是搜索：
它可以从 Bing 读到外部索引的标题和摘要（不是固定的"几条"，Bing 给多少就读多少），
但结果地址仍然显示为虚构域名，点开永远是 404。
它长得、动起来都像一个浏览器，而且能对特定 URL 做出特定的反应——这正是拍摄需要的。

- Windows：Electron（自带固定版本的 Chromium，除外部索引外完全离线）
- Android 10+：Capacitor + 系统 WebView（本身也是 Chromium，APK 只有几 MB）
- 之后要接真实网页时，走的是一条隔离的 `ExternalPageHost` 通道，不影响虚构站点

## 为什么不用真的浏览器

真浏览器改不动三件事：地址栏长什么样、错误页长什么样、同一个 URL 第二次打开会发生什么。
而 ARG 的恐怖感几乎全部来自这三件事。所以这里做的是"自绘外壳 + 受控的 URL 空间"：

```
地址输入 ──► 解析（宽松） ──► 路由表命中 ──► 站点组件（React）
                              ├─ 外部地址 ──► 虚构 404
                              └─ 未命中 ──► 假错误页（DNS / 连接被拒 / 非法 URL）
                                     ▲
触发引擎：URL / scheme / 访问次数 / 停留时长 / 键盘输入 ──► 跳转、故障、音频、黑屏、锁输入、埋 flag
```

## 目录

```
assets/app-icon.png  唯一图标源图（正方形 PNG，透明底可用，见「图标」）
build/               图标、安装程序位图（installerHeader/Sidebar.bmp）、NSIS 脚本 installer.nsh、
                     中文 EULA license.txt（打包时生成安装程序用的 license.nsis.txt）
docs/                ICONS.md（图标管线）、RELEASE.md（打包与分发）、screenshots/
electron/            主进程：单实例锁、自定义协议 blockrooms://、无边框窗口、窗口按钮 IPC
public/              favicon.png（由 pnpm icons 生成）
scripts/             build-all.mjs（一键打包）、pack-win.mjs、build-apk.mjs、make-icons.py、
                     make-license.mjs、smoke.mjs、shoot.mjs、dev-electron.mjs
src/
  bookmarks.css      收藏栏与 chrome://bookmarks 的样式
  history.css        浏览历史（chrome://history）的样式
  engine/            URL 解析、虚拟时钟、随机数、触发匹配、状态 store（localStorage 存档与收藏）、
                     forumTypes.ts、search.ts（读取 Bing 结果并改写成虚拟 URL）
  content/           routes.ts（URL → 站点）、triggers.ts（剧本规则）、scenes.ts（可直接跳的场次）、
                     forum.ts（论坛版块、种子帖与本地存档）
  sites/             每个虚构站点一个组件：Home / Database / Void / Error / NotFound / Local / Chrome / File / Bookmarks / History / Forum
  shell/             外壳：BrowserShell / Ie6Shell（两套并行外壳）、ShellViewport（共用页面区）、TabBar、AddressBar、
                     BookmarksBar、StatusBar、Ie6Icons.tsx、icons.tsx（内联 SVG 图标）、siteIcons.tsx（站点 favicon 的 SVG）、
                     故障层、假光标、弹层
  director/          导演面板（F2）：跳场次、手动触发、看进度、暂停时钟
  audio/             WebAudio 程序化合成的氛围音（无需音频素材）
  styles.css         全部样式（含移动端）
android/             Capacitor Android 工程（pnpm android:sync / android:apk）
release/             打包输出：安装包、APK、win-unpacked/、MANIFEST.txt
```

## 界面

默认外壳是自绘的 Chrome 风格浅色界面：窗口无边框、标签条可拖动，从上到下依次是——

- **标签条**（40px）：标签页（图标 + 标题 + 关闭按钮）与 ＋ 新标签；桌面版最右侧是最小化/最大化/关闭。
- **工具栏**（48px）：后退 / 前进 / 刷新 / 主页，中间是 omnibox——左侧按地址显示锁图标或
  (i) 图标 +"不安全"，右侧星标收藏；最右边是 + 新标签、导演面板（半圆图标）、头像 `B`、菜单（打开 `chrome://settings`）。
- **收藏栏**（34px）：工具栏下方的白条，默认隐藏，`Ctrl+Shift+B` 切换，详见下一节「收藏」。
- **页面区**：虚构站点渲染的地方（`about:blank` 是整屏黑）。
- **状态栏**：底部浮出的短提示（"已加入收藏栏"、剧情通知等）；导航时显示"正在加载 <host>…"；
  导演模式下还显示版本、暂停状态与拍点。

另有一套 IE6/XP 风格外壳，共用全部页面与存档，见下一节「IE6 布局」。

| 搜索首页 | 搜索结果 |
| --- | --- |
| ![搜索首页](docs/screenshots/01-home.png) | ![搜索结果](docs/screenshots/02-search.png) |
| **块室数据库** | **Chrome 风格错误页** |
| ![块室数据库](docs/screenshots/03-database.png) | ![错误页](docs/screenshots/05-error.png) |
| **about:blank** | **导演面板** |
| ![about:blank](docs/screenshots/06-blank.png) | ![导演面板](docs/screenshots/09-database-director.png) |
| **外部索引（Bing）** | **任何外部地址都是 404** |
| ![外部索引](docs/screenshots/13-search-bing.png) | ![404](docs/screenshots/14-notfound.png) |
| **加载中：spinner + 停止按钮** | **手机比例** |
| ![加载中](docs/screenshots/16-loading.png) | ![手机首页](docs/screenshots/11-mobile-home.png) |
| **块室论坛** | **论坛帖（Template:Forum/Post）** |
| ![块室论坛](docs/screenshots/21-forum-home.png) | ![论坛帖](docs/screenshots/22-forum-thread.png) |
| **发帖页** | **手机论坛** |
| ![发帖页](docs/screenshots/23-forum-compose.png) | ![手机论坛](docs/screenshots/25-forum-mobile.png) |

截图由 `pnpm shoot` 自动生成（`scripts/shoot.mjs` 逐个拉起 Electron 截图），
改了样式之后重跑一次即可。

## IE6 布局（并行版本）

同一套 URL 空间、同一批虚构站点，另做了一套 IE6 / Windows XP 风格的外壳，参考
"切入之地"里那台 BMOS 上的浏览器：蓝色标题栏、经典菜单、只钉着两个收藏、看起来像 2001 年的机器。
两套外壳在同一个安装包里，内容、存档、收藏、论坛和搜索数据完全共用，随时可以来回切。

- **切换方式**：`chrome://settings` 顶部的"界面布局"两张卡；导演面板（F2）控制区；
  IE6 的"查看 → 切换到 Chrome 布局"；启动参数 `?layout=ie6` 或 `--layout=ie6`。
  默认是 Chrome 布局，选择存在 localStorage 的 `blocknet.layout.v1`，下次启动沿用。
- **IE6 外壳**：蓝渐变标题栏（"标题 - Microsoft Internet Explorer" + 最小化/最大化/关闭）、
  文件/编辑/查看/收藏/工具/帮助六个菜单、经典工具栏（后退、前进、停止、刷新、主页、搜索、收藏夹、历史、邮件、打印）、
  凹陷的"地址(D)"地址栏 + 转到、链接栏（块室数据库 / 块室论坛）、底部真实状态栏
  （完成 / 正在打开 / 受控网络 / Internet）。
- **收藏是入口**：IE6 收藏菜单里只有"块室数据库"和"块室论坛"，对应 `blr://blockrooms.database` 与 `blr://blockrooms.forum`。
- **IE6 时代的搜索页**：IE6 布局下 `http://blocknet.search` 不再是 Chrome 的圆角搜索框，
  而是 2001 年的门户式检索页：宋体/Tahoma、蓝下划线链接、灰色按钮、日期与访问计数器、
  赞助商框、"Best viewed IE 6.0 / 800×600"；结果页是经典 SERP（绿色 URL、"网页快照"、
  编号页码），查询词与外部索引仍与 Chrome 布局共用，Chrome 布局的搜索页保持原样。
- **桌面快捷方式**：安装包会同时创建"BlockNet"（Chrome 布局）和"BlockNet IE6"（`--layout=ie6`）
  两个桌面/开始菜单快捷方式，不用记参数。
- **拍摄**：IE6 版更适合"受控的旧机器"这类镜头；配合全屏、假光标与导演面板，两版可以拍同一场戏的
  两个年代。页面内容不需要为布局做任何改动。

设置页顶部的"界面布局"两张卡就是最直观的切换入口：

![界面布局设置](docs/screenshots/08-settings.png)

| IE6 首页 | IE6 块室数据库 |
| --- | --- |
| ![IE6 首页](docs/screenshots/27-ie6-home.png) | ![IE6 块室数据库](docs/screenshots/28-ie6-database.png) |
| **IE6 论坛** | **IE6 手机比例** |
| ![IE6 论坛](docs/screenshots/29-ie6-forum.png) | ![IE6 手机](docs/screenshots/30-ie6-mobile.png) |

IE6 布局的搜索页与结果页：

| IE6 搜索首页 | IE6 搜索结果 |
| --- | --- |
| ![IE6 搜索首页](docs/screenshots/27-ie6-home.png) | ![IE6 搜索结果](docs/screenshots/31-ie6-search.png) |
| **IE6 页码（第 2 页底部）** | **IE6 手机搜索结果** |
| ![IE6 页码](docs/screenshots/32-ie6-pager.png) | ![IE6 手机搜索结果](docs/screenshots/33-ie6-search-mobile.png) |

## 加载（像真的浏览器那样等）

BlockNet 不瞬间换页。每次导航都分两段：地址栏立刻切到目标、旧页面继续显示，
标签页图标变成转圈，刷新按钮变成 ×（停止加载），左下角浮出"正在加载 <host>…"；
等虚构网络"应答"之后才真正提交——历史、访问计数、标题和剧情触发器都在提交时发生。

- **等待是稳定的**：时长由 URL 哈希决定，同一个地址每次重拍都一样长。虚构站点
  0.12–0.66 秒，搜索页 0.18–0.54 秒，外部边缘（任何真实域名）0.52–1.4 秒；
  同一地址刷新更短（≤0.42 秒）。
- **可停止**：点 × 或按刷新位置的按钮，停在原页面，不记这次访问、不跑目标的触发器。
- **后退/前进不等**：浏览器语义里它们是缓存，直接提交。
- **关闭/开启加载动画**：导演面板的"关闭加载动画"开关（当前是模拟真实网络时显示"关闭加载动画"，
  再点一次变成"开启加载动画"），或启动参数 `?instant=1` / `?load=instant`。
  冒烟测试也用这个开关，所以旧断言不受加载时长影响。
- 加载期间地址栏显示目标地址、安全图标也按目标地址判断，和 Chrome 一致。

## 收藏

收藏是 Chrome 语义：地址栏右侧的星标就是收藏按钮，已收藏时变成实心。

- **收藏/取消当前页**：点星标，或按 `Ctrl+D`（macOS 用 `Cmd+D`）。第一次收藏会自动把收藏栏显示出来。
- **显示/隐藏收藏栏**：`Ctrl+Shift+B`，或到 `chrome://bookmarks` 里勾选/取消"显示收藏栏"。
  收藏栏默认隐藏，开关状态会记住，下次启动沿用。
- **打开收藏夹**：`Ctrl+Shift+O`，或直接在地址栏输入 `chrome://bookmarks`。
- **管理收藏**：点击名称改名（回车确认、Esc 取消），右侧"删除"移除，"收藏当前页"等价于点星标。
- **收藏栏**：左侧是收藏项（悬停出现 × 可直接移除），右侧菜单按钮进管理页；空的时候提示
  "收藏栏是空的 · 点地址栏右侧的星标收藏当前页"；窄屏（手机）上横向滚动，不换行。

| 收藏栏 | 收藏夹管理页（`chrome://bookmarks`） |
| --- | --- |
| ![收藏栏](docs/screenshots/bm/01-bar-desktop.png) | ![收藏夹管理页](docs/screenshots/bm/03-manager.png) |

收藏存在 localStorage 的 `blocknet.bookmarks.v1`，与剧情进度（`blocknet.progress.v1`）分开：
F10 或 `?reset=1` 只重置剧情与浏览历史，收藏会保留。卸载安装包时才会问是否删除
`%APPDATA%\BlockNet`（收藏和存档都在这里）。

## 历史（`chrome://history`）

浏览历史和真的浏览器一样：每次真正提交的导航记一条，刷新不新增，后退/前进算一次。

- **打开**：`Ctrl+H`、地址栏输入 `chrome://history`，或 `chrome://settings` 的"内部页面"。
- **按天分组**：今天 / 昨天 / 更早的日期；每条显示时间、站点图标、标题和虚构 URL，点一下重新打开。
- **搜索**：按标题和 URL 过滤，右上角计数显示"1 / 6 项"。
- **删除**：每行右侧 × 删单条；"清除浏览记录"会先弹出二次确认，确认后才清空。
- **存档**：只保存在本机 localStorage 的 `blocknet.history.v1`，最多 400 条；
  F10（或 `?reset=1`）会连同剧情进度一起清空，收藏不受影响。

| 历史记录 | 历史搜索 | 手机历史 |
| --- | --- | --- |
| ![历史记录](docs/screenshots/34-history.png) | ![历史搜索](docs/screenshots/35-history-search.png) | ![手机历史](docs/screenshots/36-history-mobile.png) |

## 块室数据库（`blr://blockrooms.database`）

旧的那批 `blockrooms://level/N` 文档页已经全部下线，层级资料统一搬进受控网络里的
"块室数据库"：一个离线档案终端，地址固定是 `blr://blockrooms.database`。
它和论坛共用同一套虚构网络，Chrome 与 IE6 两套外壳都能打开。

- **档案索引**：首页列出 9 条记录（Level 0 / 1 / 2 / 3 / 5 / 11 / 13 / 92，以及一条
  "未分配编号 BL-??"）。每条有稳定 / 未校验 / 记录冲突 / 遗失四种状态、危险等级、
  存活概率、已记录房间数、首次发现时间与最后更新。
- **单条记录**：`?record=level-11` 打开"宁静小村"，`?record=level-5` 打开"斜坡"，
  `?record=unassigned` 打开那条没有名字的记录。详情页有摘要、三段正文、三条生存守则、
  相关记录和"来源"链接；来源直接跳到论坛里对应的帖子（例如 Level 11 → #3441、Level 5 → #3442）。
- **筛选**：左上搜索框按编号、名称、别名和摘要过滤；状态标签切换"全部 / 稳定 / 未校验 /
  记录冲突 / 遗失"。筛选只发生在本地，不改地址。
- **缺页**：`?record=bl-404` 不报错，显示档案终端的"没有这条档案"，并给回 LEVEL 0 的按钮。
- **剧情**：第一次进入会闪一下、提示"正在读取本地镜像…"；同一地址第 3 次到达会弹出
  "编号在变"；打开 `?record=unassigned` 会埋 `saw_unassigned` 并响起低频 drone；
  停留 30 秒触发 idle 剧本。规则在 `src/content/triggers.ts`。
- **旧地址**：`blockrooms://level/0` 等旧层级 URL 不再有页面，落进外部地址的 404；
  这是刻意的"旧档案已经撤走"的设定。

| 数据库首页 | 单条档案（记录冲突） |
| --- | --- |
| ![块室数据库](docs/screenshots/03-database.png) | ![Level 11 档案](docs/screenshots/04-database-record.png) |

## 块室论坛（`blr://blockrooms.forum`）

论坛是一个完全离线的虚构站点，沿用 `Template:Forum` 与 `Template:Forum/Post` 的版块/帖子结构，
外观换成 2000 年前后中文 BBS 的样子：1060px 固定蓝框、蓝色渐变标题条、表格式版块与主题列表、
左侧 postbit 作者栏、宋体/Tahoma 12px、1px 实线表格与像素化的按钮；帖子头仍写着
"域层讨论区 - 标题 / 论坛帖 #3441"。

- **首页**：5 个版块（域层讨论区、新域层讨论区、生存求助、据点与招募、论坛事务）排成
  "版块 / 主题 / 帖子 / 最后发表"表格，下面一条"主题 9 / 帖子 34 / 会员 137 / 今日发帖 3 / 当前在线 3"
  的统计栏；置顶公告、最新讨论、节点状态、当前身份与版规摘要都在同一屏。
- **帖子页**：`blr://blockrooms.forum/t/3441` 打开种子帖，正文与回复按楼层排；左侧 postbit 有
  64px 字母头像、用户名、权限等级（`A3`、`B1`、`C` 等）以及帖子数/注册日期/IP；标题里出现层级编号时
  会多出"打开 LEVEL 11 档案"按钮。锁定帖只读，不出现回复框。
- **发帖**：`/new` 或右上角"发新帖"，可预选版块；标题至少 4 个字、正文至少 10 个字。
  发布后生成新的帖子号并跳进自己的帖子；标题/正文里的层级编号会被识别成档案链接。
- **回复**：普通帖底部有回复框，至少 2 个字；回复立刻出现在楼层里，刷新/重开标签仍在。
- **搜索**：`/search?q=宁静小村` 搜标题、正文、作者与节点地址；只搜当前本地镜像，
  结果行带命中摘要。
- **身份**：右侧身份卡可改昵称、权限等级与节点地址，发帖/回复会用它署名并公开节点地址；
  身份和所有帖子都存进 localStorage 的 `blocknet.forum.v1`。
- **版规与彩蛋**：`/rules` 是六条版规；`/t/0000` 落到"这条帖子不存在。"的空白页；
  不存在的版块显示"这个页面不在了"。

| 论坛首页 | 帖子页 |
| --- | --- |
| ![论坛首页](docs/screenshots/21-forum-home.png) | ![帖子页](docs/screenshots/22-forum-thread.png) |

| 发帖页 | 论坛内搜索 |
| --- | --- |
| ![发帖页](docs/screenshots/23-forum-compose.png) | ![论坛内搜索](docs/screenshots/24-forum-search.png) |

## 搜索与外部索引（Bing）

BlockNet 的搜索结果不是两块拼起来的：真实 Bing 的标题/摘要和 BlockNet 自己的虚构词条
按位置交错（**本地词条永远不会排在第一**）。外部索引不设条数上限，本地 3 条，全部结果按**每页 10 条**
分页；结果页头照 Bing 的样子做：左边一个小小的 BlockNet 字标，右边是搜索框，下面是
"约 N 条结果 / 索引拆分 / 第 X / Y 页 / BING 徽标"。

- **查询原样发出，不做归一化**：地址栏里是什么就查什么，汉字按 URL 编码后拼进
  `https://cn.bing.com/search?q=<query>&count=50`，不改写提问、不剥"是什么"。
- **一条查询不够，就用相关查询补**：Bing 匿名会话每个查询只给约 10 条 organic 结果，
  `count`、`first` 翻页都无效。应用先用 Bing 自动补全取回全部相关查询建议（不再固定取 3 个），
  按 4 个一批依次抓取，再按虚拟地址去重合并；**原始查询的那一页永远排在最前**，
  页头元信息会多一句"含相关搜索"说明来源。
- **分页在本地做**：所有合并后的结果按每页 10 条切分，地址形如
  `http://blocknet.search/find?q=后室&page=2`，翻页不会重新请求 Bing（同一查询 5 分钟缓存）。
  页脚有"上一页 / 页码 / 下一页"，页码最多显示 7 个槽位，首尾页始终可见。
- **地址仍是虚构的**：真实结果链接会被改写成 `http://<真实域名>.blocknet/<路径>`，
  地址栏、状态栏、链路上看到的都是这个虚构域名，不会是 `www.bing.com` 或真实网站。
- **一条也点不开**：点任何外部结果、或在地址栏输入任何真实网址，都会落到 Chrome 风格的虚构 404 页
  （Chrome 风格错误页：标题"无法访问此网站"、说明"此页面不存在。"、提示 HTTP ERROR 404、代码 BLOCKNET_EDGE_404）。
- **只读、不登录、不存 Cookie**：桌面端由一个独立的内存 session 取 Bing 的搜索页 HTML，
  只抓标题/摘要，2.5MB 上限、15 秒超时、5 分钟缓存；Android 端走原生 HTTP。
- **断网也能拍**：外部索引加载失败时页面只在元信息里写"外部索引不可用"，本地索引与所有虚构站点照常。
- **隐私**：搜索词会作为查询参数发给 Bing（这是唯一一次对外网络请求），除此之外没有任何数据外发；
  项目不上传存档、收藏或使用统计。

| 合并后的搜索结果（桌面，第 1 页） | 第 2 页 |
| --- | --- |
| ![搜索结果](docs/screenshots/17-search-many.png) | ![第 2 页](docs/screenshots/18-search-page2.png) |

| 分页栏（第 2 页底部） | 手机比例（第 1 页） |
| --- | --- |
| ![分页栏](docs/screenshots/19-search-pager.png) | ![手机搜索结果](docs/screenshots/15-search-bing-mobile.png) |

## 字体（GNU Unifont）

整个界面和所有虚构站点都使用 **GNU Unifont 18.0.02**（`src/assets/unifont.otf`，约 5.1MB），
包括地址栏、标签页、错误页、导演面板和块室数据库；浏览器壳不再回退到系统字体。
Unifont 是位图风格的 Unicode 全覆盖字体，中文、拉丁字母、符号和方框字形都来自同一套设计，
这正好符合 BlockNet "旧终端 / 受控网络"的质感。

字体按 **SIL Open Font License 1.1** 随应用分发（上游同时提供 GPLv2+ 字体嵌入例外，本项目选择 OFL）。
许可证全文见 `THIRD_PARTY_NOTICES.txt`，也会随 Windows 安装包和 Web 产物一起分发；
"关于 BlockNet"页标注了字体与授权。

## 开发

```bash
pnpm install
pnpm dev            # 浏览器里开发（http://127.0.0.1:5173）
pnpm dev:app        # 桌面外壳里开发（Electron 直接连 Vite）
pnpm typecheck      # tsc --noEmit
pnpm build          # 类型检查 + 产物到 dist/
pnpm smoke          # 端到端冒烟测试（17 组场景、184 项断言，需要先 pnpm build）
pnpm shoot          # 批量截图到 docs/screenshots/（需要先 pnpm build）
```

Windows 需要先让 `node` / `pnpm` 进入 PATH（本机在
`C:\Users\Qiu\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin`）。

## 测试与验收

`pnpm smoke` 会拉起真正的 Electron，加载 `dist/` 里的生产 bundle，通过 `window.__blocknet`
驱动真实 store 跑 17 组场景、184 项断言。它使用临时 userData 目录，不会碰你本机的存档与收藏。
覆盖的都是"拍起来会翻车"的地方：

| 场景 | 断言 |
| --- | --- |
| 首页 3 次到达 | `home-third` 触发；`/`、`/about`、`/find?q=` 共用同一个计数键；地址被改写成 `███` |
| 块室数据库 | 9 条档案；`?record=level-11` 是"宁静小村 / 记录冲突"，3 条守则、1 条来源、交叉引用齐全；筛选"滚木"只剩"斜坡"；状态"遗失"只剩 2 条；未知编号显示档案缺页；点列表项换 `?record=`；旧 `blockrooms://database` 别名仍进入数据库；未知 `blr://` 主机的错误页带 scheme/host 诊断 |
| 数据库访问计数 | 同 URL 点击不涨计数、后退算一次、第 3 次触发 `database-third` 并埋 `database_shift` |
| `localhost:3000` | 补成 `http://` 并落到本地站点（不是 ERR_UNKNOWN_URL_SCHEME） |
| 地址栏输入 `level 0` | 变成搜索 `/find?q=level%200`（不是"网址无效"） |
| typed-leave 效果 | 地址被遮蔽期间按回车不去 `about:blank`，之后地址自愈回真实 URL |
| 关标签 | 关掉当前标签后地址栏交还剩余标签，不残留旧 URL |
| 刷新 | 计数不涨、`navNonce` +1（页面真正重挂载） |
| 导演面板跳拍 | `setBeat(3)` 不经过导航也能触发 `beat3` |
| `blr://blockrooms.database?record=%E5%` | 非法百分号编码不白屏，外壳仍然存活 |
| 时钟暂停 | 地址栏锁仍按墙钟过期，不会永久锁死 |
| 收藏栏 | 首次收藏自动显示；改名/删除落盘；F10 只清进度不清收藏；`Ctrl+D` / `Ctrl+Shift+B` / `Ctrl+Shift+O` 生效 |
| 加载与停止 | 目标地址先进地址栏、旧页面保留、标签转圈、按钮变 ×、状态栏报 host；虚拟时钟到点才提交并计一次访问；停止不计数；刷新也有加载但不涨计数 |
| 搜索结果合并与分页 | 用固定的假 Bing 页面断言：两个相关查询页的 34 条外部结果全部保留、加本地 3 条共 37 条；首页 10 条、本地词条不排第一且落在第 9 位；原始提问词 "后室 是什么" 原样传给桥接层且不再显示"已按关键词"提示；外部地址全部改写成 `.blocknet`、元信息含"外部索引 34 条 / 含相关搜索"；页码 1–4 与"第 X / Y 页"、上一页/下一页禁用状态、第 2 页与第 4 页的行数和本地词条位置 |
| 外部索引与 404 | `http://example.com/some/page` 落到 Chrome 风格 404（标题为域名、HTTP ERROR 404）且地址保留；搜索页离线时只显示本地索引并标注"外部索引不可用"；`*.invalid` 仍是 DNS 错误页 |
| 浏览历史 | 首次启动 1 条；刷新不新增；`Ctrl+H` 打开历史页；导航后 6 条并按日分组；localStorage 落盘；搜索"论坛"过滤到 1 条；删除单条；清空要二次确认；清空后是空态 |
| 块室论坛 | 首页 9 帖、5 版块的表格与统计栏；帖子页 postbit 头像/用户名/权限等级；打开 #3441、回复/刷新后保留；发帖预选版块并跳到新帖；搜索命中"宁静小村"且地址栏保留中文；锁定帖无回复框；`/t/0000` 空白页；未知版块 404；身份改名落盘 |
| IE6 外壳 | `?layout=ie6` 启动 IE6 外壳；标题栏含 Microsoft Internet Explorer；六个经典菜单、工具栏命令、"地址(D)"、两站点链接栏与状态栏；不渲染 Chrome 标签条；首页与结果页换成 2001 年门户式搜索页（含 0001337 计数器与编号页码），不渲染 Chrome 搜索页；收藏菜单只有块室数据库/块室论坛并能打开论坛；导航后仍是 IE6；查看菜单切回 Chrome 后标签条恢复 |

`pnpm shoot` 则是 36 张截图做视觉核对（Chrome 与 IE6 两套外壳、两套搜索页、数据库与论坛都覆盖）；两者都不需要模拟器或真机。

## 打包

一条命令出全部产物：

```bash
pnpm dist                    # 图标 → 类型检查 → 前端 → Windows 安装程序 → Android APK → MANIFEST.txt
pnpm dist:win                # 只出 Windows 安装程序（不跑 Gradle，最快）
pnpm dist:apk                # 只出 APK
pnpm dist -- --skip-icons    # 用 build/ 里已有的图标
pnpm dist -- --skip-typecheck  # 跳过 tsc（不推荐）
```

`pnpm dist` 的链路：`assets/app-icon.png` → 图标 → `tsc --noEmit` + `vite build` →
electron-builder（NSIS）→ Capacitor + Gradle（APK）→ 写 `release/MANIFEST.txt`
（构建时间、提交号、每个产物的 SHA-256）。找不到 Python/Pillow 时会复用 `build/` 里已有的图标继续。

也可以分步跑：

```bash
pnpm icons                        # 只重新生成图标（需要 Python + Pillow）
pnpm dist:win                     # 只打包 Windows（= tsc + vite + electron-builder）
pnpm dist:apk                     # 只打包 Android（= vite + cap sync + gradle assembleDebug）
pnpm pack:win -- --dir            # 只出免安装目录 release/win-unpacked/，调试打包问题时用
pnpm android:sync                 # 只把 dist/ 同步进 android/ 工程
pnpm android:apk -- --release     # 打 release 签名的 APK（需要先配置签名）
```

环境：Android SDK 需要 platforms/android-33、build-tools/33.0.0、platform-tools；
JDK 17（AGP 8 不认 JDK 25）。脚本默认取
`C:\Users\Qiu\AppData\Local\Android\Sdk` 与 `D:\jdks\17`，可用
`ANDROID_HOME` / `JAVA_HOME` 覆盖。

## 产物

| 文件 | 用途 | 大小（约） |
| --- | --- | --- |
| `release/BlockNet-0.1.1-setup.exe` | Windows 10+ 安装包（NSIS，当前用户安装，无需管理员） | 117.8 MB |
| `release/win-unpacked/BlockNet.exe` | 免安装版，直接双击 | 250 MB 目录 |
| `release/BlockNet-debug.apk` | Android 10+ 调试签名包（versionName 1.0.1 / versionCode 2），可直接安装体验 | 9.6 MB |
| `release/MANIFEST.txt` | 本次构建的时间、提交号与每个产物的 SHA-256 | 1 KB |

Windows 与 Android 都内置同一份 `dist/` 前端，Chromium 内核分别来自 Electron 与系统 WebView，
所以两端的"浏览器行为"（地址栏、错误页、触发引擎）是同一套代码。

**Android 签名**：`pnpm android:apk` 出的是 debug 包，适合发给少数人试玩。要上架或正式分发时：

```bash
# 1) 生成自己的密钥库（一次性，妥善保管 release.keystore 和密码）
keytool -genkeypair -v -keystore release.keystore -alias blocknet \
  -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=BlockNet, O=BlockNet"

# 2) 在 android/ 下建 keystore.properties（已在 .gitignore 里）
#    storeFile=/绝对路径/release.keystore
#    storePassword=...
#    keyAlias=blocknet
#    keyPassword=...

# 3) 在 android/app/build.gradle 的 signingConfigs 里读该文件，assembleRelease 指向它
pnpm android:apk -- --release   # 产出 release/BlockNet-release.apk
```

Android 侧还有两点：`minSdk 29`（Android 10）是项目刻意抬高的下限，低于它的设备不参与；
包名 `app.blocknet.browser`、应用名 `BlockNet`，刻意不使用 Chrome / Chromium 商标。

Windows 安装包的 SmartScreen 提示与代码签名见下一节和 `docs/RELEASE.md`。

## 安装程序（Windows）

![BlockNet 安装程序：带品牌 header 的中文许可协议页](docs/screenshots/installer-license.png)

双击 `release/BlockNet-0.1.1-setup.exe`，向导依次是：

1. **许可协议**：中文 EULA（`build/license.txt`），点"我接受"才能继续。
2. **选择安装目录**：默认 `%LOCALAPPDATA%\Programs\BlockNet`，可以改；按用户安装，不需要管理员权限。
3. **安装**：创建桌面与开始菜单快捷方式（"BlockNet" 为 Chrome 布局，"BlockNet IE6" 带 `--layout=ie6`），完成后可勾选立即运行 BlockNet。
4. 安装时注册 `blr://` 与 `blockrooms://` 两个协议，并把安装位置写进 `HKCU\Software\BlockNet`。

**协议唤起**：安装后，聊天窗、记事本或快捷方式里的 `blr://blockrooms.database?record=level-11`
会交给 BlockNet 打开；已经开着窗口时不会启动第二个实例，而是把链接送进现有窗口。
旧的 `blockrooms://` 仍能唤起应用，`blockrooms://database` / `blockrooms://forum` 别名也仍然有效；旧的层级地址已经 404，只作为年代彩蛋保留。

![安装后通过 blr://blockrooms.database 唤起](docs/screenshots/installed-deeplink.png)

**卸载**：在"设置 → 应用 → 已安装的应用"（或旧版"控制面板 → 程序和功能"）里卸载。卸载会清掉安装目录、
桌面/开始菜单快捷方式、`HKCU\Software\BlockNet` 和 `blr://` / `blockrooms://` 协议注册；非静默卸载还会问一次
是否同时删除收藏与游戏存档（`%APPDATA%\BlockNet`）：选"是"清空，选"否"保留，重装后可以接着玩。

**静默安装**（批量装机或录播环境）：

```bat
BlockNet-0.1.1-setup.exe /S
BlockNet-0.1.1-setup.exe /S /D=C:\Apps\BlockNet
```

`/S` 不要加引号；`/D=` 必须是最后一个参数，路径也不要加引号。静默卸载（`uninstall.exe /S`）
不弹问询，默认保留存档。

**未签名**：安装包没有代码签名，双击安装包时可能出现"Windows 已保护你的电脑"或"未知发布者"，
点"更多信息 → 仍要运行"即可。正式对外分发建议签名，步骤见 `docs/RELEASE.md`。

## 图标

整个项目只认一张源图：`assets/app-icon.png`（当前这张是透明底的等距草方块，脚本会缩放到 1024 再派生所有尺寸；
不是正方形会被中心裁切并打印警告）。

```bash
pnpm icons     # 从源图重新生成所有尺寸
pnpm dist      # 打包时会自动跑到 pnpm icons
```

`pnpm icons` 生成：

- `build/icon.ico`（16–256，exe 与安装/卸载程序图标）、`build/icon.png`、`build/icon-48.png`
- 安装向导位图：`build/installerHeader.bmp`（150×57）、`build/installerSidebar.bmp`、
  `build/uninstallerSidebar.bmp`（164×314）
- `public/favicon.png`（64）
- Android 的 `mipmap-*/ic_launcher(.png/_round/_foreground)` 全套，以及自适应图标背景色
  （自动取源图顶部中央像素，写进 `values/ic_launcher_background.xml`）

换图标 = 覆盖 `assets/app-icon.png` 后重跑 `pnpm icons`（或直接 `pnpm dist`）。
细节和常见问题见 `docs/ICONS.md`。

## URL 地图（拍摄时最常用）

| URL | 会发生什么 |
| --- | --- |
| `http://blocknet.search/` | 虚构搜索首页（启动页） |
| `http://blocknet.search/find?q=level` | 搜索"level" → 本地 wiki 词条均匀插进（联网时的）Bing 外部索引，每页 10 条 |
| `http://blocknet.search/find?q=level&page=2` | 同一查询的第 2 页（翻页不重新请求 Bing） |
| `http://blocknet.search/find?q=离开` | 搜"离开"：唯一一条结果"没有找到相关结果"，点进去是 `blr://blockrooms.database?record=unassigned` |
| `blr://blockrooms.forum` | 块室论坛首页：5 版块、置顶公告与最新讨论 |
| `blr://blockrooms.forum/t/3441` | 论坛帖模板：早期 BBS 的 postbit 作者栏、楼层、权限等级与层级档案按钮 |
| `blr://blockrooms.forum/new` | 发帖页：选版块、写标题/正文，发完跳到自己的帖子 |
| `blr://blockrooms.forum/search?q=宁静小村` | 论坛内搜索：标题、正文、作者、节点地址 |
| `blr://blockrooms.forum/t/0000` | 不存在的帖子：被回收的空白页 |
| `blr://blockrooms.database` | 块室数据库首页：9 条档案、状态筛选、本地检索 |
| `blr://blockrooms.database?record=level-11` | Level 11 "宁静小村"：记录冲突、正文、守则、来源帖 #3441 |
| `blr://blockrooms.database?record=level-5` | Level 5 "斜坡"：遗失状态，来源帖 #3442 |
| `blr://blockrooms.database?record=unassigned` | 未分配编号 BL-??：没有名字的记录（触发彩蛋） |
| `blr://blockrooms.database?record=bl-404` | 档案缺页：没有这条档案，可返回 LEVEL 0 |
| `blockrooms://level/0` | 旧层级地址已停用，落到 Chrome 风格 404（旧档案撤走的设定） |
| `about:blank` | 黑屏，几秒后浮出一行字 |
| `http://127.0.0.1/` | 假 localhost：连接建立但无响应，最终 ERR_EMPTY_RESPONSE |
| `chrome://settings/` | 每点一个设置项，界面就会抖一下并提示"已被锁定" |
| `chrome://bookmarks/` | 收藏夹管理页：改名、删除、开关收藏栏、收藏当前页 |
| `chrome://history/` | 浏览历史：按天分组、搜索、删单条、二次确认清空 |
| `?layout=ie6` / `--layout=ie6` | 同一套内容换成 IE6 外壳；`chrome://settings` 里可随时切回 |
| `file:///C:/Users/Public/Documents/README.txt` | 一份 1999 年的文本文件 |
| 任意真实网址（`https://example.com/` 等） | Chrome 风格错误页（标题是域名，HTTP ERROR 404），地址栏保留这个地址，不发起页面请求 |
| 外部索引里的结果（`http://<真实域名>.blocknet/...`） | 同上，404 |
| 任意 `.invalid` 域名 | Chrome 风格错误页（ERR_NAME_NOT_RESOLVED） |

第一次访问、第三次访问、停留超过 12 秒、输入 "leave"、按 F9 到第 3 个拍点……
都会触发不同剧本，规则集中在 `src/content/triggers.ts`。

## 拍摄

- **导演模式**：地址栏的半圆按钮或 F2，也可以启动时带 `--director` / `?director=1`
- **从指定URL开机**：`BlockNet.exe --url=blr://blockrooms.database?record=level-11`（只用等号形式；只对这一个窗口生效，
  不写存档之外的任何东西；用 `--url` 启动时起始页也算一次访问，拍点节奏和"点进来"完全一致）
- **窄窗预览（手机比例）**：`BlockNet.exe --size=390x844`，可和 `--url=...` 一起用，
  例如 `BlockNet.exe --url=blr://blockrooms.database --size=390x844` 可以提前看移动端构图
- **快捷键**：F2 导演面板、F6 假光标、F8 暂停/继续虚拟时钟、F9 下一拍、F10 重置剧情进度（不动收藏）、
  Ctrl+D 收藏当前页、Ctrl+Shift+B 收藏栏、Ctrl+Shift+O 收藏夹、Ctrl+H 浏览历史
- **固定舞台**：`?stage=1920x1080`，画面按 16:9 居中缩放，录屏裁切后可直接用
- **重拍一致**：所有定时器走虚拟时钟，随机数固定种子，同一操作序列每次结果相同；
  加载时长按 URL 哈希固定，想跳过等待可打开导演面板的"瞬时加载"或加 `?instant=1`；
  唯一会随网络变化的是 Bing 外部索引，重拍时可以先断网，让搜索页只显示本地索引
- **外部索引**：搜索页会真的查一次 Bing，结果只取标题与摘要并改写成虚构域名，点开一律 404
  （详见"外部索引"一节的隐私说明）
- **跳场次**：`?scene=database` 这类书签式参数（见 `src/content/scenes.ts`）
- 音频需要一次用户手势才解锁（浏览器策略），第一次点击之后氛围音才可用

## 常见问题

- **Electron 一启动就报 `Cannot read properties of undefined (reading 'requestSingleInstanceLock')`**：
  环境里设了 `ELECTRON_RUN_AS_NODE=1`，Electron 二进制被当成普通 Node 跑，拿不到 `electron` 模块。
  `pnpm dev:app` 已自动剔除该变量；手动执行 exe 时先 `unset ELECTRON_RUN_AS_NODE`（PowerShell 用 `$env:ELECTRON_RUN_AS_NODE=''`）。
  同一个原因还会表现为 `BlockNet.exe: bad option: --url`（退出码 9）——那其实是 Node 在报错，不是应用参数有问题。
- **`pnpm smoke` 卡住或报 renderer gone**：它需要一个能显示窗口的桌面会话（Electron 要真的渲染），
  远程无头环境里请改用 `pnpm shoot` 或直接跑 `pnpm build` 做类型检查。
- **Android 构建卡在下载依赖**：`android/build.gradle` 已把阿里云镜像排在 `google()` 前面；
  `dl.google.com` 在部分网络下会挂住。镜像缺包时自动回退官方源。
- **构建时报 `build-tools;30.0.3` 未接受 licence**：AGP 8.0 的默认 build-tools 是 30.0.3，
  本项目把 `buildToolsVersion` 钉到已安装的 33.0.0（`variables.gradle` + 子工程统一覆盖），
  所以不需要 `sdkmanager --licenses`。
- **打包日志里出现 pnpm 相关 Error**：electron-builder 只是探测包管理器失败，随后回退到手动遍历
  `node_modules`，不影响产物。
- **带参数启动时窗口一闪就退出（没有任何报错）**：Electron/Chromium 会把 `--url http://…` 这种用空格
  分开的值当成额外的位置参数；位置参数里出现 URL、后面又跟着别的参数时，打包版会在脚本执行前退出。
  请统一写成等号形式：`--url=…`、`--size=…`，例如
  `BlockNet.exe --url=blr://blockrooms.database --size=390x844`。
- **安装时弹出"Windows 已保护你的电脑"**：安装包未签名，点"更多信息 → 仍要运行"。
  要正式分发请按 `docs/RELEASE.md` 配置代码签名。
- **想装到别的目录**：安装向导里有"选择安装目录"一步；静默安装用
  `BlockNet-0.1.1-setup.exe /S /D=C:\Apps\BlockNet`（`/D=` 放最后、路径不加引号）。
- **卸载时会问"是否同时删除收藏与游戏存档"**：选"是"清空 `%APPDATA%\BlockNet`，选"否"保留；
  `/S` 静默卸载不弹窗，默认保留。
- **`blr://` 或 `blockrooms://` 链接没反应**：到"设置 → 应用 → 默认应用 → 按链接类型选择默认应用"里看
  `BLR` / `BLOCKROOMS` 是否指向 BlockNet；被别的程序抢走时重新运行安装程序修复，
  或手动指回 `%LOCALAPPDATA%\Programs\BlockNet\BlockNet.exe`。
- **收藏栏不显示**：按 `Ctrl+Shift+B`，或打开 `chrome://bookmarks` 勾选"显示收藏栏"。
  第一次收藏会自动显示收藏栏，之后按上次的状态记住。
- **F10 会把收藏一起清掉吗**：不会。F10 / `?reset=1` 会清 `blocknet.progress.v1` 的剧情进度
  和 `blocknet.history.v1` 的浏览历史，收藏单独存在 `blocknet.bookmarks.v1`，不受影响。
- **搜索页没有"外部索引 BING"**：外部索引需要能访问 Bing。离线、被防火墙挡、或 Bing 返回的
  页面结构变了，都会让这一段消失（页面会标明"外部索引不可用"），本地索引和剧情不受影响。
  可以用 `https://www.bing.com/search?q=test` 在系统浏览器里确认网络是否可达。
- **为什么点一个链接要等一会儿**：那是刻意做出来的加载停顿，地址栏先变、旧页面不闪，
  时长按 URL 固定（见"加载"一节）。导演模式下可以关掉"瞬时加载"。
- **为什么外部搜索结果一条都点不开**：这是设计。BlockNet 只读取标题和摘要，把地址改写成
  `http://<真实域名>.blocknet/...` 供拍摄使用；任何外部地址都会落到 Chrome 风格的虚构 404，
  不会加载真实网页。
- **会不会把我搜的东西传出去**：只会把搜索词作为 `q=` 参数发给 Bing（唯一对外请求，5 分钟内存缓存）；
  不发送存档、收藏、设备信息，也不保存 Cookie。

## 改编

想加一个虚构站点：在 `src/sites/` 写一个组件（收到 `url` / `site`），在
`src/content/routes.ts` 里登记匹配规则。想加一条剧本：往 `src/content/triggers.ts`
里加一条 `Trigger`，`when` 写条件、`effects` 写后果。两者都是纯数据 + 纯组件，不需要改引擎。
收藏栏和管理页分别在 `src/shell/BookmarksBar.tsx` 与 `src/sites/BookmarksSite.tsx`，
样式集中在 `src/bookmarks.css`；浏览历史页在 `src/sites/HistorySite.tsx`，样式在 `src/history.css`，
读写存档的逻辑在 `src/engine/store.ts` 的 `readHistory` / `saveHistory`。

## 边界

- 不加载真实网页、不代理请求、不提供任何真实登录页的仿真——这是刻意的
- 唯一的对外网络请求是搜索时读取 Bing 结果页（只取标题与摘要，缓存 5 分钟）；搜索词之外不上传任何数据
- 除外部索引外，所有"错误"都是本地演出来的；断网时外部索引自动消失，剧情体验不变
- 剧情进度存在 localStorage（key `blocknet.progress.v1`），F10 或 `?reset=1` 清空
- 浏览历史存在 localStorage（key `blocknet.history.v1`），同样随 F10 / `?reset=1` 清空，最多 400 条
- 收藏存在 localStorage（key `blocknet.bookmarks.v1`），与剧情互不影响；卸载时一起问你要不要删
- 项目名与界面不使用 Chrome / Chromium 商标，"受控网络"是它自己的设定