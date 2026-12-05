// External index: the browser is allowed to READ the outside world through
// Bing, but never to LOAD it. Queries go out over the host's network stack
// (Electron main / Android native HTTP); every returned page is reduced to a
// title + snippet, and its address is re-written into BlockNet's own namespace
// so the address bar never shows a real URL.
import type { ParsedUrl } from "./types";

export type ExternalResult = {
  title: string;
  snippet: string;
  /** fake .blocknet address shown in the UI and used when the player clicks */
  virtualUrl: string;
  /** address as the user sees it (percent-decoding for CJK paths) */
  displayUrl: string;
  /** query whose Bing page produced this row (used to label related hits) */
  sourceQuery?: string;
};

export type SearchPage = { html: string; query: string };

const BING_URL = "https://cn.bing.com/search";
const BING_SUGGEST_URL = "https://api.bing.com/osjson.aspx";
const SEARCH_TIMEOUT_MS = 15000;
// Bing serves about ten organic hits per page and ignores the first/count
// pagination parameters for anonymous sessions. To fill a result set we also
// query Bing's own autocomplete suggestions and merge every page, exactly the
// way a metasearch front end would. Ordering is original query first; the page
// size belongs to the UI, so nothing is truncated here.
const RELATED_BATCH_SIZE = 4;

type PagesResponse = { ok: true; pages: SearchPage[] } | { ok: false; error: string };

type BridgeResponse = {
  ok: boolean;
  html?: string;
  pages?: Array<{ html: string; query?: string }>;
  error?: string;
};

function bridgeSearch(query: string): Promise<BridgeResponse> | null {
  const bridge = typeof window !== "undefined" ? window.blockroomsBridge : undefined;
  if (!bridge || typeof bridge.searchWeb !== "function") return null;
  return bridge.searchWeb(query);
}

function bingSearchUrl(query: string): string {
  // Chinese (and every other non-ASCII character) must be percent-encoded before
  // it goes on the wire. Build the URL literally so it is obvious that the query
  // is encoded - and that nothing else is rewritten.
  return BING_URL + "?q=" + encodeURIComponent(query) + "&count=50";
}

function nativeCapacitor(): { isNativePlatform?: () => boolean } | null {
  const capacitor = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  if (!capacitor || typeof capacitor.isNativePlatform !== "function" || !capacitor.isNativePlatform()) return null;
  return capacitor;
}

/** Android: CapacitorHttp runs the request natively, so CORS never applies. */
async function nativeFetch(url: string, accept: string): Promise<string> {
  if (!nativeCapacitor()) throw new Error("offline");
  const { CapacitorHttp } = await import("@capacitor/core");
  const response = await CapacitorHttp.get({
    url,
    headers: {
      Accept: accept,
      "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
      "User-Agent":
        "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36",
    },
    connectTimeout: 8000,
    readTimeout: SEARCH_TIMEOUT_MS,
    responseType: "text",
  });
  if (response.status >= 200 && response.status < 300 && typeof response.data === "string") {
    return response.data;
  }
  throw new Error("http " + response.status);
}

function bingSuggestUrl(query: string): string {
  return BING_SUGGEST_URL + "?query=" + encodeURIComponent(query) + "&market=zh-CN&form=QBLH";
}

async function nativeSuggestions(query: string): Promise<string[]> {
  const raw = await nativeFetch(bingSuggestUrl(query), "application/json");
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed) && Array.isArray(parsed[1])) {
      return parsed[1].filter((item): item is string => typeof item === "string");
    }
  } catch {
    /* suggestions are optional */
  }
  return [];
}

function pickQueries(query: string, suggestions: string[]): string[] {
  const out = [query];
  const seen = new Set([query.trim().toLowerCase()]);
  for (const suggestion of suggestions) {
    const next = suggestion.trim();
    if (!next || seen.has(next.toLowerCase())) continue;
    seen.add(next.toLowerCase());
    out.push(next);
  }
  return out;
}

/** Android: fetch the original page and every related Bing page in small batches. */
async function nativeSearch(query: string): Promise<PagesResponse> {
  try {
    const [first, suggestions] = await Promise.all([
      nativeFetch(bingSearchUrl(query), "text/html,application/xhtml+xml"),
      nativeSuggestions(query).catch(() => []),
    ]);
    const related = pickQueries(query, suggestions).slice(1);
    const pages: SearchPage[] = [{ html: first, query }];
    for (let index = 0; index < related.length; index += RELATED_BATCH_SIZE) {
      const batch = related.slice(index, index + RELATED_BATCH_SIZE);
      const htmls = await Promise.all(
        batch.map((relatedQuery) =>
          nativeFetch(bingSearchUrl(relatedQuery), "text/html,application/xhtml+xml").catch(() => ""),
        ),
      );
      htmls.forEach((html, offset) => {
        if (html) pages.push({ html, query: batch[offset] });
      });
    }
    return { ok: true, pages };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "network" };
  }
}

