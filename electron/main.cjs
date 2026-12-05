// BlockNet desktop host.
// The renderer is the fictional browser itself; this process only supplies a
// Chromium viewport, the blr:// / blockrooms:// protocols and a few window controls.
const { app, BrowserWindow, Menu, ipcMain, session } = require("electron");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const DEV_URL = process.env.VITE_DEV_SERVER_URL || "";
const KIOSK = process.argv.includes("--kiosk");
const DIRECTOR = process.argv.includes("--director");
const PROTOCOLS = ["blr", "blockrooms"];
// Debug aid: BLOCKNET_SHOT=<png path> captures one frame after load and quits.
// Used for smoke tests and for producing stills without a screen recorder.
const SHOT = process.env.BLOCKNET_SHOT || "";
// Optional "bottom": scroll the fictional page viewport before the frame is
// taken, so the pager and the end of a long result list can be inspected.
const SHOT_SCROLL = process.env.BLOCKNET_SHOT_SCROLL || "";
// Optional JS run before the frame is taken; lets a still show state that has
// to be reached by navigating (e.g. a populated chrome://history).
const SHOT_SETUP = process.env.BLOCKNET_SHOT_SETUP || "";

let mainWindow = null;
let pendingDeepLink = null;

// Screenshot runs must not inherit the saved ARG progress, otherwise the same
// shot would look different every time (visit counters, unlocked flags).
if (SHOT) {
  const profile = path.join(os.tmpdir(), "blocknet-shot-profile");
  try {
    fs.rmSync(profile, { recursive: true, force: true });
  } catch {
    // locked by a previous shot process; a stale profile is still usable
  }
  app.setPath("userData", profile);
}

function deepLinksFrom(argv) {
  // Skip flag values: "--url blockrooms://level/0" is a boot URL that the
  // renderer already loads. Treating it as a deep link too would navigate twice.
  const out = [];
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (
      arg.startsWith("--url=") ||
      arg.startsWith("--size=") ||
      arg.startsWith("--scene=") ||
      arg.startsWith("--layout=")
    ) {
      continue;
    }
    if (arg === "--url" || arg === "--size" || arg === "--scene" || arg === "--layout") {
      i += 1;
      continue;
    }
    if (typeof arg === "string" && PROTOCOLS.some((scheme) => arg.startsWith(scheme + "://"))) out.push(arg);
  }
  return out;
}

function sendDeepLink(url) {
  if (!url) return;
  if (mainWindow && !mainWindow.isDestroyed() && mainWindow.webContents.getURL()) {
    mainWindow.webContents.send("deep-link", url);
  } else {
    pendingDeepLink = url;
  }
}

// Chromium treats a bare value after an unknown switch as a positional argument,
// and a positional URL followed by another argument makes the packaged host exit
// before any script runs. "=" keeps the value inside the switch, so both forms are
// accepted but "--flag=value" is the documented one.
function flagValue(name) {
  const prefix = name + "=";
  const joined = process.argv.find((arg) => typeof arg === "string" && arg.startsWith(prefix));
  if (joined) return joined.slice(prefix.length);
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] || "" : "";
}

function windowSize() {
  // --size=390x844 previews the phone layout on desktop.
  const raw = flagValue("--size");
  const match = /^(\d{3,4})x(\d{3,4})$/.exec(raw || "");
  if (!match) return { width: 1440, height: 900 };
  return { width: Number(match[1]), height: Number(match[2]) };
}

