import type { Trigger } from "../engine/types";

/**
 * The narrative layer. Everything a "special URL" does is declared here;
 * adding a scene never requires touching the engine.
 */
export const TRIGGERS: Trigger[] = [
  {
    id: "database-first",
    label: "第一次进入块室数据库",
    director: true,
    when: { host: "blockrooms.database" },
    once: true,
    effects: [
      { kind: "glitch", intensity: 0.25, ms: 900 },
      { kind: "audio", preset: "blip" },
      { kind: "notice", text: "正在读取本地镜像…" },
    ],
  },
  {
    id: "database-third",
    label: "第 3 次进入块室数据库",
    director: true,
    when: { host: "blockrooms.database", visitsAtLeast: 3 },
    once: true,
    effects: [
      {
        kind: "overlay",
        overlay: { kind: "message", title: "编号在变", body: "档案内容没有动，是编号自己往前挪了一格。", ms: 2800 },
      },
      { kind: "audio", preset: "heartbeat" },
      { kind: "flag", name: "database_shift" },
    ],
  },
  {
    id: "database-unassigned",
    label: "打开未分配编号",
    director: true,
    when: { host: "blockrooms.database", raw: /record=unassigned/i },
    once: true,
    effects: [
      { kind: "flag", name: "saw_unassigned" },
      {
        kind: "overlay",
        overlay: { kind: "message", title: "这条记录还没有名字", body: "但档案室给它留了位置。", ms: 2600 },
      },
      { kind: "audio", preset: "drone" },
    ],
  },
  {
    id: "about-blank",
    label: "打开 about:blank",
    director: true,
    when: { raw: "about:blank" },
    effects: [
      { kind: "lock", ms: 1800 },
      { kind: "audio", preset: "heartbeat" },
    ],
  },
  {
    id: "typed-leave",
    label: "在地址栏输入 leave / 离开",
    director: true,
    on: "typed",
    when: { typed: /leave|离开|exit/i },
    once: true,
    effects: [
      { kind: "address", text: "about:blank", ms: 1400 },
      { kind: "glitch", intensity: 0.5, ms: 1400 },
      { kind: "audio", preset: "drone" },
    ],
  },
  {
    id: "idle-database",
    label: "在块室数据库发呆 30 秒",
    director: true,
    on: "idle",
    when: { host: "blockrooms.database", idleMs: 30000 },
    once: true,
    effects: [
      { kind: "overlay", overlay: { kind: "black", body: "……", ms: 1800 } },
      { kind: "audio", preset: "drone" },
      { kind: "beat", n: 2 },
    ],
  },
  {
    id: "home-third",
    label: "第 3 次回到首页",
    director: true,
    when: { host: "blocknet.search", visitsAtLeast: 3 },
    once: true,
    effects: [
      { kind: "address", text: "http://blocknet.search/███", ms: 1800 },
      { kind: "glitch", intensity: 0.2, ms: 800 },
    ],
  },
  {
    id: "chrome-settings",
    label: "打开 chrome://settings",
    director: true,
    when: { scheme: "chrome" },
    once: true,
    effects: [
      { kind: "glitch", intensity: 0.35, ms: 900 },
      { kind: "notice", text: "此页面由管理员锁定。" },
    ],
  },
  {
    id: "file-note",
    label: "打开本地 README.txt",
    director: true,
    when: { scheme: "file" },
    once: true,
    effects: [
      { kind: "audio", preset: "drone" },
      {
        kind: "overlay",
        overlay: {
          kind: "message",
          title: "你打开了不该打开的文件",
          body: "最后修改时间：1999-12-31 23:59。",
          ms: 3200,
        },
      },
    ],
  },
  {
    id: "beat3",
    label: "剧情拍点 3",
    director: true,
    when: { beatAtLeast: 3 },
    once: true,
    effects: [
      { kind: "glitch", intensity: 0.8, ms: 1600 },
      { kind: "audio", preset: "heartbeat" },
    ],
  },
];
