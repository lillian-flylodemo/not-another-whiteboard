import { STICKERS } from "./theme";
import type { Tool } from "./types";

const TOOLS: { id: Tool; label: string; key: string; icon: string }[] = [
  { id: "select", label: "Select and move", key: "V", icon: "🖱️" },
  { id: "sticky", label: "Sticky note", key: "N", icon: "🗒️" },
  { id: "rect", label: "Box", key: "R", icon: "⬜" },
  { id: "ellipse", label: "Bubble", key: "O", icon: "⚪" },
  { id: "text", label: "Text", key: "T", icon: "🔤" },
  { id: "arrow", label: "Arrow: drag from one shape to another", key: "A", icon: "↗️" },
];

export const TOOL_KEYS: Record<string, Tool> = Object.fromEntries(
  [...TOOLS.map((t) => [t.key.toLowerCase(), t.id]), ["s", "sticker"]],
) as Record<string, Tool>;

interface Props {
  tool: Tool;
  sticker: string;
  setTool: (t: Tool) => void;
  setSticker: (s: string) => void;
}

export function Toolbar({ tool, sticker, setTool, setSticker }: Props) {
  return (
    <nav className="toolbar" aria-label="Tools">
      {TOOLS.map((t) => (
        <button
          key={t.id}
          className={`tool ${tool === t.id ? "active" : ""}`}
          onClick={() => setTool(t.id)}
          title={`${t.label} (${t.key})`}
          aria-label={t.label}
          aria-pressed={tool === t.id}
        >
          <span className="tool-icon">{t.icon}</span>
          <kbd>{t.key}</kbd>
        </button>
      ))}
      <div className="toolbar-divider" />
      <div className="sticker-tray" role="group" aria-label="Stickers">
        {STICKERS.map((s) => (
          <button
            key={s}
            className={`sticker ${tool === "sticker" && sticker === s ? "active" : ""}`}
            onClick={() => {
              setSticker(s);
              setTool("sticker");
            }}
            title={`Place ${s} sticker (S)`}
            aria-label={`Sticker ${s}`}
          >
            {s}
          </button>
        ))}
      </div>
    </nav>
  );
}
