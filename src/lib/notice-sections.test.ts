import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { noticeSections } from "./notice-sections";

test("notice groups cover the authoritative file without changing any text", () => {
  const source = readFileSync("public/third-party-notices.txt", "utf8");
  const groups = noticeSections(source);
  expect(groups.length).toBeGreaterThan(50);
  expect(groups.map(group => group.text).join("")).toBe(source);
  expect(new Set(groups.map(group => group.heading)).size).toBe(groups.length);
  expect(() => noticeSections(source.replace("qrcode-generator 2.0.4 — MIT", "changed"))).toThrow();
});
