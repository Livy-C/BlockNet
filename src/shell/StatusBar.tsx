import { useEffect, useState } from "react";
import type { EngineState } from "../engine/types";
import { parseUrl } from "../engine/url";

type Props = { state: EngineState };

/**
 * Chrome has no persistent status bar. Notices surface as a short-lived dark
 * bubble at the bottom-left of the page; the BlockNet bookkeeping line is only
 * shown in director mode so the shell keeps reading as a real browser.
 */
export function StatusBar({ state }: Props) {
  const [toast, setToast] = useState<{ key: number; text: string } | null>(null);

  useEffect(() => {
    if (!state.notice) {
      setToast(null);
      return;
    }
    setToast({ key: state.noticeKey, text: state.notice });
    const timer = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timer);
  }, [state.notice, state.noticeKey]);

  const loading = state.loading?.tabId === state.activeId ? state.loading : null;
  const loadingLabel = loading
    ? parseUrl(loading.url).host || parseUrl(loading.url).normalized
    : "";

  return (
    <div className={"statusbar" + (state.director ? " statusbar--director" : "")}>
      {loading ? (
        <div className="statusbar__loading" role="status" aria-live="polite">
          <span className="statusbar__loading-dot" aria-hidden="true" />
          正在加载 {loadingLabel}…
        </div>
      ) : toast ? (
        <div className="statusbar__toast" key={toast.key} role="status">
          {toast.text}
        </div>
      ) : null}
      {state.director ? (
        <div className="statusbar__director">
          <span>BlockNet 1.0</span>
          <span className="statusbar__sep">·</span>
          <span>{state.paused ? "已暂停" : "受控网络"}</span>
          <span className="statusbar__sep">·</span>
          <span>拍点 {state.beat}</span>
        </div>
      ) : state.paused ? (
        <div className="statusbar__director">已暂停</div>
      ) : null}
    </div>
  );
}