function createWindow() {
  const size = windowSize();
  mainWindow = new BrowserWindow({
    width: size.width,
    height: size.height,
    minWidth: Math.min(960, size.width),
    minHeight: Math.min(620, size.height),
    show: false,
    frame: false,
    backgroundColor: "#dee1e6",
    kiosk: KIOSK,
    fullscreen: KIOSK,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
      backgroundThrottling: false,
    },
  });

  Menu.setApplicationMenu(null);

  // The fictional browser must never navigate the host viewport for real.
  mainWindow.webContents.on("will-navigate", (event) => event.preventDefault());
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: "deny" }));

  const query = {};
  if (DIRECTOR) query.director = "1";
  const scene = flagValue("--scene");
  if (scene) query.scene = scene;
  const bootUrl = flagValue("--url");
  if (bootUrl) query.url = bootUrl;
  // "--layout=ie6" opens the same renderer with the period shell; the Chrome
  // layout stays the default when the switch is absent.
  const layout = flagValue("--layout");
  if (layout === "ie6" || layout === "chrome") query.layout = layout;

  if (DEV_URL) {
    const qs = new URLSearchParams(query).toString();
    mainWindow.loadURL(DEV_URL + (qs ? "?" + qs : ""));
  } else {
    mainWindow.loadFile(path.join(__dirname, "..", "dist", "index.html"), { query });
  }

  mainWindow.once("ready-to-show", () => {
    mainWindow.show();
    if (pendingDeepLink) {
      mainWindow.webContents.send("deep-link", pendingDeepLink);
      pendingDeepLink = null;
    }
  });

  if (SHOT) setupShot();

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

function setupShot() {
  const target = path.resolve(SHOT);
  const delay = Number(process.env.BLOCKNET_SHOT_DELAY || 1500);
  mainWindow.webContents.once("did-finish-load", () => {
    setTimeout(async () => {
      try {
        if (SHOT_SETUP) {
          await mainWindow.webContents.executeJavaScript(SHOT_SETUP, true);
          await new Promise((resolve) => setTimeout(resolve, 350));
        }
        if (SHOT_SCROLL) {
          await mainWindow.webContents.executeJavaScript(
            "(() => { const el = document.querySelector('.viewport__inner'); if (el) el.scrollTop = el.scrollHeight; else window.scrollTo(0, document.body.scrollHeight); })()",
          );
          await new Promise((resolve) => setTimeout(resolve, 350));
        }
        const image = await mainWindow.webContents.capturePage();
        fs.mkdirSync(path.dirname(target), { recursive: true });
        fs.writeFileSync(target, image.toPNG());
        console.log("[shot] wrote " + target);
      } catch (error) {
        console.error("[shot] failed: " + (error && error.message));
      }
      app.quit();
    }, delay);
  });
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", (_event, argv) => {
    const links = deepLinksFrom(argv);
    if (links.length) sendDeepLink(links[links.length - 1]);
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.on("open-url", (event, url) => {
    event.preventDefault();
    sendDeepLink(url);
  });

  app.whenReady().then(() => {
    for (const scheme of PROTOCOLS) app.setAsDefaultProtocolClient(scheme);
    createWindow();
    const initial = deepLinksFrom(process.argv);
    if (initial.length) sendDeepLink(initial[initial.length - 1]);
  });

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });
}

ipcMain.on("window:minimize", () => mainWindow && mainWindow.minimize());
ipcMain.on("window:toggle-maximize", () => {
  if (!mainWindow) return;
  if (mainWindow.isMaximized()) mainWindow.unmaximize();
  else mainWindow.maximize();
});
ipcMain.on("window:close", () => mainWindow && mainWindow.close());

// ---- external search index -------------------------------------------------
// The only network capability in the product. The renderer can ask for the HTML
// of a Bing results page for a QUERY - never for an arbitrary URL - and cannot
// navigate to anything the page links to. Results are parsed in the renderer and
// re-addressed into the fictional .blocknet namespace.
const BING_SEARCH_URL = "https://cn.bing.com/search";
const BING_SUGGEST_URL = "https://api.bing.com/osjson.aspx";
const SEARCH_CACHE_MS = 5 * 60 * 1000;
const SEARCH_MAX_BYTES = 2500000;
// Bing returns about ten organic hits per page and ignores first/count for
// anonymous sessions. Fill the result set by also asking Bing for autocomplete
// suggestions and fetching every one of those pages; the original query is
// always first. The renderer paginates, so the host keeps every hit.
const RELATED_BATCH_SIZE = 4;
const searchCache = new Map();
let searchSession = null;

function getSearchSession() {
  // Ephemeral partition: search cookies must not survive a restart, and the
  // fictional browser should not carry a real web profile around.
  if (!searchSession) searchSession = session.fromPartition("blocknet-search", { cache: false });
  return searchSession;
}

