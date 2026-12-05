import { useState, type FormEvent, type ReactNode } from "react";
import type { SiteProps } from "../engine/types";
import { pathSegments, queryOf } from "../engine/url";
import {
  DEFAULT_FORUM_IDENTITY,
  FORUM_BOARDS,
  FORUM_RULES,
  authorLabel,
  boardById,
  boardForThread,
  boardThreadCount,
  boardThreads,
  countPosts,
  extractLevelNumber,
  formatForumDate,
  forumPermissions,
  forumUrl,
  isKnownBoard,
  loadForum,
  makeAuthor,
  newPostId,
  nextThreadId,
  nextThreadNumber,
  postsFor,
  relativeForumTime,
  repliesFor,
  saveForum,
  searchSnippet,
  searchThreads,
  sortThreads,
  visibleThreads,
  type ForumBoard,
  type ForumData,
  type ForumIdentity,
  type ForumPost,
  type ForumThread,
} from "../content/forum";
import { databaseRecordId } from "../content/database";
import { SearchIcon } from "../shell/icons";

type Navigate = (path: string) => void;

function avatarLetter(name: string): string {
  const first = Array.from(name.trim())[0];
  return first ? first.toUpperCase() : "?";
}

function postbitSerial(name: string): { joined: string; posts: number } {
  let seed = 0;
  for (const char of name) seed = (seed * 31 + (char.codePointAt(0) ?? 0)) % 100000;
  const year = 2004 + (seed % 9);
  const month = String((seed % 12) + 1).padStart(2, "0");
  const day = String((seed % 27) + 1).padStart(2, "0");
  return { joined: year + "-" + month + "-" + day, posts: 12 + (seed % 880) };
}

function ForumSearch({
  initial,
  onSearch,
}: {
  initial: string;
  onSearch: (query: string) => void;
}) {
  const [value, setValue] = useState(initial);
  return (
    <form
      className="forum-search"
      onSubmit={(event) => {
        event.preventDefault();
        const query = value.trim();
        if (query) onSearch(query);
      }}
    >
      <SearchIcon size={16} />
      <input
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="搜索标题、正文、作者或节点地址"
        aria-label="搜索论坛"
      />
      <button type="submit" className="forum-search__submit">
        搜索
      </button>
    </form>
  );
}

function ForumMasthead({ active, onNavigate }: { active: string; onNavigate: Navigate }) {
  return (
    <header className="forum__frame">
      <div className="forum__frame-head">
        <button type="button" className="forum__brand" onClick={() => onNavigate("/")}>
          <span className="forum__brand-mark" aria-hidden="true">
            B
          </span>
          <span className="forum__brand-copy">
            <strong>BLOCKROOMS 论坛</strong>
            <small>块室内部网络 · 旧式公告板 · 自 1999 年</small>
          </span>
        </button>
        <span className="forum__frame-address">blr://blockrooms.forum</span>
      </div>
      <nav className="forum__nav" aria-label="论坛版块">
        <button
          type="button"
          className={"forum__nav-link" + (active === "home" ? " is-active" : "")}
          onClick={() => onNavigate("/")}
        >
          首页
        </button>
        {FORUM_BOARDS.map((board) => (
          <button
            type="button"
            key={board.id}
            className={"forum__nav-link" + (active === board.id ? " is-active" : "")}
            onClick={() => onNavigate("/b/" + board.id)}
          >
            {board.name}
          </button>
        ))}
        <button
          type="button"
          className={"forum__nav-link" + (active === "rules" ? " is-active" : "")}
          onClick={() => onNavigate("/rules")}
        >
          版规
        </button>
        <button type="button" className="forum__nav-new" onClick={() => onNavigate("/new")}>
          + 发新帖
        </button>
      </nav>
    </header>
  );
}

