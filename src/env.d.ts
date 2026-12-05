/// <reference types="vite/client" />

interface BlockroomsWindowControls {
  minimize: () => void;
  toggleMaximize: () => void;
  close: () => void;
}

interface BlockroomsBridge {
  isDesktop: boolean;
  platform: string;
  runtime: string;
  /** Bing result pages for a query (original + autocomplete-related). */
  searchWeb?: (
    query: string,
  ) => Promise<{
    ok: boolean;
    html?: string;
    pages?: Array<{ html: string; query?: string }>;
    error?: string;
  }>;
  onDeepLink: (callback: (url: string) => void) => () => void;
  windowControls: BlockroomsWindowControls;
}

/** Deliberate automation hatch: lets the director panel / smoke tests drive the
 *  same store the UI uses instead of scraping the DOM. Intentionally not "private". */
interface BlocknetDebugApi {
  getState: () => import("./engine/types").EngineState;
  actions: import("./engine/types").Actions;
  clock: { now: () => number; setPaused: (paused: boolean) => void };
  version: string;
}

interface Window {
  blockroomsBridge?: BlockroomsBridge;
  /** Set by the engine so a native host can push blockrooms:// or blr:// deep links in. */
  __blocknetDeepLink?: (url: string) => void;
  __blocknet?: BlocknetDebugApi;
}