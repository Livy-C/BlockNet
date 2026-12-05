import type { ForumAuthor } from "../engine/forumTypes";

export type ForumBoard = {
  id: string;
  name: string;
  description: string;
  code: string;
  accent: string;
};

export type ForumIdentity = {
  name: string;
  level: string;
  ip: string;
};

export type ForumPost = {
  id: string;
  author: ForumAuthor;
  postedAt: string;
  body: string;
};

export type ForumThread = {
  id: string;
  num: string;
  boardId: string;
  title: string;
  author: ForumAuthor;
  postedAt: string;
  updatedAt: string;
  views: number;
  opening: ForumPost;
  pinned?: boolean;
  locked?: boolean;
  hidden?: boolean;
  level?: string;
};

export type ForumData = {
  threads: ForumThread[];
  replies: Record<string, ForumPost[]>;
  identity: ForumIdentity;
};

export const FORUM_STORAGE_KEY = "blocknet.forum.v1";

export const DEFAULT_FORUM_IDENTITY: ForumIdentity = {
  name: "匿名",
  level: "C",
  ip: "BlockLevel 0",
};

export const FORUM_BOARDS: ForumBoard[] = [
  {
    id: "levels",
    name: "域层讨论区",
    description: "旧档案、层级勘误、入口与出口记录。发帖前先读版规。",
    code: "/levels/",
    accent: "#66ffcc",
  },
  {
    id: "new-levels",
    name: "新域层讨论区",
    description: "未编号域层、未证实传闻与草稿存档。标题请写明编号。",
    code: "/new/",
    accent: "#e8c547",
  },
  {
    id: "survival",
    name: "生存求助",
    description: "失联、物资、实体目击。回复前先确认自己还在不在原来的层级。",
    code: "/survival/",
    accent: "#ff8b7a",
  },
  {
    id: "outposts",
    name: "据点与招募",
    description: "前哨站公告、同行招募、补给交换。禁止发布未核验的坐标。",
    code: "/outposts/",
    accent: "#8ab4f8",
  },
  {
    id: "meta",
    name: "论坛事务",
    description: "版务、权限申诉、系统异常。匿名发帖会被记录节点地址。",
    code: "/meta/",
    accent: "#c792ea",
  },
];

export const FORUM_RULES = [
  "发帖即视为公开你的节点地址。论坛不会替你隐去它。",
  "不要相信帖子里的层级编号，也不要跟着陌生链接走。",
  "禁止发布前室的可识别信息；违者会被移入回收站。",
  "回复前请确认帖子时间。时间倒退的帖子不属于当前讨论。",
  "遇到「樱源效应」，保留原帖，不要修正乱码。",
  "附件按钮变成绿色时不要点击。那里没有备份。",
];

const FORUM_PERMISSIONS = ["S", "A1", "A2", "A3", "A4", "B1", "B2", "B3", "B4", "C"];

export function forumPermissions(): string[] {
  return FORUM_PERMISSIONS;
}

type SeedAuthor = [name: string, ip: string, level?: string];
type SeedReply = [name: string, ip: string, postedAt: string, body: string, level?: string];
type SeedThread = {
  id: string;
  num: string;
  boardId: string;
  title: string;
  author: SeedAuthor;
  postedAt: string;
  views?: number;
  pinned?: boolean;
  locked?: boolean;
  hidden?: boolean;
  level?: string;
  opening: string;
  replies: SeedReply[];
};

function author(name: string, ip: string, level?: string): ForumAuthor {
  const value: ForumAuthor = { name, ip };
  if (level) value.level = level;
  return value;
}

function post(
  id: string,
  name: string,
  ip: string,
  postedAt: string,
  body: string,
  level?: string,
): ForumPost {
  return { id, author: author(name, ip, level), postedAt, body };
}

