import type { Actions, EngineState, ParsedUrl, SiteDefinition, TabState } from "../engine/types";
import { SiteBoundary } from "./SiteBoundary";

type Props = {
  state: EngineState;
  actions: Actions;
  tab: TabState;
  parsed: ParsedUrl;
  site: SiteDefinition;
};

/**
 * The single page surface shared by both shells. Keeping this outside the
 * Chrome/IE6 chrome means both layouts scroll, remount and fail identically;
 * only the furniture around the page changes.
 */
export function ShellViewport({ state, actions, tab, parsed, site }: Props) {
  const Site = site.render;
  const activeLoading = state.loading?.tabId === state.activeId;

  return (
    <div className={"viewport" + (site.fullBleed ? " viewport--bleed" : "")} aria-busy={activeLoading}>
      {/* navNonce makes reload (and same-URL navigation) rebuild the page,
          so site-local timers start from zero instead of resuming. */}
      <div className="viewport__inner" key={tab.id + tab.url + "#" + state.navNonce}>
        <SiteBoundary>
          <Site url={parsed} state={state} actions={actions} />
        </SiteBoundary>
      </div>
    </div>
  );
}
