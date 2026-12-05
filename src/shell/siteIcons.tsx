import type { ReactNode } from "react";
import type { SiteIconId } from "../engine/types";

/**
 * Site favicons as inline SVG, one per logical origin. Keeping them here (and
 * not as emoji) means the tab strip, the bookmark bar and the bookmark manager
 * all render identically on every platform and font set.
 *
 * 16px viewBox: these are painted at 14-16px, not scaled down from 24px.
 */
const SHAPES: Record<SiteIconId, ReactNode> = {
  globe: (
    <>
      <circle cx="8" cy="8" r="5.6" fill="none" stroke="#5f6368" strokeWidth="1.3" />
      <ellipse cx="8" cy="8" rx="2.55" ry="5.6" fill="none" stroke="#5f6368" strokeWidth="1.05" />
      <path d="M2.5 8h11" stroke="#5f6368" strokeWidth="1.05" />
    </>
  ),
  void: (
    <>
      <circle cx="8" cy="8" r="5.6" fill="none" stroke="#8f9399" strokeWidth="1.3" />
      <path d="M4.2 4.2 11.8 11.8" stroke="#8f9399" strokeWidth="1.3" />
    </>
  ),
  database: (
    <>
      <ellipse cx="8" cy="3.7" rx="5.3" ry="2.1" fill="none" stroke="#c7b447" strokeWidth="1.2" />
      <path d="M2.7 3.7v7.1c0 1.2 2.4 2.2 5.3 2.2s5.3-1 5.3-2.2V3.7" fill="none" stroke="#c7b447" strokeWidth="1.2" />
      <path d="M2.7 7.2c0 1.2 2.4 2.2 5.3 2.2s5.3-1 5.3-2.2" fill="none" stroke="#8f8130" strokeWidth="1.05" />
    </>
  ),
  search: (
    <>
      <circle cx="6.9" cy="6.9" r="4.15" fill="none" stroke="#5f6368" strokeWidth="1.4" />
      <path d="m10.1 10.1 3.2 3.2" stroke="#5f6368" strokeWidth="1.5" strokeLinecap="round" />
    </>
  ),
  local: (
    <>
      <rect x="2.1" y="2.9" width="11.8" height="10.2" rx="1.5" fill="none" stroke="#5f6368" strokeWidth="1.25" />
      <circle cx="5" cy="6" r="0.85" fill="#5f6368" />
      <path d="M7.8 6h3.6M5 9.3h6.4" stroke="#5f6368" strokeWidth="1.15" strokeLinecap="round" />
    </>
  ),
  star: (
    <path
      d="M8 1.6l1.94 3.93 4.34.63-3.14 3.06.74 4.32L8 11.5l-3.88 2.04.74-4.32L1.72 6.16l4.34-.63z"
      fill="#f4b400"
    />
  ),
  gear: (
    <g transform="scale(0.6667)">
      <path
        d="M19.43 12.98c.04-.32.07-.64.07-.98s-.03-.66-.07-.98l2.11-1.65c.19-.15.24-.42.12-.64l-2-3.46c-.12-.22-.39-.3-.61-.22l-2.49 1c-.52-.4-1.08-.73-1.69-.98l-.38-2.65C14.46 2.18 14.25 2 14 2h-4c-.25 0-.46.18-.49.42l-.38 2.65c-.61.25-1.17.59-1.69.98l-2.49-1c-.23-.09-.49 0-.61.22l-2 3.46c-.13.22-.07.49.12.64l2.11 1.65c-.04.32-.07.65-.07.98s.03.66.07.98l-2.11 1.65c-.19.15-.24.42-.12.64l2 3.46c.12.22.39.3.61.22l2.49-1c.52.4 1.08.73 1.69.98l.38 2.65c.03.24.24.42.49.42h4c.25 0 .46-.18.49-.42l.38-2.65c.61-.25 1.17-.59 1.69-.98l2.49 1c.23.09.49 0 .61-.22l2-3.46c.12-.22.07-.49-.12-.64l-2.11-1.65zM12 15.5A3.5 3.5 0 1 1 12 8.5a3.5 3.5 0 0 1 0 7z"
        fill="#5f6368"
      />
    </g>
  ),
  file: (
    <>
      <path d="M4 1.9h5.1L12.7 5.7v8.4H4z" fill="none" stroke="#5f6368" strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M9 2v3.9h3.6" fill="none" stroke="#5f6368" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M6 9.1h4.6M6 11.1h4.6" stroke="#5f6368" strokeWidth="1.15" strokeLinecap="round" />
    </>
  ),
  warning: (
    <>
      <path d="M8 1.9 14.5 14H1.5z" fill="#e8a33d" />
      <path d="M8 5.7v4" stroke="#3c2c07" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="8" cy="11.9" r="0.85" fill="#3c2c07" />
    </>
  ),
  forum: (
    <>
      <path
        d="M1.8 3.1h12.4v7.6H7.1L4.4 13v-2.3H1.8z"
        fill="#66ffcc"
        stroke="#0f6f58"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <path d="M4.2 5.4h7.6M4.2 7.3h7.6M4.2 9.2h4.6" stroke="#0b3d32" strokeWidth="1" strokeLinecap="round" />
    </>
  ),
};

type Props = { name?: SiteIconId; size?: number };

export function SiteFavicon({ name = "globe", size = 16 }: Props) {
  return (
    <svg
      className="site-favicon"
      width={size}
      height={size}
      viewBox="0 0 16 16"
      aria-hidden="true"
      focusable="false"
    >
      {SHAPES[name]}
    </svg>
  );
}