const SEED_INPUT: SeedThread[] = [
  {
    id: "3441",
    num: "3441",
    boardId: "levels",
    title: "关于BlockLevel 11新旧档案不一的问题",
    author: ["Ghtr123", "BlockLevel 542", "A3"],
    postedAt: "2025-08-13T04:39:00.000Z",
    views: 1284,
    pinned: true,
    level: "11",
    opening:
      "各位，BL11 的旧档案里写的「宁静小村」和现在的页面完全对不上。\n\n" +
      "旧版：村口有广播站，晚上十点以后不要出门。\n" +
      "新版：没有广播站，十点以后才会出现一条原本不存在的路。\n\n" +
      "我上周按旧版走了一遍。村口等到十点，广播响了，但里面念的是我的论坛 ID。\n" +
      "我没敢继续。有人手里还有 2021 年以前的打印件吗？",
    replies: [
      ["QLore", "前室", "2025-08-13T06:12:00.000Z", "旧档案已经被归档两次了，不是第一次出现这种事。建议你把打印件扫描后发到域层讨论区，不要直接贴原文。", "S"],
      ["档案室值班员", "BlockLevel 1", "2025-08-13T07:05:00.000Z", "扫描件别放论坛。上次有人上传 BL11 的平面图，第二天整栋楼的门牌都变成了同一串数字。", "A3"],
      ["Ghtr123", "BlockLevel 542", "2025-08-13T07:40:00.000Z", "扫描件在我这里，但第三页有一块怎么扫都是黑的。我先放个描述：页脚写着「BL11-OLD-03」，数字 03 像是后来盖上去的。", "A3"],
      ["匿名", "???", "2025-08-15T02:08:00.000Z", "你听到的广播，是不是先念你的名字，再念一个不存在的门牌号？如果是，别回村。", "A1"],
    ],
  },
  {
    id: "3442",
    num: "3442",
    boardId: "levels",
    title: "滚木",
    author: ["Vista", "BlockLevel 5"],
    postedAt: "2024-06-12T21:10:00.000Z",
    views: 903,
    locked: true,
    level: "5",
    opening:
      "我和 Kappa 在 BL5 的斜坡上捡到一根会自己滚的木头。\n" +
      "它每滚一段就停一下，像在等我们。\n\n" +
      "后来我们跟着它走到一处没有记录过的入口。Kappa 说听见里面有人在叫他的名字。\n" +
      "我们决定分开走。如果这个帖子三天后没有更新，请不要来找我们。\n\n——Vista",
    replies: [
      ["Kappa", "BlockLevel 5", "2024-06-12T21:42:00.000Z", "别听他的，我们没分开。木头现在在我脚边，它不动了。Vista 在门那边，我叫他他不回头。"],
      ["匿名", "BlockLevel 5", "2024-06-13T02:15:00.000Z", "把这根木头烧了。不要带进任何有灯的房间。", "C"],
      ["Vista", "???", "2024-06-15T03:03:00.000Z", "我回来了。但我不确定回来的是不是原来的地方。Kappa 还在 BL5。谁看到这条，帮我把帖子锁了。"],
    ],
  },
  {
    id: "1225",
    num: "1225",
    boardId: "new-levels",
    title: "BlockLevel 92",
    author: ["Upsilon", "BlockLevel 92", "B4"],
    postedAt: "2023-11-01T10:10:00.000Z",
    views: 440,
    level: "92",
    opening:
      "新域层投稿：BlockLevel 92「回声仓库」。\n\n" +
      "进入方式：在任意有金属卷帘门的层级，听见门后有规律的三次敲击，连续回应两次。\n" +
      "环境：无限延伸的货架，每排尽头有一盏感应灯。不要让灯同时熄灭。\n" +
      "出口：找到贴有「92-返」标签的木箱，打开后回到进入层。若标签是手写体，不要开。",
    replies: [
      ["Rho", "BlockLevel 24", "2023-11-01T10:44:00.000Z", "编号已经有人占用了。你确定是 92 而不是 29？", "B2"],
      ["Upsilon", "BlockLevel 92", "2023-11-01T11:02:00.000Z", "档案室给的编号是 92。我也觉得像 29 被倒过来写。", "B4"],
      ["匿名", "BlockLevel 1", "2023-11-01T11:45:00.000Z", "回复 Rho：不要打开手写标签的箱子。我在 29 层见过一样的字迹。", "A2"],
      ["Eta", "BlockLevel 92", "2023-11-02T09:20:00.000Z", "补充：货架第七排有一本登记簿，最后一页的日期是 1999-12-31。", "B1"],
    ],
  },
  {
    id: "3419",
    num: "3419",
    boardId: "levels",
    title: "BlockLevel 13 的入口信息会自己变吗",
    author: ["匿名", "BlockLevel 13", "A2"],
    postedAt: "2024-06-13T03:20:00.000Z",
    views: 361,
    level: "13",
    opening:
      "今天从 BL13 的消防通道回到论坛，地址栏里的层级编号变成了 18。\n" +
      "刷新后变回 13，但帖子里所有数字都成了乱码。\n" +
      "有人遇到过这种情况吗？还是说只有我这条线路有问题？",
    replies: [
      ["Wren", "BlockLevel 13", "2024-06-13T03:31:00.000Z", "我这边看到的是 31。别在入口处停留超过十秒。", "C"],
      ["档案室值班员", "BlockLevel 1", "2024-06-13T03:48:00.000Z", "「樱源效应」的典型表现。不要尝试修正乱码，把原帖保留，等它自己恢复。", "A3"],
      ["匿名", "???", "2024-06-13T04:06:00.000Z", "已经恢复了。但我不记得自己发过这个帖子。", "A2"],
    ],
  },
  {
    id: "3438",
    num: "3438",
    boardId: "survival",
    title: "有没有人见过会自己移动的告示牌",
    author: ["Wren", "Level 0", "C"],
    postedAt: "2026-11-28T09:12:00.000Z",
    views: 186,
    level: "0",
    opening:
      "在 Level 0 的一条走廊里，我看见一块黄色告示牌。\n" +
      "第一次路过写着「出口 →」。第二次路过，箭头指向墙。第三次，它出现在我身后。\n\n" +
      "我没敢再走那条走廊。现在牌子上写着「你迟到了」。",
    replies: [
      ["Moss", "Level 0", "2026-11-28T09:20:00.000Z", "别拍照。拍了以后照片里会多出一个人。", "C"],
      ["Wren", "Level 0", "2026-11-28T09:26:00.000Z", "晚了，我已经拍了。照片里没有多出人，只是告示牌上的字变成了「删除这张照片」。", "C"],
      ["巡逻员", "Level 1", "2026-11-28T09:51:00.000Z", "把照片交给最近的前哨站，不要上传论坛。", "B1"],
    ],
  },
  {
    id: "3427",
    num: "3427",
    boardId: "outposts",
    title: "B.M.E.G. 第 12 号前哨招募（Level 1）",
    author: ["B.M.E.G. 招募处", "Level 1", "S"],
    postedAt: "2026-11-20T12:00:00.000Z",
    views: 927,
    pinned: true,
    locked: true,
    level: "1",
    opening:
      "第 12 号前哨现招募 3 名长期驻员。\n\n" +
      "要求：能在 Level 1 独立行动，不携带会发声的物品，能接受每周一次的记忆核对。\n" +
      "提供：干净饮水、夜间照明、一张不会被换掉的床。\n" +
      "报名方式：在本帖回复你的论坛编号和最近一次进入 Level 1 的日期。\n\n" +
      "注意：我们不会通过私信联系你。",
    replies: [
      ["纸灯", "Level 1", "2026-11-20T13:22:00.000Z", "编号 2197，最近一次进入是 11 月 18 日。有一个问题：记忆核对是谁来做？", "B2"],
      ["B.M.E.G. 招募处", "Level 1", "2026-11-20T13:40:00.000Z", "由当班记录员做。他不会问你的名字。", "S"],
      ["匿名", "Level 0", "2026-11-21T08:44:00.000Z", "别去。第 12 号前哨上个月已经失联了。", "C"],
    ],
  },
  {
    id: "3435",
    num: "3435",
    boardId: "meta",
    title: "论坛附件无法下载的说明",
    author: ["论坛维护组", "BlockLevel 1", "S"],
    postedAt: "2026-11-25T01:30:00.000Z",
    views: 1118,
    pinned: true,
    locked: true,
    opening:
      "近期有用户反馈无法下载 .txt 附件。\n\n" +
      "这不是网络问题。论坛的附件服务器不在当前可访问的域层内。\n" +
      "在修复之前，请把文本直接贴在帖子里；图片请使用外链，并在正文注明来源。\n\n" +
      "另外：不要尝试通过「楼中楼」访问已删除的回复。那里没有备份。",
    replies: [
      ["论坛维护组", "BlockLevel 1", "2026-11-25T01:44:00.000Z", "补充：如果看到附件按钮变成绿色，不要点。", "S"],
    ],
  },
  {
    id: "3439",
    num: "3439",
    boardId: "new-levels",
    title: "新域层草稿：BlockLevel 404？",
    author: ["Kite", "Level 2", "C"],
    postedAt: "2026-11-30T15:42:00.000Z",
    views: 79,
    level: "2",
    opening:
      "我连续三天在 Level 2 的服务器机房听见拨号音。\n" +
      "第四天，门牌从 2-17 变成 404。\n\n" +
      "门后是一条铺着黄地毯的走廊，但没有荧光灯，只有显示器待机的蓝光。\n" +
      "我退出来了。这个层级应该叫什么？",
    replies: [
      ["档案室值班员", "BlockLevel 1", "2026-11-30T16:10:00.000Z", "404 不是层级编号。不要给它命名，命名会让它稳定下来。", "A3"],
      ["Kite", "Level 2", "2026-12-01T02:11:00.000Z", "晚了，我已经在草稿里写了标题。", "C"],
    ],
  },
  {
    id: "3443",
    num: "3443",
    boardId: "levels",
    title: "BL0 的荧光灯今天没有响",
    author: ["Noll", "Level 0", "B1"],
    postedAt: "2026-12-04T08:05:00.000Z",
    views: 21,
    level: "0",
    opening:
      "今天早上开始，Level 0 的灯一直亮着，但没有声音。\n" +
      "走廊比平时短。我数过，从入口到第一个拐角只需要 11 步。\n\n" +
      "有人也在这条线上吗？",
    replies: [
      ["Wren", "Level 0", "2026-12-04T08:18:00.000Z", "别数了。数到第 12 步就会多一个房间。", "C"],
      ["Noll", "Level 0", "2026-12-04T08:40:00.000Z", "我已经数到 12 了。现在帖子外面多了一个我不认识的版块。", "B1"],
    ],
  },
  {
    id: "0000",
    num: "0000",
    boardId: "meta",
    title: "【已删除】",
    author: ["论坛维护组", "???", "S"],
    postedAt: "2020-01-01T00:00:00.000Z",
    views: 0,
    locked: true,
    hidden: true,
    opening:
      "这条帖子不存在。\n\n" +
      "如果你能看到它，说明你访问了一个没有被分配出去的帖子编号。\n" +
      "请返回上一页，并且不要告诉别人你看见了什么。",
    replies: [],
  },
];

