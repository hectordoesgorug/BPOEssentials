import { afterEach, expect, test, vi } from "vitest";
import { cities } from "./clock";
import { tools } from "./tools";
import {
  backup, defaults, isPreferences, parseBackup, readPreferences, recordVisit,
  setFavorite, storageKey, mutatePreferences, type Mutation,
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
  vi.stubGlobal("navigator", { locks: { request: (_name: string, _options: object, apply: () => boolean) => apply() } });
  vi.stubGlobal("window", { localStorage });
  return { data, ...localStorage };
}

async function run(op: Mutation) {
  let snapshot = readPreferences();
  let error: string | undefined;
  const applied = await mutatePreferences(op, () => snapshot, (next, failure) => {
    snapshot = next;
    error = failure;
  });
  return { applied, snapshot, error };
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

test("preferences round-trip with empty cities and registered developer tool IDs", async () => {
  const state = { ...populated, favorites: [tools[6].id], worldClock: { cityIds: [], format: "24h" as const } };
  const store = storage(null);
  await run({ action: "restore", original: readPreferences(), next: state });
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
  { recents: [{ ...recent, lastVisited: "2027-01-01T00:00:00.1234Z" }] },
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

test.each(["{", "null", "[]", "{}", '{"schemaVersion":1}'])("preserves unreadable %s until recovery", async (raw) => {
  const store = storage(raw);
  const current = readPreferences();
  expect(current.status).toBe("invalid");
  expect((await run({ action: "favorite", tool: first, selected: true })).snapshot.state.favorites).toEqual([first.id]);
  expect(store.data.get(storageKey)).toBe(raw);
  await run({ action: "restore", original: current, next: populated });
  expect(readPreferences().state).toEqual(populated);
  expect(store.setItem).toHaveBeenCalledOnce();
});

test("future state is protected against ordinary writes", async () => {
  const store = storage('{"schemaVersion":2}');
  const current = readPreferences();
  expect(current.status).toBe("unsupported");
  await run({ action: "theme", theme: "dark" });
  expect(store.setItem).not.toHaveBeenCalled();
});

test("failed validation, stale state and quota failures leave existing data intact", async () => {
  const raw = JSON.stringify(populated);
  const store = storage(raw);
  const current = readPreferences();
  expect((await run({ action: "restore", original: current, next: { ...populated, favorites: ["bad"] } })).applied).toBe(false);
  expect(store.setItem).not.toHaveBeenCalled();
  store.setItem.mockImplementation(() => { throw new DOMException("quota", "QuotaExceededError"); });
  expect((await run({ action: "restore", original: current, next: defaults() })).error).toMatch(/storage is full/);
  expect(store.data.get(storageKey)).toBe(raw);
  store.data.set(storageKey, "newer");
  expect((await run({ action: "reset", original: current })).error).toMatch(/changed/);
  expect(store.data.get(storageKey)).toBe("newer");
});

test("reset removes only the app key", async () => {
  const store = storage(JSON.stringify(populated));
  await run({ action: "reset", original: readPreferences() });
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

test("v1 round trips preserve event order through clock rollback, ties and revisits", () => {
  const at = (time: string) => new Date("2026-12-14T" + time + ":00Z");
  const sorted = recordVisit(recordVisit(defaults(), tools[2], at("14:30")), tools[3], at("15:00"));
  const restored = parseBackup(JSON.stringify(backup(sorted)));
  const rolled = recordVisit(restored, tools[6], at("14:01"));
  expect(rolled.recents).toEqual([
    { toolId: tools[6].id, lastVisited: at("14:01").toISOString() }, ...sorted.recents,
  ]);
  expect(parseBackup(JSON.stringify(backup(rolled)))).toEqual(rolled);
  const tied = recordVisit(rolled, tools[2], at("14:01"));
  expect(tied.recents).toEqual([
    { toolId: tools[2].id, lastVisited: at("14:01").toISOString() }, ...rolled.recents.slice(0, 2),
  ]);
  expect(isPreferences(tied)).toBe(true);
});

test("missing coordination never writes, even on direct recovery requests", async () => {
  const store = storage(JSON.stringify(populated));
  vi.stubGlobal("navigator", {});
  const original = readPreferences();
  expect((await run({ action: "theme", theme: "dark" })).snapshot.state.theme).toBe("dark");
  expect((await run({ action: "reset", original })).applied).toBe(false);
  expect((await run({ action: "recent", original })).applied).toBe(false);
  expect((await run({ action: "restore", original, next: defaults() })).applied).toBe(false);
  expect(store.removeItem).not.toHaveBeenCalled();
  expect(store.setItem).not.toHaveBeenCalled();
  expect(readPreferences()).toEqual(original);
});
