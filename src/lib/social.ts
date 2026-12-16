export const presets = ["Preserve paragraph spacing", "Compact lines", "Single paragraph"] as const;
export type Preset = typeof presets[number];

export function formatCaption(source: string, preset: Preset) {
  const text = source.replace(/\r\n?/g, "\n").trim();
  let output: string;
  switch (preset) {
    case "Preserve paragraph spacing":
      output = text.replace(/\n(?:[^\S\n]*\n)+/gu, "\n\n");
      break;
    case "Compact lines":
      output = text.split("\n").map((line) => line.trim()).filter(Boolean).join("\n");
      break;
    case "Single paragraph":
      output = text.replace(/\s+/gu, " ");
      break;
  }
  return { output, characters: Array.from(output).length };
}

export type CaptionStyle = "bold" | "italic" | "bold-italic" | "monospace" | "strikethrough" | "underline";
type MathematicalStyle = Exclude<CaptionStyle, "strikethrough" | "underline">;

function mathematicalMap(style: MathematicalStyle) {
  const ranges: Record<string, number[]> = {
    bold: [0x1d400, 0x1d41a, 0x1d7ce],
    italic: [0x1d434, 0x1d44e],
    "bold-italic": [0x1d468, 0x1d482],
    monospace: [0x1d670, 0x1d68a, 0x1d7f6],
  };
  const bases = ranges[style];
  const map = new Map<string, string>();
  const rangesToMap: [number, number, number][] = [[65, bases[0], 90], [97, bases[1], 122]];
  if (bases[2] !== undefined) rangesToMap.push([48, bases[2], 57]);
  for (const [start, first, last] of rangesToMap) {
    for (let code = start; code <= last; code++) {
      let styled = String.fromCodePoint(first + code - start);
      if (style === "italic" && code === 104) styled = "ℎ";
      map.set(String.fromCharCode(code), styled);
    }
  }
  return map;
}

const styleMaps = new Map<MathematicalStyle, Map<string, string>>(
  (["bold", "italic", "bold-italic", "monospace"] as const)
    .map((style) => [style, mathematicalMap(style)]),
);
const decorativeToPlain = new Map<string, string>();
for (const mapping of styleMaps.values()) for (const [plain, decorative] of mapping) decorativeToPlain.set(decorative, plain);

export function removeCaptionFormatting(text: string): string {
  return [...text].map((point) => decorativeToPlain.get(point) ?? point)
    .join("").replace(/[\u0332\u0336]/gu, "");
}

export function applyCaptionStyle(text: string, style: CaptionStyle): string {
  const plain = removeCaptionFormatting(text);
  if (style === "strikethrough" || style === "underline") {
    const mark = style === "strikethrough" ? "\u0336" : "\u0332";
    const segments = new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(plain);
    return [...segments].map(({ segment }) => /\s/u.test(segment) ? segment : segment + mark).join("");
  }
  const mapping = styleMaps.get(style)!;
  return [...plain].map((point) => mapping.get(point) ?? point).join("");
}

export function captionTagCounts(text: string) {
  return {
    hashtags: (text.match(/#[\p{L}\p{N}_]+/gu) ?? []).length,
    mentions: (text.match(/@[\p{L}\p{N}_.]+/gu) ?? []).length,
  };
}

export const separators = { Space: " ", Comma: ", ", "New line": "\n" };
export type Separator = keyof typeof separators;

export function organizeHashtags(source: string, sorted: boolean, separator: Separator) {
  const tags = new Map<string, string>();
  let candidates = 0;
  for (const token of source.split(/[\s,]+/u)) {
    const body = token.replace(/^#+/, "");
    if (!body) continue;
    candidates++;
    const key = body.toLowerCase();
    if (!tags.has(key)) tags.set(key, "#" + body);
  }
  const ordered = sorted ? [...tags.keys()].sort().map((key) => tags.get(key)!) : [...tags.values()];
  return {
    candidates, unique: tags.size, duplicates: candidates - tags.size,
    output: ordered.join(separators[separator]),
  };
}

export function normalizeHashtagCollection(source: string) {
  if (source.length > 200000) throw Error("Use up to 200,000 characters for a saved collection.");
  const tags = organizeHashtags(source, false, "New line").output.split("\n").filter(Boolean);
  if (!tags.length) throw Error("Enter at least one hashtag before saving.");
  if (tags.length > 500) throw Error("A collection can contain up to 500 unique hashtags. Nothing was saved.");
  if (tags.some(tag => tag.length > 100)) throw Error("Each normalized hashtag must be 100 characters or fewer. Nothing was saved.");
  return tags;
}