function buildSeed(): { threads: ForumThread[]; replies: Record<string, ForumPost[]> } {
  const threads: ForumThread[] = [];
  const replies: Record<string, ForumPost[]> = {};
  for (const seed of SEED_INPUT) {
    const authorValue = author(seed.author[0], seed.author[1], seed.author[2]);
    const opening = post(
      "p-" + seed.id + "-1",
      seed.author[0],
      seed.author[1],
      seed.postedAt,
      seed.opening,
      seed.author[2],
    );
    const threadReplies = seed.replies.map((reply, index) =>
      post(
        "p-" + seed.id + "-" + (index + 2),
        reply[0],
        reply[1],
        reply[2],
        reply[3],
        reply[4],
      ),
    );
    const updatedAt =
      threadReplies.length > 0
        ? threadReplies[threadReplies.length - 1].postedAt
        : seed.postedAt;
    const thread: ForumThread = {
      id: seed.id,
      num: seed.num,
      boardId: seed.boardId,
      title: seed.title,
      author: authorValue,
      postedAt: seed.postedAt,
      updatedAt,
      views: seed.views ?? 0,
      opening,
    };
    if (seed.pinned) thread.pinned = true;
    if (seed.locked) thread.locked = true;
    if (seed.hidden) thread.hidden = true;
    if (seed.level) thread.level = seed.level;
    threads.push(thread);
    replies[seed.id] = threadReplies;
  }
  return { threads, replies };
}

