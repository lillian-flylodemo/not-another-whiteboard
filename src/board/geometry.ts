import type { BoxShape, Shape, Viewport } from "./types";
import { isBox } from "./types";

export const MIN_ZOOM = 0.25;
export const MAX_ZOOM = 3;

export const clampZoom = (z: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z));

export function screenToWorld(v: Viewport, sx: number, sy: number) {
  return { x: (sx - v.x) / v.zoom, y: (sy - v.y) / v.zoom };
}

export function zoomAt(v: Viewport, sx: number, sy: number, zoom: number): Viewport {
  const z = clampZoom(zoom);
  const w = screenToWorld(v, sx, sy);
  return { zoom: z, x: sx - w.x * z, y: sy - w.y * z };
}

export function boundsOf(shapes: Shape[]) {
  const boxes = shapes.filter(isBox);
  if (boxes.length === 0) return null;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const s of boxes) {
    minX = Math.min(minX, s.x);
    minY = Math.min(minY, s.y);
    maxX = Math.max(maxX, s.x + s.w);
    maxY = Math.max(maxY, s.y + s.h);
  }
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
}

/** `leftInset` keeps content clear of the floating toolbar. */
export function fitViewport(shapes: Shape[], width: number, height: number, padding = 72, leftInset = 88): Viewport {
  const usable = width - leftInset;
  const b = boundsOf(shapes);
  if (!b) return { x: leftInset + usable / 2, y: height / 2, zoom: 1 };
  const zoom = clampZoom(Math.min((usable - padding * 2) / b.w, (height - padding * 2) / b.h, 1.25));
  return {
    zoom,
    x: leftInset + usable / 2 - (b.x + b.w / 2) * zoom,
    y: height / 2 - (b.y + b.h / 2) * zoom,
  };
}

/** Greedy word wrap using an average glyph width; SVG text has no native wrapping. */
export function wrapText(text: string, maxWidth: number, fontSize: number, glyph = 0.55): string[] {
  const maxChars = Math.max(1, Math.floor(maxWidth / (fontSize * glyph)));
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    let line = "";
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      if (!line) line = word;
      else if ((line + " " + word).length <= maxChars) line += " " + word;
      else {
        lines.push(line);
        line = word;
      }
      while (line.length > maxChars) {
        lines.push(line.slice(0, maxChars));
        line = line.slice(maxChars);
      }
    }
    lines.push(line);
  }
  return lines;
}

/** Point where the ray from the box center toward (dx, dy) leaves the box outline. */
function edgeOffset(s: BoxShape, dx: number, dy: number) {
  const a = s.w / 2, b = s.h / 2;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len;
  const t =
    s.kind === "ellipse"
      ? 1 / Math.sqrt((ux / a) ** 2 + (uy / b) ** 2)
      : Math.min(ux ? a / Math.abs(ux) : Infinity, uy ? b / Math.abs(uy) : Infinity);
  return { x: ux * t, y: uy * t };
}

export function arrowPoints(from: BoxShape, to: BoxShape, gap = 8) {
  const fc = { x: from.x + from.w / 2, y: from.y + from.h / 2 };
  const tc = { x: to.x + to.w / 2, y: to.y + to.h / 2 };
  const dx = tc.x - fc.x, dy = tc.y - fc.y;
  const len = Math.hypot(dx, dy) || 1;
  const fo = edgeOffset(from, dx, dy);
  const to_ = edgeOffset(to, -dx, -dy);
  return {
    x1: fc.x + fo.x + (dx / len) * gap,
    y1: fc.y + fo.y + (dy / len) * gap,
    x2: tc.x + to_.x - (dx / len) * gap,
    y2: tc.y + to_.y - (dy / len) * gap,
  };
}

export function arrowHead(x1: number, y1: number, x2: number, y2: number, size = 14) {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const p = (a: number) => `${x2 - size * Math.cos(a)},${y2 - size * Math.sin(a)}`;
  return `${x2},${y2} ${p(angle - 0.45)} ${p(angle + 0.45)}`;
}
