import type { Actions, Bookmark, EngineState, SiteIconId } from "../engine/types";
import { parseUrl } from "../engine/url";
import { resolveSite } from "../content/routes";
import { CloseIcon, MenuIcon } from "./icons";
import { SiteFavicon } from "./siteIcons";
import "../bookmarks.css";

type Props = { state: EngineState; actions: Actions };

function faviconOf(bookmark: Bookmark): SiteIconId {
  const site = resolveSite(parseUrl(bookmark.url));
  return site.favicon ?? "globe";
}

/**
 * Chrome-style bookmark bar, rendered between the toolbar and the page area.
 * It only takes vertical space when the engine says the bar is visible; the
 * items row scrolls horizontally so it works down to 390px phone widths.
 */
export function BookmarksBar({ state, actions }: Props) {
  if (!state.bookmarksBar) return null;
  const empty = state.bookmarks.length === 0;

  return (
    <div className="bmbar" role="toolbar" aria-label="收藏栏">
      <div className="bmbar__items">
        {empty ? (
          <span className="bmbar__empty">收藏栏是空的 · 点地址栏右侧的星标收藏当前页</span>
        ) : (
          state.bookmarks.map((bookmark) => (
            <div
              key={bookmark.id}
              className="bmbar__item"
              role="button"
              tabIndex={0}
              title={bookmark.url}
              onClick={() => actions.navigate(bookmark.url)}
              onKeyDown={(event) => {
                if (event.key !== "Enter" && event.key !== " ") return;
                event.preventDefault();
                actions.navigate(bookmark.url);
              }}
            >
              <span className="bmbar__favicon" aria-hidden="true">
                <SiteFavicon name={faviconOf(bookmark)} size={15} />
              </span>
              <span className="bmbar__title">{bookmark.title}</span>
              <button
                type="button"
                className="bmbar__remove"
                aria-label={"从收藏栏移除 " + bookmark.title}
                title="从收藏栏移除"
                onClick={(event) => {
                  // Deleting must not also navigate to the bookmark.
                  event.stopPropagation();
                  actions.removeBookmark(bookmark.id);
                }}
              >
                <CloseIcon size={12} />
              </button>
            </div>
          ))
        )}
      </div>

      <button
        type="button"
        className="bmbar__manage"
        aria-label="管理收藏夹"
        title="管理收藏夹"
        onClick={() => actions.navigate("chrome://bookmarks")}
      >
        <MenuIcon size={16} />
      </button>
    </div>
  );
}