const BUILT = buildSeed();

export const SEED_THREADS: ForumThread[] = BUILT.threads;
export const SEED_REPLIES: Record<string, ForumPost[]> = BUILT.replies;

const SEED_IDS = new Set(SEED_THREADS.map((thread) => thread.id));

type StoredForum = {
  version?: number;
  threads?: ForumThread[];
  replies?: Record<string, ForumPost[]>;
  identity?: Partial<ForumIdentity>;
};

function storage(): Storage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

function cleanIdentity(input?: Partial<ForumIdentity>): ForumIdentity {
  const name = (input?.name ?? "").trim().slice(0, 24);
  const level = (input?.level ?? "").trim().slice(0, 8);
  const ip = (input?.ip ?? "").trim().slice(0, 32);
  return {
    name: name || DEFAULT_FORUM_IDENTITY.name,
    level: level || DEFAULT_FORUM_IDENTITY.level,
    ip: ip || DEFAULT_FORUM_IDENTITY.ip,
  };
}

export function loadForum(): ForumData {
  let stored: StoredForum = {};
  try {
    const raw = storage()?.getItem(FORUM_STORAGE_KEY);
    if (raw) stored = JSON.parse(raw) as StoredForum;
  } catch {
    stored = {};
  }

  const customThreads = Array.isArray(stored.threads)
    ? stored.threads.filter(
        (thread) =>
          !!thread &&
          typeof thread.id === "string" &&
          typeof thread.title === "string" &&
          !SEED_IDS.has(thread.id),
      )
    : [];

  const replies: Record<string, ForumPost[]> = { ...SEED_REPLIES };
  if (stored.replies && typeof stored.replies === "object") {
    for (const [threadId, posts] of Object.entries(stored.replies)) {
      if (Array.isArray(posts)) replies[threadId] = posts;
    }
  }

  return {
    threads: [...SEED_THREADS, ...customThreads],
    replies,
    identity: cleanIdentity(stored.identity),
  };
}

