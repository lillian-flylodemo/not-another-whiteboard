import { memo } from "react";
import { arrowHead, arrowPoints, wrapText } from "./geometry";
import { resolveColor, type Theme } from "./theme";
import type { ArrowShape, BoxShape } from "./types";

export const SKETCHY_FONT = `"Patrick Hand", "Comic Sans MS", "Chalkboard SE", cursive`;
export const CLEAN_FONT = `"Figtree", "Segoe UI", system-ui, -apple-system, sans-serif`;

const DARK_TEXT = "#2b2a33";

export const defaultFontSize = (s: BoxShape) =>
  s.fontSize ?? (s.kind === "text" ? 24 : s.kind === "sticky" ? 18 : 17);

interface BoxProps {
  shape: BoxShape;
  theme: Theme;
  sketchy: boolean;
  hideText: boolean;
}

function Label({ shape, sketchy, color }: { shape: BoxShape; sketchy: boolean; color: string }) {
  const fontSize = defaultFontSize(shape);
  const usable = shape.kind === "ellipse" ? shape.w * 0.72 : shape.w - 24;
  const lines = wrapText(shape.text, usable, fontSize, sketchy ? 0.58 : 0.55);
  const lineHeight = fontSize * 1.25;
  const cx = shape.x + shape.w / 2;
  const top = shape.y + shape.h / 2 - ((lines.length - 1) * lineHeight) / 2;
  return (
    <text
      x={cx}
      y={top}
      textAnchor="middle"
      dominantBaseline="central"
      fontFamily={sketchy ? SKETCHY_FONT : CLEAN_FONT}
      fontSize={fontSize}
      fontWeight={shape.bold ? 700 : 500}
      fill={color}
      style={{ userSelect: "none" }}
    >
      {lines.map((line, i) => (
        <tspan key={i} x={cx} dy={i === 0 ? 0 : lineHeight}>
          {line}
        </tspan>
      ))}
    </text>
  );
}

export const BoxView = memo(function BoxView({ shape, theme, sketchy, hideText }: BoxProps) {
  const fill = resolveColor(shape.color, theme);
  const filter = sketchy ? "url(#sketchy)" : undefined;
  const labelColor = shape.color === "ink" ? theme.background : DARK_TEXT;
  const label = (color: string) =>
    hideText ? null : <Label shape={shape} sketchy={sketchy} color={color} />;

  switch (shape.kind) {
    case "sticky":
      return (
        <g data-shape-id={shape.id}>
          <rect
            x={shape.x}
            y={shape.y}
            width={shape.w}
            height={shape.h}
            rx={4}
            fill={fill}
            filter={sketchy ? "url(#sketchy)" : "url(#shadow)"}
          />
          {label(labelColor)}
        </g>
      );
    case "rect":
      return (
        <g data-shape-id={shape.id}>
          <rect
            x={shape.x}
            y={shape.y}
            width={shape.w}
            height={shape.h}
            rx={14}
            fill={fill}
            stroke={theme.stroke}
            strokeWidth={2.5}
            filter={filter}
          />
          {label(labelColor)}
        </g>
      );
    case "ellipse":
      return (
        <g data-shape-id={shape.id}>
          <ellipse
            cx={shape.x + shape.w / 2}
            cy={shape.y + shape.h / 2}
            rx={shape.w / 2}
            ry={shape.h / 2}
            fill={fill}
            stroke={theme.stroke}
            strokeWidth={2.5}
            filter={filter}
          />
          {label(labelColor)}
        </g>
      );
    case "text":
      return (
        <g data-shape-id={shape.id}>
          <rect x={shape.x} y={shape.y} width={shape.w} height={shape.h} fill="transparent" />
          {label(fill)}
        </g>
      );
    case "sticker":
      return (
        <g data-shape-id={shape.id}>
          <rect x={shape.x} y={shape.y} width={shape.w} height={shape.h} fill="transparent" />
          <text
            x={shape.x + shape.w / 2}
            y={shape.y + shape.h / 2}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={Math.min(shape.w, shape.h) * 0.8}
            style={{ userSelect: "none" }}
          >
            {shape.text}
          </text>
        </g>
      );
  }
});

interface ArrowProps {
  arrow: ArrowShape;
  from: BoxShape;
  to: BoxShape;
  theme: Theme;
  sketchy: boolean;
  selected: boolean;
}

export const ArrowView = memo(function ArrowView({ arrow, from, to, theme, sketchy, selected }: ArrowProps) {
  const { x1, y1, x2, y2 } = arrowPoints(from, to);
  const color = resolveColor(arrow.color === "#ffffff" ? "ink" : arrow.color, theme);
  return (
    <g data-shape-id={arrow.id} filter={sketchy ? "url(#sketchy)" : undefined}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="transparent" strokeWidth={16} />
      {selected ? (
        <line data-ui x1={x1} y1={y1} x2={x2} y2={y2} stroke="#7c5cff" strokeOpacity={0.35} strokeWidth={10} strokeLinecap="round" />
      ) : null}
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={2.5} strokeLinecap="round" />
      <polygon points={arrowHead(x1, y1, x2, y2)} fill={color} />
    </g>
  );
});
