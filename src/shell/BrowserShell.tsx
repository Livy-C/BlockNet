import { resolveSite } from "../content/routes";
import { parseUrl } from "../engine/url";
import type { Actions, EngineState } from "../engine/types";
import { DirectorPanel } from "../director/DirectorPanel";
import { AddressBar } from "./AddressBar";
import { BookmarksBar } from "./BookmarksBar";
import { FakeCursor } from "./FakeCursor";
import { GlitchLayer } from "./GlitchLayer";
import { Ie6Shell } from "./Ie6Shell";
import { Overlay } from "./Overlay";
import { ShellViewport } from "./ShellViewport";
import { StatusBar } from "./StatusBar";
import { TabBar } from "./TabBar";

type Props = { state: EngineState; actions: Actions };

export function BrowserShell({ state, actions }: Props) {
  const tab = state.tabs.find((item) => item.id === state.activeId) ?? state.tabs[0];
  const parsed = parseUrl(tab.url);
  const site = resolveSite(parsed);

  // One engine, two browser skins. Every page lives in the shared
  // ShellViewport, so the layouts never drift apart.
  if (state.layout === "ie6") {
    return <Ie6Shell state={state} actions={actions} tab={tab} parsed={parsed} site={site} />;
  }

  const activeLoading = state.loading?.tabId === state.activeId;

  return (
    <div
      className={
        "shell" +
        (state.paused ? " shell--paused" : "") +
        (activeLoading ? " shell--loading" : "")
      }
      data-layout="chrome"
    >
      <TabBar state={state} actions={actions} />
      <AddressBar state={state} actions={actions} />
      <BookmarksBar state={state} actions={actions} />

      <ShellViewport state={state} actions={actions} tab={tab} parsed={parsed} site={site} />

      <StatusBar state={state} />

      {state.overlay ? <Overlay overlay={state.overlay} token={state.overlayUntil} /> : null}
      {state.glitchUntil > 0 ? <GlitchLayer intensity={state.glitchIntensity} /> : null}
      {state.fakeCursor ? <FakeCursor /> : null}
      {state.director ? <DirectorPanel state={state} actions={actions} /> : null}
    </div>
  );
}
