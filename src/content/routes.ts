import type { ParsedUrl, SiteDefinition } from "../engine/types";
import { pathSegments, queryOf } from "../engine/url";
import { getForumThread } from "./forum";
import { getDatabaseRecord } from "./database";
import { BookmarksSite } from "../sites/BookmarksSite";
import { ChromeSite } from "../sites/ChromeSite";
import { ErrorSite } from "../sites/ErrorSite";
import { FileSite } from "../sites/FileSite";
import { ForumSite } from "../sites/ForumSite";
import { HistorySite } from "../sites/HistorySite";
import { HomeSite } from "../sites/HomeSite";
import { DatabaseSite } from "../sites/DatabaseSite";
import { LocalSite } from "../sites/LocalSite";
import { NotFoundSite } from "../sites/NotFoundSite";
import { VoidSite } from "../sites/VoidSite";

/**
 * The archive and the forum live on custom schemes. Desktop Chromium parses
 * blr://blockrooms.database into scheme "blr" + host "blockrooms.database", but
 * Android WebView builds and old links can differ (legacy blockrooms:// scheme,
 * a blockrooms://database alias, percent-encoded or opaque raw URLs). Resolve
 * the host from the raw string as well so the fictional sites do not fall
 * through to the unknown-scheme error page on a phone.
 */
const ARCHIVE_SCHEMES = new Set(["blr", "blockrooms"]);
const SCHEME_HOST_RE = /^([a-z][a-z0-9+.-]*):\/\/([^/?#]*)/i;

function parsedOrRawHost(url: ParsedUrl): { scheme: string; host: string } | null {
  if (url.valid && url.host) return { scheme: url.scheme, host: url.host };
  const match = SCHEME_HOST_RE.exec(url.raw.trim());
  if (!match) return null;
  return {
    scheme: match[1].toLowerCase(),
    host: match[2].toLowerCase().replace(/:\d+$/, ""),
  };
}

function isFictionalHost(url: ParsedUrl, host: string, legacy: string): boolean {
  const target = parsedOrRawHost(url);
  if (!target || !ARCHIVE_SCHEMES.has(target.scheme)) return false;
  return target.host === host || target.host === legacy;
}

const SITES: SiteDefinition[] = [
  {
    id: "void",
    match: (url) => url.valid && url.scheme === "about",
    title: () => "about:blank",
    favicon: "void",
    fullBleed: true,
    render: VoidSite,
  },
  {
    // The in-universe database. Records live behind ?record=, so the address
    // stays stable while the index and detail views share one page.
    id: "database",
    match: (url) => isFictionalHost(url, "blockrooms.database", "database"),
    title: (url) => {
      const record = getDatabaseRecord(queryOf(url, "record"));
      return record ? record.code + " · 块室数据库" : "块室数据库";
    },
    favicon: "database",
    fullBleed: true,
    render: DatabaseSite,
  },
  {
    id: "home",
    match: (url) =>
      url.valid &&
      (url.scheme === "http" || url.scheme === "https") &&
      (url.host === "blocknet.search" || url.host.endsWith(".blocknet.search")),
    title: (url) => {
      const q = url.query["q"] ?? "";
      return q ? q + " - BlockNet 搜索" : "BlockNet";
    },
    favicon: "search",
    render: HomeSite,
  },
  {
    id: "local",
    match: (url) =>
      url.valid &&
      (url.scheme === "http" || url.scheme === "https") &&
      (url.host === "127.0.0.1" || url.host === "localhost"),
    title: (url) => url.host + (url.port ? ":" + url.port : ""),
    favicon: "local",
    render: LocalSite,
  },
  {
    // The forum lives on its own scheme. It has to be resolved before the
    // http/https edge rule, but the scheme already keeps it isolated.
    id: "forum",
    match: (url) => isFictionalHost(url, "blockrooms.forum", "forum"),
    title: (url) => {
      const segments = pathSegments(url);
      if (segments[0] === "t") {
        const thread = getForumThread(segments[1] ?? "");
        if (thread) return thread.title + " - Blockrooms 论坛";
      }
      return "BLOCKROOMS 论坛";
    },
    favicon: "forum",
    fullBleed: true,
    render: ForumSite,
  },
  {
    // Must stay ahead of the generic chrome-internal rule below: the bookmark
    // manager is a real page, not the locked settings fallback.
    id: "chrome-bookmarks",
    match: (url) => url.valid && url.scheme === "chrome" && url.host === "bookmarks",
    title: () => "收藏夹 - BlockNet",
    favicon: "star",
    render: BookmarksSite,
  },
  {
    // Same ordering rule as bookmarks: history is a real page, not settings.
    id: "chrome-history",
    match: (url) => url.valid && url.scheme === "chrome" && url.host === "history",
    title: () => "历史记录 - BlockNet",
    favicon: "gear",
    render: HistorySite,
  },
  {
    id: "chrome-internal",
    match: (url) => url.valid && url.scheme === "chrome",
    title: (url) => url.normalized,
    favicon: "gear",
    render: ChromeSite,
  },
  {
    // Everything that is not a known BlockNet site falls through to the edge:
    // real hostnames included. ".invalid" stays on the Chrome-style DNS page
    // because that page is part of the fiction (and of the screenshots).
    id: "edge-404",
    match: (url) =>
      url.valid &&
      (url.scheme === "http" || url.scheme === "https") &&
      !url.host.endsWith(".invalid"),
    title: (url) => url.host || url.normalized,
    favicon: "warning",
    render: NotFoundSite,
  },
  {
    id: "file",
    match: (url) => url.valid && url.scheme === "file",
    title: (url) => url.path.split("/").pop() || "file",
    favicon: "file",
    render: FileSite,
  },
];

export const ERROR_SITE: SiteDefinition = {
  id: "error",
  match: () => true,
  title: () => "无法访问此网站",
  favicon: "warning",
  render: ErrorSite,
};

export function resolveSite(url: ParsedUrl): SiteDefinition {
  return SITES.find((site) => site.match(url)) ?? ERROR_SITE;
}