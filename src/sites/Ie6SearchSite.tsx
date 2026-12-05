import { useState } from "react";
import type { SiteProps } from "../engine/types";
import { queryOf } from "../engine/url";
import {
  PAGE_SIZE,
  interleave,
  pagerItems,
  resultsFor,
  useExternalSearch,
  type Row,
} from "./searchData";

const HOME = "http://blocknet.search/";
const DATABASE = "blr://blockrooms.database";
const SUGGESTIONS = ["level 0", "后室是什么", "readme.txt", "127.0.0.1"];
const CHANNELS = [
  { label: "块室数据库", href: DATABASE },
  { label: "块室论坛", href: "blr://blockrooms.forum" },
  { label: "生存手册", href: "http://blocknet.search/about" },
  { label: "关于本站", href: "http://blocknet.search/about" },
];

function LogoText({ small = false }: { small?: boolean }) {
  return (
    <span className={"ie6site__logo" + (small ? " ie6site__logo--small" : "")} aria-label="BlockNet 搜索">
      <span>Block</span>
      <b>Net</b>
      <em>搜索</em>
    </span>
  );
}

function SearchForm({
  draft,
  setDraft,
  onSubmit,
  compact = false,
}: {
  draft: string;
  setDraft: (value: string) => void;
  onSubmit: () => void;
  compact?: boolean;
}) {
  return (
    <form
      className={"ie6site__search" + (compact ? " ie6site__search--compact" : "")}
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <label className="ie6site__search-label" htmlFor={compact ? "ie6s-q-compact" : "ie6s-q"}>
        搜索：
      </label>
      <input
        id={compact ? "ie6s-q-compact" : "ie6s-q"}
        className="ie6site__search-input"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        spellCheck={false}
        autoComplete="off"
        enterKeyHint="search"
        aria-label="搜索关键词"
      />
      <button className="ie6site__btn" type="submit">
        搜索
      </button>
      <span className="ie6site__search-help">
        <button
          type="button"
          className="ie6site__textlink"
          onClick={() => onSubmit()}
          tabIndex={-1}
          aria-hidden="true"
        >
          高级搜索
        </button>
      </span>
    </form>
  );
}

function PageTop({
  actions,
  compact = false,
}: {
  actions: SiteProps["actions"];
  compact?: boolean;
}) {
  return (
    <div className={"ie6site__top" + (compact ? " ie6site__top--compact" : "")}>
      <div className="ie6site__top-row">
        {compact ? (
          <button
            type="button"
            className="ie6site__logo-button"
            onClick={() => actions.navigate(HOME)}
            aria-label="返回 BlockNet 搜索首页"
          >
            <LogoText small />
          </button>
        ) : (
          <span className="ie6site__brandline">块室内部网络 · 检索服务</span>
        )}
        <div className="ie6site__top-nav">
          <button type="button" className="ie6site__textlink" onClick={() => actions.navigate(HOME)}>
            首页
          </button>
          <span className="ie6site__sep">|</span>
          <button
            type="button"
            className="ie6site__textlink"
            onClick={() => actions.navigate("blr://blockrooms.forum")}
          >
            块室论坛
          </button>
          <span className="ie6site__sep">|</span>
          <button
            type="button"
            className="ie6site__textlink"
            onClick={() => actions.navigate("http://blocknet.search/about")}
          >
            关于本站
          </button>
        </div>
      </div>
      <div className="ie6site__top-meta">2001年6月12日 星期二 · 块室内部网络 · 无需拨号</div>
    </div>
  );
}

function PageFooter({ actions }: { actions: SiteProps["actions"] }) {
  return (
    <div className="ie6site__footer">
      <div>
        <button type="button" className="ie6site__textlink" onClick={() => actions.navigate(DATABASE)}>
          块室数据库
        </button>
        <span className="ie6site__sep">|</span>
        <button
          type="button"
          className="ie6site__textlink"
          onClick={() => actions.navigate("blr://blockrooms.forum")}
        >
          块室论坛
        </button>
        <span className="ie6site__sep">|</span>
        <button
          type="button"
          className="ie6site__textlink"
          onClick={() => actions.navigate("http://blocknet.search/about")}
        >
          关于本站
        </button>
      </div>
      <div>BlockNet 1.0 · 1999-2001 · 最佳浏览 IE 6.0 / 800×600 · 本站不连接真实互联网</div>
    </div>
  );
}

