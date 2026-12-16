import {
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
  type SetStateAction,
} from "react";
import { screenToWorld, zoomAt } from "./geometry";
import { ArrowView, BoxView, CLEAN_FONT, SKETCHY_FONT, defaultFontSize } from "./ShapeView";
import { newId, type Action } from "./store";
import type { Theme } from "./theme";
import { isBox, type BoxKind, type BoxShape, type Shape, type Tool, type Viewport } from "./types";

const DEFAULTS: Record<BoxKind, Omit<BoxShape, "id" | "x" | "y" | "kind">> = {
  sticky: { w: 170, h: 170, color: "#ffe066", text: "" },
  rect: { w: 190, h: 110, color: "#8fd3ff", text: "" },
  ellipse: { w: 180, h: 120, color: "#9be7b4", text: "" },
  text: { w: 240, h: 56, color: "ink", text: "Say something" },
  sticker: { w: 76, h: 76, color: "ink", text: "🚀" },
};

const MIN_SIZE = 28;

type Gesture =
  | { type: "pan"; lastX: number; lastY: number }
  | { type: "drag"; last: { x: number; y: number } }
  | { type: "resize"; id: string };

interface Props {
  shapes: Shape[];
  theme: Theme;
  sketchy: boolean;
  tool: Tool;
  sticker: string;
  selected: string[];
  viewport: Viewport;
  editingId: string | null;
  svgRef: RefObject<SVGSVGElement | null>;
  wrapRef: RefObject<HTMLDivElement | null>;
  dispatch: Dispatch<Action>;
  setTool: (t: Tool) => void;
  setSelected: (ids: string[]) => void;
  setViewport: Dispatch<SetStateAction<Viewport>>;
  setEditingId: (id: string | null) => void;
}

