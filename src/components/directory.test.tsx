import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import { defaults, recordVisit, setFavorite, type Preferences } from "../lib/preferences";
import { tools } from "../lib/tools";
import { SavedTools } from "./directory";
import { PreferencesContext } from "./preferences";

vi.mock("../lib/tools", async (original) => {
  const registry = await original<typeof import("../lib/tools")>();
  return {
    ...registry,
    tools: registry.tools.map((tool, index) => ({ ...tool, available: index < 2 })),
  };
});

function render(state: Preferences, list: "favorites" | "recents") {
  return renderToStaticMarkup(
    <PreferencesContext value={{ state, snapshot: null, error: "", save: async () => false, notice: "", pending: 0, manual: 0, forExport: async () => { throw new Error(); } }}>
      <SavedTools list={list} />
    </PreferencesContext>,
  );
}

test("favorite cards expose a separate removal action and hide unavailable IDs", () => {
  const state = setFavorite({ ...defaults(), favorites: [tools[2].id] }, tools[0], true);
  const html = render(state, "favorites");
  expect(html).toContain(`Remove ${tools[0].name} from favorites`);
  expect(html).toContain('aria-pressed="true"');
  expect(html).not.toContain(tools[2].route);
  expect(render(setFavorite(state, tools[0], false), "favorites")).toContain("No favorites yet");
});

test("recent cards follow visit order instead of registry order", () => {
  const state = recordVisit(recordVisit(defaults(), tools[0]), tools[1]);
  const html = render(state, "recents");
  expect(html).toContain(tools[1].route);
  expect(html.indexOf(tools[1].route)).toBeLessThan(html.indexOf(tools[0].route));
});
