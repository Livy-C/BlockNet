import { useRef, useState } from "react";
import type { Bookmark, SiteIconId, SiteProps } from "../engine/types";
import { parseUrl } from "../engine/url";
import { resolveSite } from "../content/routes";
import { SiteFavicon } from "../shell/siteIcons";
import "../bookmarks.css";

function faviconOf(bookmark: Bookmark): SiteIconId {
  const site = resolveSite(parseUrl(bookmark.url));
  return site.favicon ?? "globe";
}

/**
 * chrome://bookmarks — the Chrome-style bookmark manager. Every mutation goes
 * through engine actions so it lands in the same persisted store as the shelf.
 */
export function BookmarksSite({ state, actions }: SiteProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  // Escape must cancel without the blur that follows committing the draft.
  const cancelled = useRef(false);
  const tab = state.tabs.find((item) => item.id === state.activeId) ?? state.tabs[0];

  const beginEdit = (id: string, title: string) => {
    cancelled.current = false;
    setEditingId(id);
    setDraft(title);
  };

  const commitEdit = () => {
    if (!editingId) return;
    actions.renameBookmark(editingId, draft);
    cancelled.current = false;
    setEditingId(null);
  };

  const cancelEdit = () => {
    cancelled.current = true;
    setEditingId(null);
  };

  return (
    <div className="bmpage">
      <header className="bmpage__top">
        <h1>收藏夹</h1>
        <span className="bmpage__count">{state.bookmarks.length} 项</span>
      </header>

      <div className="bmpage__controls">
        <label className="bmpage__toggle">
          <input
            type="checkbox"
            checked={state.bookmarksBar}
            onChange={(event) => actions.setBookmarksBar(event.target.checked)}
          />
          <span>显示收藏栏</span>
        </label>
        <button
          type="button"
          className="bmpage__add"
          onClick={() => tab && actions.toggleBookmark(tab.url)}
        >
          收藏当前页
        </button>
      </div>

      {state.bookmarks.length === 0 ? (
        <p className="bmpage__empty">
          还没有收藏。按 Ctrl+D 收藏当前页面，或点击上方的「收藏当前页」。
        </p>
      ) : (
        <ul className="bmpage__list">
          {state.bookmarks.map((bookmark) => (
            <li key={bookmark.id} className="bmpage__row">
              <span className="bmpage__favicon" aria-hidden="true">
                <SiteFavicon name={faviconOf(bookmark)} size={15} />
              </span>

              {editingId === bookmark.id ? (
                <input
                  className="bmpage__edit"
                  value={draft}
                  autoFocus
                  spellCheck={false}
                  aria-label="收藏名称"
                  onChange={(event) => setDraft(event.target.value)}
                  onFocus={(event) => event.currentTarget.select()}
                  onBlur={() => {
                    if (cancelled.current) {
                      cancelled.current = false;
                      return;
                    }
                    commitEdit();
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      commitEdit();
                    } else if (event.key === "Escape") {
                      event.preventDefault();
                      cancelEdit();
                    }
                  }}
                />
              ) : (
                <button
                  type="button"
                  className="bmpage__name"
                  title="点击修改名称"
                  onClick={() => beginEdit(bookmark.id, bookmark.title)}
                >
                  {bookmark.title}
                </button>
              )}

              <span className="bmpage__url" title={bookmark.url}>
                {bookmark.url}
              </span>

              <button
                type="button"
                className="bmpage__remove"
                onClick={() => actions.removeBookmark(bookmark.id)}
              >
                删除
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
