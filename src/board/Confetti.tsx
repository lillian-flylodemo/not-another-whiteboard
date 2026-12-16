import type { CSSProperties } from "react";

const COLORS = ["#ffe066", "#ff9ccf", "#8fd3ff", "#9be7b4", "#c9b6ff", "#ffb38a", "#7c5cff"];

const PIECES = Array.from({ length: 90 }, (_, i) => ({
  left: Math.random() * 100,
  delay: Math.random() * 0.25,
  duration: 1.4 + Math.random() * 1.2,
  drift: (Math.random() - 0.5) * 240,
  spin: (Math.random() - 0.5) * 1080,
  color: COLORS[i % COLORS.length],
  round: Math.random() > 0.6,
}));

/** Render with `key={burst}` so each burst remounts the layer and replays the animation. */
export function Confetti({ burst }: { burst: number }) {
  if (burst === 0) return null;
  return (
    <div className="confetti" aria-hidden data-testid="confetti">
      {PIECES.map((p, i) => (
        <span
          key={i}
          style={
            {
              left: `${p.left}%`,
              background: p.color,
              borderRadius: p.round ? "50%" : "2px",
              animationDelay: `${p.delay}s`,
              animationDuration: `${p.duration}s`,
              "--drift": `${p.drift}px`,
              "--spin": `${p.spin}deg`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
