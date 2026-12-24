import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { PreferencesContext } from "../components/preferences";
import { defaults } from "./preferences";
import { DirectoryResults } from "../components/directory";
import { groupTools, tools } from "./tools";

const fixture = tools.map((tool) => ({
  ...tool,
  available: ["case-converter", "text-cleaner", "world-clock"].includes(tool.id),
}));

test("the registered tools have unique stable IDs, routes and complete metadata", () => {
  expect(tools).toHaveLength(61);
  expect(new Set(tools.map((tool) => tool.id)).size).toBe(61);
  expect(new Set(tools.map((tool) => tool.route)).size).toBe(61);
  for (const tool of tools) {
    expect(tool.id).toMatch(/^[a-z]+[a-z0-9-]*$/);
    expect(tool.route).toBe(`/tools/${tool.id}`);
    expect(tool.icon).toBeTruthy();
    expect(tool.keywords.length).toBeGreaterThan(0);
    for (const field of [tool.name, tool.description, tool.category, ...tool.keywords]) {
      expect(field.trim()).not.toBe("");
    }
  }
});

test("61 tools are discoverable in the existing categories", () => {
  const groups = groupTools(tools);
  expect([...groups.keys()]).toEqual(["Text Utilities", "Time & Scheduling", "Work & Billing", "Productivity", "Communication", "PDF Utilities", "Image Utilities", "Design Utilities", "File Utilities", "Developer Utilities", "Diagnostics", "Career & Resources"]);
  expect([...groups.values()].map(group=>group.length)).toEqual([7,5,5,5,4,7,5,3,2,7,5,6]);
  expect(groups.get("Text Utilities")?.map((tool) => tool.id)).toEqual([
    "word-character-counter", "case-converter", "text-cleaner", "markdown-editor", "text-comparison", "stylized-text", "lorem-ipsum-generator",
  ]);
  expect(groupTools(tools, "uppercase").get("Text Utilities")?.[0].id).toBe("case-converter");
  expect(groupTools(tools, "reading time").get("Text Utilities")?.[0].id).toBe("word-character-counter");
  expect(groupTools(tools, "world clock").get("Time & Scheduling")?.[0].id).toBe("world-clock");
  expect(tools.some(t => ["caption-formatter", "hashtag-organizer"].includes(t.id))).toBe(false);
  expect(groupTools(tools, "Developer Utilities").get("Developer Utilities")?.map((tool) => tool.id)).toEqual([
    "password-generator", "qr-code-generator-scanner", "random-number-generator", "unit-converter", "json-formatter-validator", "base64-encoder-decoder", "url-encoder-decoder",
  ]);
  expect(groupTools(tools.map((tool) => ({ ...tool, available: false }))).size).toBe(0);
});

test("empty and whitespace queries preserve the available category order", () => {
  const groups = groupTools(fixture);
  expect(groupTools(fixture, "  ")).toEqual(groups);
  expect([...groups.keys()]).toEqual(["Text Utilities", "Time & Scheduling"]);
  expect(groups.get("Text Utilities")?.map((tool) => tool.name)).toEqual(["Case Converter", "Text Cleaner"]);
});

test.each(["  UPPERcase ", "cASe conVERter", "CapitaLization"])("matches %s", (term) => {
  const groups = groupTools(fixture, term);
  expect([...groups.values()].flat().map((tool) => tool.name)).toEqual(["Case Converter"]);
});

test("category searches exclude unavailable tools, even with matching metadata", () => {
  expect(groupTools(fixture, "TEXT UTILITIES").get("Text Utilities")).toHaveLength(2);
  expect(groupTools(fixture, "JSON").size).toBe(0);
  expect(groupTools(fixture, "unknown").size).toBe(0);
});

test("populated sections render accessible links only for matching tools", () => {
  const render = (query: string) => renderToStaticMarkup(
    <PreferencesContext value={{ state: defaults(), snapshot: null, error: "", save: async () => false, notice: "", pending: 0, manual: 0, forExport: async () => { throw new Error(); } }}>
      <DirectoryResults registry={fixture} query={query} />
    </PreferencesContext>,
  );
  expect(render("")).toContain("Time &amp; Scheduling");
  const result = render("uppercase");
  expect(result).toContain('href="/tools/case-converter"');
  expect(result).toContain("Case Converter");
  expect(result).toContain("Add Case Converter to favorites");
  expect(result.indexOf("</a>")).toBeLessThan(result.indexOf("<button"));
  expect(result).toContain("Convert text between capitalization and identifier formats.");
  expect(result).not.toContain("World Clock");
  expect(render("missing")).toContain("No matching tools");
});
