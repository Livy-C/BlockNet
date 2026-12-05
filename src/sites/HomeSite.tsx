import { useState } from "react";
import type { SiteProps } from "../engine/types";
import { parseUrl, queryOf } from "../engine/url";
import { resolveSite } from "../content/routes";
import { SiteFavicon } from "../shell/siteIcons";
import { SearchIcon } from "../shell/icons";
import {
  PAGE_SIZE,
  interleave,
  pagerItems,
  resultsFor,
  useExternalSearch,
  type Row,
} from "./searchData";
import { Ie6SearchSite } from "./Ie6SearchSite";

const LOGO: Array<[string, string]> = [
  ["B", "#4a90d9"],
  ["l", "#d94a4a"],
  ["o", "#e8c547"],
  ["c", "#4a90d9"],
  ["k", "#5aa469"],
  ["N", "#d94a4a"],
  ["e", "#e8c547"],
  ["t", "#4a90d9"],
];

function LogoMark() {
  return (
    <span className="logo" aria-hidden="true">
      {LOGO.map(([letter, color], index) => (
        <span key={index} style={{ color }}>
          {letter}
        </span>
      ))}
    </span>
  );
}

function faviconFor(href: string) {
  return resolveSite(parseUrl(href)).favicon ?? "globe";
}

function SearchForm({
  draft,
  setDraft,
  onSubmit,
}: {
  draft: string;
  setDraft: (value: string) => void;
  onSubmit: () => void;
}) {
  return (
    <form
      className="search"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <span className="search__icon" aria-hidden="true">
        <SearchIcon size={18} />
      </span>
      <input
        className="search__input"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        spellCheck={false}
        autoComplete="off"
        enterKeyHint="search"
        aria-label="搜索"
        placeholder="搜索 BlockNet，或输入一个地址"
      />
      <button className="search__button" type="submit" aria-label="搜索">
        <SearchIcon size={18} />
      </button>
    </form>
  );
}

function ResultRow({ row, onOpen }: { row: Row; onOpen: (href: string) => void }) {
  const external = row.kind === "external";
  const href = external ? row.result.virtualUrl : row.result.href;
  const title = row.result.title;
  const snippet = row.result.snippet;
  const displayUrl = external ? row.result.displayUrl : row.result.url;
  const favicon = external ? "globe" : faviconFor(href);
  return (
    <a
      className={"result" + (external ? " result--external" : "")}
      href={href}
      onClick={(event) => {
        event.preventDefault();
        onOpen(href);
      }}
    >
      <span className="result__site">
        <SiteFavicon name={favicon} size={14} />
        <span className="result__url">{displayUrl}</span>
      </span>
      <span className="result__title">{title}</span>
      <span className="result__snippet">{snippet}</span>
    </a>
  );
}

const HOME = "http://blocknet.search/";

/**
 * The IE6 skin gets a period search portal, not the modern Chrome page. The
 * switch happens here so both shells keep sharing the same URL and engine.
 */
export function HomeSite(props: SiteProps) {
  if (props.state.layout === "ie6") return <Ie6SearchSite {...props} />;
  return <ChromeHomeSite {...props} />;
}

