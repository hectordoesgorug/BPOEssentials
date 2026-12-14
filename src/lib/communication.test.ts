import { expect, test } from "vitest";
import { renderResponse, spell, alphabet } from "./communication";
test("single pass, shared placeholders, escaped and missing values", () => {
  const output = renderResponse("{{a}} {{a}} \\{{a\\}} {{b}}", { a: "<b>{{b}}" });
  expect(output).toEqual({ names: ["a", "b"], preview: "<b>{{b}} <b>{{b}} {{a}} {{b}}", missing: true });
  expect(() => renderResponse("{{a()}}", {})).toThrow();
  expect(renderResponse("{{a}}".repeat(101), { a: "a".repeat(2000) }).missing).toBe(true);
});
test("spelling, punctuation and limits", () => {
  expect(spell("Aj 2!\t😀")).toBe("Alfa Juliett [space] Two ! [tab] [U+1F600]");
  expect(spell("abcdefghijklmnopqrstuvwxyz")).toBe(alphabet.join(" "));
  expect(spell("0123456789")).toBe("Zero One Two Three Four Five Six Seven Eight Nine");
  expect(spell("a".repeat(20000)).split(" ")).toHaveLength(20000);
  expect(() => spell("a".repeat(20001))).toThrow();
});
