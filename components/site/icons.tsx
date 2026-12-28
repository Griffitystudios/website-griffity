type Props = { className?: string };
const base = { fill: "none", stroke: "currentColor", strokeWidth: 1.9, viewBox: "0 0 24 24", "aria-hidden": true } as const;

export const ArrowRight = ({ className = "h-5 w-5" }: Props) => (
  <svg {...base} className={className}><path d="M4 12h16M13 5l7 7-7 7" /></svg>
);
export const ArrowUpRight = ({ className = "h-6 w-6" }: Props) => (
  <svg {...base} className={className}><path d="M7 17 17 7M8 7h9v9" /></svg>
);
export const ChevronLeft = ({ className = "h-5 w-5" }: Props) => (
  <svg {...base} className={className}><path d="m15 5-7 7 7 7" /></svg>
);
export const ChevronRight = ({ className = "h-5 w-5" }: Props) => (
  <svg {...base} className={className}><path d="m9 5 7 7-7 7" /></svg>
);
export const ChevronDown = ({ className = "h-5 w-5" }: Props) => (
  <svg {...base} className={className}><path d="m5 9 7 7 7-7" /></svg>
);
export const Sun = ({ className = "h-[26px] w-[26px]" }: Props) => (
  <svg {...base} strokeWidth={1.6} className={className}>
    <circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4" />
  </svg>
);
export const Moon = ({ className = "h-[26px] w-[26px]" }: Props) => (
  <svg {...base} strokeWidth={1.6} className={className}><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" /></svg>
);
export const Close = ({ className = "h-6 w-6" }: Props) => (
  <svg {...base} className={className}><path d="m4 4 16 16M20 4 4 20" /></svg>
);
export const MenuIcon = () => (
  <svg viewBox="0 0 28 14" className="h-[14px] w-[28px]" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M1 3h26M1 11h26" /></svg>
);

export const LogoMark = ({ className = "h-[75px] w-[37px] text-gold" }: Props) => (
  <svg viewBox="0 0 37 75" fill="currentColor" className={className} aria-hidden>
    <path d="M9.93 38.7s-6.81 2.87-7.65 7.04c0 0-1.27 4.95 3.75 7.04 0 0 8.18 1.7 20.47 5.1 1.35.37 5.26 3.31 4.3 7.76-.26 1.2-.91 2.28-1.73 3.19-1.77 1.96-5.63 5.55-9.73 5.04 0 0 5.96 2.82 11-.87.62-.46 1.17-1 1.7-1.57 1.55-1.67 4.32-5.19 4.83-9.29 0 0 .68-9.02-7.49-10.82-5.83-1.28-12.6-2.6-16.02-3.25-2.06-.4-3.95-1.5-4.98-3.16-1.03-1.66-1.34-3.9 1.55-6.21ZM18.1 39.2C8.12 39.2 0 31.1 0 21.13S8.12 3.05 18.1 3.05s18.09 8.11 18.09 18.08S28.08 39.2 18.1 39.2Zm0-31.88c-7.63 0-13.84 6.2-13.84 13.81 0 7.62 6.21 13.82 13.84 13.82 7.62 0 13.83-6.2 13.83-13.82 0-7.62-6.2-13.81-13.83-13.81ZM31.47 5.19a2.6 2.6 0 1 0 0-5.19 2.6 2.6 0 0 0 0 5.19Z" />
  </svg>
);
