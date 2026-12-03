import type { CSSProperties } from "react";

type IconName =
  | "spark" | "chat" | "toolbox" | "brain" | "folder" | "prompt"
  | "note" | "settings" | "plug" | "database" | "shield" | "clock"
  | "arrow" | "plus" | "search" | "layers" | "wand" | "command";

const PATHS: Record<IconName, string> = {
  spark: "M12 2.8l1.75 5.45L19.2 10l-5.45 1.75L12 17.2l-1.75-5.45L4.8 10l5.45-1.75L12 2.8z M19 15.5l.8 2.4 2.4.8-2.4.8L19 22l-.8-2.5-2.4-.8 2.4-.8.8-2.4z",
  chat: "M20.5 11.5a7.5 7.5 0 01-7.5 7.5H7l-3.5 2v-5.2A7.5 7.5 0 1112 19",
  toolbox: "M3 8.5h18v11H3z M8 8.5V6a2 2 0 012-2h4a2 2 0 012 2v2.5 M3 12.5h18 M10 12.5v2h4v-2",
  brain: "M9 5.2A3.2 3.2 0 003.8 8a3.6 3.6 0 00.8 6.9 3.5 3.5 0 004.4 4.7V5.2z M15 5.2A3.2 3.2 0 0120.2 8a3.6 3.6 0 01-.8 6.9 3.5 3.5 0 01-4.4 4.7V5.2z M9 9.5h2 M15 9.5h-2 M9 14h2 M15 14h-2",
  folder: "M3 7.5A2.5 2.5 0 015.5 5H10l2 2h6.5A2.5 2.5 0 0121 9.5v8a2.5 2.5 0 01-2.5 2.5h-13A2.5 2.5 0 013 17.5z",
  prompt: "M5 4.5h9l5 5v10H5z M14 4.5v5h5 M8 13h8 M8 16.5h6 M3 7v13",
  note: "M6 3.5h9l4 4v13H6z M15 3.5v4h4 M9 12h7 M9 15.5h7",
  settings: "M12 8.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7z M19 13.5a7.5 7.5 0 000-3l2-1.5-2-3.4-2.3 1a7.5 7.5 0 00-2.6-1.5L13.7 2h-3.4l-.4 3.1a7.5 7.5 0 00-2.6 1.5l-2.3-1-2 3.4 2 1.5a7.5 7.5 0 000 3l-2 1.5 2 3.4 2.3-1a7.5 7.5 0 002.6 1.5l.4 3.1h3.4l.4-3.1a7.5 7.5 0 002.6-1.5l2.3 1 2-3.4z",
  plug: "M9 3v6 M15 3v6 M7 9h10v3a5 5 0 01-5 5v4 M5 9h14",
  database: "M12 3c4.4 0 8 1.3 8 3s-3.6 3-8 3-8-1.3-8-3 3.6-3 8-3z M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6 M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6",
  shield: "M12 3l8 3v5.5c0 4.5-3.2 7.8-8 9.5-4.8-1.7-8-5-8-9.5V6z M8.5 12l2.2 2.2 4.8-4.8",
  clock: "M12 3a9 9 0 109 9 9 9 0 00-9-9z M12 7v5l3.5 2",
  arrow: "M5 12h14 M13 6l6 6-6 6",
  plus: "M12 5v14 M5 12h14",
  search: "M10.8 18a7.2 7.2 0 110-14.4 7.2 7.2 0 010 14.4z M16.2 16.2L21 21",
  layers: "M12 3l9 5-9 5-9-5z M3 12l9 5 9-5 M3 16l9 5 9-5",
  wand: "M15 4l5 5 M4 20l12-12 M7 4v3 M5.5 5.5h3 M18 15v3 M16.5 16.5h3",
  command: "M9 9V5a3 3 0 10-3 3h12a3 3 0 100-3v14a3 3 0 11-3-3H6a3 3 0 100 3v-4",
};

const TONES: Record<string, string> = {
  violet: "#a58bff",
  cyan: "#64dff4",
  blue: "#75a8ff",
  mint: "#70e0c0",
  amber: "#ffc477",
  rose: "#f18ec5",
};

export function NeuroIcon({
  name,
  tone = "violet",
  size = "md",
  className = "",
}: {
  name: IconName;
  tone?: keyof typeof TONES;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const style = { "--icon-tone": TONES[tone] } as CSSProperties;
  return (
    <span aria-hidden="true" className={`nd-icon nd-icon-${size} nd-icon-${tone} ${className}`} style={style}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">
        <path d={PATHS[name]} />
      </svg>
    </span>
  );
}
