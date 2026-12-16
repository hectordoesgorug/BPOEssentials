export type Format = "h1" | "h2" | "normal" | "bold" | "italic" | "underline" | "bullets";

export function formatNote(value: string, start: number, end: number, format: Format) {
  if (["h1", "h2", "normal", "bullets"].includes(format)) {
    const from = start === 0 ? 0 : value.lastIndexOf("\n", start - 1) + 1;
    const stop = end > start && value[end - 1] === "\n" ? end - 1 : end;
    const next = value.indexOf("\n", stop);
    const to = next < 0 ? value.length : next;
    const replacement = value.slice(from, to).split("\n").map(line => {
      const prefix = format === "h1" ? "# " : format === "h2" ? "## " : format === "bullets" ? "- " : "";
      return prefix + line.replace(/^(?:#{1,2} |[-*] )/, "");
    }).join("\n");
    return { value: value.slice(0, from) + replacement + value.slice(to), start: from, end: from + replacement.length };
  }
  const marker = format === "bold" ? "**" : format === "italic" ? "*" : "++";
  const selected = value.slice(start, end);
  if (value.slice(Math.max(0, start - marker.length), start) === marker && value.slice(end, end + marker.length) === marker) {
    return { value: value.slice(0, start - marker.length) + selected + value.slice(end + marker.length),
      start: start - marker.length, end: end - marker.length };
  }
  if (selected.includes("\n")) {
    const replacement = selected.split("\n").map(line => line ? marker + line + marker : "").join("\n");
    return { value: value.slice(0, start) + replacement + value.slice(end), start, end: start + replacement.length };
  }
  const wrapped = selected.startsWith(marker) && selected.endsWith(marker) && selected.length >= marker.length * 2;
  const replacement = wrapped ? selected.slice(marker.length, -marker.length) : marker + selected + marker;
  return { value: value.slice(0, start) + replacement + value.slice(end),
    start: wrapped ? start : start + marker.length, end: wrapped ? start + replacement.length : end + marker.length };
}

export function inlineNote(text: string): { text: string; style?: "bold" | "italic" | "underline" | "bold-italic" }[] {
  const parts: ReturnType<typeof inlineNote> = [];
  let pos = 0;
  for (const match of text.matchAll(/(<[^>\n]*>|\*\*\*([^*\n]+)\*\*\*|\*\*([^*\n]+)\*\*|\*([^*\n]+)\*|\+\+([^+\n]+)\+\+)/g)) {
    if (match.index > pos) parts.push({ text: text.slice(pos, match.index) });
    parts.push(match[1].startsWith("<") ? { text: match[1] } :
      { text: match[2] ?? match[3] ?? match[4] ?? match[5], style: match[2] ? "bold-italic" : match[3] ? "bold" : match[4] ? "italic" : "underline" });
    pos = match.index + match[0].length;
  }
  if (pos < text.length) parts.push({ text: text.slice(pos) });
  return parts;
}
