import type { Dispatch } from "react";
import type { Action } from "./store";
import { PALETTE, type Theme } from "./theme";
import { isBox, type Shape } from "./types";

interface Props {
  selection: Shape[];
  theme: Theme;
  dispatch: Dispatch<Action>;
  onDuplicate: () => void;
  onDelete: () => void;
}

export function Inspector({ selection, theme, dispatch, onDuplicate, onDelete }: Props) {
  if (selection.length === 0) return null;
  const boxes = selection.filter(isBox);
  const single = selection.length === 1 ? selection[0] : null;
  const current = boxes.length === 1 ? boxes[0].color : null;

  const recolor = (color: string) => {
    if (boxes.length === 0) return;
    dispatch({ type: "checkpoint" });
    for (const s of boxes) dispatch({ type: "update", id: s.id, patch: { color }, record: false });
    dispatch({ type: "endGesture" });
  };

  return (
    <aside className="inspector" aria-label="Selection">
      <div className="inspector-title">
        {selection.length === 1 ? labelFor(selection[0]) : `${selection.length} things selected`}
      </div>
      {boxes.length > 0 && !boxes.every((b) => b.kind === "sticker") ? (
        <div className="swatches" role="group" aria-label="Color">
          {PALETTE.map((c) => (
            <button
              key={c.value}
              className={`swatch ${current === c.value ? "active" : ""}`}
              style={{ background: c.value === "ink" ? theme.ink : c.value }}
              onClick={() => recolor(c.value)}
              title={c.name}
              aria-label={`Color ${c.name}`}
            />
          ))}
        </div>
      ) : null}
      <div className="inspector-actions">
        {single ? (
          <>
            <button onClick={() => dispatch({ type: "reorder", id: single.id, to: "front" })}>Bring to front</button>
            <button onClick={() => dispatch({ type: "reorder", id: single.id, to: "back" })}>Send to back</button>
          </>
        ) : null}
        {boxes.length > 0 ? <button onClick={onDuplicate}>Duplicate</button> : null}
        <button className="danger" onClick={onDelete}>
          Delete
        </button>
      </div>
      <p className="inspector-hint">
        {single && isBox(single) && single.kind !== "sticker" ? "Double-click to edit text. " : ""}
        Drag the corner handle to resize.
      </p>
    </aside>
  );
}

function labelFor(s: Shape) {
  switch (s.kind) {
    case "sticky":
      return "Sticky note";
    case "rect":
      return "Box";
    case "ellipse":
      return "Bubble";
    case "text":
      return "Text";
    case "sticker":
      return `Sticker ${s.text}`;
    case "arrow":
      return "Arrow";
  }
}
