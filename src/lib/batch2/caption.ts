import { context, surface, dispose, mobilePixels, type ImageCanvas } from "../batch3/images";

export type Caption = {
  mode: "Meme" | "Caption Bar" | "Text" | "Custom"; top: string; bottom: string; text: string;
  position: number; below: boolean; background: string; color: string; font: string;
  size: number; uppercase: boolean; outline: boolean;
};
export type Overlay = { id: number; text: string; font: string; size: number; color: string; uppercase: boolean; outline: boolean; x: number; y: number };

export function overlayLayout(width: number, height: number, overlays: Overlay[]) {
  const canvas = surface(width, 1, mobilePixels);
  try {
    const ctx = context(canvas);
    return overlays.map(o => {
      const size = Math.max(1, Math.round(width * o.size / 100));
      const font = "bold " + size + "px " + o.font;
      ctx.font = font;
      const lines = wrapCaption(o.uppercase ? o.text.toUpperCase() : o.text, width * .9, s => ctx.measureText(s).width);
      const w = Math.min(width * .94, Math.max(...lines.map(s => ctx.measureText(s).width), 1) + size * .3);
      const h = lines.length * size * 1.2 + size * .2;
      if (h > height * .94) throw Error("A caption is too tall. Shorten it or reduce its font size.");
      const x = Math.max(w / 2, Math.min(width - w / 2, o.x * width));
      const y = Math.max(h / 2, Math.min(height - h / 2, o.y * height));
      return { ...o, font, lines, left: x - w / 2, top: y - h / 2, width: w, height: h, x, y, lineHeight: size * 1.2 };
    });
  } finally { dispose(canvas); }
}
export const initialCaption: Caption = {
  mode: "Meme", top: "", bottom: "", text: "", position: 7, below: false,
  background: "#ffffff", color: "#111111", font: "sans-serif", size: 5, uppercase: false, outline: false
};

export function wrapCaption(text: string, width: number, measure: (s: string) => number) {
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    let line = "";
    for (const word of paragraph.split(/\s+/u)) {
      const candidate = line ? line + " " + word : word;
      if (measure(candidate) <= width) { line = candidate; continue; }
      if (line) { lines.push(line); line = ""; }
      for (const char of Array.from(word)) {
        if (line && measure(line + char) > width) { lines.push(line); line = ""; }
        line += char;
      }
    }
    lines.push(line);
  }
  return lines;
}

export function renderCaption(image: ImageBitmap, config: Caption, jpeg = false, overlays: Overlay[] = []): ImageCanvas {
  const { width: w, height: h } = image;
  const size = Math.max(1, Math.round(w * config.size / 100)), margin = Math.max(2, w * .035);
  const measureCanvas = surface(w, 1, mobilePixels);
  try {
    const measure = context(measureCanvas);
    measure.font = "bold " + size + "px " + config.font;
    const wrap = (value: string) => value ? wrapCaption(config.uppercase ? value.toUpperCase() : value,
      w - margin * 2, s => measure.measureText(s).width) : [];
    const top = wrap(config.top), bottom = wrap(config.bottom), lines = wrap(config.text);
    const lineHeight = size * 1.2;
    const occupied = config.mode === "Meme" ? top.length + bottom.length : lines.length;
    if (config.mode !== "Caption Bar" && config.mode !== "Custom" && occupied * lineHeight + margin * 2 > h)
      throw Error("The caption does not fit this image. Reduce the font size or shorten the text.");
    const bar = config.mode === "Caption Bar" && lines.length ? Math.ceil(lines.length * lineHeight + margin * 2) : 0;
    const canvas = surface(w, h + bar, mobilePixels);
    try {
      const ctx = context(canvas);
      if (jpeg) { ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, w, h + bar); }
      const offset = config.mode === "Caption Bar" && !config.below ? bar : 0;
      ctx.drawImage(image, 0, offset);
      ctx.font = measure.font; ctx.fillStyle = config.color; ctx.textBaseline = "middle";
      ctx.lineJoin = "round"; ctx.lineWidth = Math.max(1, size / 12); ctx.strokeStyle = "#000000";
      function paint(text: string[], x: number, y: number, align: CanvasTextAlign, outline: boolean) {
        ctx.textAlign = align;
        text.forEach((line, i) => {
          if (outline) { ctx.strokeStyle = config.color.toLowerCase() === "#000000" ? "#ffffff" : "#000000"; ctx.strokeText(line, x, y + i * lineHeight); }
          ctx.fillText(line, x, y + i * lineHeight);
        });
      }
      if (config.mode === "Custom") {
        for (const o of overlayLayout(w, h, overlays)) {
          ctx.font = o.font; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = o.color;
          o.lines.forEach((line, i) => {
            const y = o.y + (i - (o.lines.length - 1) / 2) * o.lineHeight;
            if (o.outline) { ctx.strokeStyle = o.color.toLowerCase() === "#000000" ? "#ffffff" : "#000000"; ctx.strokeText(line, o.x, y); }
            ctx.fillText(line, o.x, y);
          });
        }
      } else if (config.mode === "Meme") {
        paint(top, w / 2, margin + lineHeight / 2, "center", config.outline);
        paint(bottom, w / 2, h - margin - (bottom.length - .5) * lineHeight, "center", config.outline);
      } else if (config.mode === "Caption Bar") {
        ctx.fillStyle = config.background; ctx.fillRect(0, config.below ? h : 0, w, bar);
        ctx.fillStyle = config.color;
        paint(lines, w / 2, (config.below ? h : 0) + margin + lineHeight / 2, "center", false);
      } else {
        const col = config.position % 3, row = Math.floor(config.position / 3);
        const x = col === 0 ? margin : col === 1 ? w / 2 : w - margin;
        const y = row === 0 ? margin + lineHeight / 2 : row === 1 ? (h - (lines.length - 1) * lineHeight) / 2 :
          h - margin - (lines.length - .5) * lineHeight;
        paint(lines, x, y, col === 0 ? "left" : col === 1 ? "center" : "right", config.outline);
      }
      return canvas;
    } catch (e) { dispose(canvas); throw e; }
  } finally { dispose(measureCanvas); }
}