function ThreadList({
  threads,
  data,
  onOpen,
  emptyText,
  query,
}: {
  threads: ForumThread[];
  data: ForumData;
  onOpen: (threadId: string) => void;
  emptyText: string;
  query?: string;
}) {
  if (!threads.length) return <div className="forum-empty">{emptyText}</div>;
  return (
    <div className="forum-thread-table">
      <div className="forum-thread-table__head" aria-hidden="true">
        <span>主题</span>
        <span>回复</span>
        <span>读取</span>
      </div>
      <div className="forum-thread-list">
        {threads.map((thread) => {
          const board = boardForThread(thread);
          const replies = repliesFor(data, thread.id);
          const last = replies.length ? replies[replies.length - 1] : thread.opening;
          return (
          <button
            type="button"
            className="forum-thread-row"
            key={thread.id}
            onClick={() => onOpen(thread.id)}
          >
            <span className="forum-thread-row__main">
              <span className="forum-thread-row__badges">
                {thread.pinned ? <em className="forum-badge forum-badge--pin">置顶</em> : null}
                {thread.locked ? <em className="forum-badge forum-badge--lock">锁定</em> : null}
                <em
                  className="forum-badge forum-badge--board"
                  style={{ borderLeftColor: board.accent }}
                >
                  {board.name}
                </em>
              </span>
              <span className="forum-thread-row__title">{thread.title}</span>
              {query ? (
                <span className="forum-thread-row__snippet">
                  {searchSnippet(thread, replies, query)}
                </span>
              ) : null}
              <span className="forum-thread-row__meta">
                {authorLabel(thread.author)} · {relativeForumTime(last.postedAt)} · 最后回复
              </span>
            </span>
            <span className="forum-thread-row__stats">
              <b>{replies.length}</b>
              <small>回复</small>
            </span>
            <span className="forum-thread-row__views">{thread.views} 读取</span>
          </button>
          );
        })}
      </div>
    </div>
  );
}

function PostCard({ post, floor }: { post: ForumPost; floor: number }) {
  const serial = postbitSerial(post.author.name);
  return (
    <article className="forum-post">
      <div className="forum-post__side">
        <div className="forum-post__avatar" aria-hidden="true">
          {avatarLetter(post.author.name)}
        </div>
        <div className="forum-post__author" title={authorLabel(post.author)}>
          {post.author.name}
        </div>
        <div className="forum-post__rank">
          {post.author.level ? "权限等级 " + post.author.level : "普通会员"}
        </div>
        <dl className="forum-post__info">
          <div>
            <dt>帖子</dt>
            <dd>{serial.posts}</dd>
          </div>
          <div>
            <dt>注册</dt>
            <dd>{serial.joined}</dd>
          </div>
          <div>
            <dt>IP</dt>
            <dd>{post.author.ip}</dd>
          </div>
        </dl>
      </div>
      <div className="forum-post__main">
        <div className="forum-post__bar">
          <span>发表于 {formatForumDate(post.postedAt)}</span>
          <span>#{floor}</span>
        </div>
        <div className="forum-post__body">{post.body}</div>
      </div>
    </article>
  );
}

