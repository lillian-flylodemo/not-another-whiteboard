import { describe, expect, it } from "vitest";
import { boardReducer, initialHistory, loadBoard, saveBoard, STORAGE_KEY } from "./store";
import type { BoxShape, Shape } from "./types";

const box = (id: string, x = 0, y = 0): BoxShape => ({
  id,
  kind: "sticky",
  x,
  y,
  w: 100,
  h: 100,
  color: "#fff0a8",
  text: id,
});

const run = (shapes: Shape[], ...actions: Parameters<typeof boardReducer>[1][]) =>
  actions.reduce(boardReducer, initialHistory(shapes));

describe("boardReducer", () => {
  it("adds shapes and undoes the add", () => {
    const added = run([], { type: "add", shapes: [box("a")] });
    expect(added.present.map((s) => s.id)).toEqual(["a"]);
    const undone = boardReducer(added, { type: "undo" });
    expect(undone.present).toEqual([]);
    expect(boardReducer(undone, { type: "redo" }).present.map((s) => s.id)).toEqual(["a"]);
  });

  it("moves only the requested shapes", () => {
    const state = run([box("a"), box("b")], { type: "move", ids: ["a"], dx: 10, dy: 5 });
    expect(state.present[0]).toMatchObject({ x: 10, y: 5 });
    expect(state.present[1]).toMatchObject({ x: 0, y: 0 });
  });

  it("deletes a shape together with arrows attached to it", () => {
    const state = run(
      [box("a"), box("b"), box("c"), { id: "ab", kind: "arrow", from: "a", to: "b", color: "ink" }],
      { type: "delete", ids: ["a"] },
    );
    expect(state.present.map((s) => s.id)).toEqual(["b", "c"]);
  });

  it("records a whole drag gesture as one undo step", () => {
    const state = run(
      [box("a")],
      { type: "checkpoint" },
      { type: "move", ids: ["a"], dx: 5, dy: 0, record: false },
      { type: "move", ids: ["a"], dx: 5, dy: 0, record: false },
      { type: "endGesture" },
    );
    expect(state.present[0]).toMatchObject({ x: 10 });
    expect(state.past).toHaveLength(1);
    expect(boardReducer(state, { type: "undo" }).present[0]).toMatchObject({ x: 0 });
  });

  it("drops the checkpoint when a gesture changes nothing", () => {
    const state = run([box("a")], { type: "checkpoint" }, { type: "endGesture" });
    expect(state.past).toHaveLength(0);
  });

  it("clears redo history after a new edit", () => {
    const state = run(
      [],
      { type: "add", shapes: [box("a")] },
      { type: "undo" },
      { type: "add", shapes: [box("b")] },
    );
    expect(state.future).toHaveLength(0);
    expect(boardReducer(state, { type: "redo" })).toBe(state);
  });

  it("brings a shape to the front and sends it to the back", () => {
    const front = run([box("a"), box("b"), box("c")], { type: "reorder", id: "a", to: "front" });
    expect(front.present.map((s) => s.id)).toEqual(["b", "c", "a"]);
    const back = boardReducer(front, { type: "reorder", id: "c", to: "back" });
    expect(back.present.map((s) => s.id)).toEqual(["c", "b", "a"]);
  });
});

describe("board persistence", () => {
  const memory = () => {
    const data = new Map<string, string>();
    return {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
    };
  };

  it("round-trips shapes through storage", () => {
    const storage = memory();
    const shapes = [box("a", 4, 2), box("b")];
    saveBoard(shapes, storage);
    expect(loadBoard(storage)).toEqual(shapes);
  });

  it("ignores missing or corrupt saves", () => {
    const storage = memory();
    expect(loadBoard(storage)).toBeNull();
    storage.setItem(STORAGE_KEY, "{not json");
    expect(loadBoard(storage)).toBeNull();
    storage.setItem(STORAGE_KEY, JSON.stringify({ version: 99, shapes: [] }));
    expect(loadBoard(storage)).toBeNull();
  });

  it("migrates the old saturated peach to pastel peach", () => {
    const storage = memory();
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        shapes: [{ ...box("a"), color: "#ffb38a" }, box("b")],
      }),
    );
    expect(loadBoard(storage)?.map((s) => s.color)).toEqual(["#ffd4bc", "#fff0a8"]);
  });

  it("migrates the old saturated lemon to pastel lemon", () => {
    const storage = memory();
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        shapes: [{ ...box("a"), color: "#ffe066" }],
      }),
    );
    expect(loadBoard(storage)?.[0]?.color).toBe("#fff0a8");
  });
});
