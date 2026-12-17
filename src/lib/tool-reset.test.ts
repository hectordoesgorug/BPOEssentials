import { expect, test } from "vitest";
import { backup, defaults, parseBackup, withBatchSettings } from "./preferences";
import { hasToolStorage, resetPreferences, resetStore } from "./tool-reset";
import { tools } from "./tools";

test("tool resets preserve global settings, unrelated preferences and shared image quality", () => {
  const state = withBatchSettings({
    ...defaults(), theme: "dark", favorites: ["notes"],
    worldClock: { cityIds: ["london"], format: "24h" },
    converter: { source: "city:london", destinations: [], format: "24h" },
  }, { imageFormat: "image/jpeg", imageQuality: 42, fontSize: 40, invoiceCurrency: "USD", paper: "Letter" });
  const next = resetPreferences(state, "image-format-converter");
  expect(next).toEqual(withBatchSettings(state, { imageFormat: "image/png" }));
  expect(next.batch3?.imageQuality).toBe(42);
  expect(resetPreferences(state, "world-clock")).toEqual({ ...state, worldClock: defaults().worldClock, clockSchedules: {} });
  expect(resetPreferences(state, "invoice-generator")).toEqual(withBatchSettings(state, { invoiceCurrency: "PHP", paper: "A4" }));
  expect(resetPreferences(state, "time-zone-converter").converter).toEqual(defaults().converter);
  expect(resetPreferences(state, "font-browser-preview").batch3?.fontSize).toBeUndefined();
  expect(parseBackup(JSON.stringify(backup(next)))).toEqual(next);
});

test("only owned stores and preferences are reset", () => {
  expect(tools.filter(t => resetStore(t.id)).map(t => [t.id, resetStore(t.id)])).toEqual([
    ["communication-templates", "templates"], ["daily-checklist", "checklists"],
    ["notes", "notes"], ["hashtag-organizer", "hashtagCollections"],
  ]);
  expect(tools.filter(t => hasToolStorage(t.id))).toHaveLength(12);
  const state = defaults();
  expect(resetPreferences(state, "image-compressor")).toBe(state);
  expect(resetPreferences(state, "unknown")).toBe(state);
});
