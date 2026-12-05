import type { SiteProps } from "../engine/types";
import { LockIcon } from "../shell/icons";

const ROWS: Array<{ label: string; value: string }> = [
  { label: "启动时", value: "打开 BlockNet 首页" },
  { label: "搜索引擎", value: "BlockNet 搜索" },
  { label: "隐私和安全", value: "由管理员管理" },
  { label: "下载内容", value: "不允许" },
  { label: "退出", value: "不可用" },
];

export function ChromeSite({ url, state, actions }: SiteProps) {
  const page = url.path.replace(/^\/+/, "") || "settings";
  const layout = state.layout;

  const locked = (label: string) => {
    actions.apply({ kind: "glitch", intensity: 0.35, ms: 700 });
    actions.apply({ kind: "notice", text: "设置项 " + label + " 已被锁定。" });
  };

  return (
    <div className="settings">
      <header className="settings__top">
        <span className="settings__title">设置</span>
        <span className="settings__badge">管理员模式</span>
      </header>
      <p className="settings__banner">
        此页面由管理员锁定。系统设置不会被保存；界面布局是唯一可以更改的选项。
      </p>

      <section className="settings__section">
        <h2>界面布局</h2>
        <p className="settings__hint">
          两套浏览器外壳共用同一份受控网络内容。切换立即生效，并保存在本机。
        </p>
        <div className="settings__layout">
          <button
            type="button"
            className={"settings__layout-card" + (layout === "chrome" ? " settings__layout-card--on" : "")}
            aria-pressed={layout === "chrome"}
            onClick={() => actions.setLayout("chrome")}
          >
            <strong>Chrome 布局</strong>
            <span>现代标签页、地址栏与工具栏。默认布局。</span>
          </button>
          <button
            type="button"
            className={"settings__layout-card" + (layout === "ie6" ? " settings__layout-card--on" : "")}
            aria-pressed={layout === "ie6"}
            onClick={() => actions.setLayout("ie6")}
          >
            <strong>IE6 布局</strong>
            <span>2001 年的蓝色标题栏、经典菜单与状态栏。</span>
          </button>
        </div>
      </section>

      <section className="settings__section">
        <h2>{page === "version" ? "版本信息" : "常规"}</h2>
        {page === "version" ? (
          <dl className="settings__version">
            <dt>BlockNet</dt>
            <dd>1.0.0 (blocknet-build-1999)</dd>
            <dt>内核</dt>
            <dd>Chromium 内核（受控构建）</dd>
            <dt>用户</dt>
            <dd>guest</dd>
            <dt>会话</dt>
            <dd>#0001 · 不可关闭</dd>
          </dl>
        ) : (
          ROWS.map((row) => (
            <button key={row.label} className="settings__row" onClick={() => locked(row.label)}>
              <span className="settings__label">{row.label}</span>
              <span className="settings__value">{row.value}</span>
              <span className="settings__lock" aria-hidden="true">
                <LockIcon size={13} />
              </span>
            </button>
          ))
        )}
      </section>

      <section className="settings__section settings__section--muted">
        <h2>内部页面</h2>
        <div className="settings__links">
          <button className="link-button" onClick={() => actions.navigate("chrome://history")}>
            chrome://history
          </button>
          <button className="link-button" onClick={() => actions.navigate("chrome://version")}>
            chrome://version
          </button>
          <button className="link-button" onClick={() => actions.navigate("chrome://extensions")}>
            chrome://extensions
          </button>
          <button className="link-button" onClick={() => actions.navigate("blr://blockrooms.database")}>
            blr://blockrooms.database
          </button>
          <button className="link-button" onClick={() => actions.navigate("blr://blockrooms.forum")}>
            blr://blockrooms.forum
          </button>
        </div>
      </section>
    </div>
  );
}
