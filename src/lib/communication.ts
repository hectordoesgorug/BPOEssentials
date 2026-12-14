import { tokens } from "./records";

export const alphabet = "Alfa Bravo Charlie Delta Echo Foxtrot Golf Hotel India Juliett Kilo Lima Mike November Oscar Papa Quebec Romeo Sierra Tango Uniform Victor Whiskey X-Ray Yankee Zulu".split(" ");
const digits = "Zero One Two Three Four Five Six Seven Eight Nine".split(" ");
export function spell(input: string) {
  if (input.length > 20000) throw Error("Use up to 20,000 UTF-16 units.");
  return Array.from(input.replace(/\r\n?/g, "\n"), point => {
    if (/[a-z]/i.test(point)) return alphabet[point.toUpperCase().charCodeAt(0) - 65];
    if (/\d/.test(point)) return digits[Number(point)];
    if (point === " ") return "[space]";
    if (point === "\t") return "[tab]";
    if (point === "\n") return "[newline]";
    if (/[!-~]/.test(point)) return point;
    return "[U+" + point.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0") + "]";
  }).join(" ");
}
export function renderResponse(body: string, values: Record<string, string>) {
  const { parts, names } = tokens(body);
  let preview = "", missing = false;
  for (const part of parts) {
    const value = typeof part === "string" ? part : Object.hasOwn(values, part.name) ? values[part.name] : "";
    if (typeof part !== "string" && !value.trim()) {
      missing = true;
      preview += "{{" + part.name + "}}";
    } else preview += value;
    if (preview.length > 200000) return { names, preview: "Response exceeds 200,000 units. Shorten the values.", missing: true };
  }
  return { names, preview, missing };
}
