import type { BoxShape, Shape } from "./types";
import { isBox } from "./types";

export interface HistoryState {
  past: Shape[][];
  present: Shape[];
  future: Shape[][];
}

const HISTORY_LIMIT = 100;

export type Action =
  | { type: "add"; shapes: Shape[] }
  | { type: "update"; id: string; patch: Partial<BoxShape>; record?: boolean }
  | { type: "move"; ids: string[]; dx: number; dy: number; record?: boolean }
  | { type: "delete"; ids: string[] }
  | { type: "reorder"; id: string; to: "front" | "back" }
  | { type: "replace"; shapes: Shape[] }
  | { type: "checkpoint" }
  | { type: "endGesture" }
  | { type: "undo" }
  | { type: "redo" };

export const initialHistory = (present: Shape[] = []): HistoryState => ({
  past: [],
  present,
  future: [],
});

function commit(state: HistoryState, present: Shape[]): HistoryState {
  if (present === state.present) return state;
  return {
    past: [...state.past, state.present].slice(-HISTORY_LIMIT),
    present,
    future: [],
  };
}

function apply(state: HistoryState, present: Shape[], record = true): HistoryState {
  return record ? commit(state, present) : { ...state, present };
}

export function boardReducer(state: HistoryState, action: Action): HistoryState {
  const shapes = state.present;
  switch (action.type) {
    case "add":
      return commit(state, [...shapes, ...action.shapes]);
    case "update": {
      const next = shapes.map((s) =>
        s.id === action.id && isBox(s) ? { ...s, ...action.patch } : s,
      );
      return apply(state, next, action.record);
    }
    case "move": {
      if (action.dx === 0 && action.dy === 0) return state;
      const ids = new Set(action.ids);
      const next = shapes.map((s) =>
        ids.has(s.id) && isBox(s) ? { ...s, x: s.x + action.dx, y: s.y + action.dy } : s,
      );
      return apply(state, next, action.record);
    }
    case "delete": {
      const ids = new Set(action.ids);
      if (!shapes.some((s) => ids.has(s.id))) return state;
      return commit(
        state,
        shapes.filter(
          (s) => !ids.has(s.id) && !(s.kind === "arrow" && (ids.has(s.from) || ids.has(s.to))),
        ),
      );
    }
    case "reorder": {
      const target = shapes.find((s) => s.id === action.id);
      if (!target) return state;
      const rest = shapes.filter((s) => s.id !== action.id);
      return commit(state, action.to === "front" ? [...rest, target] : [target, ...rest]);
    }
    case "replace":
      return commit(state, action.shapes);
    case "checkpoint":
      // Gestures stream un-recorded updates; snapshot once so the whole gesture undoes in one step.
      return { past: [...state.past, state.present].slice(-HISTORY_LIMIT), present: state.present, future: [] };
    case "endGesture": {
      const last = state.past[state.past.length - 1];
      return last === state.present ? { ...state, past: state.past.slice(0, -1) } : state;
    }
    case "undo": {
      if (state.past.length === 0) return state;
      const previous = state.past[state.past.length - 1];
      return { past: state.past.slice(0, -1), present: previous, future: [state.present, ...state.future] };
    }
    case "redo": {
      if (state.future.length === 0) return state;
      const [next, ...future] = state.future;
      return { past: [...state.past, state.present], present: next, future };
    }
  }
}

export const STORAGE_KEY = "naw:v1";

interface SavedBoard {
  version: 1;
  shapes: Shape[];
}

/** Soften the old saturated peach so saved boards pick up the pastel palette. */
const COLOR_MIGRATIONS: Record<string, string> = {
  "#ffb38a": "#ffd4bc",
  "#ffe066": "#fff0a8",
};

function migrateShapeColors(shapes: Shape[]): Shape[] {
  return shapes.map((s) => {
    const next = COLOR_MIGRATIONS[s.color];
    return next ? { ...s, color: next } : s;
  });
}

export function loadBoard(storage: Pick<Storage, "getItem"> = localStorage): Shape[] | null {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedBoard;
    return parsed.version === 1 && Array.isArray(parsed.shapes)
      ? migrateShapeColors(parsed.shapes)
      : null;
  } catch {
    return null;
  }
}

export function saveBoard(shapes: Shape[], storage: Pick<Storage, "setItem"> = localStorage) {
  const data: SavedBoard = { version: 1, shapes };
  storage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export const newId = () => Math.random().toString(36).slice(2, 10);
