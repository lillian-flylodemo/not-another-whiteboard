import cleanFontUrl from "@fontsource/figtree/files/figtree-latin-500-normal.woff2?url";
import cleanFontBoldUrl from "@fontsource/figtree/files/figtree-latin-700-normal.woff2?url";
import sketchyFontUrl from "@fontsource/patrick-hand/files/patrick-hand-latin-400-normal.woff2?url";
import { boundsOf } from "./geometry";
import type { Theme } from "./theme";
import type { Shape } from "./types";

const PADDING = 60;
const SCALE = 2;

async function fontDataUrl(url: string): Promise<string> {
  const blob = await (await fetch(url)).blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/** An SVG drawn through <img> cannot reach the page's web fonts, so the font is inlined as a data URL. */
async function boardFontFace(sketchy: boolean): Promise<string> {
  if (sketchy) {
    const dataUrl = await fontDataUrl(sketchyFontUrl);
    return `@font-face{font-family:"Patrick Hand";src:url(${dataUrl}) format("woff2");}`;
  }
  const [regular, bold] = await Promise.all([fontDataUrl(cleanFontUrl), fontDataUrl(cleanFontBoldUrl)]);
  return [
    `@font-face{font-family:"Figtree";font-weight:500;src:url(${regular}) format("woff2");}`,
    `@font-face{font-family:"Figtree";font-weight:700;src:url(${bold}) format("woff2");}`,
  ].join("");
}

/** Renders the live board (without selection chrome) to a PNG blob cropped to its content. */
export async function boardToPng(svg: SVGSVGElement, shapes: Shape[], theme: Theme, sketchy: boolean): Promise<Blob> {
  const b = boundsOf(shapes);
  if (!b) throw new Error("Nothing to export yet");
  const width = b.w + PADDING * 2;
  const height = b.h + PADDING * 2;

  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.querySelectorAll("[data-ui]").forEach((n) => n.remove());
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", String(width));
  clone.setAttribute("height", String(height));
  clone.setAttribute("viewBox", `${b.x - PADDING} ${b.y - PADDING} ${width} ${height}`);
  clone.querySelector("[data-content]")?.removeAttribute("transform");
  const bg = document.createElementNS("http://www.w3.org/2000/svg", "rect");
  bg.setAttribute("x", String(b.x - PADDING));
  bg.setAttribute("y", String(b.y - PADDING));
  bg.setAttribute("width", String(width));
  bg.setAttribute("height", String(height));
  bg.setAttribute("fill", theme.background);
  clone.insertBefore(bg, clone.querySelector("[data-content]"));
  const style = document.createElementNS("http://www.w3.org/2000/svg", "style");
  style.textContent = await boardFontFace(sketchy);
  clone.insertBefore(style, clone.firstChild);

  const markup = new XMLSerializer().serializeToString(clone);
  const url = URL.createObjectURL(new Blob([markup], { type: "image/svg+xml;charset=utf-8" }));
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(width * SCALE);
    canvas.height = Math.ceil(height * SCALE);
    const ctx = canvas.getContext("2d")!;
    ctx.scale(SCALE, SCALE);
    ctx.drawImage(img, 0, 0, width, height);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Export failed"))), "image/png"),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