function Sidebar({ actions }: { actions: SiteProps["actions"] }) {
  return (
    <aside className="ie6site__side">
      <div className="ie6site__box">
        <h2>系统公告</h2>
        <p>块室论坛已开放。发帖前请阅读版规，不要在帖子中留下真实姓名。</p>
        <p className="ie6site__tiny">最后更新：2001-06-10</p>
      </div>
      <div className="ie6site__box">
        <h2>今日提示</h2>
        <p>不要在地址栏输入 leave。不要相信楼层里出现的数字。</p>
      </div>
      <div className="ie6site__box ie6site__box--ads">
        <h2>赞助商链接</h2>
        <p>
          <button type="button" className="ie6site__textlink" onClick={() => actions.navigate(DATABASE)}>
            块室数据库
          </button>
          <br />
          免费查询每一层的资料。
        </p>
        <p>
          <button
            type="button"
            className="ie6site__textlink"
            onClick={() => actions.navigate("blr://blockrooms.forum")}
          >
            B.M.E.G. 招募处
          </button>
          <br />
          第 12 号前哨，需要你。
        </p>
        <p className="ie6site__tiny">广告位招租 · 联系节点管理员</p>
      </div>
      <div className="ie6site__counter">
        您是第 <b>0001337</b> 位访问者
      </div>
      <div className="ie6site__badge">
        Best viewed
        <br />
        IE 6.0 / 800×600
      </div>
    </aside>
  );
}

function ResultRow({ row, onOpen }: { row: Row; onOpen: (href: string) => void }) {
  const external = row.kind === "external";
  const href = external ? row.result.virtualUrl : row.result.href;
  const displayUrl = external ? row.result.displayUrl : row.result.url;
  return (
    <div className={"ie6site__result" + (external ? " ie6site__result--external" : " ie6site__result--local")}>
      <div className="ie6site__result-title">
        <a
          href={href}
          onClick={(event) => {
            event.preventDefault();
            onOpen(href);
          }}
        >
          {row.result.title}
        </a>
        {external ? null : <span className="ie6site__result-tag">块室索引</span>}
      </div>
      <div className="ie6site__result-snippet">{row.result.snippet}</div>
      <div className="ie6site__result-url">
        {displayUrl}
        <span className="ie6site__snapshot">网页快照</span>
      </div>
    </div>
  );
}

function AboutPage({ actions }: { actions: SiteProps["actions"] }) {
  return (
    <div className="ie6site ie6site--about">
      <PageTop actions={actions} compact />
      <div className="ie6site__about">
        <h1>关于 BlockNet</h1>
        <p>BlockNet 1.0，构建于 1999 年，仅供块室内部网络使用。</p>
        <p>它只能读取外部索引的摘要。它能看见外面，但到不了外面。</p>
        <table className="ie6site__table">
          <tbody>
            <tr>
              <th>版本</th>
              <td>1.0.0 (blocknet-build-1999)</td>
            </tr>
            <tr>
              <th>内核</th>
              <td>BlockNet / IE6 兼容</td>
            </tr>
            <tr>
              <th>字体</th>
              <td>宋体 / MS Sans Serif</td>
            </tr>
            <tr>
              <th>许可</th>
              <td>内部使用，不得分发</td>
            </tr>
            <tr>
              <th>连接</th>
              <td>仅块室数据库与块室论坛</td>
            </tr>
          </tbody>
        </table>
        <p className="ie6site__tiny">
          本站的搜索结果、域名、错误页面全部由创作者虚构，不代表任何真实公司或服务。
        </p>
      </div>
      <PageFooter actions={actions} />
    </div>
  );
}

function HomePage({ actions }: { actions: SiteProps["actions"] }) {
  const [draft, setDraft] = useState("");
  const go = (text: string) => {
    const value = text.trim();
    if (!value) return;
    actions.navigate("http://blocknet.search/find?q=" + encodeURIComponent(value));
  };

  return (
    <div className="ie6site ie6site--home">
      <PageTop actions={actions} />
      <div className="ie6site__banner">
        <div>
          <b>块室数据库</b>
          <span>记录每一层，直到你忘记来时的路。</span>
        </div>
        <em>本站已加入块室网络</em>
      </div>
      <div className="ie6site__home-grid">
        <div className="ie6site__home-main">
          <LogoText />
          <div className="ie6site__tagline">块室内部网络 · 网页检索服务</div>
          <SearchForm draft={draft} setDraft={setDraft} onSubmit={() => go(draft)} />
          <div className="ie6site__scope">
            <label>
              <input type="radio" name="ie6s-scope" defaultChecked /> 搜索全网
            </label>
            <label className="ie6site__scope-disabled">
              <input type="radio" name="ie6s-scope" disabled /> 仅块室索引（管理员锁定）
            </label>
          </div>
          <div className="ie6site__hot">
            <b>热门检索：</b>
            {SUGGESTIONS.map((item, index) => (
              <span key={item}>
                {index > 0 ? <span className="ie6site__sep">|</span> : null}
                <button type="button" className="ie6site__textlink" onClick={() => go(item)}>
                  {item}
                </button>
              </span>
            ))}
          </div>
          <div className="ie6site__channels">
            <b>频道导航：</b>
            {CHANNELS.map((channel, index) => (
              <span key={channel.label}>
                {index > 0 ? <span className="ie6site__sep">|</span> : null}
                <button
                  type="button"
                  className="ie6site__textlink"
                  onClick={() => actions.navigate(channel.href)}
                >
                  {channel.label}
                </button>
              </span>
            ))}
          </div>
          <div className="ie6site__notice">
            本站只索引块室内部页面与外部网页的摘要。外部地址无法打开，请勿反复尝试。
          </div>
        </div>
        <Sidebar actions={actions} />
      </div>
      <PageFooter actions={actions} />
    </div>
  );
}

