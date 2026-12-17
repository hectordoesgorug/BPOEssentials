import type { Comparison } from "./text-comparison";

type Part = { text: string; kind: "same" | "added" | "removed" };
type Line = { number: number; parts: Part[]; changed: boolean };
export type DisplayRow = { left?: Line; right?: Line; changed: boolean };

export function displayRows(changes: Comparison["changes"]): DisplayRow[] {
  const result: DisplayRow[] = [], left: Line[] = [], right: Line[] = [];
  let a: Line = { number: 1, parts: [], changed: false }, b: Line = { number: 1, parts: [], changed: false };
  function add(line: Line, text: string, kind: Part["kind"]) {
    if (text) {
      const last = line.parts.at(-1);
      if (last?.kind === kind) last.text += text; else line.parts.push({ text, kind });
    }
    if (kind !== "same") line.changed = true;
  }
  function endLeft() { left.push(a); a = { number: a.number + 1, parts: [], changed: false }; }
  function endRight() { right.push(b); b = { number: b.number + 1, parts: [], changed: false }; }
  function flush() {
    for (let i = 0; i < Math.max(left.length, right.length); i++) {
      const l = left[i], r = right[i];
      result.push({ left: l, right: r, changed: !l || !r || l.changed || r.changed });
    }
    left.length = 0; right.length = 0;
  }
  for (const change of changes) {
    const kind = change.added ? "added" : change.removed ? "removed" : "same";
    const pieces = change.value.join("").split("\n");
    pieces.forEach((piece, index) => {
      if (kind !== "added") add(a, piece, kind);
      if (kind !== "removed") add(b, piece, kind);
      if (index < pieces.length - 1) {
        if (kind !== "added") endLeft();
        if (kind !== "removed") endRight();
        if (kind === "same") flush();
      }
    });
  }
  if (a.parts.length || a.changed) endLeft();
  if (b.parts.length || b.changed) endRight();
  flush();
  return result;
}
