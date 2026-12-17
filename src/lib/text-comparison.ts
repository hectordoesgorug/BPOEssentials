import { createTwoFilesPatch, diffArrays, type ArrayChange } from "diff";
import { textLimit } from "./text-limits";

export type Granularity = "Line" | "Word" | "Character";
export type ComparisonOptions = { granularity: Granularity; ignoreWhitespace: boolean; ignoreCase: boolean };
export type Comparison = { changes: ArrayChange<string>[]; lines: ArrayChange<string>[]; counts: { added: number; removed: number; unchanged: number }; patch: string };

function tokenize(value: string, granularity: Granularity): string[] {
  if (granularity === "Line") return value.match(/[^\n]*\n|[^\n]+$/g) ?? [];
  if (granularity === "Word") return value.match(/[\p{L}\p{N}_]+|[^\S\n]+|\n|[^\s\p{L}\p{N}_]/gu) ?? [];
  return Array.from(value);
}

export function compareText(original: string, modified: string, options: ComparisonOptions): Comparison {
  if (original.length > textLimit || modified.length > textLimit) throw new Error("Each input is limited to 200,000 UTF-16 units.");
  const normalize = (s: string) => {
    const value = options.ignoreWhitespace ? s.replace(/\s/gu, "") : s;
    return options.ignoreCase ? value.toLowerCase() : value;
  };
  const run = (kind: Granularity) => {
    const tokens = (s: string) => tokenize(s, kind).filter(t => !options.ignoreWhitespace || kind === "Line" || !/^\s+$/u.test(t) || t.includes("\n"));
    const result = diffArrays(tokens(original), tokens(modified), {
      comparator: (a, b) => normalize(a) === normalize(b), maxEditLength: 2000, timeout: 1500,
    });
    if (!result) throw new Error("Comparison exceeded the time or edit limit. Try smaller or more similar inputs.");
    return result;
  };
  const lines = run("Line");
  const changes = options.granularity === "Line" ? lines : run(options.granularity);
  const counts = { added: 0, removed: 0, unchanged: 0 };
  for (const line of lines) counts[line.added ? "added" : line.removed ? "removed" : "unchanged"] += line.count;
  const patch = createTwoFilesPatch("original", "modified", original, modified, "", "", { maxEditLength: 2000, timeout: 1500 });
  if (patch === undefined) throw new Error("Patch exceeded the time or edit limit. Try smaller or more similar inputs.");
  if (counts.added + counts.removed + counts.unchanged > 12000 || changes.length > 12000 || patch.length > 2000000) throw new Error("Comparison output is too large.");
  return { changes, lines, counts, patch };
}

export function comparisonText(changes: Comparison["changes"], hide: boolean) {
  return changes.filter(c => !hide || c.added || c.removed).map(c =>
    (c.added ? "+ " : c.removed ? "- " : "  ") + c.value.join("")).join("\n");
}
