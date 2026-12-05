import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { Actions, EngineState, ParsedUrl, SiteDefinition, TabState } from "../engine/types";
import { parseUrl } from "../engine/url";
import { DirectorPanel } from "../director/DirectorPanel";
import { FakeCursor } from "./FakeCursor";
import { GlitchLayer } from "./GlitchLayer";
import {
  IeBackIcon,
  IeFavoritesIcon,
  IeForwardIcon,
  IeGlobeIcon,
  IeHistoryIcon,
  IeHomeIcon,
  IeLockIcon,
  IeMailIcon,
  IePrintIcon,
  IeRefreshIcon,
  IeSearchIcon,
  IeStopIcon,
} from "./Ie6Icons";
import { Overlay } from "./Overlay";
import { ShellViewport } from "./ShellViewport";
import { SiteFavicon } from "./siteIcons";

type Props = {
  state: EngineState;
  actions: Actions;
  tab: TabState;
  parsed: ParsedUrl;
  site: SiteDefinition;
};

type MenuItem = {
  label?: string;
  run?: () => void;
  disabled?: boolean;
  checked?: boolean;
  hint?: string;
  separator?: boolean;
};

type Menu = { id: string; label: string; items: MenuItem[] };

function useStatusToast(state: EngineState): string | null {
  const [toast, setToast] = useState<{ key: number; text: string } | null>(null);

  useEffect(() => {
    if (!state.notice) {
      setToast(null);
      return;
    }
    setToast({ key: state.noticeKey, text: state.notice });
    const timer = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timer);
  }, [state.notice, state.noticeKey]);

  return toast?.text ?? null;
}

function WindowButtons() {
  const bridge = window.blockroomsBridge;
  if (!bridge || !bridge.isDesktop) return null;
  return (
    <div className="ie6-titlebar__buttons">
      <button type="button" aria-label="最小化" title="最小化" onClick={() => bridge.windowControls.minimize()}>
        <span aria-hidden="true">_</span>
      </button>
      <button
        type="button"
        aria-label="最大化"
        title="最大化 / 还原"
        onClick={() => bridge.windowControls.toggleMaximize()}
      >
        <span aria-hidden="true">□</span>
      </button>
      <button
        type="button"
        className="ie6-titlebar__close"
        aria-label="关闭"
        title="关闭"
        onClick={() => bridge.windowControls.close()}
      >
        <span aria-hidden="true">×</span>
      </button>
    </div>
  );
}

/**
 * The Blockrooms computer's pastiche of Internet Explorer 6: blue title bar,
 * menu bar, classic toolbar, "地址(D)" combo, links row and a real status bar.
 * It shares every page with the Chrome shell; only the browser furniture
 * changes, so both layouts stay in sync.
 */