export function Canvas(props: Props) {
  const { shapes, theme, sketchy, tool, selected, viewport, editingId, svgRef, wrapRef, dispatch, setViewport } = props;
  const gesture = useRef<Gesture | null>(null);
  const [arrowDraft, setArrowDraft] = useState<{ from: string; x: number; y: number } | null>(null);

  const byId = new Map(shapes.map((s) => [s.id, s]));
  const selectedSet = new Set(selected);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      if (e.ctrlKey || e.metaKey) {
        setViewport((v) => zoomAt(v, e.clientX - rect.left, e.clientY - rect.top, v.zoom * Math.exp(-e.deltaY * 0.01)));
      } else {
        setViewport((v) => ({ ...v, x: v.x - e.deltaX, y: v.y - e.deltaY }));
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [wrapRef, setViewport]);

  const local = (e: { clientX: number; clientY: number }) => {
    const rect = svgRef.current!.getBoundingClientRect();
    return { sx: e.clientX - rect.left, sy: e.clientY - rect.top };
  };
  const world = (e: { clientX: number; clientY: number }) => {
    const { sx, sy } = local(e);
    return screenToWorld(viewport, sx, sy);
  };

  const createAt = (kind: BoxKind, x: number, y: number, edit: boolean) => {
    const d = DEFAULTS[kind];
    const shape: BoxShape = {
      id: newId(),
      kind,
      ...d,
      text: kind === "sticker" ? props.sticker : d.text,
      x: Math.round(x - d.w / 2),
      y: Math.round(y - d.h / 2),
    };
    dispatch({ type: "add", shapes: [shape] });
    props.setSelected([shape.id]);
    props.setTool("select");
    if (edit) props.setEditingId(shape.id);
  };

  const onPointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (e.button !== 0 && e.button !== 1) return;
    if (editingId) props.setEditingId(null);
    const target = e.target as Element;
    const shapeId = target.closest("[data-shape-id]")?.getAttribute("data-shape-id") ?? null;
    const handleId = target.closest("[data-handle]")?.getAttribute("data-handle") ?? null;
    const p = world(e);
    e.currentTarget.setPointerCapture(e.pointerId);

    if (e.button === 1) {
      gesture.current = { type: "pan", lastX: e.clientX, lastY: e.clientY };
      return;
    }
    if (tool !== "select" && tool !== "arrow") {
      createAt(tool, p.x, p.y, tool === "sticky" || tool === "text");
      return;
    }
    if (tool === "arrow") {
      const s = shapeId ? byId.get(shapeId) : undefined;
      if (s && isBox(s)) setArrowDraft({ from: s.id, x: p.x, y: p.y });
      return;
    }
    if (handleId) {
      dispatch({ type: "checkpoint" });
      gesture.current = { type: "resize", id: handleId };
      return;
    }
    if (shapeId) {
      let ids = selected;
      if (e.shiftKey) {
        ids = selectedSet.has(shapeId) ? selected.filter((id) => id !== shapeId) : [...selected, shapeId];
      } else if (!selectedSet.has(shapeId)) {
        ids = [shapeId];
      }
      props.setSelected(ids);
      dispatch({ type: "checkpoint" });
      gesture.current = { type: "drag", last: p };
      return;
    }
    props.setSelected([]);
    gesture.current = { type: "pan", lastX: e.clientX, lastY: e.clientY };
  };

  const onPointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (arrowDraft) {
      const p = world(e);
      setArrowDraft({ ...arrowDraft, x: p.x, y: p.y });
      return;
    }
    const g = gesture.current;
    if (!g) return;
    if (g.type === "pan") {
      const dx = e.clientX - g.lastX, dy = e.clientY - g.lastY;
      g.lastX = e.clientX;
      g.lastY = e.clientY;
      setViewport((v) => ({ ...v, x: v.x + dx, y: v.y + dy }));
    } else if (g.type === "drag") {
      const p = world(e);
      const dx = p.x - g.last.x, dy = p.y - g.last.y;
      g.last = p;
      dispatch({ type: "move", ids: selected, dx, dy, record: false });
    } else {
      const s = byId.get(g.id);
      if (!s || !isBox(s)) return;
      const p = world(e);
      const w = Math.max(MIN_SIZE, Math.round(p.x - s.x));
      const h = Math.max(MIN_SIZE, Math.round(p.y - s.y));
      const patch = s.kind === "sticker" ? { w: Math.max(w, h), h: Math.max(w, h) } : { w, h };
      dispatch({ type: "update", id: g.id, patch, record: false });
    }
  };

  const onPointerUp = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (arrowDraft) {
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const toId = el?.closest("[data-shape-id]")?.getAttribute("data-shape-id");
      const to = toId ? byId.get(toId) : undefined;
      if (to && isBox(to) && to.id !== arrowDraft.from) {
        const arrow: Shape = { id: newId(), kind: "arrow", from: arrowDraft.from, to: to.id, color: "ink" };
        dispatch({ type: "add", shapes: [arrow] });
        props.setSelected([arrow.id]);
        props.setTool("select");
      }
      setArrowDraft(null);
      return;
    }
    const g = gesture.current;
    gesture.current = null;
    if (g && g.type !== "pan") dispatch({ type: "endGesture" });
  };

  const onDoubleClick = (e: ReactMouseEvent<SVGSVGElement>) => {
    if (tool !== "select") return;
    const shapeId = (e.target as Element).closest("[data-shape-id]")?.getAttribute("data-shape-id");
    const s = shapeId ? byId.get(shapeId) : undefined;
    if (s && isBox(s) && s.kind !== "sticker") {
      props.setSelected([s.id]);
      props.setEditingId(s.id);
    } else if (!s) {
      const p = world(e);
      createAt("sticky", p.x, p.y, true);
    }
  };

  const draftFrom = arrowDraft ? byId.get(arrowDraft.from) : undefined;
  const editing = editingId ? byId.get(editingId) : undefined;
  const selectedBoxes = shapes.filter((s): s is BoxShape => isBox(s) && selectedSet.has(s.id));
  const handleSize = 12 / viewport.zoom;

  return (
    <div ref={wrapRef} className={`canvas-wrap tool-${tool}`}>
      <svg
        ref={svgRef}
        className="board"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onDoubleClick={onDoubleClick}
        data-testid="board"
      >
        <defs>
          <pattern
            id="grid"
            width={28}
            height={28}
            patternUnits="userSpaceOnUse"
            patternTransform={`translate(${viewport.x} ${viewport.y}) scale(${viewport.zoom})`}
          >
            <circle cx={2} cy={2} r={1.6} fill={theme.grid} />
          </pattern>
          <filter id="sketchy" x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" />
            <feDisplacementMap in="SourceGraphic" scale="5" xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <filter id="shadow" x="-20%" y="-20%" width="140%" height="150%">
            <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#000" floodOpacity="0.16" />
          </filter>
        </defs>
        <rect data-ui width="100%" height="100%" fill={theme.background} />
        <rect data-ui width="100%" height="100%" fill="url(#grid)" />
        <g data-content transform={`translate(${viewport.x} ${viewport.y}) scale(${viewport.zoom})`}>
          {shapes.map((s) => {
            if (isBox(s)) {
              return <BoxView key={s.id} shape={s} theme={theme} sketchy={sketchy} hideText={s.id === editingId} />;
            }
            const from = byId.get(s.from), to = byId.get(s.to);
            if (!from || !to || !isBox(from) || !isBox(to)) return null;
            return (
              <ArrowView key={s.id} arrow={s} from={from} to={to} theme={theme} sketchy={sketchy} selected={selectedSet.has(s.id)} />
            );
          })}
          {draftFrom && isBox(draftFrom) && arrowDraft ? (
            <line
              data-ui
              x1={draftFrom.x + draftFrom.w / 2}
              y1={draftFrom.y + draftFrom.h / 2}
              x2={arrowDraft.x}
              y2={arrowDraft.y}
              stroke="#7c5cff"
              strokeWidth={2.5 / viewport.zoom}
              strokeDasharray={`${8 / viewport.zoom} ${6 / viewport.zoom}`}
              pointerEvents="none"
            />
          ) : null}
          {selectedBoxes.map((s) => (
            <g key={s.id} data-ui>
              <rect
                x={s.x - 6}
                y={s.y - 6}
                width={s.w + 12}
                height={s.h + 12}
                fill="none"
                stroke="#7c5cff"
                strokeWidth={2 / viewport.zoom}
                strokeDasharray={`${6 / viewport.zoom} ${4 / viewport.zoom}`}
                rx={8}
                pointerEvents="none"
              />
              {selectedBoxes.length === 1 ? (
                <rect
                  data-handle={s.id}
                  data-testid="resize-handle"
                  className="resize-handle"
                  x={s.x + s.w + 6 - handleSize / 2}
                  y={s.y + s.h + 6 - handleSize / 2}
                  width={handleSize}
                  height={handleSize}
                  rx={3 / viewport.zoom}
                  fill="#fff"
                  stroke="#7c5cff"
                  strokeWidth={2 / viewport.zoom}
                />
              ) : null}
            </g>
          ))}
        </g>
      </svg>
      {editing && isBox(editing) ? (
        <TextEditor
          key={editing.id}
          shape={editing}
          viewport={viewport}
          sketchy={sketchy}
          onDone={(text) => {
            if (text !== editing.text) dispatch({ type: "update", id: editing.id, patch: { text } });
            props.setEditingId(null);
          }}
        />
      ) : null}
    </div>
  );
}

