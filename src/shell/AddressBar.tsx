import { resolveSite } from "../content/routes";
import { parseUrl } from "../engine/url";
import type { Actions, EngineState } from "../engine/types";
import {
  BackIcon,
  DirectorIcon,
  ForwardIcon,
  HomeIcon,
  InfoIcon,
  LockIcon,
  MenuIcon,
  PlusIcon,
  ReloadIcon,
  StarIcon,
  CloseIcon,
} from "./icons";

type Props = { state: EngineState; actions: Actions };

export function AddressBar({ state, actions }: Props) {
  const tab = state.tabs.find((item) => item.id === state.activeId) ?? state.tabs[0];
  const canBack = tab.index > 0;
  const canForward = tab.index < tab.history.length - 1;
  const locked = state.lockedUntil > Date.now();
  // While a page is in flight the omnibox already shows the target, like Chrome.
  const load = state.loading?.tabId === tab.id ? state.loading : null;
  const targetUrl = load ? load.url : tab.url;
  const target = parseUrl(targetUrl);
  const insecure = targetUrl.startsWith("http://");
  const starred = state.bookmarks.some((bookmark) => bookmark.url === targetUrl);

  return (
    <div className="toolbar">
      <div className="toolbar__nav">
        <button type="button" className="nav-btn" disabled={!canBack} onClick={actions.back} aria-label="后退" title="后退">
          <BackIcon />
        </button>
        <button
          type="button"
          className="nav-btn"
          disabled={!canForward}
          onClick={actions.forward}
          aria-label="前进"
          title="前进"
        >
          <ForwardIcon />
        </button>
        <button
          type="button"
          className="nav-btn"
          onClick={load ? actions.stopLoading : actions.reload}
          aria-label={load ? "停止加载" : "重新加载"}
          title={load ? "停止加载" : "重新加载"}
        >
          {load ? <CloseIcon size={16} /> : <ReloadIcon />}
        </button>
        <button
          type="button"
          className="nav-btn"
          onClick={() => actions.navigate("http://blocknet.search/")}
          aria-label="主页"
          title="主页"
        >
          <HomeIcon />
        </button>
      </div>

      <div className={"address" + (locked ? " address--locked" : "")}>
        <span
          className={"address__security" + (insecure ? " address__security--insecure" : "")}
          title={insecure ? "不安全" : "安全"}
          aria-hidden="true"
        >
          {insecure ? <InfoIcon /> : <LockIcon />}
        </span>
        {insecure ? <span className="address__security-text">不安全</span> : null}
        <input
          className="address__input"
          value={state.address}
          disabled={locked}
          spellCheck={false}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          inputMode="url"
          enterKeyHint="go"
          aria-label="地址栏"
          placeholder="搜索 BlockNet，或输入一个地址"
          onChange={(event) => actions.setAddress(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.currentTarget.blur();
              actions.submit();
            }
          }}
        />
        <button
          type="button"
          className={"address__star" + (starred ? " address__star--on" : "")}
          aria-label={starred ? "取消收藏" : "收藏此页"}
          aria-pressed={starred}
          title={starred ? "取消收藏" : "收藏此页"}
          onClick={() => actions.toggleBookmark(targetUrl, resolveSite(target).title(target))}
        >
          <StarIcon size={18} filled={starred} />
        </button>
        {locked ? <span className="address__badge">已锁定</span> : null}
      </div>

      <div className="toolbar__actions">
        <button
          type="button"
          className="nav-btn"
          onClick={() => actions.newTab()}
          aria-label="新建标签页"
          title="新建标签页"
        >
          <PlusIcon size={18} />
        </button>
        <button
          type="button"
          className="nav-btn"
          onClick={() => actions.toggleDirector()}
          aria-label="导演面板"
          title="导演面板 (F2)"
        >
          <span className="nav-btn__glyph">
            <DirectorIcon size={18} />
          </span>
        </button>
        <span className="toolbar__avatar" title="个人资料" aria-hidden="true">
          B
        </span>
        <button
          type="button"
          className="nav-btn"
          onClick={() => actions.navigate("chrome://settings")}
          aria-label="菜单"
          title="菜单"
        >
          <MenuIcon />
        </button>
      </div>
    </div>
  );
}
