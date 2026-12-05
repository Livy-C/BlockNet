/**
 * BlockHub（blr://blockrooms.hub）的站内数据。
 *
 * 世界观定位：数据库是官方档案，论坛是幸存者的讨论区，BlockHub 则是夹在
 * 两者之间的社区门户——搬运整合包、镜像资源、维护更新日志。语气比数据库
 * 松散，比论坛整齐，偶尔漏出一点不该出现的东西。
 */

export type HubProject = {
  id: string;
  name: string;
  tagline: string;
  kind: "mod" | "mirror" | "pack" | "guide" | "tool";
  kindLabel: string;
  version: string;
  downloads: string;
  author: string;
  updated: string;
  /** 站内可跳转的目标；空字符串表示"此项目已下架" */
  href: string;
  status: "active" | "frozen" | "missing";
  statusLabel: string;
};

export const HUB_PROJECTS: HubProject[] = [
  {
    id: "blr-mod",
    name: "The Blockrooms Mod",
    tagline: "把你的世界变成块室。层与层之间没有电梯，只有落点。",
    kind: "mod",
    kindLabel: "模组",
    version: "0.1.10",
    downloads: "4,102",
    author: "YaoshiZ_ / HYP / Ghtr123",
    updated: "2026-10-25",
    href: "",
    status: "active",
    statusLabel: "在维护",
  },
  {
    id: "database-mirror",
    name: "块室数据库镜像",
    tagline: "数据库的社区只读副本。主站同步中断时，先看这里。",
    kind: "mirror",
    kindLabel: "镜像",
    version: "镜像 2026-11-30",
    downloads: "11,208",
    author: "BlockHub 运维组",
    updated: "2026-11-30",
    href: "blr://blockrooms.database",
    status: "active",
    statusLabel: "同步中",
  },
  {
    id: "forum-portal",
    name: "块室论坛入口",
    tagline: "讨论区直连。发帖前请确认你的 IP 栏没有显示一个层编号。",
    kind: "tool",
    kindLabel: "门户",
    version: "直连",
    downloads: "—",
    author: "BlockHub 运维组",
    updated: "2026-09-12",
    href: "blr://blockrooms.forum",
    status: "active",
    statusLabel: "在线",
  },
  {
    id: "vanilla-plus",
    name: "BlockRooms Vanilla+",
    tagline: "资源包。只改观感，不改规则——我们不敢保证你看到的方块还在原位。",
    kind: "pack",
    kindLabel: "资源包",
    version: "v1.4",
    downloads: "7,751",
    author: "ORZowo",
    updated: "2026-08-02",
    href: "",
    status: "frozen",
    statusLabel: "暂停更新",
  },
  {
    id: "survival-guide",
    name: "新人生存手册（第 12 版）",
    tagline: "先读 Level 0，再读别的。顺序反了的案例我们见得够多了。",
    kind: "guide",
    kindLabel: "文档",
    version: "r12",
    downloads: "23,460",
    author: "B.M.E.G. 公共关系组",
    updated: "2026-07-19",
    href: "blr://blockrooms.database?record=level-0",
    status: "active",
    statusLabel: "现行版",
  },
  {
    id: "noclip-tracer",
    name: "Noclip Tracer",
    tagline: "落点预测工具， experimental。3 号用户报告它开始预测落点之后的事。",
    kind: "tool",
    kindLabel: "工具",
    version: "0.3.1",
    downloads: "958",
    author: "匿名",
    updated: "2026-10-08",
    href: "",
    status: "missing",
    statusLabel: "已下架",
  },
];

export type HubChangelogEntry = {
  version: string;
  date: string;
  tag: "release" | "hotfix" | "incident";
  tagLabel: string;
  items: string[];
};

export const HUB_CHANGELOG: HubChangelogEntry[] = [
  {
    version: "hub 2.6",
    date: "2026-11-30",
    tag: "hotfix",
    tagLabel: "修复",
    items: [
      "镜像同步延迟告警阈值从 30 分钟调整为 5 分钟。",
      "修复下载按钮在夜间模式下不可见的问题。",
    ],
  },
  {
    version: "hub 2.5",
    date: "2026-11-02",
    tag: "release",
    tagLabel: "版本",
    items: [
      "项目页支持按类型筛选。",
      "新增版本号一致性校验：如果你看到的块室版本号是 1.ψ.5*，那是正常现象，请勿报告。",
    ],
  },
  {
    version: "hub 2.4",
    date: "2026-10-08",
    tag: "incident",
    tagLabel: "事件",
    items: [
      "Noclip Tracer 0.3.1 下架。原因见论坛帖 #2231。",
      "受影响的 958 次下载无法撤回。如果你是其中之一，并且工具开始给出你没有输入过的坐标——不要前往。",
    ],
  },
  {
    version: "hub 2.3",
    date: "2026-09-12",
    tag: "release",
    tagLabel: "版本",
    items: [
      "论坛直连入口上线。",
      "站点整体迁移至 blr:// 协议。旧的 http 地址会解析到别的地方，这不是我们的问题。",
    ],
  },
];

export type HubNotice = {
  id: string;
  date: string;
  title: string;
  body: string;
  pinned?: boolean;
};

export const HUB_NOTICES: HubNotice[] = [
  {
    id: "n-sync",
    date: "2026-11-30",
    title: "数据库镜像同步延迟",
    body: "主站到镜像的同步管道出现延迟，最长 4 小时。镜像内容以主站为准；若两者不一致，以你亲眼所见为准。",
    pinned: true,
  },
  {
    id: "n-tracer",
    date: "2026-10-08",
    title: "关于 Noclip Tracer 下架的说明",
    body: "该工具的落点预测准确率在 0.3.1 版本达到 100%，这在统计上是不可能的。我们宁可下架它。",
    pinned: true,
  },
  {
    id: "n-count",
    date: "2026-09-27",
    title: "在线人数统计口径变更",
    body: "自本日起，在线人数只统计有交互会话。此前数字中包含的\"无输入来源会话\"已全部剔除，今后若再次出现，也不再计入。",
  },
  {
    id: "n-welcome",
    date: "2026-01-01",
    title: "欢迎来到 BlockHub",
    body: "这里是社区门户，不生产档案，只搬运和整理。发帖去论坛，查档案去数据库，下载东西来这边。祝你能用得上。",
    pinned: false,
  },
];

export const HUB_PAGES = ["home", "projects", "changelog", "notices"] as const;
export type HubPage = (typeof HUB_PAGES)[number];

export const HUB_PAGE_LABEL: Record<HubPage, string> = {
  home: "首页",
  projects: "项目",
  changelog: "更新日志",
  notices: "公告",
};

export function isHubPage(value: string): value is HubPage {
  return (HUB_PAGES as readonly string[]).includes(value);
}

export function hubProjectOf(id: string): HubProject | undefined {
  return HUB_PROJECTS.find((project) => project.id === id);
}
