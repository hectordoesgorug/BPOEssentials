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

test("the thirty registered tools have unique stable IDs, routes and complete metadata", () => {
  expect(tools).toHaveLength(30);
  expect(new Set(tools.map((tool) => tool.id)).size).toBe(30);
  expect(new Set(tools.map((tool) => tool.route)).size).toBe(30);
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

test("thirty tools are discoverable in eleven categories", () => {
  const groups = groupTools(tools);
  expect([...groups.keys()]).toEqual(["Text Tools", "Time & Scheduling", "Communication", "Productivity", "Performance Metrics", "Social Media", "Developer Tools", "File Utilities", "Image Utilities", "Design Utilities", "Document Utilities"]);
  expect([...groups.values()].map(group=>group.length)).toEqual([3,5,2,3,1,2,3,1,3,2,5]);
  expect(groups.get("Text Tools")?.map((tool) => tool.id)).toEqual([
    "word-character-counter", "case-converter", "text-cleaner",
  ]);
  expect(groupTools(tools, "uppercase").get("Text Tools")?.[0].id).toBe("case-converter");
  expect(groupTools(tools, "reading time").get("Text Tools")?.[0].id).toBe("word-character-counter");
  expect(groupTools(tools, "world clock").get("Time & Scheduling")?.[0].id).toBe("world-clock");
  expect(groups.get("Social Media")?.map((tool) => tool.id)).toEqual(["caption-formatter", "hashtag-organizer"]);
  expect(groupTools(tools, "Developer Tools").get("Developer Tools")?.map((tool) => tool.id)).toEqual([
    "json-formatter-validator", "base64-encoder-decoder", "url-encoder-decoder",
  ]);
  expect(groupTools(tools.map((tool) => ({ ...tool, available: false }))).size).toBe(0);
});

test("empty and whitespace queries preserve the available category order", () => {
  const groups = groupTools(fixture);
  expect(groupTools(fixture, "  ")).toEqual(groups);
  expect([...groups.keys()]).toEqual(["Text Tools", "Time & Scheduling"]);
  expect(groups.get("Text Tools")?.map((tool) => tool.name)).toEqual(["Case Converter", "Text Cleaner"]);
});

test.each(["  UPPERcase ", "cASe conVERter", "CapitaLization"])("matches %s", (term) => {
  const groups = groupTools(fixture, term);
  expect([...groups.values()].flat().map((tool) => tool.name)).toEqual(["Case Converter"]);
});

test("category searches exclude unavailable tools, even with matching metadata", () => {
  expect(groupTools(fixture, "TEXT TOOLS").get("Text Tools")).toHaveLength(2);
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
  expect(result).toContain("Change the capitalization of text.");
  expect(result).not.toContain("World Clock");
  expect(render("missing")).toContain("No matching tools");
});
