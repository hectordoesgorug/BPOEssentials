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
