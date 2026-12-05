import type { ComponentType } from "react";

export type FlagValue = string | number | boolean;
export type Flags = Record<string, FlagValue>;

/** The shell is skinnable: modern Chrome by default, Internet Explorer 6 as an alternate in-universe layout. */
export type ShellLayout = "chrome" | "ie6";

export type ParsedUrl = {
  raw: string;
  valid: boolean;
  /** href as the browser would normalize it, e.g. "http://blocknet.search/" */
  normalized: string;
  scheme: string;
  host: string;
  port: string;
  path: string;
  query: Record<string, string>;
  hash: string;
};

/** Every site favicon is an inline SVG drawn by <SiteFavicon>, never an emoji. */
export type SiteIconId =
  | "globe"
  | "void"
  | "database"
  | "search"
  | "local"
  | "star"
  | "gear"
  | "file"
  | "warning"
  | "forum";

export type Bookmark = {
  id: string;
  title: string;
  url: string;
  addedAt: number;
};

/** One committed navigation in the browser history (chrome://history). */
export type HistoryEntry = {
  id: string;
  title: string;
  url: string;
  favicon: SiteIconId;
  visitedAt: number;
};

/** A navigation that is still "in flight": the old page stays on screen while
 * the tab shows a spinner, exactly like Chrome before first paint. */
export type NavigationLoad = {
  tabId: string;
  /** normalized target URL, already shown in the address bar */
  url: string;
  startedAt: number;
  duration: number;
};

export type TabState = {
  id: string;
  title: string;
  favicon: SiteIconId;
  url: string;
  history: string[];
  index: number;
};

export type Overlay = {
  kind: "black" | "message";
  title?: string;
  body?: string;
  ms: number;
};

export type Effect =
  | { kind: "glitch"; intensity?: number; ms?: number }
  | { kind: "overlay"; overlay: Overlay }
  | { kind: "lock"; ms?: number }
  | { kind: "flag"; name: string; value?: FlagValue }
  | { kind: "navigate"; url: string; delayMs?: number }
  | { kind: "tab"; url: string }
  | { kind: "audio"; preset: "drone" | "blip" | "heartbeat" | "tone"; freq?: number; gain?: number }
  | { kind: "address"; text: string; ms?: number }
  | { kind: "notice"; text: string }
  | { kind: "beat"; n?: number }
  | { kind: "cursor"; enabled: boolean };

export type TriggerContext = {
  url: ParsedUrl | null;
  raw: string;
  flags: Flags;
  visits: Record<string, number>;
  typed: string;
  beat: number;
  idleMs: number;
};

export type TriggerWhen = {
  /** exact string or regexp against the raw address */
  raw?: string | RegExp;
  scheme?: string;
  /** exact host, or suffix match when prefixed with "*." */
  host?: string;
  path?: RegExp;
  visitsAtLeast?: number;
  hasFlag?: string;
  missingFlag?: string;
  typed?: RegExp;
  idleMs?: number;
  beatAtLeast?: number;
};

export type Trigger = {
  id: string;
  label: string;
  /** navigate = after a navigation, typed = while typing the address, idle = no interaction for a while */
  on?: "navigate" | "typed" | "idle";
  when: TriggerWhen;
  effects: Effect[];
  once?: boolean;
  /** shown in the director panel */
  director?: boolean;
};

export type EngineState = {
  tabs: TabState[];
  activeId: string;
  address: string;
  addressFocused: boolean;
  lockedUntil: number;
  flags: Flags;
  visits: Record<string, number>;
  fired: Record<string, true>;
  glitchUntil: number;
  glitchIntensity: number;
  overlay: Overlay | null;
  overlayUntil: number;
  director: boolean;
  fakeCursor: boolean;
  paused: boolean;
  beat: number;
  typed: string;
  notice: string;
  noticeKey: number;
  idleSince: number;
  audioUnlocked: boolean;
  /** bumped when the current URL is reloaded so the site remounts */
  navNonce: number;
  /** pending navigation, or null when the page is idle */
  loading: NavigationLoad | null;
  /** director shortcut: commit navigations immediately (no loading pause) */
  instantLoad: boolean;
  /** user bookmarks, persisted separately from the narrative save (F10 keeps them) */
  bookmarks: Bookmark[];
  /** committed navigations, newest first (cleared by a re-take) */
  history: HistoryEntry[];
  /** bookmark bar visibility */
  bookmarksBar: boolean;
  /** which browser chrome to paint: Chrome (default) or the Blockrooms IE6 pastiche */
  layout: ShellLayout;
};

export type Actions = {
  navigate: (url: string) => void;
  setAddress: (value: string) => void;
  submit: () => void;
  back: () => void;
  forward: () => void;
  reload: () => void;
  /** cancel the in-flight navigation and stay on the current page */
  stopLoading: () => void;
  newTab: (url?: string) => void;
  closeTab: (id: string) => void;
  selectTab: (index: number) => void;
  toggleDirector: () => void;
  fireTrigger: (id: string) => void;
  apply: (effect: Effect) => void;
  setBeat: (n: number) => void;
  togglePause: () => void;
  toggleInstantLoad: () => void;
  reset: () => void;
  unlockAudio: () => void;
  setFakeCursor: (enabled: boolean) => void;
  /** add the page if missing, otherwise remove it (star button behaviour) */
  toggleBookmark: (url: string, title?: string) => void;
  removeBookmark: (id: string) => void;
  removeHistoryEntry: (id: string) => void;
  clearHistory: () => void;
  renameBookmark: (id: string, title: string) => void;
  toggleBookmarksBar: () => void;
  setBookmarksBar: (visible: boolean) => void;
  setLayout: (layout: ShellLayout) => void;
};

export type SiteProps = {
  url: ParsedUrl;
  state: EngineState;
  actions: Actions;
};

export type SiteDefinition = {
  id: string;
  match: (url: ParsedUrl) => boolean;
  title: (url: ParsedUrl) => string;
  favicon?: SiteIconId;
  fullBleed?: boolean;
  render: ComponentType<SiteProps>;
};

export type Scene = {
  id: string;
  label: string;
  url?: string;
  effects?: Effect[];
};