export function saveForum(data: ForumData): void {
  const target = storage();
  if (!target) return;
  const payload: StoredForum = {
    version: 1,
    threads: data.threads.filter((thread) => !SEED_IDS.has(thread.id)),
    replies: data.replies,
    identity: cleanIdentity(data.identity),
  };
  try {
    target.setItem(FORUM_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    /* storage full or disabled: the forum still works for this session */
  }
}

export function resetForumStorage(): void {
  try {
    storage()?.removeItem(FORUM_STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

export function boardById(id: string): ForumBoard | undefined {
  return FORUM_BOARDS.find((board) => board.id === id);
}

export function boardForThread(thread: ForumThread): ForumBoard {
  return boardById(thread.boardId) ?? FORUM_BOARDS[0];
}

export function getForumThread(id: string): ForumThread | undefined {
  return loadForum().threads.find((thread) => thread.id === id);
}

export function visibleThreads(data: ForumData): ForumThread[] {
  return data.threads.filter((thread) => !thread.hidden);
}

export function sortThreads(threads: ForumThread[]): ForumThread[] {
  return [...threads].sort((left, right) => {
    if (!!left.pinned !== !!right.pinned) return left.pinned ? -1 : 1;
    return new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime();
  });
}

export function boardThreads(data: ForumData, boardId: string): ForumThread[] {
  return sortThreads(visibleThreads(data).filter((thread) => thread.boardId === boardId));
}

export function repliesFor(data: ForumData, threadId: string): ForumPost[] {
  return data.replies[threadId] ?? [];
}

export function postsFor(data: ForumData, thread: ForumThread): ForumPost[] {
  return [thread.opening, ...repliesFor(data, thread.id)];
}

export function countPosts(data: ForumData): number {
  return visibleThreads(data).reduce(
    (total, thread) => total + 1 + repliesFor(data, thread.id).length,
    0,
  );
}

export function boardThreadCount(data: ForumData, boardId: string): number {
  return boardThreads(data, boardId).length;
}

export function nextThreadNumber(threads: ForumThread[]): string {
  const highest = threads.reduce((max, thread) => {
    const value = Number.parseInt(thread.num, 10);
    return Number.isFinite(value) ? Math.max(max, value) : max;
  }, 3400);
  return String(highest + 1);
}

export function nextThreadId(threads: ForumThread[], num: string): string {
  let candidate = num;
  let suffix = 1;
  while (threads.some((thread) => thread.id === candidate)) {
    candidate = num + "-" + suffix;
    suffix += 1;
  }
  return candidate;
}

export function newPostId(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 8);
  return prefix + "-" + Date.now().toString(36) + "-" + random;
}

export function makeAuthor(identity: ForumIdentity): ForumAuthor {
  const value: ForumAuthor = {
    name: (identity.name || DEFAULT_FORUM_IDENTITY.name).trim().slice(0, 24),
    ip: (identity.ip || DEFAULT_FORUM_IDENTITY.ip).trim().slice(0, 32),
  };
  if (identity.level) value.level = identity.level.trim().slice(0, 8);
  if (!value.name) value.name = DEFAULT_FORUM_IDENTITY.name;
  if (!value.ip) value.ip = DEFAULT_FORUM_IDENTITY.ip;
  return value;
}

export function authorLabel(value: ForumAuthor): string {
  return value.level ? "【" + value.level + " 权限等级】" + value.name : value.name;
}

const WEEKDAYS = ["日", "一", "二", "三", "四", "五", "六"];
const TWO = (value: number) => String(value).padStart(2, "0");

export function formatForumDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return (
    date.getUTCFullYear() +
    "年" +
    (date.getUTCMonth() + 1) +
    "月" +
    date.getUTCDate() +
    "日 (" +
    WEEKDAYS[date.getUTCDay()] +
    ") " +
    TWO(date.getUTCHours()) +
    ":" +
    TWO(date.getUTCMinutes()) +
    " (UTC)"
  );
}

export function relativeForumTime(iso: string): string {
  const time = new Date(iso).getTime();
  if (!Number.isFinite(time)) return "未知";
  const diff = Math.max(0, Date.now() - time);
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "刚刚";
  if (minutes < 60) return minutes + " 分钟前";
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return hours + " 小时前";
  const days = Math.floor(hours / 24);
  if (days < 30) return days + " 天前";
  return formatForumDate(iso).replace(" (UTC)", "");
}

export function threadSearchText(thread: ForumThread, replies: ForumPost[]): string {
  return [
    thread.title,
    thread.opening.body,
    thread.author.name,
    thread.author.ip,
    ...replies.map((reply) => reply.body + " " + reply.author.name + " " + reply.author.ip),
  ].join("\n");
}

export function searchThreads(data: ForumData, rawQuery: string): ForumThread[] {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return [];
  return sortThreads(
    visibleThreads(data).filter((thread) => {
      const text = threadSearchText(thread, repliesFor(data, thread.id)).toLowerCase();
      return text.includes(query);
    }),
  );
}

export function searchSnippet(thread: ForumThread, replies: ForumPost[], rawQuery: string): string {
  const query = rawQuery.trim();
  const text = threadSearchText(thread, replies).replace(/\s+/g, " ");
  if (!query) return text.slice(0, 140);
  const index = text.toLowerCase().indexOf(query.toLowerCase());
  if (index < 0) return text.slice(0, 140);
  const start = Math.max(0, index - 42);
  return (start > 0 ? "…" : "") + text.slice(start, start + 170);
}

export function extractLevelNumber(text: string): string | undefined {
  const match = text.match(/BlockLevel\s*(\d+)/i) || text.match(/Level\s*(\d+)/i);
  return match ? match[1] : undefined;
}

export function isKnownBoard(id: string): boolean {
  return FORUM_BOARDS.some((board) => board.id === id);
}

export function forumUrl(path = "/"): string {
  return "blr://blockrooms.forum" + (path.startsWith("/") ? path : "/" + path);
}
