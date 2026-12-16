export type BoxKind = "sticky" | "rect" | "ellipse" | "text" | "sticker";

export interface BoxShape {
  id: string;
  kind: BoxKind;
  x: number;
  y: number;
  w: number;
  h: number;
  /** A palette color, or "ink" to follow the theme's ink color. */
  color: string;
  text: string;
  fontSize?: number;
  bold?: boolean;
}

export interface ArrowShape {
  id: string;
  kind: "arrow";
  from: string;
  to: string;
  color: string;
}

export type Shape = BoxShape | ArrowShape;

export type Tool = "select" | "sticky" | "rect" | "ellipse" | "text" | "arrow" | "sticker";

export type ThemeId = "paper" | "blueprint" | "midnight";

export interface Viewport {
  x: number;
  y: number;
  zoom: number;
}

export const isBox = (s: Shape): s is BoxShape => s.kind !== "arrow";
