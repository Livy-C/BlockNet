import type { ReactNode } from "react";

type IconProps = { size?: number };

const BASE = 24;

/**
 * Tiny period-correct toolbar glyphs. They are deliberately chunkier and more
 * saturated than the Chrome line icons so the IE6 skin reads as a different
 * browser at a glance, not just a recoloured Chrome.
 */
function Svg({ size = 22, children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      className="ie6-icon"
      width={size}
      height={size}
      viewBox={"0 0 " + BASE + " " + BASE}
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

export function IeBackIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 3 2.6 12 12 21v-6.1h9.4V9.1H12z" fill="#3f8f3f" stroke="#1c5c1c" strokeWidth="1.2" />
      <path d="M12 6.3 6.4 12l5.6 5.7" fill="none" stroke="#d7f0d7" strokeWidth="1.3" />
    </Svg>
  );
}

export function IeForwardIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="m12 3 9.4 9L12 21v-6.1H2.6V9.1H12z" fill="#3f8f3f" stroke="#1c5c1c" strokeWidth="1.2" />
      <path d="m12 6.3 5.6 5.7-5.6 5.7" fill="none" stroke="#d7f0d7" strokeWidth="1.3" />
    </Svg>
  );
}

export function IeStopIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="9" fill="#c43131" stroke="#7a1414" strokeWidth="1.2" />
      <path d="m8 8 8 8M16 8l-8 8" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
    </Svg>
  );
}

export function IeRefreshIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path
        d="M20 12a8 8 0 1 1-2.6-5.9"
        fill="none"
        stroke="#2b6cb0"
        strokeWidth="2.6"
        strokeLinecap="butt"
      />
      <path d="M20.7 2.8v5.5h-5.5" fill="none" stroke="#2b6cb0" strokeWidth="2.6" />
      <path d="M4 12a8 8 0 0 0 2.6 5.9" fill="none" stroke="#6aa84f" strokeWidth="2" />
    </Svg>
  );
}

export function IeHomeIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 2.8 2.8 11h3.4v9h11.6v-9h3.4z" fill="#f2d16b" stroke="#7a5c12" strokeWidth="1.1" />
      <path d="M9.2 20v-5.4h5.6V20" fill="#9a7422" stroke="#6b4c0d" strokeWidth="1" />
    </Svg>
  );
}

export function IeSearchIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="10" cy="10" r="6.4" fill="#e8f0f8" stroke="#2b4f70" strokeWidth="2" />
      <path d="m14.8 14.8 5.2 5.2" stroke="#2b4f70" strokeWidth="3" strokeLinecap="round" />
    </Svg>
  );
}

export function IeFavoritesIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M2.4 6.2h7l2 2.4h10.2v11.2H2.4z" fill="#f0cf58" stroke="#7a5c12" strokeWidth="1.2" />
      <path d="M2.4 9.4h19.2" stroke="#c9a72d" strokeWidth="1.1" />
    </Svg>
  );
}

export function IeHistoryIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="9" fill="#e8eef7" stroke="#2b4f70" strokeWidth="1.6" />
      <path d="M12 6.8V12l3.8 2.4" fill="none" stroke="#2b4f70" strokeWidth="1.8" strokeLinecap="round" />
    </Svg>
  );
}

export function IeMailIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="2.4" y="5.4" width="19.2" height="13.2" fill="#f7f7f7" stroke="#4b4b4b" strokeWidth="1.2" />
      <path d="m2.9 6 9.1 7.2L21.1 6" fill="none" stroke="#4b4b4b" strokeWidth="1.4" />
    </Svg>
  );
}

export function IePrintIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="5" y="3" width="14" height="7" fill="#f7f7f7" stroke="#4b4b4b" strokeWidth="1.1" />
      <rect x="3" y="9" width="18" height="8" rx="1" fill="#d7d3ca" stroke="#4b4b4b" strokeWidth="1.1" />
      <rect x="7" y="14" width="10" height="7" fill="#fff" stroke="#4b4b4b" strokeWidth="1.1" />
      <circle cx="18" cy="12" r="1" fill="#3f8f3f" />
    </Svg>
  );
}

export function IeGlobeIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="8.4" fill="#cfe3f7" stroke="#2b4f70" strokeWidth="1.2" />
      <ellipse cx="12" cy="12" rx="3.7" ry="8.4" fill="none" stroke="#2b4f70" strokeWidth="1" />
      <path d="M3.8 12h16.4M5.3 7.2h13.4M5.3 16.8h13.4" stroke="#2b4f70" strokeWidth="0.9" />
    </Svg>
  );
}

export function IeLockIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="5.5" y="10.5" width="13" height="10" rx="1.2" fill="#f0cf58" stroke="#6d5410" strokeWidth="1.2" />
      <path d="M8.6 10.5V7.8a3.4 3.4 0 0 1 6.8 0v2.7" fill="none" stroke="#6d5410" strokeWidth="1.8" />
      <circle cx="12" cy="15.2" r="1.1" fill="#6d5410" />
    </Svg>
  );
}

export function IeWarningIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 2.8 22 21H2z" fill="#f0cf58" stroke="#6d5410" strokeWidth="1.2" />
      <path d="M12 8.4v6" stroke="#4d3908" strokeWidth="2" strokeLinecap="round" />
      <circle cx="12" cy="18" r="1.2" fill="#4d3908" />
    </Svg>
  );
}
