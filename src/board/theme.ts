import type { ThemeId } from "./types";

export interface Theme {
  id: ThemeId;
  label: string;
  background: string;
  grid: string;
  ink: string;
  stroke: string;
}

export const THEMES: Record<ThemeId, Theme> = {
  paper: { id: "paper", label: "Paper", background: "#eaf4fb", grid: "#c9dde9", ink: "#2b2a33", stroke: "#2b2a33" },
  blueprint: { id: "blueprint", label: "Blueprint", background: "#1d4e89", grid: "#3a6aa5", ink: "#f4f8ff", stroke: "#e8f1ff" },
  midnight: { id: "midnight", label: "Midnight", background: "#17161f", grid: "#2b2a38", ink: "#f1eefc", stroke: "#cfc8f5" },
};

export const PALETTE = [
  { name: "Lemon", value: "#ffe066" },
  { name: "Peach", value: "#ffb38a" },
  { name: "Bubblegum", value: "#ff9ccf" },
  { name: "Lilac", value: "#c9b6ff" },
  { name: "Sky", value: "#8fd3ff" },
  { name: "Mint", value: "#9be7b4" },
  { name: "Cloud", value: "#ffffff" },
  { name: "Ink", value: "ink" },
];

export const STICKERS = ["🚀", "💡", "🔥", "✅", "❤️", "🎉", "🤔", "⭐", "👀", "☕"];

export const resolveColor = (color: string, theme: Theme) => (color === "ink" ? theme.ink : color);