export function Ie6Shell({ state, actions, tab, parsed, site }: Props) {
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const addressRef = useRef<HTMLInputElement>(null);
  const toast = useStatusToast(state);

  useEffect(() => {
    if (!openMenu) return;
    const close = (event: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setOpenMenu(null);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenMenu(null);
    };
    window.addEventListener("pointerdown", close);
    window.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("pointerdown", close);
      window.removeEventListener("keydown", escape);
    };
  }, [openMenu]);

  const bridge = window.blockroomsBridge;
  const load = state.loading?.tabId === state.activeId ? state.loading : null;
  const locked = state.lockedUntil > Date.now();
  const canBack = tab.index > 0;
  const canForward = tab.index < tab.history.length - 1;
  const loadingHost = load ? parseUrl(load.url).host || parseUrl(load.url).normalized : "";

  const run = (fn: () => void) => () => {
    setOpenMenu(null);
    fn();
  };

  const defaultFavorites: MenuItem[] = [
    { label: "块室数据库", run: run(() => actions.navigate("blr://blockrooms.database")) },
    { label: "块室论坛", run: run(() => actions.navigate("blr://blockrooms.forum")) },
  ];
  const userFavorites: MenuItem[] = state.bookmarks
    .filter(
      (bookmark) =>
        bookmark.url !== "http://blocknet.search/" &&
        bookmark.url !== "blr://blockrooms.database" &&
        bookmark.url !== "blr://blockrooms.forum",
    )
    .slice(0, 10)
    .map((bookmark) => ({
      label: bookmark.title,
      hint: bookmark.url,
      run: run(() => actions.navigate(bookmark.url)),
    }));

  const menus: Menu[] = [
    {
      id: "file",
      label: "文件(F)",
      items: [
        { label: "新建标签页", hint: "Ctrl+T", run: run(() => actions.newTab()) },
        {
          label: "打开地址...",
          hint: "Ctrl+L",
          run: run(() => {
            addressRef.current?.focus();
            addressRef.current?.select();
          }),
        },
        { label: "关闭标签页", run: run(() => actions.closeTab(state.activeId)) },
        { separator: true },
        { label: "打印...", hint: "Ctrl+P", run: run(() => actions.apply({ kind: "notice", text: "没有可用的打印机。" })) },
        {
          label: "退出",
          run: run(() => {
            if (bridge?.isDesktop) bridge.windowControls.close();
            else actions.apply({ kind: "notice", text: "无法关闭受控窗口。" });
          }),
        },
      ],
    },
    {
      id: "edit",
      label: "编辑(E)",
      items: [
        { label: "撤销", disabled: true },
        { label: "剪切", disabled: true },
        { label: "复制", disabled: true },
        { label: "粘贴", disabled: true },
        { separator: true },
        {
          label: "全选",
          run: run(() => {
            addressRef.current?.focus();
            addressRef.current?.select();
          }),
        },
      ],
    },
    {
      id: "view",
      label: "查看(V)",
      items: [
        { label: "刷新", hint: "F5", run: run(actions.reload) },
        { label: "停止", hint: "Esc", disabled: !load, run: run(actions.stopLoading) },
        { separator: true },
        {
          label: "收藏栏",
          checked: state.bookmarksBar,
          run: run(actions.toggleBookmarksBar),
        },
        { separator: true },
        {
          label: "IE6 布局",
          checked: state.layout === "ie6",
          run: run(() => actions.setLayout("ie6")),
        },
        {
          label: "Chrome 布局",
          checked: state.layout === "chrome",
          run: run(() => actions.setLayout("chrome")),
        },
      ],
    },
    {
      id: "favorites",
      label: "收藏(A)",
      items: [
        {
          label: "添加到收藏夹...",
          hint: "Ctrl+D",
          run: run(() => actions.toggleBookmark(tab.url, tab.title)),
        },
        { label: "整理收藏夹...", run: run(() => actions.navigate("chrome://bookmarks")) },
        { separator: true },
        ...defaultFavorites,
        ...(userFavorites.length ? [{ separator: true }, ...userFavorites] : []),
      ],
    },
    {
      id: "tools",
      label: "工具(T)",
      items: [
        { label: "Internet 选项...", run: run(() => actions.navigate("chrome://settings")) },
        { separator: true },
        {
          label: "导演面板",
          hint: "F2",
          checked: state.director,
          run: run(actions.toggleDirector),
        },
        { label: "启用声音", run: run(actions.unlockAudio) },
        { separator: true },
        {
          label: "切换到 Chrome 布局",
          run: run(() => actions.setLayout("chrome")),
        },
      ],
    },
    {
      id: "help",
      label: "帮助(H)",
      items: [
        {
          label: "关于 BlockNet",
          run: run(() =>
            actions.apply({
              kind: "overlay",
              overlay: {
                kind: "message",
                title: "关于 BlockNet",
                body: "BlockNet 6.0 · 受控网络浏览器。仅连接到块室数据库与块室论坛。",
                ms: 4200,
              },
            }),
          ),
        },
        { label: "关于 Blockrooms", run: run(() => actions.navigate("blr://blockrooms.forum")) },
      ],
    },
  ];

  const statusText = load
    ? "正在打开 " + (loadingHost || "网页") + "..."
    : locked
      ? "地址栏已锁定"
      : toast || (state.paused ? "已暂停" : "完成");

  const toolbar: Array<{ label: string; icon: ReactNode; disabled?: boolean; onClick: () => void; title?: string }> = [
    { label: "后退", icon: <IeBackIcon />, disabled: !canBack, onClick: actions.back, title: "后退 (Alt+←)" },
    { label: "前进", icon: <IeForwardIcon />, disabled: !canForward, onClick: actions.forward, title: "前进 (Alt+→)" },
    { label: "停止", icon: <IeStopIcon />, disabled: !load, onClick: actions.stopLoading, title: "停止" },
    { label: "刷新", icon: <IeRefreshIcon />, onClick: actions.reload, title: "刷新 (F5)" },
    { label: "主页", icon: <IeHomeIcon />, onClick: () => actions.navigate("http://blocknet.search/"), title: "主页" },
    { label: "搜索", icon: <IeSearchIcon />, onClick: () => actions.navigate("http://blocknet.search/"), title: "搜索" },
    {
      label: "收藏夹",
      icon: <IeFavoritesIcon />,
      onClick: () => setOpenMenu(openMenu === "favorites" ? null : "favorites"),
      title: "收藏夹",
    },
    {
      label: "历史",
      icon: <IeHistoryIcon />,
      onClick: () => actions.apply({ kind: "notice", text: "没有可显示的历史记录。" }),
      title: "历史",
    },
    { label: "邮件", icon: <IeMailIcon />, onClick: () => actions.apply({ kind: "notice", text: "邮件客户端不可用。" }), title: "邮件" },
    { label: "打印", icon: <IePrintIcon />, onClick: () => actions.apply({ kind: "notice", text: "没有可用的打印机。" }), title: "打印" },
  ];

  return (
    <div className={"shell shell--ie6" + (state.paused ? " shell--paused" : "")} data-layout="ie6">
      <div className="ie6-titlebar">
        <span className="ie6-titlebar__icon">
          <SiteFavicon name={tab.favicon} size={16} />
        </span>
        <span className="ie6-titlebar__title">{tab.title} - Microsoft Internet Explorer</span>
        <WindowButtons />
      </div>

      <div className="ie6-menubar" ref={menuRef}>
        {menus.map((menu) => (
          <div className="ie6-menubar__item" key={menu.id}>
            <button
              type="button"
              className={"ie6-menubar__button" + (openMenu === menu.id ? " ie6-menubar__button--open" : "")}
              aria-haspopup="menu"
              aria-expanded={openMenu === menu.id}
              onClick={() => setOpenMenu(openMenu === menu.id ? null : menu.id)}
              onMouseEnter={() => {
                if (openMenu) setOpenMenu(menu.id);
              }}
            >
              {menu.label}
            </button>
            {openMenu === menu.id ? (
              <div className="ie6-menu" role="menu">
                {menu.items.map((item, index) =>
                  item.separator ? (
                    <div className="ie6-menu__sep" key={"sep" + index} />
                  ) : (
                    <button
                      type="button"
                      role="menuitem"
                      key={(item.label || "") + index}
                      className={"ie6-menu__item" + (item.checked ? " ie6-menu__item--checked" : "")}
                      disabled={item.disabled}
                      title={item.hint}
                      onClick={item.run}
                    >
                      <span className="ie6-menu__check" aria-hidden="true">
                        {item.checked ? "✓" : ""}
                      </span>
                      <span className="ie6-menu__label">{item.label}</span>
                      {item.hint ? <span className="ie6-menu__hint">{item.hint}</span> : null}
                    </button>
                  ),
                )}
              </div>
            ) : null}
          </div>
        ))}
        <span className="ie6-menubar__spacer" />
        <span className="ie6-menubar__brand">BlockNet 6.0</span>
      </div>

      <div className="ie6-toolbar">
        {toolbar.map((item, index) => (
          <div className="ie6-toolbar__group" key={item.label}>
            {index === 5 || index === 8 ? <span className="ie6-toolbar__sep" aria-hidden="true" /> : null}
            <button
              type="button"
              className="ie6-toolbar__button"
              disabled={item.disabled}
              title={item.title || item.label}
              aria-label={item.label}
              onClick={item.onClick}
            >
              <span className="ie6-toolbar__icon">{item.icon}</span>
              <span className="ie6-toolbar__label">{item.label}</span>
            </button>
          </div>
        ))}
      </div>

      <div className="ie6-addressbar">
        <label className="ie6-addressbar__label" htmlFor="ie6-address">
          地址(D)
        </label>
        <div className={"ie6-addressbar__combo" + (locked ? " ie6-addressbar__combo--locked" : "")}>
          <span className="ie6-addressbar__favicon">
            <SiteFavicon name={tab.favicon} size={16} />
          </span>
          <input
            id="ie6-address"
            ref={addressRef}
            className="ie6-addressbar__input"
            value={state.address}
            disabled={locked}
            spellCheck={false}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            inputMode="url"
            enterKeyHint="go"
            aria-label="地址栏"
            placeholder="输入地址"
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
            className="ie6-addressbar__dropdown"
            aria-label="地址下拉"
            title="地址下拉"
            onClick={() => addressRef.current?.focus()}
          >
            <span aria-hidden="true">▼</span>
          </button>
        </div>
        <button type="button" className="ie6-button ie6-addressbar__go" onClick={actions.submit} disabled={locked}>
          转到
        </button>
      </div>

      <div className="ie6-links">
        <span className="ie6-links__label">链接</span>
        <button type="button" className="ie6-links__item" onClick={() => actions.navigate("blr://blockrooms.database")}>
          块室数据库
        </button>
        <span className="ie6-links__sep" aria-hidden="true" />
        <button type="button" className="ie6-links__item" onClick={() => actions.navigate("blr://blockrooms.forum")}>
          块室论坛
        </button>
        {locked ? <span className="ie6-links__locked">已锁定</span> : null}
      </div>

      <ShellViewport state={state} actions={actions} tab={tab} parsed={parsed} site={site} />

      <div className="ie6-statusbar" role="status" aria-live="polite">
        <div className="ie6-statusbar__pane ie6-statusbar__pane--status">
          {load ? (
            <span className="ie6-progress" aria-hidden="true">
              <span className="ie6-progress__bar" />
            </span>
          ) : null}
          <span className="ie6-statusbar__text">{statusText}</span>
        </div>
        <div className="ie6-statusbar__pane ie6-statusbar__pane--zone">
          <IeLockIcon size={13} />
          <span>受控网络</span>
        </div>
        <div className="ie6-statusbar__pane ie6-statusbar__pane--internet">
          <IeGlobeIcon size={14} />
          <span>Internet</span>
        </div>
      </div>

      {state.overlay ? <Overlay overlay={state.overlay} token={state.overlayUntil} /> : null}
      {state.glitchUntil > 0 ? <GlitchLayer intensity={state.glitchIntensity} /> : null}
      {state.fakeCursor ? <FakeCursor /> : null}
      {state.director ? <DirectorPanel state={state} actions={actions} /> : null}
    </div>
  );
}
