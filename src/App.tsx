import { useEffect, useState } from "react";
import { clock } from "./engine/clock";
import { actions, engineTick, getState, initEngine, markActivity, useEngine } from "./engine/store";
import { BrowserShell } from "./shell/BrowserShell";

type Stage = { width: number; height: number; scale: number };

function useStage(): Stage | null {
  const [stage, setStage] = useState<Stage | null>(null);

  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get("stage");
    if (!raw) return;
    const match = raw.match(/^(\d+)x(\d+)$/i);
    if (!match) return;
    const width = Number(match[1]);
    const height = Number(match[2]);
    const fit = () => {
      const scale = Math.min(window.innerWidth / width, window.innerHeight / height);
      setStage({ width, height, scale });
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  return stage;
}

let booted = false;

function useBoot(): void {
  useEffect(() => {
    if (booted) return;
    booted = true;
    initEngine();

    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const delta = now - last;
      last = now;
      clock.tick(delta);
      engineTick();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    // RAF freezes when the window is hidden or fully occluded; UI deadlines
    // (lock / overlay / glitch) still have to expire, so tick on a timer too.
    const ticker = window.setInterval(() => engineTick(), 250);

    const unlock = () => actions.unlockAudio();
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    // Clicking anywhere proves the player is present; the idle beat only fires
    // when nothing touched the page at all.
    window.addEventListener("pointerdown", markActivity, true);

    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(ticker);
    };
  }, []);
}

function useHotkeys(): void {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // Chrome-style bookmark shortcuts. They must also work while the address
      // bar has focus (Chrome behaves the same), so they live on window, not on
      // the input. Electron's menu is disabled, so preventDefault is enough.
      const mod = event.ctrlKey || event.metaKey;
      if (mod && !event.altKey) {
        const key = event.key.toLowerCase();
        if (!event.shiftKey && key === "d") {
          event.preventDefault();
          const current = getState();
          const tab = current.tabs.find((item) => item.id === current.activeId) ?? current.tabs[0];
          if (tab) actions.toggleBookmark(tab.url);
          return;
        }
        if (event.shiftKey && key === "b") {
          event.preventDefault();
          actions.toggleBookmarksBar();
          return;
        }
        if (event.shiftKey && key === "o") {
          event.preventDefault();
          actions.navigate("chrome://bookmarks");
          return;
        }
        if (!event.shiftKey && key === "h") {
          event.preventDefault();
          actions.navigate("chrome://history");
          return;
        }
      }

      switch (event.key) {
        case "F2":
          event.preventDefault();
          actions.toggleDirector();
          break;
        case "F6":
          event.preventDefault();
          actions.setFakeCursor(!getState().fakeCursor);
          break;
        case "F8":
          event.preventDefault();
          actions.togglePause();
          break;
        case "F9": {
          event.preventDefault();
          const next = getState().beat + 1;
          actions.setBeat(next);
          actions.apply({ kind: "notice", text: "拍点 " + next });
          break;
        }
        case "F10":
          event.preventDefault();
          actions.reset();
          break;
        default:
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}

export function App() {
  const state = useEngine();
  const stage = useStage();
  useBoot();
  useHotkeys();

  if (stage) {
    return (
      <div className="stage-wrap">
        <div
          className="stage"
          style={{
            width: stage.width,
            height: stage.height,
            transform: "scale(" + stage.scale + ")",
          }}
        >
          <BrowserShell state={state} actions={actions} />
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <BrowserShell state={state} actions={actions} />
    </div>
  );
}
