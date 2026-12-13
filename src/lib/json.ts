export const indentation = { "Two spaces": "  ", "Four spaces": "    ", Tab: "\t" };
export type Indent = keyof typeof indentation;
export type JsonAction = "Format" | "Minify" | "Validate";
export const depthLimit = 128;
export const outputLimit = 500_000;

function failure(message: string) {
  return { output: "", message, error: true };
}

export function processJson(source: string, action: JsonAction, indent: Indent) {
  if (!/[^ \t\r\n]/.test(source)) return failure("Enter a JSON value first.");
  try {
    JSON.parse(source);
  } catch (error) {
    // Native messages can contain source fragments. Display only a recognized location.
    const location = error instanceof SyntaxError
      ? error.message.match(/\bline \d+ column \d+\b/i) ?? error.message.match(/\bposition \d+\b/i)
      : null;
    return failure("Invalid JSON" + (location ? " at " + location[0] : "") +
      ". Check double quotes, escapes, commas and matching brackets.");
  }
  if (action === "Validate") return { output: "", message: "Valid JSON.", error: false };

  // Syntax is already known to be valid. Copy quoted strings (including escapes),
  // punctuation and primitive lexemes directly, skipping only structural whitespace.
  const tokens = /"(?:[^"\\]|\\.)*"|[{}[\],:]|[a-z0-9+.E-]+/g;
  const pretty = action === "Format";
  const unit = indentation[indent];
  const parts: string[] = [];
  let length = 0;
  let depth = 0;
  let previous = "";
  for (const [token] of source.matchAll(tokens)) {
    const closes = token === "}" || token === "]";
    const afterOpen = previous === "{" || previous === "[";
    if (closes) depth--;
    const newline = previous === "," || (afterOpen && !closes) || (closes && !afterOpen);
    const prefix = !pretty ? "" : newline ? "\n" + unit.repeat(depth) : previous === ":" ? " " : "";
    if (token === "{" || token === "[") depth++;
    if (depth > depthLimit) {
      return failure("Valid JSON. Formatting and minification support up to 128 nested levels.");
    }
    length += prefix.length + token.length;
    if (length > outputLimit) {
      return failure("Valid JSON. Output exceeds 500,000 UTF-16 units. Try less indentation or Minify.");
    }
    if (prefix) parts.push(prefix);
    parts.push(token);
    previous = token;
  }
  return { output: parts.join(""), message: pretty ? "Valid JSON. Formatted." : "Valid JSON. Minified.", error: false };
}
