export type ResizeOptions = { width: number; height: number; percent?: number; mode?: "fit" | "fill" | "stretch"; pad?: boolean; lock?: boolean; axis?: "width" | "height"; noUpscale?: boolean };
export function geometry(sourceWidth: number, sourceHeight: number, options: ResizeOptions) {
  const aspect = sourceWidth / sourceHeight;
  const round = (value: number) => Math.max(1, Math.round(value));
  const { mode = "fit", noUpscale = false, pad = false, lock = false } = options;
  if (![sourceWidth, sourceHeight].every(x => Number.isSafeInteger(x) && x > 0)) throw Error("Invalid source dimensions");
  let w = options.width;
  let h = options.height;
  if (options.percent !== undefined) {
    if (!Number.isFinite(options.percent) || options.percent <= 0) throw Error("Invalid percentage");
    w = round(sourceWidth * options.percent / 100);
    h = round(sourceHeight * options.percent / 100);
  } else if (lock) {
    if (options.axis === "height") w = round(h * aspect);
    else h = round(w / aspect);
  }
  if (![w, h].every(x => Number.isSafeInteger(x) && x > 0)) throw Error("Invalid output box");
  let drawW = w;
  let drawH = h;
  if (mode === "stretch") {
    if (noUpscale) {
      drawW = w = Math.min(sourceWidth, w);
      drawH = h = Math.min(sourceHeight, h);
    }
  } else {
    const factor = (mode === "fill" ? Math.max : Math.min)(w / sourceWidth, h / sourceHeight);
    if (mode === "fill" && noUpscale && factor > 1) throw Error("Fill needs upscaling");
    const scale = noUpscale ? Math.min(1, factor) : factor;
    drawW = round(sourceWidth * scale);
    drawH = round(sourceHeight * scale);
    if (mode === "fit" && !pad) [w, h] = [drawW, drawH];
  }
  return { w, h, drawW, drawH, x: Math.floor((w - drawW) / 2), y: Math.floor((h - drawH) / 2) };
}

export function pixelCoordinate(box: Pick<DOMRect, "left" | "top" | "width" | "height">, x: number, y: number, width: number, height: number) {
  const bound = (n: number, limit: number) => Math.min(limit - 1, Math.max(0, Math.floor(n)));
  return [bound((x - box.left) * width / box.width, width), bound((y - box.top) * height / box.height, height)];
}

export function color(rgb: number[]) {
  const hex = "#" + rgb.map(v => v.toString(16).padStart(2, "0")).join("");
  const [r, g, b] = rgb.map(v => v / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  let h = !d ? 0 : max === r ? (g - b) / d : max === g ? 2 + (b - r) / d : 4 + (r - g) / d;
  h = ((Math.round(h * 60) + 360) % 360);
  return { hex, rgb, hsl: [h, Math.round(s * 1000) / 10, Math.round(l * 1000) / 10] };
}

export function palette(data: Uint8ClampedArray, count: number) {
  if (!Number.isInteger(count) || count < 2 || count > 16) throw Error("Palette size must be 2 to 16");
  const bins = new Map<number, { key: number; w: number; sums: number[]; rgb: number[] }>();
  for (let i = 0; i < data.length; i += 4) {
    const alpha = data[i + 3];
    if (!alpha) continue;
    const rgb = [data[i], data[i + 1], data[i + 2]];
    const key = rgb.reduce((k, c) => k * 32 + (c >> 3), 0);
    const bin = bins.get(key) ?? { key, w: 0, sums: [0, 0, 0], rgb: [0, 0, 0] };
    bin.w += alpha;
    rgb.forEach((c, j) => bin.sums[j] += c * alpha);
    bins.set(key, bin);
  }
  const items = [...bins.values()];
  if (!items.length) return [];
  for (const item of items) item.rgb = item.sums.map(sum => sum / item.w);
  const weight = (box: typeof items) => box.reduce((sum, item) => sum + item.w, 0);
  const total = weight(items);
  const boxes = [items];
  while (boxes.length < count) {
    let selected: { index: number; channel: number; score: number } | undefined;
    for (const [index, box] of boxes.entries()) {
      if (box.length < 2) continue;
      const ranges = [0, 1, 2].map(i => {
        let lo = 255, hi = 0;
        for (const item of box) [lo, hi] = [Math.min(lo, item.rgb[i]), Math.max(hi, item.rgb[i])];
        return hi - lo;
      });
      const channel = ranges.indexOf(Math.max(...ranges));
      const score = ranges[channel] * weight(box);
      if (!selected || selected.score < score) selected = { index, channel, score };
    }
    if (!selected) break;
    const { index, channel } = selected;
    const box = boxes[index].sort((a, b) => a.rgb[channel] - b.rgb[channel] || a.key - b.key);
    let cut = 1, cumulative = box[0].w;
    const half = weight(box) / 2;
    while (cut < box.length - 1 && cumulative < half) cumulative += box[cut++].w;
    boxes.splice(index, 1, box.slice(0, cut), box.slice(cut));
  }
  return boxes.map(box => {
    const w = weight(box);
    const rgb = [0, 1, 2].map(i => Math.round(box.reduce((sum, v) => sum + v.sums[i], 0) / w));
    return { ...color(rgb), percent: w / total * 100 };
  }).sort((a, b) => b.percent - a.percent || (a.hex < b.hex ? -1 : a.hex > b.hex ? 1 : 0));
}

export const cssPalette = (colors: ReturnType<typeof palette>) => ":root {\n" + colors.map((c, i) => "  --color-" + (i + 1) + ": " + c.hex + ";").join("\n") + "\n}\n";
export const textPalette = (colors: ReturnType<typeof palette>) => colors.map(c => c.hex + " (" + c.percent.toFixed(2) + "%)").join("\n") + "\n";
