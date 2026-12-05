import { useSyncExternalStore } from "react";
import { audio } from "../audio/engine";
import { resolveSite } from "../content/routes";
import { SCENES } from "../content/scenes";
import { TRIGGERS } from "../content/triggers";
import { clock } from "./clock";
import { matchesWhen } from "./triggerMatch";
import { displayUrl, HOME_URL, parseUrl, visitKey } from "./url";
import type {
  Actions,
  Bookmark,
  Effect,
  EngineState,
  Flags,
  HistoryEntry,
  NavigationLoad,
  ParsedUrl,
  ShellLayout,
  SiteIconId,
  TabState,
  TriggerContext,
} from "./types";

const STORAGE_KEY = "blocknet.progress.v1";
// Bookmarks are user data, not narrative progress: F10 / ?reset=1 must keep them.
const BOOKMARKS_KEY = "blocknet.bookmarks.v1";
// Browser history is per-run: F10 / ?reset=1 starts a clean take.
const HISTORY_KEY = "blocknet.history.v1";
const HISTORY_LIMIT = 400;
// Shell choice survives a reset as well: it is a viewer preference, not progress.
const LAYOUT_KEY = "blocknet.layout.v1";

type Saved = {
  flags: Flags;
  visits: Record<string, number>;
  fired: Record<string, true>;
  beat: number;
};

type NavMode = "push" | "replace" | "none";
type NavOptions = {
  /** reloads and same-URL navigations must not inflate visit counters */
  countVisit?: boolean;
  /** force a remount of the site component (site-local timers reset) */
  remount?: boolean;
  /** count even when the URL did not change (used when a tab is born) */
  force?: boolean;
};

function param(name: string): string | null {
  try {
    return new URLSearchParams(window.location.search).get(name);
  } catch {
    return null;
  }
}

function readHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is HistoryEntry =>
          !!item &&
          typeof item.id === "string" &&
          typeof item.url === "string" &&
          typeof item.title === "string" &&
          typeof item.visitedAt === "number",
      )
      .map((item) => ({ ...item, favicon: item.favicon ?? "globe" }))
      .sort((a, b) => b.visitedAt - a.visitedAt)
      .slice(0, HISTORY_LIMIT);
  } catch {
    return [];
  }
}

function saveHistory(): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(state.history));
  } catch {
    // storage disabled: history lives for this session only
  }
}