async function fetchBingPages(query: string): Promise<PagesResponse> {
  const bridged = bridgeSearch(query);
  if (bridged) {
    try {
      const result = await bridged;
      if (result?.ok) {
        const pages: SearchPage[] = Array.isArray(result.pages)
          ? result.pages
              .filter((page) => page && typeof page.html === "string" && page.html.length > 0)
              .map((page) => ({ html: page.html, query: page.query || query }))
          : typeof result.html === "string" && result.html.length > 0
            ? [{ html: result.html, query }]
            : [];
        if (pages.length > 0) return { ok: true, pages };
      }
      return { ok: false, error: result?.error ?? "desktop bridge failed" };
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : "desktop bridge failed" };
    }
  }
  return nativeSearch(query);
}

/** Bing wraps some hits in /ck/a?u=a1<base64url>, so unwrap before mapping. */
function realHref(href: string): string | null {
  let url: URL;
  try {
    url = new URL(href, "https://www.bing.com");
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  if (/(^|\.)bing\.com$/i.test(url.hostname) && url.pathname === "/ck/a") {
    const encoded = url.searchParams.get("u") ?? "";
    if (!encoded.startsWith("a1")) return null;
    try {
      const base64 = encoded.slice(2).replace(/-/g, "+").replace(/_/g, "/");
      const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
      const binary = atob(padded);
      const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
      const decoded = new TextDecoder().decode(bytes);
      return /^https?:\/\//i.test(decoded) ? decoded : null;
    } catch {
      return null;
    }
  }
  return url.toString();
}

/**
 * Map a real address into the fictional namespace:
 *   https://zh.wikipedia.org/wiki/backrooms
 *   -> http://zh.wikipedia.org.blocknet/wiki/backrooms
 * Every .blocknet host is routed to the edge's 404 page, so the result is
 * visible but unreachable by design.
 */
export function toVirtualUrl(href: string): string | null {
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  const host = url.hostname.replace(/^www\./i, "").toLowerCase();
  if (!host || host.endsWith(".blocknet")) return null;
  const path = url.pathname || "/";
  return "http://" + host + ".blocknet" + path + url.search + url.hash;
}

function displayVirtual(virtualUrl: string): string {
  try {
    return decodeURI(virtualUrl);
  } catch {
    return virtualUrl;
  }
}

/** Parse a Bing results page without executing anything: DOMParser is inert. */
export function parseBingResults(html: string, sourceQuery?: string): ExternalResult[] {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const blocks = Array.from(doc.querySelectorAll("li.b_algo"));
  const out: ExternalResult[] = [];
  const seen = new Set<string>();
  for (const block of blocks) {
    const anchor = block.querySelector("h2 a[href]") ?? block.querySelector("a[href]");
    if (!anchor) continue;
    const rawHref = anchor.getAttribute("href") ?? "";
    const real = realHref(rawHref);
    if (!real) continue;
    const virtual = toVirtualUrl(real);
    if (!virtual) continue;
    const key = virtual.replace(/[?#].*$/, "").toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const title = (anchor.textContent ?? "").replace(/\s+/g, " ").trim();
    if (!title) continue;
    const paragraph = block.querySelector(".b_caption p") ?? block.querySelector("p");
    const snippet = (paragraph?.textContent ?? "").replace(/\s+/g, " ").trim();
    out.push({
      title,
      snippet,
      virtualUrl: virtual,
      displayUrl: displayVirtual(virtual),
      ...(sourceQuery ? { sourceQuery } : {}),
    });
  }
  return out;
}

type CacheEntry = { at: number; results: ExternalResult[] };

const cache = new Map<string, CacheEntry>();
const CACHE_MS = 5 * 60 * 1000;

export async function searchExternal(query: string): Promise<ExternalResult[]> {
  // Deliberately no query rewriting: the player's words go to Bing untouched.
  // Related autocomplete queries are separate requests layered AFTER the
  // original page, so the first hits are always results for what was typed.
  // Every deduplicated hit is kept; HomeSite paginates the merged list.
  const q = query ?? "";
  if (!q.trim()) return [];
  const key = q.toLowerCase();
  const cached = cache.get(key);
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.results;
  const response = await fetchBingPages(q);
  if (!response.ok) throw new Error(response.error || "external index unavailable");
  const merged: ExternalResult[] = [];
  const seen = new Set<string>();
  for (const page of response.pages) {
    for (const result of parseBingResults(page.html, page.query)) {
      const dedupe = result.virtualUrl.replace(/[?#].*$/, "").toLowerCase();
      if (seen.has(dedupe)) continue;
      seen.add(dedupe);
      merged.push(result);
    }
  }
  cache.set(key, { at: Date.now(), results: merged });
  return merged;
}

/** Small helper for the search page: the query currently shown in the URL. */
export function externalQuery(url: ParsedUrl): string {
  return url.query["q"] ?? "";
}