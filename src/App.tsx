import { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState } from "react";
import { Canvas } from "./board/Canvas";
import { Confetti } from "./board/Confetti";
import { boardToPng, downloadBlob } from "./board/exportPng";
import { fitViewport, zoomAt } from "./board/geometry";
import { Inspector } from "./board/Inspector";
import { boardReducer, initialHistory, loadBoard, newId, saveBoard } from "./board/store";
import { TemplatePicker } from "./board/TemplatePicker";
import type { Template } from "./board/templates";
import { THEMES } from "./board/theme";
import { TOOL_KEYS, Toolbar } from "./board/Toolbar";
import { isBox, type Shape, type ThemeId, type Tool, type Viewport } from "./board/types";

const PREFS_KEY = "naw:prefs:v1";

interface Prefs {
  theme: ThemeId;
  sketchy: boolean;
}

function loadPrefs(): Prefs {
  try {
    const p = JSON.parse(localStorage.getItem(PREFS_KEY) ?? "null") as Prefs | null;
    if (p && p.theme in THEMES) return { theme: p.theme, sketchy: Boolean(p.sketchy) };
  } catch {
    /* fall through to defaults */
  }
  return { theme: "paper", sketchy: false };
}

export default function App() {
  const [history, dispatch] = useReducer(boardReducer, undefined, () => initialHistory(loadBoard() ?? []));
  const shapes = history.present;
  const [prefs, setPrefs] = useState(loadPrefs);
  const [tool, setTool] = useState<Tool>("select");
  const [sticker, setSticker] = useState("🚀");
  const [selectedRaw, setSelected] = useState<string[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewport, setViewport] = useState<Viewport>({ x: 0, y: 0, zoom: 1 });
  const [showTemplates, setShowTemplates] = useState(() => shapes.length === 0);
  const [burst, setBurst] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  const theme = THEMES[prefs.theme];
  const ids = new Set(shapes.map((s) => s.id));
  const selected = selectedRaw.filter((id) => ids.has(id));
  const selection = shapes.filter((s) => selected.includes(s.id));

  useEffect(() => saveBoard(shapes), [shapes]);
  useEffect(() => localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)), [prefs]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  const fit = useCallback((target: Shape[]) => {
    const el = wrapRef.current;
    if (el) setViewport(fitViewport(target, el.clientWidth, el.clientHeight));
  }, []);

  useLayoutEffect(() => {
    fit(history.present);
    // Only fit the restored board on first paint; later fits are explicit.
  }, []);

  const applyTemplate = (t: Template | null) => {
    const next = t ? t.build() : [];
    dispatch({ type: "replace", shapes: next });
    setSelected([]);
    setShowTemplates(false);
    fit(next);
    setToast(t ? `${t.emoji} ${t.name} board ready` : "Fresh board. Go!");
  };

  const deleteSelection = useCallback(() => {
    if (selected.length === 0) return;
    dispatch({ type: "delete", ids: selected });
    setSelected([]);
  }, [selected]);

  const duplicateSelection = useCallback(() => {
    const map = new Map<string, string>();
    const copies: Shape[] = [];
    for (const s of shapes) {
      if (isBox(s) && selected.includes(s.id)) {
        const id = newId();
        map.set(s.id, id);
        copies.push({ ...s, id, x: s.x + 32, y: s.y + 32 });
      }
    }
    for (const s of shapes) {
      if (s.kind === "arrow" && map.has(s.from) && map.has(s.to)) {
        copies.push({ ...s, id: newId(), from: map.get(s.from)!, to: map.get(s.to)! });
      }
    }
    if (copies.length === 0) return;
    dispatch({ type: "add", shapes: copies });
    setSelected([...map.values()]);
  }, [shapes, selected]);

  const exportPng = async () => {
    const svg = svgRef.current;
    if (!svg || shapes.length === 0) {
      setToast("Add something first, then export");
      return;
    }
    setSelected([]);
    try {
      const blob = await boardToPng(svg, shapes, theme, prefs.sketchy);
      downloadBlob(blob, "not-another-whiteboard.png");
      setBurst((b) => b + 1);
      setToast("Exported! Your PNG is downloading 🎉");
    } catch (err) {
      setToast(err instanceof Error ? err.message : "Export failed");
    }
  };

  const zoomBy = (factor: number) => {
    const el = wrapRef.current;
    if (!el) return;
    setViewport((v) => zoomAt(v, el.clientWidth / 2, el.clientHeight / 2, v.zoom * factor));
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest("input, textarea, [contenteditable]") || showTemplates) return;
      const mod = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();
      if (mod && key === "z") {
        e.preventDefault();
        dispatch({ type: e.shiftKey ? "redo" : "undo" });
      } else if (mod && key === "y") {
        e.preventDefault();
        dispatch({ type: "redo" });
      } else if (mod && key === "d") {
        e.preventDefault();
        duplicateSelection();
      } else if (key === "delete" || key === "backspace") {
        e.preventDefault();
        deleteSelection();
      } else if (key === "escape") {
        setSelected([]);
        setTool("select");
      } else if (key === "enter" && selected.length === 1) {
        const s = shapes.find((x) => x.id === selected[0]);
        if (s && isBox(s) && s.kind !== "sticker") {
          e.preventDefault();
          setEditingId(s.id);
        }
      } else if (!mod && !e.altKey && TOOL_KEYS[key]) {
        setTool(TOOL_KEYS[key]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [deleteSelection, duplicateSelection, selected, shapes, showTemplates]);

  const count = shapes.filter(isBox).length;

  return (
    <div className={`app theme-${theme.id} ${prefs.sketchy ? "is-sketchy" : ""}`}>
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden>
            🖍️
          </span>
          <div>
            <h1>Not Another Whiteboard</h1>
            <p className="tagline">ok, it is one. but it&rsquo;s a fun one.</p>
          </div>
        </div>
        <div className="topbar-group">
          <button onClick={() => setShowTemplates(true)}>🧩 Templates</button>
          <button onClick={() => dispatch({ type: "undo" })} disabled={history.past.length === 0} title="Undo (Ctrl+Z)">
            ↩︎ Undo
          </button>
          <button onClick={() => dispatch({ type: "redo" })} disabled={history.future.length === 0} title="Redo (Ctrl+Shift+Z)">
            ↪︎ Redo
          </button>
        </div>
        <div className="topbar-group">
          <div className="segmented" role="radiogroup" aria-label="Theme">
            {Object.values(THEMES).map((t) => (
              <button
                key={t.id}
                role="radio"
                aria-checked={prefs.theme === t.id}
                className={prefs.theme === t.id ? "active" : ""}
                onClick={() => setPrefs((p) => ({ ...p, theme: t.id }))}
              >
                <span className="theme-dot" style={{ background: t.background, borderColor: t.grid }} />
                {t.label}
              </button>
            ))}
          </div>
          <label className="toggle">
            <input
              type="checkbox"
              checked={prefs.sketchy}
              onChange={(e) => setPrefs((p) => ({ ...p, sketchy: e.target.checked }))}
            />
            <span className="toggle-track" aria-hidden />
            Sketchy
          </label>
          <button className="primary" onClick={exportPng}>
            📸 Export PNG
          </button>
        </div>
      </header>

      <main className="workspace">
        <Toolbar tool={tool} sticker={sticker} setTool={setTool} setSticker={setSticker} />
        <Canvas
          shapes={shapes}
          theme={theme}
          sketchy={prefs.sketchy}
          tool={tool}
          sticker={sticker}
          selected={selected}
          viewport={viewport}
          editingId={editingId}
          svgRef={svgRef}
          wrapRef={wrapRef}
          dispatch={dispatch}
          setTool={setTool}
          setSelected={setSelected}
          setViewport={setViewport}
          setEditingId={setEditingId}
        />
        <Inspector
          selection={selection}
          theme={theme}
          dispatch={dispatch}
          onDuplicate={duplicateSelection}
          onDelete={deleteSelection}
        />
        <div className="statusbar">
          <span className="saved-dot" aria-hidden />
          Saved in this browser · {count} {count === 1 ? "thing" : "things"}
          {count === 0 ? <span className="status-hint"> · double-click anywhere to add a sticky</span> : null}
        </div>
        <div className="zoombar">
          <button onClick={() => zoomBy(1 / 1.2)} aria-label="Zoom out">−</button>
          <button className="zoom-level" onClick={() => setViewport((v) => ({ ...v, zoom: 1 }))} title="Reset to 100%">
            {Math.round(viewport.zoom * 100)}%
          </button>
          <button onClick={() => zoomBy(1.2)} aria-label="Zoom in">+</button>
          <button onClick={() => fit(shapes)} title="Fit everything on screen">Fit</button>
        </div>
      </main>

      {showTemplates ? <TemplatePicker onPick={applyTemplate} onClose={() => setShowTemplates(false)} /> : null}
      <Confetti key={burst} burst={burst} />
      {toast ? (
        <div className="toast" role="status">
          {toast}
        </div>
      ) : null}
    </div>
  );
}
