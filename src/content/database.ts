export type DatabaseStatus = "stable" | "unverified" | "conflict" | "lost";

export type DatabaseRecord = {
  id: string;
  /** "LEVEL 0" */
  code: string;
  /** "L0" — short marker for the index column */
  label: string;
  title: string;
  aliases: string[];
  status: DatabaseStatus;
  risk: string;
  survival: string;
  rooms: string;
  firstSeen: string;
  updated: string;
  summary: string;
  body: string[];
  rules: string[];
  sources: Array<{ label: string; url: string }>;
  related: string[];
};

export const DATABASE_STATUS_LABEL: Record<DatabaseStatus, string> = {
  stable: "稳定",
  unverified: "未校验",
  conflict: "记录冲突",
  lost: "遗失",
};

export const DATABASE_RECORDS: DatabaseRecord[] = [
  {
    id: "level-0",
    code: "LEVEL 0",
    label: "L0",
    title: "教学关卡",
    aliases: ["The Lobby", "大厅", "接待层"],
    status: "stable",
    risk: "低",
    survival: "98%",
    rooms: "54",
    firstSeen: "1999-12-31",
    updated: "2026-12-04",
    summary: "黄色的墙纸，潮湿的地毯，以及永远嗡嗡作响的荧光灯。所有记录都从这里开始。",
    body: [
      "所有记录都从这里开始。黄色墙纸、潮湿的地毯和永不停歇的荧光灯构成了最稳定的第一印象；稳定不代表安全，只代表它还没有改变。",
      "档案室比对过 1,284 份手写记录，房间数量在 52 到 57 之间浮动。多数流浪者报告说，回头时走廊会比来时多出一扇门。",
      "本地节点保留了一张 1999 年的平面图，但图纸右下角被撕掉了。撕口很新。",
    ],
    rules: [
      "不要数荧光灯的闪烁次数。",
      "如果地毯开始变干，立刻原路返回。",
      "不要相信墙上的房间号。",
    ],
    sources: [
      { label: "论坛帖 #3443 · BL0 的荧光灯今天没有响", url: "blr://blockrooms.forum/t/3443" },
      { label: "论坛 / 域层讨论区", url: "blr://blockrooms.forum/b/levels" },
    ],
    related: ["level-1", "level-11", "unassigned"],
  },
  {
    id: "level-1",
    code: "LEVEL 1",
    label: "L1",
    title: "仓库",
    aliases: ["Warehouse", "储物层", "B.M.E.G. 第 12 号前哨"],
    status: "stable",
    risk: "低",
    survival: "89%",
    rooms: "60",
    firstSeen: "2000-02-11",
    updated: "2026-11-20",
    summary: "仓库、机器与成排的储物柜。灯偶尔会熄灭，请不要停下。",
    body: [
      "这一层像一座没有尽头的仓储中心。叉车停在通道中央，货架上却没有任何货物标签；只有少数箱子里装着前室的旧报纸，日期都停在 1999 年。",
      "照明由一排老式日光灯维持。灯灭时不要跑，也不要数自己的脚步——脚步会先于灯重新亮起。",
      "第 12 号前哨设在这里。前哨的记录员不问你从哪里来，只问你最后一次看到自己的名字是什么时候。",
    ],
    rules: [
      "灯灭时原地站立，等下一盏灯亮。",
      "不要打开底部贴着黄色胶带的箱子。",
      "接受前哨的记忆核对前，先确认对方没有戴手套。",
    ],
    sources: [
      { label: "论坛帖 #3427 · B.M.E.G. 第 12 号前哨招募", url: "blr://blockrooms.forum/t/3427" },
      { label: "论坛 / 域层讨论区", url: "blr://blockrooms.forum/b/levels" },
    ],
    related: ["level-0", "level-2", "level-92"],
  },
  {
    id: "level-2",
    code: "LEVEL 2",
    label: "L2",
    title: "无窗走廊",
    aliases: ["Windowless Hall", "管道层"],
    status: "unverified",
    risk: "中",
    survival: "71%",
    rooms: "38",
    firstSeen: "2001-06-04",
    updated: "2026-11-30",
    summary: "无窗的走廊。管道里传来不属于这里的风。",
    body: [
      "走廊两侧没有窗，却总有风从管道接缝里漏出来。风向每隔几分钟反转一次，像有什么东西在墙体深处呼吸。",
      "这里的门牌会从两位数变成三位数。多数记录把这种现象归因于「樱源效应」，但没有两份记录给出同一个解释。",
      "本地节点只有一段 14 秒的录音：管道里先是风声，然后是一段拨号音，最后有人用很轻的声音报了一个不存在的层号。",
    ],
    rules: [
      "不要顺着风走，逆风也不一定安全。",
      "门牌变成负数时，闭眼数到十再睁开。",
      "听见拨号音时，不要回应。",
    ],
    sources: [
      { label: "论坛帖 #3439 · 新域层草稿：BlockLevel 404？", url: "blr://blockrooms.forum/t/3439" },
    ],
    related: ["level-1", "level-3", "level-13"],
  },
  {
    id: "level-3",
    code: "LEVEL 3",
    label: "L3",
    title: "水",
    aliases: ["The Flood", "淹没层"],
    status: "unverified",
    risk: "中",
    survival: "54%",
    rooms: "21",
    firstSeen: "2003-08-19",
    updated: "2003-08-19",
    summary: "水。到处都是水。",
    body: [
      "水从脚踝开始，走一段就会到腰。水是温的，没有气味，也从不流动；它只会在你停下时慢慢升高。",
      "水面可以映出天花板，但映出的灯比实际多。多出来的那几盏，永远照不到你站的位置。",
      "有记录说水底铺着地毯，和 Level 0 是同一种黄色。没有人能潜到足够深去确认。",
    ],
    rules: [
      "不要喝这里的水。",
      "不要低头看倒影里的灯。",
      "如果水开始变冷，立刻往回走。",
    ],
    sources: [],
    related: ["level-2", "level-5"],
  },
  {
    id: "level-5",
    code: "LEVEL 5",
    label: "L5",
    title: "斜坡",
    aliases: ["The Slope", "滚木层"],
    status: "lost",
    risk: "高",
    survival: "33%",
    rooms: "12",
    firstSeen: "2024-06-12",
    updated: "2024-06-15",
    summary: "一段会自己改变坡度的斜坡，和一根会停下来等你的木头。",
    body: [
      "斜坡的倾角并不固定。你以为在下行时，它可能已经把你送回了更高的位置；指南针在这里只会指向坡底。",
      "2024 年 6 月，两名记录员在坡上发现了一根会自己滚动的木头。它每滚一段就停一下，像在确认后面的人有没有跟上。",
      "他们跟着木头走到一处没有记录过的入口。帖子在三天后重新出现，发帖人说自己回来了，但不能确定回来的是不是原来的地方。",
    ],
    rules: [
      "不要跟着滚木走。",
      "同伴在门后叫你的名字时，不要回头。",
      "不要带任何会滚动的物体进入有灯的房间。",
    ],
    sources: [
      { label: "论坛帖 #3442 · 滚木", url: "blr://blockrooms.forum/t/3442" },
    ],
    related: ["level-3", "level-11"],
  },
  {
    id: "level-11",
    code: "LEVEL 11",
    label: "L11",
    title: "宁静小村",
    aliases: ["Quiet Village", "BL11", "旧档案 BL11-OLD-03"],
    status: "conflict",
    risk: "中",
    survival: "62%",
    rooms: "17",
    firstSeen: "2005-08-15",
    updated: "2025-08-15",
    summary: "旧档案说晚上十点后不要出门；新档案说十点后才会出现一条原本不存在的路。",
    body: [
      "村口的广播站是旧档案里最重要的地标。它在每天 22:00 准时开始播音，内容只有天气、门牌号和一段听不清名字的寻人启事。",
      "2021 年以后的新档案删掉了广播站，称村里从来没有过这个建筑；取而代之的是一条只在 22:00 后出现的路，路牌上写着来访者自己的论坛 ID。",
      "档案室比对过两份打印件：旧件页脚是「BL11-OLD-03」，数字 03 像是后来盖上去的。扫描件第三页始终是一片黑色。",
    ],
    rules: [
      "不要在 22:00 后出门，也不要在 22:00 后进屋。",
      "广播念到你的名字时，不要回答。",
      "不要试图把新旧两份档案拼在一起。",
    ],
    sources: [
      { label: "论坛帖 #3441 · 关于BlockLevel 11新旧档案不一的问题", url: "blr://blockrooms.forum/t/3441" },
    ],
    related: ["level-0", "level-13", "unassigned"],
  },
  {
    id: "level-13",
    code: "LEVEL 13",
    label: "L13",
    title: "入口",
    aliases: ["樱源效应", "BL13", "会改数字的门"],
    status: "unverified",
    risk: "不明",
    survival: "48%",
    rooms: "6",
    firstSeen: "2024-06-13",
    updated: "2024-06-13",
    summary: "一个入口，和一组不会停在 13 的编号。",
    body: [
      "这一层只有六个房间，却记录了至少十一种进入方式。门牌上的数字会在 13、18、31 之间变化，偶尔变成一串没有分隔符的乱码。",
      "「樱源效应」是档案室给这种现象起的临时名字。它不影响物理结构，只影响所有被写下来的数字：门牌、页码、帖子编号，甚至记忆里的日期。",
      "值班员建议不要修正乱码。任何被手动改回 13 的记录，第二天都会从索引里消失。",
    ],
    rules: [
      "不要在入口处停留超过十秒。",
      "不要修正页面上的乱码。",
      "如果门牌变成 31，说明你已经走反了。",
    ],
    sources: [
      { label: "论坛帖 #3419 · BlockLevel 13 的入口信息会自己变吗", url: "blr://blockrooms.forum/t/3419" },
    ],
    related: ["level-2", "level-11"],
  },
  {
    id: "level-92",
    code: "LEVEL 92",
    label: "L92",
    title: "回声仓库",
    aliases: ["Echo Warehouse", "新域层投稿 92"],
    status: "unverified",
    risk: "未定",
    survival: "41%",
    rooms: "9",
    firstSeen: "2023-11-01",
    updated: "2023-11-02",
    summary: "无限延伸的货架，每排尽头有一盏感应灯。不要让灯同时熄灭。",
    body: [
      "进入方式：在任意有金属卷帘门的层级，听见门后有规律的三次敲击，连续回应两次。",
      "货架会随着脚步延伸，每排尽头亮起一盏感应灯。灯与灯之间没有延迟，仿佛它们早就在等你。",
      "出口是一只贴有「92-返」标签的木箱。标签必须是印刷体；手写标签的箱子不要打开。",
    ],
    rules: [
      "不要同时站在两排货架之间。",
      "不要让所有感应灯同时熄灭。",
      "手写标签的箱子不要打开。",
    ],
    sources: [
      { label: "论坛帖 #1225 · BlockLevel 92", url: "blr://blockrooms.forum/t/1225" },
    ],
    related: ["level-1", "level-5"],
  },
  {
    id: "unassigned",
    code: "BL-??",
    label: "??",
    title: "未分配编号",
    aliases: ["没有名字的那一条"],
    status: "lost",
    risk: "—",
    survival: "—",
    rooms: "0",
    firstSeen: "—",
    updated: "—",
    summary: "档案室没有给这一条编号。它可能不是一层，也可能只是名字被删掉了。",
    body: [
      "索引里有一行空白，但行号还在。",
      "任何试图补写编号的记录，第二天都会变成同一串数字。档案室后来把那些记录全部移出了本地镜像。",
      "这里只剩下一个指向不存在旧地址的引用。不要打开它。",
    ],
    rules: [
      "不要给它命名。",
      "不要打开手写的标签。",
      "如果索引开始自己补全编号，立刻关闭页面。",
    ],
    sources: [],
    related: ["level-0", "level-11"],
  },
];

export function getDatabaseRecord(id: string | undefined): DatabaseRecord | undefined {
  if (!id) return undefined;
  return DATABASE_RECORDS.find((record) => record.id === id);
}

/** Forum threads carry a human level number ("11"); the database wants "level-11". */
export function databaseRecordId(level: string): string {
  const clean = level.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");
  return clean ? "level-" + clean : "level-0";
}
