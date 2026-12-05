import { useEffect, useState } from "react";
import { searchExternal } from "../engine/search";
import type { ExternalResult } from "../engine/search";

export type Result = {
  title: string;
  url: string;
  href: string;
  snippet: string;
};

export type ExternalState = {
  status: "idle" | "loading" | "ok" | "error";
  results: ExternalResult[];
  ms: number;
};

export type Row = { kind: "local"; result: Result } | { kind: "external"; result: ExternalResult };

export const IDLE: ExternalState = { status: "idle", results: [], ms: 0 };

/** Search engines show ten organic hits per page; the rest goes to the pager. */
export const PAGE_SIZE = 10;

export function resultsFor(q: string): Result[] {
  if (/离开|leave|exit/i.test(q)) {
    return [
      {
        title: "没有找到相关结果",
        url: "blr://blockrooms.database?record=unassigned",
        href: "blr://blockrooms.database?record=unassigned",
        snippet: "你是不是在找别的出口？",
      },
    ];
  }
  if (/level|backroom|后室|房间/i.test(q)) {
    return [
      {
        title: "Level 0 - 块室数据库",
        url: "blr://blockrooms.database?record=level-0",
        href: "blr://blockrooms.database?record=level-0",
        snippet: "0 层，也被称为教学关卡。黄色的墙纸，潮湿的地毯，以及永远嗡嗡作响的荧光灯。",
      },
      {
        title: "Level 1 - 块室数据库",
        url: "blr://blockrooms.database?record=level-1",
        href: "blr://blockrooms.database?record=level-1",
        snippet: "仓库、机器与成排的储物柜。灯偶尔会熄灭，请不要停下。",
      },
      {
        title: "如何从 BlockNet 退出 - 帮助中心",
        url: "chrome://settings",
        href: "chrome://settings",
        snippet: "此页面由管理员锁定。",
      },
    ];
  }
  if (/readme|本地|127|localhost/i.test(q)) {
    return [
      {
        title: "C:/Users/Public/Documents/README.txt",
        url: "file:///C:/Users/Public/Documents/README.txt",
        href: "file:///C:/Users/Public/Documents/README.txt",
        snippet: "最后修改时间：1999-12-31 23:59。",
      },
      {
        title: "本地服务 - 127.0.0.1:8080",
        url: "http://127.0.0.1:8080/",
        href: "http://127.0.0.1:8080/",
        snippet: "一个没有启动的服务，等待着你。",
      },
    ];
  }
  return [
    {
      title: "块室数据库 - 档案索引",
      url: "blr://blockrooms.database",
      href: "blr://blockrooms.database",
      snippet: "如果你是第一次来到这里，请阅读 Level 0 的生存守则。",
    },
  ];
}

/**
 * The player's index and the outside index are one result list, not two
 * sections: BlockNet pages are dropped between Bing hits (never first), which
 * is what a search engine that has quietly indexed the Backrooms would do.
 */
export function interleave(local: Result[], external: ExternalResult[]): Row[] {
  if (external.length === 0) return local.map((result) => ({ kind: "local", result }));
  const total = local.length + external.length;
  const rows: Array<Row | undefined> = new Array(total);
  const taken = new Set<number>();
  // Keep the local hits inside the first three pages even when the outside index
  // grows to a hundred rows; they are the part of the search that is playable.
  const span = Math.min(total, PAGE_SIZE * 3);
  local.forEach((result, index) => {
    // Spread BlockNet hits evenly through the outside index, never at slot 0.
    let position = Math.max(1, Math.min(total - 1, Math.round(((index + 1) * span) / (local.length + 1))));
    while (position > 1 && taken.has(position)) position -= 1;
    while (taken.has(position)) position += 1;
    taken.add(position);
    rows[position] = { kind: "local", result };
  });
  let cursor = 0;
  for (let index = 0; index < total; index += 1) {
    if (!rows[index]) {
      rows[index] = { kind: "external", result: external[cursor] };
      cursor += 1;
    }
  }
  return rows as Row[];
}

/** Compact page buttons: 1 … 4 5 6 … 12, with at most seven slots. */
export function pagerItems(current: number, total: number): Array<number | "gap"> {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);
  let start = Math.max(2, current - 1);
  let end = Math.min(total - 1, current + 1);
  if (current <= 3) {
    start = 2;
    end = 4;
  } else if (current >= total - 2) {
    start = total - 3;
    end = total - 1;
  }
  const items: Array<number | "gap"> = [1];
  if (start > 2) items.push("gap");
  for (let page = start; page <= end; page += 1) items.push(page);
  if (end < total - 1) items.push("gap");
  items.push(total);
  return items;
}

export function useExternalSearch(searching: boolean, q: string): ExternalState {
  const [external, setExternal] = useState<ExternalState>(IDLE);

  useEffect(() => {
    if (!searching || !q.trim()) {
      setExternal(IDLE);
      return;
    }
    let alive = true;
    const started = performance.now();
    setExternal({ status: "loading", results: [], ms: 0 });
    searchExternal(q)
      .then((results) => {
        if (!alive) return;
        setExternal({ status: "ok", results, ms: performance.now() - started });
      })
      .catch(() => {
        if (!alive) return;
        setExternal({ status: "error", results: [], ms: performance.now() - started });
      });
    return () => {
      alive = false;
    };
  }, [searching, q]);

  return external;
}