function BoardTable({
  data,
  onOpenBoard,
  onOpenThread,
}: {
  data: ForumData;
  onOpenBoard: (boardId: string) => void;
  onOpenThread: (threadId: string) => void;
}) {
  return (
    <table className="forum-table forum-board-table">
      <thead>
        <tr>
          <th className="forum-board-table__icon" aria-hidden="true" />
          <th>版块</th>
          <th className="forum-board-table__num">主题</th>
          <th className="forum-board-table__num">帖子</th>
          <th className="forum-board-table__last">最后发表</th>
        </tr>
      </thead>
      <tbody>
        {FORUM_BOARDS.map((board) => {
          const threads = boardThreads(data, board.id);
          const postCount = threads.reduce(
            (total, item) => total + 1 + repliesFor(data, item.id).length,
            0,
          );
          const latest = [...threads].sort(
            (left, right) => Date.parse(right.updatedAt) - Date.parse(left.updatedAt),
          )[0];
          return (
            <tr key={board.id}>
              <td className="forum-board-table__icon">
                <span className="forum-folder" style={{ borderColor: board.accent }}>
                  <span style={{ background: board.accent }} />
                </span>
              </td>
              <td>
                <button
                  type="button"
                  className="forum-board-table__name"
                  onClick={() => onOpenBoard(board.id)}
                >
                  {board.name}
                </button>
                <div className="forum-board-table__desc">{board.description}</div>
              </td>
              <td className="forum-board-table__num">{threads.length}</td>
              <td className="forum-board-table__num">{postCount}</td>
              <td className="forum-board-table__last">
                {latest ? (
                  <>
                    <button
                      type="button"
                      className="forum-link forum-board-table__lastlink"
                      onClick={() => onOpenThread(latest.id)}
                    >
                      {latest.title}
                    </button>
                    <div className="forum-board-table__lastmeta">
                      {relativeForumTime(latest.updatedAt)} · {authorLabel(latest.author)}
                    </div>
                  </>
                ) : (
                  <span className="forum-board-table__lastmeta">还没有主题</span>
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function ForumLayout({
  active,
  onNavigate,
  aside,
  notice,
  children,
}: {
  active: string;
  onNavigate: Navigate;
  aside: ReactNode;
  notice: string;
  children: ReactNode;
}) {
  return (
    <div className="forum">
      <ForumMasthead active={active} onNavigate={onNavigate} />
      <div className="forum__body">
        <main className="forum__main">
          {notice ? (
            <div className="forum-notice" role="status">
              {notice}
            </div>
          ) : null}
          {children}
        </main>
        <aside className="forum__side">{aside}</aside>
      </div>
      <footer className="forum__foot">
        <span>BLR://BLOCKROOMS.FORUM · 1999–2026</span>
        <span>最佳浏览：IE 6.0 / 800×600 · 您是第 0001337 位访问者</span>
      </footer>
    </div>
  );
}

export function ForumSite({ url, actions }: SiteProps) {
  const [data, setData] = useState<ForumData>(() => loadForum());
  const [identityDraft, setIdentityDraft] = useState<ForumIdentity>(data.identity);
  const [identityOpen, setIdentityOpen] = useState(false);
  const [reply, setReply] = useState("");
  const [notice, setNotice] = useState("");
  const boardFromUrl = queryOf(url, "board");
  const [compose, setCompose] = useState({
    boardId: isKnownBoard(boardFromUrl) ? boardFromUrl : "levels",
    title: "",
    body: "",
  });

  const segments = pathSegments(url);
  const section = segments[0] ?? "";
  const board = section === "b" ? boardById(segments[1] ?? "") : undefined;
  const thread = section === "t" ? data.threads.find((item) => item.id === segments[1]) : undefined;
  const searchQuery = section === "search" ? queryOf(url, "q").trim() : "";
  const active = section === "b" || section === "t" ? board?.id ?? "" : section;

  function go(path: string) {
    actions.navigate(forumUrl(path));
  }

  function openThread(threadId: string) {
    go("/t/" + encodeURIComponent(threadId));
  }

  function persist(next: ForumData) {
    setData(next);
    saveForum(next);
  }

  function saveIdentity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const identity: ForumIdentity = {
      name: identityDraft.name.trim().slice(0, 24) || DEFAULT_FORUM_IDENTITY.name,
      level: identityDraft.level || DEFAULT_FORUM_IDENTITY.level,
      ip: identityDraft.ip.trim().slice(0, 32) || DEFAULT_FORUM_IDENTITY.ip,
    };
    persist({ ...data, identity });
    setIdentityOpen(false);
    setNotice("身份已更新。你的节点地址会随下一张贴公开。");
  }

  function submitThread(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = compose.title.trim();
    const body = compose.body.trim();
    if (title.length < 4) {
      setNotice("标题至少需要 4 个字。论坛不会替你补全。");
      return;
    }
    if (body.length < 10) {
      setNotice("正文至少需要 10 个字。空帖会被附件服务器吞掉。");
      return;
    }
    const boardId = isKnownBoard(compose.boardId) ? compose.boardId : "levels";
    const num = nextThreadNumber(data.threads);
    const id = nextThreadId(data.threads, num);
    const now = new Date().toISOString();
    const newThread: ForumThread = {
      id,
      num,
      boardId,
      title,
      author: makeAuthor(data.identity),
      postedAt: now,
      updatedAt: now,
      views: 0,
      opening: {
        id: newPostId("p"),
        author: makeAuthor(data.identity),
        postedAt: now,
        body,
      },
    };
    const level = extractLevelNumber(title + "\n" + body);
    if (level) newThread.level = level;
    persist({ ...data, threads: [newThread, ...data.threads] });
    go("/t/" + encodeURIComponent(id));
  }

  function submitReply(event: FormEvent<HTMLFormElement>, target: ForumThread) {
    event.preventDefault();
    if (target.locked) return;
    const body = reply.trim();
    if (body.length < 2) {
      setNotice("回复太短了。至少写两个字，或者直接离开。");
      return;
    }
    const now = new Date().toISOString();
    const newReply: ForumPost = {
      id: newPostId("p"),
      author: makeAuthor(data.identity),
      postedAt: now,
      body,
    };
    const updatedThread: ForumThread = { ...target, updatedAt: now };
    const nextThreads = data.threads.map((item) =>
      item.id === target.id ? updatedThread : item,
    );
    persist({
      ...data,
      threads: nextThreads,
      replies: {
        ...data.replies,
        [target.id]: [...repliesFor(data, target.id), newReply],
      },
    });
    setReply("");
    setNotice("回复已发布。如果帖子时间倒退，请刷新页面。");
  }

  const sidebar = (
    <>
      <div className="forum-card forum-status-card">
        <div className="forum-card__head">
          <h2>节点状态</h2>
          <span className="forum-led" aria-label="在线" />
        </div>
        <dl className="forum-status-list">
          <div>
            <dt>镜像</dt>
            <dd>NODE 12 / 稳定</dd>
          </div>
          <div>
            <dt>在线</dt>
            <dd>3 个节点</dd>
          </div>
          <div>
            <dt>外部索引</dt>
            <dd className="is-warn">未连接</dd>
          </div>
        </dl>
        <p className="forum-card__note">论坛时间由本地节点提供，可能与其他楼层不一致。</p>
      </div>

      <div className="forum-card">
        <div className="forum-card__head">
          <h2>版块</h2>
          <span className="forum-card__code">5 BOARDS</span>
        </div>
        <div className="forum-board-list">
          {FORUM_BOARDS.map((item) => (
            <button
              type="button"
              key={item.id}
              className="forum-board-link"
              onClick={() => go("/b/" + item.id)}
            >
              <span className="forum-board-link__code" style={{ color: item.accent }}>
                {item.code}
              </span>
              <span className="forum-board-link__name">{item.name}</span>
              <span className="forum-board-link__count">{boardThreadCount(data, item.id)}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="forum-card forum-identity-card">
        <div className="forum-card__head">
          <h2>当前身份</h2>
          <button
            type="button"
            className="forum-link"
            onClick={() => {
              if (identityOpen) {
                setIdentityOpen(false);
              } else {
                setIdentityDraft(data.identity);
                setIdentityOpen(true);
              }
            }}
          >
            {identityOpen ? "收起" : "修改"}
          </button>
        </div>
        <div className="forum-identity__name">{authorLabel(makeAuthor(data.identity))}</div>
        <div className="forum-identity__ip">节点地址：{data.identity.ip}</div>
        {identityOpen ? (
          <form className="forum-identity-form" onSubmit={saveIdentity}>
            <label>
              <span>显示名</span>
              <input
                value={identityDraft.name}
                maxLength={24}
                onChange={(event) =>
                  setIdentityDraft((current) => ({ ...current, name: event.target.value }))
                }
              />
            </label>
            <label>
              <span>权限等级</span>
              <select
                value={identityDraft.level}
                onChange={(event) =>
                  setIdentityDraft((current) => ({ ...current, level: event.target.value }))
                }
              >
                {forumPermissions().map((level) => (
                  <option value={level} key={level}>
                    {level}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>节点地址</span>
              <input
                value={identityDraft.ip}
                maxLength={32}
                onChange={(event) =>
                  setIdentityDraft((current) => ({ ...current, ip: event.target.value }))
                }
              />
            </label>
            <div className="forum-identity-form__actions">
              <button type="submit" className="forum-btn forum-btn--primary">
                保存
              </button>
              <button type="button" className="forum-btn" onClick={() => setIdentityOpen(false)}>
                取消
              </button>
            </div>
          </form>
        ) : null}
      </div>

      <div className="forum-card forum-rules-mini">
        <div className="forum-card__head">
          <h2>版规摘要</h2>
        </div>
        <p>发帖即公开节点地址。不要相信楼层号。遇到乱码，保留原帖。</p>
        <button type="button" className="forum-link" onClick={() => go("/rules")}>
          查看完整版规 →
        </button>
      </div>
    </>
  );

  function layout(pageActive: string, children: ReactNode) {
    return (
      <ForumLayout
        active={pageActive}
        onNavigate={go}
        aside={sidebar}
        notice={notice}
      >
        {children}
      </ForumLayout>
    );
  }

  function renderHome() {
    const all = sortThreads(visibleThreads(data));
    const pinned = all.filter((item) => item.pinned);
    const latest = all.filter((item) => !item.pinned);
    return layout(
      "home",
      <>
        <section className="forum-hero">
          <div className="forum-hero__copy">
            <p className="forum-kicker">NODE 12 // PUBLIC CHANNEL</p>
            <h1>块室论坛</h1>
            <p>
              一个给流浪者、档案员和前哨站用的旧式论坛。这里不保证帖子按时间排列，
              也不保证你看到的是同一个楼层。
            </p>
          </div>
          <div className="forum-hero__stats">
            <span>
              <b>{visibleThreads(data).length}</b>
              <small>主题</small>
            </span>
            <span>
              <b>{countPosts(data)}</b>
              <small>帖子</small>
            </span>
            <span>
              <b>3</b>
              <small>在线</small>
            </span>
          </div>
        </section>

        <ForumSearch
          initial=""
          onSearch={(query) => go("/search?q=" + encodeURIComponent(query))}
        />

        <div className="forum-section-head">
          <h2>版块列表</h2>
          <span>共 {FORUM_BOARDS.length} 个版块</span>
        </div>
        <BoardTable
          data={data}
          onOpenBoard={(boardId) => go("/b/" + boardId)}
          onOpenThread={openThread}
        />
        <div className="forum-statsbar">
          <span>
            主题总数 <b>{visibleThreads(data).length}</b>
          </span>
          <span>
            帖子总数 <b>{countPosts(data)}</b>
          </span>
          <span>
            会员总数 <b>137</b>
          </span>
          <span>
            今日发帖 <b>3</b>
          </span>
          <span>
            当前在线 <b>3</b>
          </span>
        </div>

        <div className="forum-section-head">
          <h2>置顶公告</h2>
          <span>论坛维护组 / 档案室</span>
        </div>
        <ThreadList
          threads={pinned}
          data={data}
          onOpen={openThread}
          emptyText="置顶公告位是空的。这通常不是好事。"
        />

        <div className="forum-section-head">
          <h2>最新讨论</h2>
          <span>{latest.length} 个主题</span>
        </div>
        <ThreadList
          threads={latest}
          data={data}
          onOpen={openThread}
          emptyText="还没有人发帖。第一个说话的人会被记录。"
        />
      </>,
    );
  }

  function renderBoard(target: ForumBoard) {
    const threads = boardThreads(data, target.id);
    const postCount = threads.reduce(
      (total, item) => total + 1 + repliesFor(data, item.id).length,
      0,
    );
    return layout(
      target.id,
      <>
        <div className="forum-heading">
          <p className="forum-kicker">BOARD {target.code}</p>
          <h1>{target.name}</h1>
          <p>{target.description}</p>
        </div>
        <div className="forum-toolbar">
          <span>
            {threads.length} 个主题 · {postCount} 条帖子
          </span>
          <button
            type="button"
            className="forum-btn forum-btn--primary"
            onClick={() => go("/new?board=" + target.id)}
          >
            + 发新帖
          </button>
        </div>
        <ThreadList
          threads={threads}
          data={data}
          onOpen={openThread}
          emptyText="这个版块还没有主题。你可以成为第一个留下节点地址的人。"
        />
      </>,
    );
  }

  function renderThread(target: ForumThread) {
    if (target.hidden) {
      return (
        <div className="forum forum--void">
          <div className="forum-void">
            <p className="forum-kicker">BLR://BLOCKROOMS.FORUM/T/0000</p>
            <h1>这条帖子不存在。</h1>
            <p>
              如果你能看到它，说明你访问了一个没有被分配出去的帖子编号。
              请返回上一页，并且不要告诉别人你看见了什么。
            </p>
            <button type="button" className="forum-btn forum-btn--primary" onClick={() => go("/")}>
              返回论坛首页
            </button>
          </div>
        </div>
      );
    }
    const targetBoard = boardForThread(target);
    const posts = postsFor(data, target);
    return layout(
      targetBoard.id,
      <>
        <div className="forum-crumb">
          <span className="forum-crumb__label">您的位置：</span>
          <button type="button" className="forum-link" onClick={() => go("/")}>
            论坛首页
          </button>
          <span className="forum-crumb__sep">›</span>
          <button
            type="button"
            className="forum-link"
            onClick={() => go("/b/" + targetBoard.id)}
          >
            {targetBoard.name}
          </button>
          <span className="forum-crumb__sep">›</span>
          <span className="forum-crumb__current">{target.title}</span>
        </div>

        <hr className="forum-rule" />
        <div className="forum-thread__template">
          <div>
            {targetBoard.name} - {target.title}
          </div>
          <div>论坛帖 #{target.num}</div>
        </div>
        <hr className="forum-rule" />

        <div className="forum-thread__head">
          <div>
            <h1>{target.title}</h1>
            <div className="forum-thread__meta">
              <span>作者 {authorLabel(target.author)}</span>
              <span>发布于 {formatForumDate(target.postedAt)}</span>
              <span>IP地址: {target.author.ip}</span>
              <span>{target.views} 次读取</span>
            </div>
          </div>
          <div className="forum-thread__badges">
            {target.pinned ? <em className="forum-badge forum-badge--pin">置顶</em> : null}
            {target.locked ? <em className="forum-badge forum-badge--lock">锁定</em> : null}
          </div>
        </div>

        {target.level ? (
          <button
            type="button"
            className="forum-btn forum-btn--database"
            onClick={() =>
              actions.navigate("blr://blockrooms.database?record=" + databaseRecordId(target.level ?? ""))
            }
          >
            打开 LEVEL {target.level} 档案 →
          </button>
        ) : null}

        <div className="forum-posts">
          {posts.map((post, index) => (
            <PostCard post={post} floor={index + 1} key={post.id} />
          ))}
        </div>

        {target.locked ? (
          <div className="forum-locked">
            <strong>本帖已锁定。</strong>
            <span>版主没有留下解锁时间。你可以继续阅读，但不能回复。</span>
          </div>
        ) : (
          <form className="forum-reply" onSubmit={(event) => submitReply(event, target)}>
            <div className="forum-reply__head">
              <span>以 {authorLabel(makeAuthor(data.identity))} 回复</span>
              <span>节点地址：{data.identity.ip}</span>
            </div>
            <textarea
              name="reply"
              value={reply}
              onChange={(event) => setReply(event.target.value)}
              rows={5}
              maxLength={4000}
              placeholder="回复前确认你还在同一层。不要贴出可识别的前室信息。"
            />
            <div className="forum-reply__foot">
              <span>发帖即公开节点地址。</span>
              <button type="submit" className="forum-btn forum-btn--primary">
                发表回复
              </button>
            </div>
          </form>
        )}
      </>,
    );
  }

  function renderNew() {
    const selected = boardById(compose.boardId) ?? FORUM_BOARDS[0];
    return layout(
      "new",
      <>
        <div className="forum-heading">
          <p className="forum-kicker">COMPOSE // NEW THREAD</p>
          <h1>发表新帖</h1>
          <p>
            帖子会公开你的节点地址。标题请写清楚层级或主题；不要给未编号的层级起名字。
          </p>
        </div>
        <form className="forum-compose" onSubmit={submitThread}>
          <label className="forum-field">
            <span>版块</span>
            <select
              name="board"
              value={compose.boardId}
              onChange={(event) =>
                setCompose((current) => ({ ...current, boardId: event.target.value }))
              }
            >
              {FORUM_BOARDS.map((item) => (
                <option value={item.id} key={item.id}>
                  {item.name} {item.code}
                </option>
              ))}
            </select>
          </label>
          <label className="forum-field">
            <span>标题</span>
            <input
              name="title"
              value={compose.title}
              maxLength={120}
              onChange={(event) =>
                setCompose((current) => ({ ...current, title: event.target.value }))
              }
              placeholder="例如：关于BlockLevel 11新旧档案不一的问题"
            />
          </label>
          <label className="forum-field">
            <span>正文</span>
            <textarea
              name="body"
              value={compose.body}
              rows={10}
              maxLength={8000}
              onChange={(event) =>
                setCompose((current) => ({ ...current, body: event.target.value }))
              }
              placeholder="写下你看到的、听到的、数过的。不要写你猜的。"
            />
          </label>
          <div className="forum-compose__foot">
            <span>
              发布到 <strong>{selected.name}</strong> · 身份{" "}
              {authorLabel(makeAuthor(data.identity))} · 节点 {data.identity.ip}
            </span>
            <button type="submit" className="forum-btn forum-btn--primary">
              发布主题
            </button>
          </div>
        </form>
      </>,
    );
  }

  function renderSearch() {
    const results = searchThreads(data, searchQuery);
    return layout(
      "search",
      <>
        <div className="forum-heading">
          <p className="forum-kicker">SEARCH // INDEX 12</p>
          <h1>搜索论坛</h1>
          <p>只搜索当前镜像里的帖子。已删除的回复不在索引中。</p>
        </div>
        <ForumSearch
          initial={searchQuery}
          onSearch={(query) => go("/search?q=" + encodeURIComponent(query))}
        />
        <p className="forum-search__summary">
          {searchQuery
            ? "在 " + visibleThreads(data).length + " 个主题中找到 " + results.length + " 条结果"
            : "输入关键词开始搜索。"}
        </p>
        {searchQuery ? (
          <ThreadList
            threads={results}
            data={data}
            onOpen={openThread}
            emptyText={"没有找到包含「" + searchQuery + "」的帖子。"}
            query={searchQuery}
          />
        ) : null}
      </>,
    );
  }

  function renderRules() {
    return layout(
      "rules",
      <>
        <div className="forum-heading">
          <p className="forum-kicker">RULES // REV 12</p>
          <h1>论坛版规</h1>
          <p>最后修订：2026-11-25。修订者没有留下名字。</p>
        </div>
        <ol className="forum-rules-list">
          {FORUM_RULES.map((rule, index) => (
            <li key={rule}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <p>{rule}</p>
            </li>
          ))}
        </ol>
        <div className="forum-locked">
          <strong>版规不会阻止任何事。</strong>
          <span>它只是记录你本来就知道的事。</span>
        </div>
      </>,
    );
  }

  function renderMissing() {
    return layout(
      "",
      <>
        <div className="forum-heading">
          <p className="forum-kicker">404 // NODE 12</p>
          <h1>这个页面不在了</h1>
          <p>版块可能已被合并，帖子可能被移入回收站，或者你输入了一个不该存在的地址。</p>
        </div>
        <button type="button" className="forum-btn forum-btn--primary" onClick={() => go("/")}>
          返回论坛首页
        </button>
      </>,
    );
  }

  if (!section) return renderHome();
  if (section === "b") return board ? renderBoard(board) : renderMissing();
  if (section === "t") return thread ? renderThread(thread) : renderMissing();
  if (section === "new") return renderNew();
  if (section === "search") return renderSearch();
  if (section === "rules") return renderRules();
  return renderMissing();
}