function ChromeHomeSite({ url, actions }: SiteProps) {
  const searching = url.path === "/find" || url.path === "/find/";
  const q = queryOf(url, "q");
  const requestedPage = Number.parseInt(queryOf(url, "page"), 10) || 1;
  const [draft, setDraft] = useState(searching ? q : "");
  const external = useExternalSearch(searching, q);

  const go = (text: string) => {
    const value = text.trim();
    if (!value) return;
    actions.navigate("http://blocknet.search/find?q=" + encodeURIComponent(value));
  };

  if (url.path === "/about") {
    return (
      <div className="home">
        <div className="home__top">
          <span className="home__brand-small">BlockNet</span>
          <button className="link-button" onClick={() => actions.navigate("http://blocknet.search/")}>
            返回搜索
          </button>
        </div>
        <div className="about">
          <h1>关于 BlockNet</h1>
          <p>BlockNet 1.0，构建于 1999 年，仅供内部网络使用。</p>
          <p>它只读取外部索引的摘要。它能看见外面，但到不了外面。</p>
          <dl>
            <dt>版本</dt>
            <dd>1.0.0 (blocknet-build-1999)</dd>
            <dt>内核</dt>
            <dd>BlockNet / Chromium</dd>
            <dt>字体</dt>
            <dd>GNU Unifont 18.0.02（SIL OFL 1.1）</dd>
            <dt>许可</dt>
            <dd>内部使用，不得分发</dd>
          </dl>
        </div>
      </div>
    );
  }

  const local = resultsFor(q);
  const rows = interleave(local, external.results);
  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const currentPage = Math.min(Math.max(1, requestedPage), totalPages);
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const pageRows = rows.slice(pageStart, pageStart + PAGE_SIZE);
  const goPage = (page: number) => {
    if (page < 1 || page > totalPages || page === currentPage) return;
    actions.navigate(
      "http://blocknet.search/find?q=" + encodeURIComponent(q) + "&page=" + page,
    );
  };
  const relatedSearches = new Set(
    external.results.map((result) => result.sourceQuery).filter((value): value is string => Boolean(value)),
  );
  let meta = "BlockNet 索引 " + local.length + " 条";
  if (q.trim()) {
    if (external.status === "loading") meta += " · 正在读取外部索引…";
    else if (external.status === "ok") {
      meta += " · 外部索引 " + external.results.length + " 条（" + (external.ms / 1000).toFixed(2) + " 秒）";
      if (relatedSearches.size > 1) meta += " · 含相关搜索";
    } else if (external.status === "error") meta += " · 外部索引不可用";
  }

  if (searching) {
    return (
      <div className="home home--results">
        <div className="home__top">
          <span />
          <div className="home__top-links">
            <button className="link-button" onClick={() => actions.navigate("chrome://settings")}>
              设置
            </button>
            <button className="link-button" onClick={() => actions.navigate("http://blocknet.search/about")}>
              关于
            </button>
          </div>
        </div>

        <div className="results-page">
          <div className="results-head">
            <button
              type="button"
              className="results-logo"
              onClick={() => actions.navigate(HOME)}
              aria-label="BlockNet 首页"
            >
              <LogoMark />
            </button>
            <SearchForm draft={draft} setDraft={setDraft} onSubmit={() => go(draft)} />
          </div>

          <div className="results">
            <div className="results__stats">
              <span className="results__count">约 {rows.length} 条结果</span>
              <span className="results__meta">{meta}</span>
              {totalPages > 1 ? (
                <span className="results__page">
                  第 {currentPage} / {totalPages} 页
                </span>
              ) : null}
              <span className="results__bing" title="外部索引来自 Bing">
                BING
              </span>
            </div>

            {external.status === "loading" ? <p className="results__note">正在读取外部索引…</p> : null}
            {external.status === "error" ? <p className="results__note">外部索引不可用（网络未连接）。</p> : null}

            {pageRows.map((row) => (
              <ResultRow
                key={row.kind + ":" + (row.kind === "external" ? row.result.virtualUrl : row.result.href) + ":" + row.result.title}
                row={row}
                onOpen={(href) => actions.navigate(href)}
              />
            ))}

            {external.status === "ok" && external.results.length === 0 ? (
              <p className="results__note">外部索引没有返回结果。</p>
            ) : null}
            {external.status === "ok" && external.results.length > 0 ? (
              <p className="results__note">只能读取摘要，外部地址一律无法打开。</p>
            ) : null}

            {totalPages > 1 ? (
              <nav className="pager" aria-label="搜索结果分页">
                <button
                  type="button"
                  className="pager__step pager__prev"
                  disabled={currentPage <= 1}
                  onClick={() => goPage(currentPage - 1)}
                >
                  上一页
                </button>
                {pagerItems(currentPage, totalPages).map((item, index) =>
                  item === "gap" ? (
                    <span className="pager__gap" key={"gap-" + index} aria-hidden="true">
                      …
                    </span>
                  ) : (
                    <button
                      type="button"
                      key={"page-" + item}
                      className={"pager__page" + (item === currentPage ? " pager__page--current" : "")}
                      aria-current={item === currentPage ? "page" : undefined}
                      onClick={() => goPage(item)}
                    >
                      {item}
                    </button>
                  ),
                )}
                <button
                  type="button"
                  className="pager__step pager__next"
                  disabled={currentPage >= totalPages}
                  onClick={() => goPage(currentPage + 1)}
                >
                  下一页
                </button>
              </nav>
            ) : null}
          </div>
        </div>

        <div className="home__foot">
          <span>BlockNet · 虚构网络</span>
          <span>外部页面不加载</span>
        </div>
      </div>
    );
  }

  return (
    <div className="home">
      <div className="home__top">
        <button className="link-button" onClick={() => actions.navigate(HOME)}>
          BlockNet
        </button>
        <div className="home__top-links">
          <button className="link-button" onClick={() => actions.navigate("blr://blockrooms.database")}>
            数据库
          </button>
          <button className="link-button" onClick={() => actions.navigate("chrome://settings")}>
            设置
          </button>
          <button className="link-button" onClick={() => actions.navigate("http://blocknet.search/about")}>
            关于
          </button>
        </div>
      </div>

      <div className="home__center">
        <LogoMark />

        <SearchForm draft={draft} setDraft={setDraft} onSubmit={() => go(draft)} />

        <div className="home__suggest">
          {["level 0", "后室是什么", "readme.txt", "127.0.0.1"].map((item) => (
            <button
              key={item}
              className="chip"
              onClick={() => {
                setDraft(item);
                go(item);
              }}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="home__foot">
        <span>BlockNet · 虚构网络</span>
        <span>外部页面不加载</span>
      </div>
    </div>
  );
}