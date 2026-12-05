import { HOME_URL } from "../engine/url";
import type { Scene } from "../engine/types";

export const SCENES: Scene[] = [
  { id: "boot", label: "开机：搜索首页", url: HOME_URL },
  { id: "search", label: "搜索 level 0", url: "http://blocknet.search/find?q=level%200" },
  { id: "database", label: "打开块室数据库", url: "blr://blockrooms.database" },
  { id: "legacy", label: "旧地址：level 0", url: "blockrooms://level/0" },
  { id: "forum", label: "打开块室论坛", url: "blr://blockrooms.forum" },
  { id: "void", label: "空白页", url: "about:blank" },
  { id: "note", label: "打开本地笔记", url: "file:///C:/Users/Public/Documents/README.txt" },
  {
    id: "glitch",
    label: "强制故障 + 心跳",
    effects: [
      { kind: "glitch", intensity: 1, ms: 3000 },
      { kind: "audio", preset: "heartbeat" },
    ],
  },
];
