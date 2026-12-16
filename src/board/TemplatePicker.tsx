import { useEffect } from "react";
import { TEMPLATES, type Template } from "./templates";

interface Props {
  onPick: (template: Template | null) => void;
  onClose: () => void;
}

export function TemplatePicker({ onPick, onClose }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onPointerDown={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="template-title"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <h2 id="template-title">What are we making today?</h2>
        <p className="modal-sub">Start from a template, or go wild on a blank board. You can undo either.</p>
        <div className="template-grid">
          {TEMPLATES.map((t) => (
            <button key={t.id} className="template-card" onClick={() => onPick(t)}>
              <span className="template-emoji">{t.emoji}</span>
              <span className="template-name">{t.name}</span>
              <span className="template-blurb">{t.blurb}</span>
            </button>
          ))}
          <button className="template-card blank" onClick={() => onPick(null)}>
            <span className="template-emoji">✨</span>
            <span className="template-name">Blank board</span>
            <span className="template-blurb">Just you and the dots</span>
          </button>
        </div>
      </div>
    </div>
  );
}
