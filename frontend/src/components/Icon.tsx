import type { ReactNode } from "react";

export type IconName =
  | "broaster"
  | "mostrito"
  | "salchipapa"
  | "customize"
  | "leaf"
  | "heart"
  | "kds"
  | "receipt"
  | "settings"
  | "user"
  | "logout"
  | "sun"
  | "moon"
  | "menu"
  | "pin"
  | "clock"
  | "arrow";

const paths: Record<IconName, ReactNode> = {
  broaster: <><path d="M5 10.5h14l-1.1 8.2a2 2 0 0 1-2 1.7H8.1a2 2 0 0 1-2-1.7L5 10.5Z" /><path d="M8 10.5 9.5 5l2.5 2 2.5-2 1.5 5.5M9 14v3m6-3v3" /></>,
  mostrito: <><path d="M4 13.5h16l-1.4 5.4a2 2 0 0 1-1.9 1.5H7.3a2 2 0 0 1-1.9-1.5L4 13.5Z" /><path d="M7 10.5c1.2-1.9 2.6-2.8 4.1-2.8 1.2 0 1.8.8 2.9.8 1 0 1.8-.5 3-.5M8 5.7l.7 1.5m7.1-2.1-.6 2" /></>,
  salchipapa: <><path d="M4.5 9.5h15l-1.1 9a2 2 0 0 1-2 1.8H7.6a2 2 0 0 1-2-1.8l-1.1-9Z" /><path d="m7 7 1-3m3 4 .5-4m3.3 4L16 4m-7 9 1.5 2m4-2 1 2" /></>,
  customize: <><path d="M4 7h10m4 0h2M4 17h2m4 0h10" /><circle cx="16" cy="7" r="2" /><circle cx="8" cy="17" r="2" /><path d="M12 12h8M4 12h4" /><circle cx="10" cy="12" r="2" /></>,
  leaf: <><path d="M20 4c-8.5 0-14 3.2-14 9.1A6.9 6.9 0 0 0 13 20c5.8 0 7-7.9 7-16Z" /><path d="M4 21c2.4-5.3 6.6-8.5 12-11" /></>,
  heart: <path d="M20.8 8.9c0 5.1-8.8 10.3-8.8 10.3S3.2 14 3.2 8.9A4.7 4.7 0 0 1 12 6.3a4.7 4.7 0 0 1 8.8 2.6Z" />,
  kds: <><rect x="3.5" y="4.5" width="17" height="15" rx="2" /><path d="M7 8h4m-4 4h10m-10 4h7m3-8h.1" /></>,
  receipt: <><path d="M6 3.5h12v17l-3-1.7-3 1.7-3-1.7-3 1.7v-17Z" /><path d="M9 8h6m-6 4h6m-6 4h3" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.7-1.4-2.4 1.4-1.1a7 7 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.7 1.4 2.4-1.4 1.1a7 7 0 0 1 0 2Z" transform="translate(-1 -1)" /></>,
  user: <><circle cx="12" cy="8" r="3.3" /><path d="M5.2 20a6.8 6.8 0 0 1 13.6 0" /></>,
  logout: <><path d="M10 5H5v14h5m5-3 4-4-4-4m4 4H9" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
  moon: <path d="M20.2 15.4A8.5 8.5 0 0 1 8.6 3.8 8.7 8.7 0 1 0 20.2 15.4Z" />,
  menu: <><path d="M4 6.5h16M4 12h16M4 17.5h16" /></>,
  pin: <><path d="M19 10.2c0 5-7 10.3-7 10.3S5 15.2 5 10.2a7 7 0 1 1 14 0Z" /><circle cx="12" cy="10" r="2.2" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.2 2" /></>,
  arrow: <><path d="M7 17 17 7M8 7h9v9" /></>,
};

export function Icon({
  name,
  size = 18,
  className,
}: {
  name: IconName;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      className={`icon icon--${name}${className ? ` ${className}` : ""}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {paths[name]}
    </svg>
  );
}