function historyId(): string {
  return "h" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function historyEntryFor(parsed: ParsedUrl, visitedAt = Date.now()): HistoryEntry {
  const site = resolveSite(parsed);
  return {
    id: historyId(),
    title: site.title(parsed) || displayUrl(parsed),
    url: parsed.normalized || parsed.raw,
    favicon: (site.favicon ?? "globe") as SiteIconId,
    visitedAt,
  };
}

function readSaved(): Partial<Saved> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Partial<Saved>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

type SavedBookmarks = { bookmarks: Bookmark[]; bar: boolean };

function readBookmarks(): SavedBookmarks {
  try {
    const raw = localStorage.getItem(BOOKMARKS_KEY);
    if (!raw) return { bookmarks: [], bar: false };
    const parsed = JSON.parse(raw) as Partial<SavedBookmarks>;
    const bookmarks = Array.isArray(parsed.bookmarks)
      ? parsed.bookmarks.filter(
          (item): item is Bookmark =>
            !!item && typeof item.url === "string" && typeof item.id === "string",
        )
      : [];
    return { bookmarks, bar: parsed.bar === true };
  } catch {
    return { bookmarks: [], bar: false };
  }
}

function saveBookmarks(): void {
  try {
    localStorage.setItem(
      BOOKMARKS_KEY,
      JSON.stringify({ bookmarks: state.bookmarks, bar: state.bookmarksBar }),
    );
  } catch {
    // storage disabled: bookmarks live for this session only
  }
}

function readLayout(): ShellLayout {
  try {
    return localStorage.getItem(LAYOUT_KEY) === "ie6" ? "ie6" : "chrome";
  } catch {
    return "chrome";
  }
}

/** ?layout= / --layout= wins for this run; otherwise use the last chosen shell. */
function initialLayout(): ShellLayout {
  const requested = param("layout");
  if (requested === "ie6" || requested === "chrome") return requested;
  return readLayout();
}

function makeTab(url: string): TabState {
  const parsed = parseUrl(url);
  const site = resolveSite(parsed);
  const normalized = parsed.normalized || url;
  return {
    id: "t" + Math.random().toString(36).slice(2, 9),
    title: site.title(parsed),
    favicon: site.favicon ?? "globe",
    url: normalized,
    history: [normalized],
    index: 0,
  };
}

function createInitialState(): EngineState {
  const isReset = param("reset") === "1";
  const saved = isReset ? {} : readSaved();
  const savedBookmarks = readBookmarks();
  if (isReset) {
    try {
      localStorage.removeItem(HISTORY_KEY);
    } catch {
      // ignore
    }
  }
  const savedHistory = isReset ? [] : readHistory();
  const startUrl = param("url") || HOME_URL;
  const parsed = parseUrl(startUrl);
  const site = resolveSite(parsed);
  const tab = makeTab(startUrl);
  tab.title = site.title(parsed);
  const visits = { ...(saved.visits ?? {}) };
  // Booting straight into a URL (--url / ?url=) is a real navigation: it must
  // bump the visit counter, otherwise the "3rd visit" beats fire at a
  // different moment than they do when the scene is reached by clicking.
  if (param("url")) {
    const key = visitKey(parsed);
    visits[key] = (visits[key] ?? 0) + 1;
  }
  return {
    tabs: [tab],
    activeId: tab.id,
    address: displayUrl(parsed),
    addressFocused: false,
    lockedUntil: 0,
    flags: { ...(saved.flags ?? {}) },
    visits,
    fired: { ...(saved.fired ?? {}) },
    glitchUntil: 0,
    glitchIntensity: 0,
    overlay: null,
    overlayUntil: 0,
    director: param("director") === "1",
    fakeCursor: false,
    paused: false,
    beat: saved.beat ?? 0,
    typed: "",
    notice: "",
    noticeKey: 0,
    idleSince: 0,
    audioUnlocked: false,
    navNonce: 0,
    loading: null,
    instantLoad: param("instant") === "1" || param("load") === "instant",
    bookmarks: savedBookmarks.bookmarks,
    history: [historyEntryFor(parsed), ...savedHistory].slice(0, HISTORY_LIMIT),
    bookmarksBar: savedBookmarks.bar,
    layout: initialLayout(),
  };
}

let state: EngineState = createInitialState();
const listeners = new Set<() => void>();
let saveTimer: number | undefined;
let navDepth = 0;
let lastIdleCheck = 0;
let addressToken = 0;
let addressEffect: { text: string; restore: string; token: number } | null = null;
let loadTimer: number | null = null;

function schedulePersist(): void {
  if (typeof window === "undefined") return;
  if (saveTimer !== undefined) return;
  saveTimer = window.setTimeout(() => {
    saveTimer = undefined;
    try {
      const saved: Saved = {
        flags: state.flags,
        visits: state.visits,
        fired: state.fired,
        beat: state.beat,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    } catch {
      // private mode / storage disabled: the run is still valid, just not persistent
    }
  }, 350);
}

function set(patch: Partial<EngineState>): void {
  state = { ...state, ...patch };
  schedulePersist();
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getState(): EngineState {
  return state;
}

export function useEngine(): EngineState {
  return useSyncExternalStore(subscribe, getState, getState);
}

function activeTab(snapshot = state): TabState {
  return snapshot.tabs.find((tab) => tab.id === snapshot.activeId) ?? snapshot.tabs[0];
}

function triggerContext(): TriggerContext {
  const tab = activeTab();
  return {
    url: parseUrl(tab.url),
    raw: tab.url,
    flags: state.flags,
    visits: state.visits,
    typed: state.typed,
    beat: state.beat,
    idleMs: state.paused ? 0 : Math.max(0, clock.now() - state.idleSince),
  };
}

function runTriggers(kind: "navigate" | "typed" | "idle"): void {
  if (navDepth > 6) return;
  for (const trigger of TRIGGERS) {
    if ((trigger.on ?? "navigate") !== kind) continue;
    if (trigger.once && state.fired[trigger.id]) continue;
    const ctx = triggerContext();
    if (!matchesWhen(trigger.when, ctx)) continue;
    navDepth += 1;
    let ok = true;
    try {
      for (const effect of trigger.effects) applyEffect(effect);
    } catch (error) {
      ok = false;
      console.error("[trigger] " + trigger.id + " failed", error);
    } finally {
      navDepth -= 1;
    }
    if (trigger.once && ok) {
      set({ fired: { ...state.fired, [trigger.id]: true } });
    }
  }
}

function applyEffect(effect: Effect): void {
  switch (effect.kind) {
    case "glitch":
      set({
        glitchUntil: Date.now() + (effect.ms ?? 2200),
        glitchIntensity: effect.intensity ?? 1,
      });
      break;
    case "overlay":
      set({
        overlay: effect.overlay,
        overlayUntil: Date.now() + (effect.overlay.ms ?? 2500),
      });
      break;
    case "lock":
      set({ lockedUntil: Date.now() + (effect.ms ?? 1500) });
      break;
    case "flag":
      set({ flags: { ...state.flags, [effect.name]: effect.value ?? true } });
      break;
    case "navigate": {
      if (effect.delayMs) {
        clock.after(effect.delayMs, () => navigate(effect.url));
      } else {
        navigate(effect.url);
      }
      break;
    }
    case "tab":
      openTab(effect.url);
      break;
    case "audio":
      audio.play(effect.preset, { freq: effect.freq, gain: effect.gain });
      break;
    case "address": {
      // The real tab URL still owns navigation: Enter during this cosmetic
      // rewrite must not send the player to the fake address.
      const restore = state.address;
      const token = ++addressToken;
      addressEffect = { text: effect.text, restore, token };
      set({ address: effect.text });
      clock.after(effect.ms ?? 1600, () => {
        if (!addressEffect || addressEffect.token !== token) return;
        addressEffect = null;
        if (state.address === effect.text) set({ address: restore });
      });
      break;
    }
    case "notice":
      set({ notice: effect.text, noticeKey: state.noticeKey + 1 });
      break;
    case "beat":
      set({ beat: effect.n ?? state.beat + 1 });
      break;
    case "cursor":
      set({ fakeCursor: effect.enabled });
      break;
    default:
      break;
  }
}

function hashUnit(text: string): number {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) / 4294967296;
}

/**
 * Latency is stable per URL (a re-take of the same scene feels identical) but
 * varies with the fictional "distance": local pages answer quickly, the edge
 * (external addresses) takes noticeably longer, like a real network.
 */
function loadDurationFor(parsed: ParsedUrl, sameUrl: boolean): number {
  const unit = hashUnit(parsed.normalized || parsed.raw);
  let ms: number;
  if (parsed.scheme === "blr") {
    ms = 260 + unit * 480;
  } else if (parsed.scheme === "chrome" || parsed.scheme === "file" || parsed.scheme === "about") {
    ms = 120 + unit * 240;
  } else if (!parsed.valid) {
    ms = 200 + unit * 300;
  } else if (parsed.host === "blocknet.search" && parsed.path.startsWith("/find")) {
    ms = 220 + unit * 320;
  } else if (parsed.host === "blocknet.search" || parsed.host.endsWith(".blocknet.search")) {
    ms = 180 + unit * 360;
  } else if (parsed.host.endsWith(".invalid")) {
    ms = 700 + unit * 700;
  } else {
    ms = 520 + unit * 780;
  }
  return Math.round(sameUrl ? Math.min(ms, 420) : ms);
}

function clearLoadTimer(): void {
  if (loadTimer !== null) {
    clock.cancel(loadTimer);
    loadTimer = null;
  }
}

function cancelLoading(): void {
  clearLoadTimer();
  if (state.loading) set({ loading: null });
}

type StartOptions = NavOptions & { duration?: number };

/**
 * Browser-like navigation: the address bar switches to the target immediately,
 * the old page stays painted until the "network" answers, then the commit
 * updates history, visits and runs the narrative triggers.
 */
function startNavigation(url: string, mode: NavMode, options: StartOptions = {}): void {
  const parsed = parseUrl(url);
  const target = parsed.normalized || url;
  const tab = activeTab();
  clearLoadTimer();
  addressEffect = null;
  addressToken += 1;
  const duration = state.instantLoad
    ? 0
    : options.duration ?? loadDurationFor(parsed, target === tab.url);
  if (duration <= 0) {
    set({ loading: null });
    applyNavigation(url, mode, options);
    return;
  }
  const load: NavigationLoad = {
    tabId: tab.id,
    url: target,
    startedAt: clock.now(),
    duration,
  };
  set({
    address: displayUrl(parsed),
    typed: "",
    idleSince: clock.now(),
    loading: load,
  });
  loadTimer = clock.after(duration, () => {
    loadTimer = null;
    if (!state.loading || state.loading.tabId !== load.tabId || state.loading.url !== load.url) return;
    set({ loading: null });
    applyNavigationTo(load.tabId, target, mode, options);
  });
}

/** The X in place of the reload button: stop where we are, keep the old page. */
function stopLoading(): void {
  const load = state.loading;
  if (!load) return;
  clearLoadTimer();
  const tab = state.tabs.find((item) => item.id === load.tabId);
  const isActive = !!tab && tab.id === state.activeId;
  set({
    loading: null,
    ...(isActive && tab ? { address: displayUrl(parseUrl(tab.url)), typed: "" } : {}),
  });
}

function applyNavigationTo(tabId: string, url: string, mode: NavMode, options: NavOptions = {}): void {
  const parsed = parseUrl(url);
  const target = parsed.normalized || url;
  const site = resolveSite(parsed);
  const tab = state.tabs.find((item) => item.id === tabId);
  if (!tab) {
    if (state.loading?.tabId === tabId) set({ loading: null });
    return;
  }
  const isActive = state.activeId === tab.id;
  const sameUrl = target === tab.url;
  // A same-URL navigation is what a real browser treats as a reload: the page
  // is rebuilt from scratch, but it is not a new visit.
  const remount = sameUrl || options.remount === true;
  const tabs = state.tabs.map((item) => {
    if (item.id !== tab.id) return item;
    let history = item.history;
    let index = item.index;
    if (mode === "push") {
      history = item.history.slice(0, item.index + 1);
      if (history[history.length - 1] !== target) {
        history = [...history, target];
        index = history.length - 1;
      } else {
        index = history.length - 1;
      }
    }
    return {
      ...item,
      url: target,
      title: site.title(parsed),
      favicon: site.favicon ?? "globe",
      history,
      index,
    };
  });
  const visits = { ...state.visits };
  const recordHistory = options.countVisit !== false && (!sameUrl || options.force);
  if (recordHistory) {
    const key = visitKey(parsed);
    visits[key] = (visits[key] ?? 0) + 1;
  }
  const history = recordHistory
    ? [historyEntryFor(parsed), ...state.history].slice(0, HISTORY_LIMIT)
    : state.history;
  if (isActive) {
    addressEffect = null;
    addressToken += 1;
  }
  set({
    tabs,
    visits,
    history,
    ...(isActive
      ? {
          address: displayUrl(parsed),
          typed: "",
          idleSince: clock.now(),
          navNonce: state.navNonce + (remount ? 1 : 0),
        }
      : {}),
  });
  if (recordHistory) saveHistory();
  if (isActive) runTriggers("navigate");
}

function applyNavigation(url: string, mode: NavMode, options: NavOptions = {}): void {
  applyNavigationTo(activeTab().id, url, mode, options);
}

function navigate(url: string): void {
  startNavigation(url, "push");
}

function openTab(url?: string): void {
  const target = url ?? HOME_URL;
  const tab = makeTab(target);
  set({ tabs: [...state.tabs, tab], activeId: tab.id, typed: "" });
  applyNavigation(tab.url, "none", { countVisit: true, force: true });
}

function closeTab(id: string): void {
  if (state.tabs.length === 1) return;
  if (state.loading?.tabId === id) {
    clearLoadTimer();
    set({ loading: null });
  }
  const closingActive = state.activeId === id;
  const index = state.tabs.findIndex((tab) => tab.id === id);
  const remaining = state.tabs.filter((tab) => tab.id !== id);
  if (!remaining.length) return;
  const nextActive = closingActive ? remaining[Math.max(0, index - 1)] : activeTab();
  set({ tabs: remaining, activeId: nextActive.id });
  if (closingActive) applyNavigation(nextActive.url, "none");
}

function selectTab(index: number): void {
  const tab = state.tabs[index];
  if (!tab) return;
  // A background tab may still be loading; its address bar entry is the target.
  const target = state.loading?.tabId === tab.id ? state.loading.url : tab.url;
  set({ activeId: tab.id, address: displayUrl(parseUrl(target)), idleSince: clock.now() });
  runTriggers("navigate");
}

/** Any real interaction proves the player is not idle. */
export function markActivity(): void {
  if (state.paused) return;
  if (clock.now() - state.idleSince < 250) return;
  set({ idleSince: clock.now() });
}

function setAddress(value: string): void {
  addressToken += 1;
  addressEffect = null;
  set({ address: value, typed: value, idleSince: clock.now() });
  if (value.trim()) runTriggers("typed");
}

/**
 * The address bar doubles as a search box (the placeholder promises it), so
 * anything that is obviously prose or a bare word becomes a BlockNet search
 * instead of the "invalid URL" page. localhost, IPs and dotted hosts stay URLs.
 */
function isSearchText(parsed: ReturnType<typeof parseUrl>, raw: string): boolean {
  if (!parsed.valid) return true;
  if (/\s/.test(raw)) return true;
  if (parsed.scheme !== "http" && parsed.scheme !== "https") return false;
  if (raw.includes("://")) return false;
  if (parsed.port) return false;
  const host = parsed.host;
  if (host === "localhost" || /^\d{1,3}(?:\.\d{1,3}){3}$/.test(host)) return false;
  return !host.includes(".");
}

function submit(): void {
  if (state.lockedUntil > Date.now()) {
    set({ notice: "输入被拦截。", noticeKey: state.noticeKey + 1 });
    return;
  }
  const tab = activeTab();
  const raw = state.address.trim();
  if (!raw) return;
  const masked = addressEffect !== null && state.address === addressEffect.text;
  const requested = masked ? tab.url : raw;
  const parsed = parseUrl(requested);
  const dest = isSearchText(parsed, requested)
    ? "http://blocknet.search/find?q=" + encodeURIComponent(raw)
    : requested;
  navigate(dest);
}

function goHistory(delta: number): void {
  // Back/forward is served from the session's cache; no loading pause.
  cancelLoading();
  const tab = activeTab();
  const index = tab.index + delta;
  if (index < 0 || index >= tab.history.length) return;
  const target = tab.history[index];
  const tabs = state.tabs.map((item) =>
    item.id === tab.id ? { ...item, index, url: target } : item,
  );
  set({ tabs, typed: "" });
  // Going back/forward is arriving on the page again, so it must count as a
  // visit even though the tab URL was already moved to the target above.
  applyNavigation(target, "none", { force: true });
}

function reload(): void {
  const tab = activeTab();
  startNavigation(tab.url, "none", { countVisit: false, remount: true });
}

function toggleDirector(): void {
  set({ director: !state.director });
}

function fireTrigger(id: string): void {
  const trigger = TRIGGERS.find((item) => item.id === id);
  if (!trigger) return;
  navDepth += 1;
  try {
    for (const effect of trigger.effects) applyEffect(effect);
  } finally {
    navDepth -= 1;
  }
}

function reset(): void {
  // Only narrative progress is wiped; bookmarks survive a re-take (see readBookmarks).
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(HISTORY_KEY);
  } catch {
    // ignore
  }
  clock.reset();
  clearLoadTimer();
  audio.reset();
  addressEffect = null;
  addressToken += 1;
  navDepth = 0;
  lastIdleCheck = 0;
  const tab = makeTab(HOME_URL);
  const parsed = parseUrl(HOME_URL);
  set({
    tabs: [tab],
    activeId: tab.id,
    address: displayUrl(parsed),
    addressFocused: false,
    lockedUntil: 0,
    flags: {},
    visits: {},
    history: [],
    fired: {},
    glitchUntil: 0,
    glitchIntensity: 0,
    overlay: null,
    overlayUntil: 0,
    beat: 0,
    typed: "",
    notice: "",
    paused: false,
    fakeCursor: false,
    idleSince: clock.now(),
    navNonce: 0,
    loading: null,
  });
}

function unlockAudio(): void {
  audio.unlock();
  if (!state.audioUnlocked) set({ audioUnlocked: true });
}

function togglePause(): void {
  const paused = !state.paused;
  clock.setPaused(paused);
  set({ paused });
}

function bookmarkId(): string {
  return "bm" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

/** Chrome semantics: the star adds the current page, and removes it when it is already there. */
function toggleBookmark(url: string, title?: string): void {
  const parsed = parseUrl(url);
  const normalized = parsed.normalized || url;
  const existing = state.bookmarks.find((item) => item.url === normalized);
  if (existing) {
    removeBookmark(existing.id);
    return;
  }
  const tab = activeTab();
  const bookmark: Bookmark = {
    id: bookmarkId(),
    title: (title && title.trim()) || tab.title || displayUrl(parsed),
    url: normalized,
    addedAt: Date.now(),
  };
  // First bookmark reveals the bar, like a browser that had it disabled.
  set({
    bookmarks: [...state.bookmarks, bookmark],
    bookmarksBar: true,
    notice: "已加入收藏栏",
    noticeKey: state.noticeKey + 1,
  });
  saveBookmarks();
}

function removeHistoryEntry(id: string): void {
  const next = state.history.filter((item) => item.id !== id);
  if (next.length === state.history.length) return;
  set({ history: next });
  saveHistory();
}

function clearHistory(): void {
  if (state.history.length === 0) return;
  set({ history: [], notice: "已清除全部历史记录", noticeKey: state.noticeKey + 1 });
  saveHistory();
}

function removeBookmark(id: string): void {
  const next = state.bookmarks.filter((item) => item.id !== id);
  if (next.length === state.bookmarks.length) return;
  set({ bookmarks: next, notice: "已从收藏栏移除", noticeKey: state.noticeKey + 1 });
  saveBookmarks();
}

function renameBookmark(id: string, title: string): void {
  const clean = title.trim();
  if (!clean) return;
  set({ bookmarks: state.bookmarks.map((item) => (item.id === id ? { ...item, title: clean } : item)) });
  saveBookmarks();
}

function toggleBookmarksBar(): void {
  set({ bookmarksBar: !state.bookmarksBar });
  saveBookmarks();
}

function setBookmarksBar(visible: boolean): void {
  if (state.bookmarksBar === visible) return;
  set({ bookmarksBar: visible });
  saveBookmarks();
}

function setLayout(layout: ShellLayout): void {
  if (state.layout === layout) return;
  try {
    localStorage.setItem(LAYOUT_KEY, layout);
  } catch {
    // storage disabled: the choice still applies until the app closes
  }
  set({
    layout,
    notice: layout === "ie6" ? "已切换到 IE6 布局" : "已切换到 Chrome 布局",
    noticeKey: state.noticeKey + 1,
  });
}

export const actions: Actions = {
  navigate,
  setAddress,
  submit,
  back: () => goHistory(-1),
  forward: () => goHistory(1),
  reload,
  stopLoading,
  newTab: () => openTab(),
  closeTab,
  selectTab,
  toggleDirector,
  fireTrigger,
  apply: applyEffect,
  setBeat: (n: number) => {
    set({ beat: n });
    // Beat-gated triggers must react to the director's beat button, not only
    // to the next unrelated navigation.
    runTriggers("navigate");
  },
  togglePause,
  toggleInstantLoad: () => set({ instantLoad: !state.instantLoad }),
  reset,
  unlockAudio,
  setFakeCursor: (enabled: boolean) => set({ fakeCursor: enabled }),
  toggleBookmark,
  removeBookmark,
  removeHistoryEntry,
  clearHistory,
  renameBookmark,
  toggleBookmarksBar,
  setBookmarksBar,
  setLayout,
};

let initialized = false;

export function initEngine(): void {
  if (initialized) return;
  initialized = true;
  const bridge = window.blockroomsBridge;
  if (bridge) {
    bridge.onDeepLink((url) => navigate(url));
  }
  // Android host (MainActivity.java) forwards blockrooms:// and blr:// intents through this hook.
  window.__blocknetDeepLink = (url: string) => navigate(url);
  window.__blocknet = { getState, actions, clock, version: "1.0" };
  // The first URL of the session is a navigation like any other.
  runTriggers("navigate");
  const sceneId = param("scene");
  if (sceneId) {
    const scene = SCENES.find((item) => item.id === sceneId);
    if (scene?.url) navigate(scene.url);
    if (scene?.effects) for (const effect of scene.effects) applyEffect(effect);
  }
}

/** Called from the render loop: expires timed effects and evaluates idle triggers. */
export function engineTick(): void {
  // UI deadlines (lock, overlay, glitch) are wall-clock: pausing the narrative
  // clock must not leave the address bar disabled forever.
  const now = Date.now();
  const patch: Partial<EngineState> = {};
  if (state.lockedUntil && now >= state.lockedUntil) patch.lockedUntil = 0;
  if (state.overlayUntil && now >= state.overlayUntil) {
    patch.overlay = null;
    patch.overlayUntil = 0;
  }
  if (state.glitchUntil && now >= state.glitchUntil) patch.glitchUntil = 0;
  if (Object.keys(patch).length) set(patch);

  if (state.paused) return;
  const t = clock.now();
  if (t - lastIdleCheck > 1000) {
    lastIdleCheck = t;
    if (t - state.idleSince > 12000) runTriggers("idle");
  }
}