function TextEditor({
  shape,
  viewport,
  sketchy,
  onDone,
}: {
  shape: BoxShape;
  viewport: Viewport;
  sketchy: boolean;
  onDone: (text: string) => void;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const done = useRef(false);
  useEffect(() => {
    // The editor can mount inside pointerdown; the browser's mousedown default would steal focus right after.
    const frame = requestAnimationFrame(() => {
      ref.current?.focus();
      ref.current?.select();
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  const finish = () => {
    if (done.current) return;
    done.current = true;
    onDone(ref.current?.value ?? shape.text);
  };
  const z = viewport.zoom;
  return (
    <textarea
      ref={ref}
      className="text-editor"
      aria-label="Edit text"
      defaultValue={shape.text}
      onBlur={finish}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Escape" || (e.key === "Enter" && (e.metaKey || e.ctrlKey))) finish();
      }}
      style={{
        left: shape.x * z + viewport.x,
        top: shape.y * z + viewport.y,
        width: shape.w * z,
        height: shape.h * z,
        fontSize: defaultFontSize(shape) * z,
        fontWeight: shape.bold ? 700 : 500,
        fontFamily: sketchy ? SKETCHY_FONT : CLEAN_FONT,
        padding: `${12 * z}px`,
      }}
    />
  );
}