function ResultsPage({ url, actions }: SiteProps) {
  const searching = true;
  const q = queryOf(url, "q");
  const requestedPage = Number.parseInt(queryOf(url, "page"), 10) || 1;
  const [draft, setDraft] = useState(q);
  const external = useExternalSearch(searching, q);

  const go = (text: string) => {
    const value = text.trim();
    if (!value) return;
    actions.navigate("http://blocknet.search/find?q=" + encodeURIComponent(value));
  };

  const local = resultsFor(q);
  const rows = interleave(local, external.results);
  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const currentPage = Math.min(Math.max(1, requestedPage), totalPages);
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const pageRows = rows.slice(pageStart, pageStart + PAGE_SIZE);
  const goPage = (page: number) => {
    if (page < 1 || page > totalPages || page === currentPage) return;
    actions.navigate("http://blocknet.search/find?q=" + encodeURIComponent(q) + "&page=" + page);
  };
  const relatedSearches = new Set(
    external.results.map((result) => result.sourceQuery).filter((value): value is string => Boolean(value)),
  );
  const timing =
    external.status === "ok"
      ? (external.ms / 1000).toFixed(2) + " 秒"
      : external.status === "loading"
        ? "检索中…"
        : "0.00 秒";

  return (
    <div className="ie6site ie6site--results">
      <PageTop actions={actions} compact />
      <div className="ie6site__results-bar">
        <SearchForm draft={draft} setDraft={setDraft} onSubmit={() => go(draft)} compact />
      </div>
      <div className="ie6site__results-grid">
        <div className="ie6site__results-main">
          <div className="ie6site__stats">
            找到约 <b>{rows.length}</b> 条结果，用时 <b>{timing}</b>。搜索“<b>{q}</b>”。
          </div>
          <div className="ie6site__meta">
            BlockNet 索引 {local.length} 条
            {external.status === "ok"
              ? " · 外部索引 " + external.results.length + " 条（仅摘要）"
              : external.status === "loading"
                ? " · 正在读取外部索引…"
                : external.status === "error"
                  ? " · 外部索引不可用"
                  : ""}
            {relatedSearches.size > 1 ? " · 含相关搜索" : ""}
          </div>

          {external.status === "loading" ? <p className="ie6site__note">正在连接外部索引，请稍候…</p> : null}
          {external.status === "error" ? (
            <p className="ie6site__note">外部索引暂时不可用，仅显示块室索引。</p>
          ) : null}

          <div className="ie6site__results-list">
            {pageRows.map((row) => (
              <ResultRow
                key={
                  row.kind +
                  ":" +
                  (row.kind === "external" ? row.result.virtualUrl : row.result.href) +
                  ":" +
                  row.result.title
                }
                row={row}
                onOpen={(href) => actions.navigate(href)}
              />
            ))}
          </div>

          {external.status === "ok" && external.results.length > 0 ? (
            <p className="ie6site__note">外部地址只能读取摘要，无法打开。</p>
          ) : null}

          {totalPages > 1 ? (
            <div className="ie6site__pager" aria-label="搜索结果分页">
              <span>结果页码：</span>
              <button type="button" disabled={currentPage <= 1} onClick={() => goPage(currentPage - 1)}>
                上一页
              </button>
              {pagerItems(currentPage, totalPages).map((item, index) =>
                item === "gap" ? (
                  <span className="ie6site__pager-gap" key={"gap-" + index}>
                    …
                  </span>
                ) : (
                  <button
                    type="button"
                    key={"page-" + item}
                    className={item === currentPage ? "ie6site__pager-page ie6site__pager-page--on" : "ie6site__pager-page"}
                    aria-current={item === currentPage ? "page" : undefined}
                    onClick={() => goPage(item)}
                  >
                    {item}
                  </button>
                ),
              )}
              <button type="button" disabled={currentPage >= totalPages} onClick={() => goPage(currentPage + 1)}>
                下一页
              </button>
              <span className="ie6site__pager-total">共 {totalPages} 页</span>
            </div>
          ) : null}
        </div>
        <Sidebar actions={actions} />
      </div>
      <PageFooter actions={actions} />
    </div>
  );
}

/**
 * A deliberately period search portal for the IE6 skin. It shares the query
 * pipeline with the Chrome page but paints a 2001-style table-and-links SERP so
 * the skin does not collapse back into a modern rounded search box.
 */
export function Ie6SearchSite(props: SiteProps) {
  if (props.url.path === "/about") return <AboutPage actions={props.actions} />;
  if (props.url.path === "/find" || props.url.path === "/find/") return <ResultsPage {...props} />;
  return <HomePage actions={props.actions} />;
}
