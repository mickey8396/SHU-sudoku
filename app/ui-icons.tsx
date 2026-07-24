type IconName =
  | "arrow-left"
  | "check"
  | "calendar"
  | "chevron-right"
  | "clock"
  | "erase"
  | "game"
  | "hint"
  | "home"
  | "lock"
  | "note"
  | "pause"
  | "play"
  | "profile"
  | "settings"
  | "stats"
  | "undo";

type LineIconProps = {
  name: IconName;
  size?: number;
  className?: string;
};

export function LineIcon({ name, size = 20, className }: LineIconProps) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    strokeWidth: 1.7,
  };

  return (
    <svg
      aria-hidden="true"
      className={className}
      height={size}
      viewBox="0 0 24 24"
      width={size}
    >
      {name === "arrow-left" && (
        <g {...common}><path d="M19 12H5" /><path d="m10 7-5 5 5 5" /></g>
      )}
      {name === "check" && (
        <path {...common} d="m6.5 12.5 3.4 3.4 7.8-8" />
      )}
      {name === "calendar" && (
        <g {...common}><rect x="4" y="5.5" width="16" height="14" rx="2.5" /><path d="M8 3.5v4M16 3.5v4M4 10h16" /><path d="M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01" /></g>
      )}
      {name === "chevron-right" && (
        <path {...common} d="m9 6 6 6-6 6" />
      )}
      {name === "clock" && (
        <g {...common}><circle cx="12" cy="12.5" r="7.5" /><path d="M9 3h6M12 5v2M12 12.5l3-2M12 12.5v-4" /></g>
      )}
      {name === "erase" && (
        <g {...common}><path d="m4.4 14.2 7.8-7.8a2 2 0 0 1 2.8 0l2.6 2.6a2 2 0 0 1 0 2.8L11.4 18H8.2Z" /><path d="m9.1 9.5 5.4 5.4" /><path d="M11.4 18H20" /></g>
      )}
      {name === "game" && (
        <g {...common}><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M9.3 4v16M14.7 4v16M4 9.3h16M4 14.7h16" /></g>
      )}
      {name === "hint" && (
        <g {...common}><path d="M8.7 15.5h6.6" /><path d="M9.5 19h5" /><path d="M8.2 13.2A6 6 0 1 1 15.8 13c-1 .8-1.4 1.3-1.5 2.5H9.7c-.1-1.1-.5-1.6-1.5-2.3Z" /></g>
      )}
      {name === "home" && (
        <g {...common}><path d="m4.5 10.5 7.5-6 7.5 6" /><path d="M6.5 9.5V20h11V9.5M10 20v-6h4v6" /></g>
      )}
      {name === "lock" && (
        <g {...common}><rect x="5.5" y="10" width="13" height="10" rx="2.5" /><path d="M8.5 10V7.5a3.5 3.5 0 0 1 7 0V10" /></g>
      )}
      {name === "note" && (
        <g {...common}><path d="M5 19h4l9-9a2.1 2.1 0 0 0-3-3l-9 9-1 3Z" /><path d="m13.5 8.5 3 3" /></g>
      )}
      {name === "pause" && (
        <g {...common}><path d="M9 7v10M15 7v10" /></g>
      )}
      {name === "play" && (
        <path {...common} d="m9 7 8 5-8 5Z" />
      )}
      {name === "profile" && (
        <g {...common}><circle cx="12" cy="8" r="3.2" /><path d="M5.5 19c.7-3.3 3-5 6.5-5s5.8 1.7 6.5 5" /></g>
      )}
      {name === "settings" && (
        <g {...common}><path d="M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M6 14v6" /></g>
      )}
      {name === "stats" && (
        <g {...common}><path d="M5 19V9M12 19V5M19 19v-7" /><path d="M3.5 19.5h17" /></g>
      )}
      {name === "undo" && (
        <g {...common}><path d="M9 8H5v-4" /><path d="M5.5 8.1A7.5 7.5 0 1 1 5 15" /></g>
      )}
    </svg>
  );
}
