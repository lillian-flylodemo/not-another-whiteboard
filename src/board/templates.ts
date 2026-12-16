import { newId } from "./store";
import type { BoxShape, Shape } from "./types";

type BoxInit = Omit<BoxShape, "id">;

function builder() {
  const shapes: Shape[] = [];
  const box = (init: BoxInit) => {
    const s: BoxShape = { id: newId(), ...init };
    shapes.push(s);
    return s.id;
  };
  const arrow = (from: string, to: string) => {
    shapes.push({ id: newId(), kind: "arrow", from, to, color: "ink" });
  };
  const sticky = (x: number, y: number, text: string, color = "#ffe066") =>
    box({ kind: "sticky", x, y, w: 170, h: 150, color, text });
  const heading = (x: number, y: number, w: number, text: string, color: string) =>
    box({ kind: "rect", x, y, w, h: 64, color, text, bold: true, fontSize: 20 });
  const title = (x: number, y: number, w: number, text: string) =>
    box({ kind: "text", x, y, w, h: 56, color: "ink", text, bold: true, fontSize: 32 });
  return { shapes, box, arrow, sticky, heading, title };
}

export interface Template {
  id: string;
  name: string;
  blurb: string;
  emoji: string;
  build: () => Shape[];
}

export const TEMPLATES: Template[] = [
  {
    id: "brainstorm",
    name: "Brainstorm",
    blurb: "One big idea, lots of branches",
    emoji: "💡",
    build: () => {
      const b = builder();
      const center = b.box({ kind: "ellipse", x: 360, y: 260, w: 260, h: 150, color: "#c9b6ff", text: "What if lunch meetings were optional?", bold: true, fontSize: 19 });
      const ideas: [number, number, string, string][] = [
        [80, 40, "Async updates on Mondays", "#ffe066"],
        [400, 0, "Walking 1:1s", "#9be7b4"],
        [720, 40, "No-meeting Wednesday", "#8fd3ff"],
        [60, 470, "Shared playlist for focus", "#ff9ccf"],
        [400, 520, "Snack budget per squad", "#ffb38a"],
        [740, 470, "Demo day every Friday", "#ffe066"],
      ];
      for (const [x, y, text, color] of ideas) b.arrow(center, b.sticky(x, y, text, color));
      b.box({ kind: "sticker", x: 590, y: 220, w: 70, h: 70, color: "ink", text: "💡" });
      return b.shapes;
    },
  },
  {
    id: "retro",
    name: "Retro",
    blurb: "Went well, to improve, actions",
    emoji: "🔁",
    build: () => {
      const b = builder();
      b.title(0, -110, 640, "Sprint 42 retro");
      const cols: [string, string, string[]][] = [
        ["Went well 🌞", "#9be7b4", ["Launch landed on time", "Pairing on the API"]],
        ["To improve 🌧️", "#ffb38a", ["Too many Slack pings", "Flaky staging deploys"]],
        ["Actions ✅", "#8fd3ff", ["Owner for staging: Sam"]],
      ];
      cols.forEach(([name, color, notes], i) => {
        const x = i * 300;
        b.heading(x, 0, 260, name, color);
        notes.forEach((text, j) => b.sticky(x + 45, 100 + j * 180, text, color === "#8fd3ff" ? "#ffe066" : color));
      });
      return b.shapes;
    },
  },
  {
    id: "matrix",
    name: "Priority matrix",
    blurb: "Impact versus effort, 2x2",
    emoji: "🎯",
    build: () => {
      const b = builder();
      b.title(0, -120, 720, "Q3 bets: impact × effort");
      const quads: [number, number, string, string][] = [
        [0, 0, "Quick wins", "#9be7b4"],
        [370, 0, "Big bets", "#c9b6ff"],
        [0, 300, "Fill-ins", "#8fd3ff"],
        [370, 300, "Money pits", "#ff9ccf"],
      ];
      for (const [x, y, text, color] of quads) {
        b.box({ kind: "rect", x, y, w: 350, h: 280, color, text: "", fontSize: 18 });
        b.box({ kind: "text", x: x + 16, y: y + 12, w: 200, h: 40, color: "#2b2a33", text, bold: true, fontSize: 20 });
      }
      b.sticky(110, 90, "Dark mode", "#ffe066");
      b.sticky(470, 80, "Self-serve onboarding", "#ffe066");
      b.sticky(470, 380, "Rewrite billing", "#ffe066");
      b.box({ kind: "text", x: -250, y: 260, w: 230, h: 40, color: "ink", text: "↑ More impact", fontSize: 18 });
      b.box({ kind: "text", x: 260, y: 600, w: 240, h: 40, color: "ink", text: "More effort →", fontSize: 18 });
      return b.shapes;
    },
  },
  {
    id: "flow",
    name: "Flowchart",
    blurb: "Map a process step by step",
    emoji: "🧭",
    build: () => {
      const b = builder();
      const start = b.box({ kind: "ellipse", x: 0, y: 40, w: 170, h: 100, color: "#9be7b4", text: "Request comes in", bold: true });
      const triage = b.box({ kind: "rect", x: 250, y: 40, w: 190, h: 100, color: "#8fd3ff", text: "Triage within 1 day" });
      const decide = b.box({ kind: "ellipse", x: 520, y: 30, w: 200, h: 120, color: "#ffe066", text: "Is it urgent?", bold: true });
      const now = b.box({ kind: "rect", x: 800, y: -80, w: 190, h: 100, color: "#ff9ccf", text: "Page on-call" });
      const later = b.box({ kind: "rect", x: 800, y: 160, w: 190, h: 100, color: "#c9b6ff", text: "Add to next sprint" });
      const done = b.box({ kind: "ellipse", x: 1070, y: 40, w: 160, h: 100, color: "#9be7b4", text: "Done 🎉", bold: true });
      b.arrow(start, triage);
      b.arrow(triage, decide);
      b.arrow(decide, now);
      b.arrow(decide, later);
      b.arrow(now, done);
      b.arrow(later, done);
      return b.shapes;
    },
  },
  {
    id: "week",
    name: "Weekly plan",
    blurb: "Five days, one sticky at a time",
    emoji: "🗓️",
    build: () => {
      const b = builder();
      b.title(0, -110, 600, "This week");
      const days: [string, string[]][] = [
        ["Mon", ["Plan the week", "Inbox zero"]],
        ["Tue", ["Design review"]],
        ["Wed", ["Deep work 🎧"]],
        ["Thu", ["Customer calls", "Write the update"]],
        ["Fri", ["Demo + retro"]],
      ];
      const colors = ["#ffe066", "#ff9ccf", "#8fd3ff", "#9be7b4", "#c9b6ff"];
      days.forEach(([day, items], i) => {
        const x = i * 220;
        b.heading(x, 0, 190, day, colors[i]);
        items.forEach((text, j) => b.box({ kind: "sticky", x: x + 10, y: 90 + j * 160, w: 170, h: 140, color: colors[i], text }));
      });
      return b.shapes;
    },
  },
];
