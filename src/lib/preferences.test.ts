import { afterEach, expect, test, vi } from "vitest";
import { cities } from "./clock";
import { tools } from "./tools";
import {
  backup, defaults, isPreferences, parseBackup, readPreferences, recordVisit,
  setFavorite, storageKey, writePreferences,
} from "./preferences";

const first = tools[0];
const second = tools[1];
const date = new Date("2026-12-13T09:10:11.123Z");
const recent = { toolId: first.id, lastVisited: date.toISOString() };
const populated = recordVisit(setFavorite(defaults(), first, true), second, date);

function storage(raw: string | null) {
  const data = new Map([["other", "keep"]]);
  if (raw !== null) data.set(storageKey, raw);
  const localStorage = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: vi.fn((key: string, value: string) => { data.set(key, value); }),
    removeItem: vi.fn((key: string) => { data.delete(key); }),
  };
  vi.stubGlobal("window", { localStorage });
  return { data, ...localStorage };
}

afterEach(() => vi.unstubAllGlobals());

test("version 1 accepts all catalog IDs in order up to twenty and preserves legacy selections", () => {
  const ids = cities.map(({ id }) => id).reverse();
  for (const cityIds of [["manila", "new-york", "london", "sydney"], ids.slice(0, 20), ids.slice(20)]) {
    const state = { ...populated, worldClock: { cityIds, format: "12h" as const } };
    expect(parseBackup(JSON.stringify({ ...backup(defaults()), state }))).toEqual(state);
  }
});

test("a missing key uses defaults without writing", () => {
  const store = storage(null);
  expect(readPreferences()).toEqual({
    raw: null, status: "ready",
    state: {
      schemaVersion: 1, theme: "system", favorites: [], recents: [],
      worldClock: { cityIds: ["manila", "new-york", "london", "sydney"], format: "12h" },
    },
  });
  expect(store.setItem).not.toHaveBeenCalled();
});

test("preferences round-trip with empty cities and registered developer tool IDs", () => {
  const state = { ...populated, favorites: [tools[6].id], worldClock: { cityIds: [], format: "24h" as const } };
  const store = storage(null);
  writePreferences(readPreferences(), state, "edit");
  expect(readPreferences().state).toEqual(state);
  const exported = backup(state);
  expect(parseBackup(JSON.stringify(exported))).toEqual(state);
  expect(store.setItem).toHaveBeenCalledOnce();
});

test.each([
  { theme: "auto" }, { theme: false }, { schemaVersion: 2 }, { schemaVersion: "1" },
  { favorites: ["unknown"] }, { favorites: [first.id, first.id] }, { favorites: null },
  { recents: [recent, recent] }, { recents: [{ ...recent, toolId: "unknown" }] },
  { recents: [{ ...recent, lastVisited: "2026-02-30T00:00:00Z" }] },
  { recents: [{ ...recent, lastVisited: "2026-02-13T00:00:00" }] },
  { recents: [{ ...recent, input: "private" }] },
  { recents: [recent, { toolId: second.id, lastVisited: "2027-01-01T00:00:00Z" }] },
  { recents: Array(21).fill(recent) }, { worldClock: { format: "12h" } },
  { worldClock: { cityIds: ["manila", "manila"], format: "12h" } },
  { worldClock: { cityIds: cities.slice(0, 21).map(({ id }) => id), format: "24h" } },
  { worldClock: { cityIds: ["unknown"], format: "24h" } },
  { worldClock: { cityIds: [], format: "unknown" } }, { input: "<script>" },
])("rejects invalid state and nested backup data (%#)", (patch) => {
  const state = { ...defaults(), ...patch };
  expect(isPreferences(state)).toBe(false);
  expect(() => parseBackup(JSON.stringify({ ...backup(defaults()), state }))).toThrow();
});

test.each(["{", "null", "[]", "{}", '{"schemaVersion":1}'])("preserves unreadable %s until recovery", (raw) => {
  const store = storage(raw);
  const current = readPreferences();
  expect(current.status).toBe("invalid");
  expect(writePreferences(current, populated, "edit").state).toEqual(populated);
  expect(store.data.get(storageKey)).toBe(raw);
  writePreferences(current, populated, "restore");
  expect(readPreferences().state).toEqual(populated);
  expect(store.setItem).toHaveBeenCalledOnce();
});

test("future state is protected against ordinary writes", () => {
  const store = storage('{"schemaVersion":2}');
  const current = readPreferences();
  expect(current.status).toBe("unsupported");
  writePreferences(current, defaults(), "edit");
  expect(store.setItem).not.toHaveBeenCalled();
});

test("failed validation, stale state and quota failures leave existing data intact", () => {
  const raw = JSON.stringify(populated);
  const store = storage(raw);
  const current = readPreferences();
  expect(() => writePreferences(current, { ...populated, favorites: ["bad"] }, "restore")).toThrow();
  expect(store.setItem).not.toHaveBeenCalled();
  store.setItem.mockImplementation(() => { throw new Error("quota"); });
  expect(() => writePreferences(current, defaults(), "restore")).toThrow("quota");
  expect(store.data.get(storageKey)).toBe(raw);
  store.data.set(storageKey, "newer");
  expect(() => writePreferences(current, defaults(), "reset")).toThrow();
  expect(store.data.get(storageKey)).toBe("newer");
});

test("reset removes only the app key", () => {
  const store = storage(JSON.stringify(populated));
  writePreferences(readPreferences(), defaults(), "reset");
  expect([...store.data]).toEqual([["other", "keep"]]);
  expect(readPreferences().state).toEqual(defaults());
});

test("favorites are available-only, idempotent and removable", () => {
  const state = defaults();
  expect(setFavorite(state, { ...tools[6], available: false }, true)).toBe(state);
  const added = setFavorite(state, first, true);
  expect(added.favorites).toEqual([first.id]);
  expect(setFavorite(added, first, true)).toBe(added);
  expect(setFavorite(added, first, false)).toEqual(state);
});

test("only available visits are recorded and revisits move to the top", () => {
  expect(recordVisit(populated, { ...tools[6], available: false })).toBe(populated);
  const state = recordVisit(populated, first, date);
  expect(state.recents.map((item) => item.toolId)).toEqual([first.id, second.id]);
  const later = new Date(date.getTime() + 1);
  expect(recordVisit(state, second, later).recents).toEqual([
    { toolId: second.id, lastVisited: later.toISOString() }, recent,
  ]);
});

test("a larger fixture registry keeps only the last twenty visits", () => {
  let state = defaults();
  for (let i = 0; i < 21; i++) state = recordVisit(state, { ...first, id: String(i) }, date);
  expect(state.recents).toHaveLength(20);
  expect(state.recents.at(-1)?.toolId).toBe("1");
});

test.each([
  { format: "other" }, { backupVersion: 2 }, { exportedAt: "yesterday" },
  { state: undefined }, { extra: "secret" },
])("rejects an invalid envelope (%#)", (patch) => {
  expect(() => parseBackup(JSON.stringify({ ...backup(defaults()), ...patch }))).toThrow();
});
