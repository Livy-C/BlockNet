import { useMemo, useState } from "react";
import type { HistoryEntry, SiteProps } from "../engine/types";
import { displayUrl, parseUrl } from "../engine/url";
import { SiteFavicon } from "../shell/siteIcons";
import "../history.css";

function startOfDay(timestamp: number): number {
  const date = new Date(timestamp);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

function dayLabel(timestamp: number): string {
  const days = Math.round((startOfDay(Date.now()) - startOfDay(timestamp)) / 86400000);
  if (days === 0) return "今天";
  if (days === 1) return "昨天";
  const date = new Date(timestamp);
  return date.getFullYear() + "年" + (date.getMonth() + 1) + "月" + date.getDate() + "日";
}

function timeLabel(timestamp: number): string {
  const date = new Date(timestamp);
  return String(date.getHours()).padStart(2, "0") + ":" + String(date.getMinutes()).padStart(2, "0");
}

function visibleUrl(entry: HistoryEntry): string {
  return displayUrl(parseUrl(entry.url));
}

function matchesQuery(entry: HistoryEntry, query: string): boolean {
  const haystack = (entry.title + " " + entry.url + " " + visibleUrl(entry)).toLowerCase();
  return haystack.includes(query);
}

/**
 * chrome://history — the Chrome-style history manager. Entries are committed
 * navigations recorded by the store (newest first), so going back/forward and
 * reloads behave the way they do in a real browser.
 */
export function HistorySite({ state, actions }: SiteProps) {
  const [query, setQuery] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);

  const needle = query.trim().toLowerCase();
  const visible = useMemo(
    () => (needle ? state.history.filter((entry) => matchesQuery(entry, needle)) : state.history),
    [state.history, needle],
  );

  const groups = useMemo(() => {
    const result: Array<{ key: string; label: string; entries: HistoryEntry[] }> = [];
    for (const entry of visible) {
      const key = String(startOfDay(entry.visitedAt));
      const last = result[result.length - 1];
      if (last && last.key === key) last.entries.push(entry);
      else result.push({ key, label: dayLabel(entry.visitedAt), entries: [entry] });
    }
    return result;
  }, [visible]);

  const countText = needle
    ? visible.length + " / " + state.history.length + " 项"
    : state.history.length + " 项";

  return (
    <div className="history">
      <header className="history__top">
        <h1>历史记录</h1>
        <span className="history__count">{countText}</span>
      </header>

      <div className="history__controls">
        <label className="history__search">
          <span className="history__search-icon" aria-hidden="true">
            ⌕
          </span>
          <input
            type="search"
            value={query}
            spellCheck={false}
            placeholder="搜索历史记录"
            aria-label="搜索历史记录"
            onChange={(event) => {
              setQuery(event.target.value);
              setConfirmClear(false);
            }}
          />
        </label>

        {state.history.length > 0 ? (
          confirmClear ? (
            <div className="history__confirm">
              <span>清除全部历史记录？</span>
              <button
                type="button"
                className="history__confirm-clear"
                onClick={() => {
                  actions.clearHistory();
                  setConfirmClear(false);
                }}
              >
                清除
              </button>
              <button
                type="button"
                className="history__confirm-cancel"
                onClick={() => setConfirmClear(false)}
              >
                取消
              </button>
            </div>
          ) : (
            <button type="button" className="history__clear" onClick={() => setConfirmClear(true)}>
              清除全部历史记录
            </button>
          )
        ) : null}
      </div>

      <p className="history__note">历史记录只保存在这台设备上。按 Ctrl+H 随时打开此页面。</p>

      {state.history.length === 0 ? (
        <p className="history__empty">
          这里还没有历史记录。浏览 BlockNet 时打开过的页面会按时间排列在这里。
        </p>
      ) : visible.length === 0 ? (
        <p className="history__empty">没有匹配「{query.trim()}」的历史记录。</p>
      ) : (
        <div className="history__groups">
          {groups.map((group) => (
            <section className="history__group" key={group.key}>
              <h2 className="history__day">
                {group.label}
                <span>{group.entries.length} 项</span>
              </h2>
              <ul className="history__list">
                {group.entries.map((entry) => (
                  <li className="history__row" key={entry.id}>
                    <span className="history__time">{timeLabel(entry.visitedAt)}</span>
                    <span className="history__favicon" aria-hidden="true">
                      <SiteFavicon name={entry.favicon} size={15} />
                    </span>
                    <button
                      type="button"
                      className="history__open"
                      title={entry.url}
                      onClick={() => actions.navigate(entry.url)}
                    >
                      <span className="history__title">{entry.title}</span>
                      <span className="history__url">{visibleUrl(entry)}</span>
                    </button>
                    <button
                      type="button"
                      className="history__remove"
                      title="从历史记录中删除"
                      aria-label={"从历史记录中删除 " + entry.title}
                      onClick={() => actions.removeHistoryEntry(entry.id)}
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
