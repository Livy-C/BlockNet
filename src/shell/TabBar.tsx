import type { Actions, EngineState } from "../engine/types";
import { CloseIcon, MaximizeIcon, MinimizeIcon, PlusIcon } from "./icons";
import { SiteFavicon } from "./siteIcons";

type Props = { state: EngineState; actions: Actions };

function WindowControls() {
  const bridge = window.blockroomsBridge;
  if (!bridge || !bridge.isDesktop) return null;
  return (
    <div className="window-controls">
      <button type="button" aria-label="最小化" title="最小化" onClick={() => bridge.windowControls.minimize()}>
        <MinimizeIcon size={10} />
      </button>
      <button
        type="button"
        aria-label="最大化"
        title="最大化 / 还原"
        onClick={() => bridge.windowControls.toggleMaximize()}
      >
        <MaximizeIcon size={10} />
      </button>
      <button
        type="button"
        className="window-controls__close"
        aria-label="关闭"
        title="关闭"
        onClick={() => bridge.windowControls.close()}
      >
        <CloseIcon size={12} />
      </button>
    </div>
  );
}

export function TabBar({ state, actions }: Props) {
  return (
    <div className="tabs">
      <div className="tabs__drag" />
      <div className="tabs__list" role="tablist">
        {state.tabs.map((tab, index) => (
          <div
            key={tab.id}
            role="tab"
            aria-selected={tab.id === state.activeId}
            aria-busy={state.loading?.tabId === tab.id}
            className={"tab" + (tab.id === state.activeId ? " tab--active" : "")}
            onClick={() => actions.selectTab(index)}
            title={tab.url}
          >
            <span className="tab__favicon">
              {state.loading?.tabId === tab.id ? (
                <span className="tab__spinner" role="progressbar" aria-label="正在加载" />
              ) : (
                <SiteFavicon name={tab.favicon} size={15} />
              )}
            </span>
            <span className="tab__title">{tab.title}</span>
            <button
              type="button"
              className="tab__close"
              aria-label="关闭标签页"
              title="关闭标签页"
              onClick={(event) => {
                event.stopPropagation();
                actions.closeTab(tab.id);
              }}
            >
              <CloseIcon size={10} />
            </button>
          </div>
        ))}
        <button type="button" className="tabs__new" aria-label="新建标签页" title="新建标签页" onClick={() => actions.newTab()}>
          <PlusIcon size={16} />
        </button>
      </div>
      <WindowControls />
    </div>
  );
}
