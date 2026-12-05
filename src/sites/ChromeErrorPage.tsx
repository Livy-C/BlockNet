import { useState } from "react";
import type { Actions, ParsedUrl } from "../engine/types";
import { displayUrl } from "../engine/url";
import { ChevronDownIcon } from "../shell/icons";

export type ChromeErrorInfo = {
  code: string;
  title: string;
  message: string;
  hint?: string;
  detail: string;
};

type Props = {
  info: ChromeErrorInfo;
  url: ParsedUrl;
  actions: Actions;
  /** extra context line inside 详细信息, right after the URL */
  detailNote?: string;
  /** primary action, defaults to reload */
  onPrimary?: () => void;
  primaryLabel?: string;
};

/**
 * Desktop Chrome's network error page, rebuilt from scratch: plain white sheet,
 * a small monochrome "sad folder" mark, a 24px normal-weight heading, the
 * reason line, the gray network error hint, a blue primary button plus a white
 * secondary one, a collapsible 详细信息 block and the error code at the foot.
 */
export function ChromeErrorPage({
  info,
  url,
  actions,
  detailNote,
  onPrimary,
  primaryLabel,
}: Props) {
  const [showDetail, setShowDetail] = useState(false);

  return (
    <div className="error-page">
      <div className="error-page__inner">
        <div className="error-page__icon" aria-hidden="true">
          <svg width="72" height="72" viewBox="0 0 72 72" fill="none">
            <path
              d="M9 20.5A4.5 4.5 0 0 1 13.5 16h13.2l5.4 6h26.4a4.5 4.5 0 0 1 4.5 4.5v25A4.5 4.5 0 0 1 58.5 56h-45A4.5 4.5 0 0 1 9 51.5v-31Z"
              fill="#fff"
              stroke="#9aa0a6"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <circle cx="28" cy="37.5" r="2.7" fill="#9aa0a6" />
            <circle cx="45" cy="37.5" r="2.7" fill="#9aa0a6" />
            <path
              d="M29.5 47.5c3.6-3.8 9.4-3.8 13 0"
              stroke="#9aa0a6"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </svg>
        </div>

        <h1 className="error-page__title">{info.title}</h1>
        <p className="error-page__message">{info.message}</p>
        {info.hint ? <p className="error-page__hint">{info.hint}</p> : null}

        <div className="error-page__actions">
          <button className="btn btn--primary" onClick={onPrimary ?? (() => actions.reload())}>
            {primaryLabel ?? "重新加载"}
          </button>
          <button className="btn btn--ghost" onClick={() => actions.back()}>
            返回上一页
          </button>
        </div>

        <button
          type="button"
          className="error-page__detail-toggle"
          aria-expanded={showDetail}
          onClick={() => setShowDetail((value) => !value)}
        >
          详细信息
          <ChevronDownIcon
            size={14}
            className={"error-page__chevron" + (showDetail ? " error-page__chevron--open" : "")}
          />
        </button>
        {showDetail ? (
          <div className="error-page__detail">
            <pre>{info.detail}</pre>
            <pre>地址：{displayUrl(url)}</pre>
            {detailNote ? <pre>{detailNote}</pre> : null}
          </div>
        ) : null}

        <p className="error-page__code">{info.code}</p>
      </div>
    </div>
  );
}
