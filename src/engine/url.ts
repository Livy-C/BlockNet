import type { ParsedUrl } from "./types";

export const HOME_URL = "http://blocknet.search/";

const SCHEME_RE = /^([a-z][a-z0-9+.-]*):/i;

const EMPTY: ParsedUrl = {
  raw: "",
  valid: false,
  normalized: "",
  scheme: "",
  host: "",
  port: "",
  path: "",
  query: {},
  hash: "",
};

/**
 * Lenient URL parser. The fictional browser shows a real address bar, so it
 * must behave like one: bare hosts become http://, unknown schemes still parse.
 */
export function parseUrl(input: string): ParsedUrl {
  const raw = (input ?? "").trim();
  if (!raw) return { ...EMPTY, raw };

  let candidate = raw;
  const hasScheme = SCHEME_RE.test(raw);
  const hasAuthority = /^[a-z][a-z0-9+.-]*:[/][/]/i.test(raw);
  // "localhost:3000" / "example.com:8080" look like a scheme to the regex above
  // but they are host:port; a real browser prepends http:// here.
  const hostPort = /^[^/\s]+:\d+(?:[/?#]|$)/.test(raw);
  if ((!hasAuthority && !hasScheme) || (hostPort && !hasAuthority)) {
    candidate = "http://" + raw;
  }

  try {
    const url = new URL(candidate);
    const query: Record<string, string> = {};
    url.searchParams.forEach((value, key) => {
      query[key] = value;
    });
    return {
      raw,
      valid: true,
      normalized: url.href,
      scheme: url.protocol.replace(/:$/, "").toLowerCase(),
      host: url.hostname.toLowerCase(),
      port: url.port,
      path: url.pathname || "/",
      query,
      hash: url.hash.replace(/^#/, ""),
    };
  } catch {
    return { ...EMPTY, raw, normalized: raw };
  }
}

export function displayUrl(url: ParsedUrl): string {
  if (!url.valid) return url.raw;
  // Chrome hides the trailing slash of a bare host and shows query strings,
  // so the address bar looks like a real one on camera. Decode all schemes:
  // the fictional blr:// search box is typed in Chinese, and percent escapes
  // in the omnibox would break the illusion.
  let out = url.normalized;
  if ((url.scheme === "http" || url.scheme === "https") && url.path === "/" && !out.includes("?")) {
    out = out.replace(/\/$/, "");
  }
  try {
    return decodeURI(out);
  } catch {
    return out;
  }
}

/**
 * Counter key for the "this is your Nth visit" narrative. Grouped per page, not
 * per raw URL: query strings and trailing slashes describe the same page to the
 * player, and the database's ?record= views all count as visits to one archive.
 */
export function visitKey(url: ParsedUrl): string {
  if (!url.valid) return "raw:" + url.raw.trim().toLowerCase();
  const path = url.path.replace(/\/+$/, "") || "/";
  return url.scheme + "://" + url.host + path;
}

export function hostMatches(host: string, pattern: string): boolean {
  if (pattern.startsWith("*.")) return host.endsWith(pattern.slice(1));
  return host === pattern;
}

const RAW_AUTHORITY_RE = /^([a-z][a-z0-9+.-]*):\/\/([^/?#]+)/i;

export function pathSegments(url: ParsedUrl): string[] {
  let path = url.path;
  // Android WebView can hand a custom-scheme URL back as an opaque path:
  // pathname "//blockrooms.forum/t/3441" with an empty host. routes.ts already
  // recovers the host from the raw string, so recover the path here too.
  if (!url.host) {
    const match = RAW_AUTHORITY_RE.exec(url.raw.trim());
    if (match && path.startsWith("//")) {
      const authority = match[2].toLowerCase();
      path = path.slice(2);
      if (path.toLowerCase().startsWith(authority)) path = path.slice(authority.length);
    }
  }
  return path.split("/").filter(Boolean);
}

export function queryOf(url: ParsedUrl, key: string): string {
  if (url.query[key] !== undefined) return url.query[key];
  // Android WebView (or a weird deep link) can hand us a URL that parses as an
  // opaque path, so searchParams are empty even though the query is on screen.
  // Read the raw string as a fallback; the archive's ?record= links depend on it.
  const queryStart = url.raw.indexOf("?");
  if (queryStart < 0) return "";
  const search = url.raw.slice(queryStart + 1).split("#")[0];
  try {
    return new URLSearchParams(search).get(key) ?? "";
  } catch {
    return "";
  }
}