const SEARCH_HEADERS = {
  Accept: "text/html,application/xhtml+xml",
  "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
};

function bingSearchUrl(query) {
  // encodeURIComponent handles CJK/space/etc. The raw query itself is never
  // rewritten, so what the player typed is exactly what Bing receives.
  return BING_SEARCH_URL + "?q=" + encodeURIComponent(query) + "&count=50";
}

async function fetchBingHtml(target, signal) {
  const response = await getSearchSession().fetch(target, { signal, headers: SEARCH_HEADERS });
  if (!response.ok) throw new Error("http " + response.status);
  const html = await response.text();
  if (!html) throw new Error("empty response");
  if (html.length > SEARCH_MAX_BYTES) throw new Error("response too large");
  return html;
}

async function fetchBingSuggestions(query) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await getSearchSession().fetch(
      BING_SUGGEST_URL + "?query=" + encodeURIComponent(query) + "&market=zh-CN&form=QBLH",
      {
        signal: controller.signal,
        headers: { Accept: "application/json", "Accept-Language": "zh-CN,zh;q=0.9" },
      },
    );
    if (!response.ok) return [];
    const parsed = await response.json();
    return Array.isArray(parsed) && Array.isArray(parsed[1])
      ? parsed[1].filter((item) => typeof item === "string")
      : [];
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

function pickQueries(query, suggestions) {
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

async function fetchSearchPages(query) {
  // Warm the partition on the tiny autocomplete request first, then fetch the
  // player's own page on its own. A four-request burst makes Bing drop one of
  // them, and the one it dropped used to be the original query.
  let suggestions = await fetchBingSuggestions(query);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const pages = [];
    for (let attempt = 0; attempt < 2 && pages.length === 0; attempt += 1) {
      try {
        const first = await fetchBingHtml(bingSearchUrl(query), controller.signal);
        pages.push({ html: first, query });
      } catch {
        /* one retry, then fall through to related pages */
      }
    }
    // On a cold first launch the autocomplete call can fail before the network
    // stack is ready. The original page has loaded by now, so ask once more.
    if (suggestions.length === 0 && pages.length > 0) {
      suggestions = await fetchBingSuggestions(query);
    }
    const related = pickQueries(query, suggestions).slice(1);
    // Fetch in small batches: a large burst makes Bing drop one of the requests.
    for (let index = 0; index < related.length; index += RELATED_BATCH_SIZE) {
      const batch = related.slice(index, index + RELATED_BATCH_SIZE);
      const settled = await Promise.allSettled(
        batch.map((item) => fetchBingHtml(bingSearchUrl(item), controller.signal)),
      );
      settled.forEach((result, offset) => {
        if (result.status === "fulfilled") pages.push({ html: result.value, query: batch[offset] });
      });
    }
    if (pages.length === 0) throw new Error("network");
    return pages;
  } finally {
    clearTimeout(timer);
  }
}

ipcMain.handle("search:web", async (_event, rawQuery) => {
  const query = typeof rawQuery === "string" ? rawQuery : "";
  if (!query.trim()) return { ok: false, error: "empty query" };
  if (query.length > 200) return { ok: false, error: "query too long" };

  const key = query.toLowerCase();
  const cached = searchCache.get(key);
  if (cached && Date.now() - cached.at < SEARCH_CACHE_MS && Array.isArray(cached.pages)) {
    return { ok: true, pages: cached.pages, cached: true };
  }

  try {
    const pages = await fetchSearchPages(query);
    searchCache.set(key, { at: Date.now(), pages });
    if (searchCache.size > 8) searchCache.delete(searchCache.keys().next().value);
    return { ok: true, pages };
  } catch (error) {
    const name = error && error.name;
    return { ok: false, error: name === "AbortError" ? "timeout" : "network" };
  }
});

// Reserved for the future "real web page" mode: renderer asks the host to open
// an isolated, unprivileged BrowserView. Deliberately not implemented yet.
ipcMain.handle("external-page:open", async (_event, url) => {
  return { ok: false, reason: "external pages are not enabled in this build", url };
});