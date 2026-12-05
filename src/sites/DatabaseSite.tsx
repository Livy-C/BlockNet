import { useState } from "react";
import type { SiteProps } from "../engine/types";
import { queryOf } from "../engine/url";
import {
  DATABASE_RECORDS,
  DATABASE_STATUS_LABEL,
  getDatabaseRecord,
  type DatabaseRecord,
  type DatabaseStatus,
} from "../content/database";

type StatusFilter = "all" | DatabaseStatus;

const STATUS_FILTERS: Array<{ id: StatusFilter; label: string }> = [
  { id: "all", label: "全部" },
  { id: "stable", label: "稳定" },
  { id: "unverified", label: "未校验" },
  { id: "conflict", label: "冲突" },
  { id: "lost", label: "遗失" },
];

function statusCount(status: DatabaseStatus): number {
  return DATABASE_RECORDS.filter((record) => record.status === status).length;
}

function recordClasses(record: DatabaseRecord): string {
  return "database__list-item database__list-item--" + record.status;
}

function RecordDetail({
  record,
  onRecord,
  onNavigate,
}: {
  record: DatabaseRecord;
  onRecord: (id: string) => void;
  onNavigate: (url: string) => void;
}) {
  const related = record.related
    .map((id) => getDatabaseRecord(id))
    .filter((item): item is DatabaseRecord => Boolean(item));

  return (
    <article className="database__record">
      <div className="database__crumb">
        档案索引 <span>/</span> {record.label} <span>/</span> {record.title}
      </div>

      <div className="database__record-head">
        <div>
          <div className="database__record-code">{record.code}</div>
          <h2>{record.title}</h2>
          <p className="database__record-alias">{record.aliases.join(" · ")}</p>
        </div>
        <span className={"database__status database__status--" + record.status}>
          {DATABASE_STATUS_LABEL[record.status]}
        </span>
      </div>

      <dl className="database__facts">
        <div>
          <dt>危险等级</dt>
          <dd>{record.risk}</dd>
        </div>
        <div>
          <dt>存活概率</dt>
          <dd>{record.survival}</dd>
        </div>
        <div>
          <dt>已记录房间</dt>
          <dd>{record.rooms}</dd>
        </div>
        <div>
          <dt>首次归档</dt>
          <dd>{record.firstSeen}</dd>
        </div>
      </dl>

      <p className="database__summary">{record.summary}</p>

      <div className="database__prose">
        {record.body.map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
      </div>

      <section className="database__section">
        <h3>生存守则</h3>
        <ul className="database__rules">
          {record.rules.map((rule, index) => (
            <li key={index}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              {rule}
            </li>
          ))}
        </ul>
      </section>

      {related.length > 0 ? (
        <section className="database__section">
          <h3>交叉引用</h3>
          <div className="database__links">
            {related.map((item) => (
              <button
                type="button"
                key={item.id}
                className="database__record-link"
                onClick={() => onRecord(item.id)}
              >
                <span>{item.label}</span>
                {item.title}
              </button>
            ))}
          </div>
        </section>
      ) : null}

      {record.sources.length > 0 ? (
        <section className="database__section">
          <h3>来源</h3>
          <div className="database__sources">
            {record.sources.map((source) => (
              <button
                type="button"
                key={source.url}
                className="database__source-link"
                onClick={() => onNavigate(source.url)}
              >
                {source.label} <span aria-hidden="true">↗</span>
              </button>
            ))}
          </div>
        </section>
      ) : null}

      <div className="database__record-foot">
        <span>最后校对：{record.updated}</span>
        <span>只读副本 · 未经档案室复核</span>
      </div>
    </article>
  );
}

function MissingRecord({ requested, onBack }: { requested: string; onBack: () => void }) {
  return (
    <div className="database__missing">
      <div className="database__record-code">BL-??</div>
      <h2>没有这条档案</h2>
      <p>
        记录编号「{requested}」不在本地镜像里。可能还没有被归档，也可能被从索引里删掉了。
      </p>
      <button type="button" className="database__back" onClick={onBack}>
        返回 LEVEL 0
      </button>
    </div>
  );
}

export function DatabaseSite({ url, actions }: SiteProps) {
  const requested = queryOf(url, "record").trim();
  const selected = requested ? getDatabaseRecord(requested) : DATABASE_RECORDS[0];
  const [filter, setFilter] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");

  const needle = filter.trim().toLowerCase();
  const rows = DATABASE_RECORDS.filter((record) => {
    if (status !== "all" && record.status !== status) return false;
    if (!needle) return true;
    const haystack = [record.code, record.label, record.title, record.summary, ...record.aliases]
      .join(" ")
      .toLowerCase();
    return haystack.includes(needle);
  });

  const goRecord = (id: string) => actions.navigate("blr://blockrooms.database?record=" + id);
  const goBase = () => actions.navigate("blr://blockrooms.database");

  return (
    <div className="database">
      <header className="database__masthead">
        <div className="database__brand">
          <span className="database__glyph" aria-hidden="true">
            {Array.from({ length: 9 }, (_, index) => (
              <i key={index} />
            ))}
          </span>
          <div>
            <b>BLOCKROOMS</b>
            <span>DATABASE / 块室数据库</span>
          </div>
          <span className="database__tag">LOCAL MIRROR</span>
        </div>
        <div className="database__node">
          <span className="database__pulse" aria-hidden="true" />
          NODE 12 · READ ONLY
        </div>
      </header>

      <section className="database__hero">
        <div className="database__hero-copy">
          <span className="database__kicker">ARCHIVE // 1999—2026</span>
          <h1>块室数据库</h1>
          <p>记录每一层，直到你忘记来时的路。</p>
        </div>
        <dl className="database__hero-stats">
          <div>
            <dt>档案</dt>
            <dd>{String(DATABASE_RECORDS.length).padStart(2, "0")}</dd>
          </div>
          <div>
            <dt>稳定</dt>
            <dd>{String(statusCount("stable")).padStart(2, "0")}</dd>
          </div>
          <div>
            <dt>未校验</dt>
            <dd>{String(statusCount("unverified")).padStart(2, "0")}</dd>
          </div>
          <div>
            <dt>异常</dt>
            <dd>{String(statusCount("conflict") + statusCount("lost")).padStart(2, "0")}</dd>
          </div>
        </dl>
      </section>

      <div className="database__grid">
        <aside className="database__index">
          <div className="database__index-head">
            索引 <span>INDEX</span>
          </div>

          <label className="database__filter">
            <span aria-hidden="true">⌕</span>
            <input
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              placeholder="检索层号、别名或现象"
              autoComplete="off"
              spellCheck={false}
              aria-label="检索档案"
            />
          </label>

          <div className="database__tabs" role="group" aria-label="按状态筛选">
            {STATUS_FILTERS.map((item) => (
              <button
                type="button"
                key={item.id}
                className={"database__tab" + (status === item.id ? " database__tab--active" : "")}
                aria-pressed={status === item.id}
                onClick={() => setStatus(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="database__list">
            {rows.length === 0 ? (
              <p className="database__empty">没有匹配的档案。</p>
            ) : (
              rows.map((record) => (
                <button
                  type="button"
                  key={record.id}
                  className={
                    recordClasses(record) + (selected?.id === record.id ? " database__list-item--active" : "")
                  }
                  onClick={() => goRecord(record.id)}
                >
                  <span className="database__list-code">{record.label}</span>
                  <span className="database__list-main">
                    <strong>{record.title}</strong>
                    <small>
                      {record.code} · 危险 {record.risk}
                    </small>
                  </span>
                  <span className={"database__dot database__dot--" + record.status} aria-hidden="true" />
                </button>
              ))
            )}
          </div>

          <p className="database__aside-note">
            本地节点只保留可读副本。未列出的层，可能还没有被命名。
          </p>
        </aside>

        <main className="database__main">
          {selected ? (
            <RecordDetail
              record={selected}
              onRecord={goRecord}
              onNavigate={(target) => actions.navigate(target)}
            />
          ) : (
            <MissingRecord requested={requested} onBack={goBase} />
          )}
        </main>
      </div>

      <footer className="database__foot">
        <span>BLR://BLOCKROOMS.DATABASE</span>
        <span>本地镜像 12 · 不保证与其他楼层一致 · 本页不连接真实互联网</span>
      </footer>
    </div>
  );
}
