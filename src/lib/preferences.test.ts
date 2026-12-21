import { expect, test } from "vitest";
import { cities } from "./clock";
import { tools } from "./tools";
import { empty, fresh } from "./records";
import {
  backup, defaults, isPreferences, parseBackup, importData, legacySnapshot, recordVisit,
  setFavorite, matchesConfirmation, unavailable, update,
} from "./preferences";

function v1({theme, favorites, recents, worldClock}: ReturnType<typeof defaults>) { return { schemaVersion: 1, theme, favorites, recents, worldClock }; }
const first = tools[0];
const second = tools[1];
const date = new Date("2026-12-13T09:10:11.123Z");
const recent = { toolId: first.id, lastVisited: date.toISOString() };
const populated = recordVisit(setFavorite(defaults(), first, true), second, date);

test("retired references are reconciled in every supported backup without losing records", () => {
  const state = { ...defaults(), theme: "dark" as const,
    favorites: ["world-clock", "caption-formatter", "word-character-counter", "hashtag-organizer"],
    recents: ["hashtag-organizer", "world-clock", "caption-formatter", "word-character-counter"]
      .map(toolId => ({ toolId, lastVisited: date.toISOString() })) };
  const expected = { ...state, favorites: ["world-clock", "word-character-counter"],
    recents: state.recents.filter(item => !["caption-formatter", "hashtag-organizer"].includes(item.toolId)) };
  const records = empty();
  records.hashtagCollections = [{ ...fresh(), revision: 1, name: "Synthetic tags", tags: ["#BPO"] }];
  const base = { format: "bpo-essentials-backup", exportedAt: date.toISOString() };
  const { clockSchedules: _schedules, ...old } = state;
  void _schedules;
  for (const version of [1, 2, 3, 4]) {
    const historical = version === 1 ? v1(state) : version === 4 ? state : { ...old, schemaVersion: version };
    const collections = version === 1 ? {} : version === 4 ? JSON.parse(JSON.stringify(records, (key, value) => key === "revision" ? undefined : value)) : { templates: [], checklists: [], notes: [] };
    const imported = importData(JSON.stringify({ ...base, backupVersion: version, state: historical, ...collections }));
    expect(imported.next).toEqual(expected);
    expect(imported.records.hashtagCollections).toEqual(version === 4 ? JSON.parse(JSON.stringify(records.hashtagCollections, (key, value) => key === "revision" ? undefined : value)) : []);
    const localRecords = { ...imported.records,
      hashtagCollections: imported.records.hashtagCollections.map(item => ({ ...item, revision: 1 })) };
    const roundTrip = importData(JSON.stringify(backup(imported.next, localRecords)));
    expect(roundTrip.next).toEqual(expected);
    expect(roundTrip.records).toEqual(imported.records);
  }
  expect(legacySnapshot(JSON.stringify(v1(state))).state).toEqual(expected);
  for (const patch of [
    { favorites: ["caption-formatter", "caption-formatter"] },
    { favorites: ["hashtag-organizer", "unknown"] },
    { recents: [{ toolId: "caption-formatter", lastVisited: "invalid" }] },
    { recents: [state.recents[0], state.recents[0]] },
    { recents: [{ toolId: "unknown", lastVisited: date.toISOString() }] },
  ]) {
    expect(() => parseBackup(JSON.stringify({ ...backup(defaults()), state: { ...state, ...patch } }))).toThrow();
  }
});

test("Lunch reuses the saved Workplace break setting without changing backup shape", () => {
  expect(defaults().timer.workplace).toBe(60);
  const saved = { ...defaults(), timer: { ...defaults().timer, workplace: 24 } };
  expect(isPreferences(saved)).toBe(true);
  expect(parseBackup(JSON.stringify(backup(saved))).timer.workplace).toBe(24);
});

test("version 2 accepts all catalog IDs in order up to twenty and preserves legacy selections", () => {
  const ids = cities.map(({ id }) => id).reverse();
  for (const cityIds of [["manila", "new-york", "london", "sydney"], ids.slice(0, 20), ids.slice(20)]) {
    const state = { ...populated, worldClock: { cityIds, format: "12h" as const } };
    expect(parseBackup(JSON.stringify({ ...backup(defaults()), state }))).toEqual(state);
  }
});

test("a missing key uses defaults without writing", () => {
  expect(legacySnapshot(null)).toEqual({
    source: "legacy", revision: 0,
    raw: null, status: "ready",
    state: {
      ...defaults(), schemaVersion: 4, theme: "system", favorites: [], recents: [],
      worldClock: { cityIds: ["manila", "new-york", "london", "sydney"], format: "12h" },
    },
  });
});

test("preferences round-trip with empty cities and registered developer tool IDs", () => {
  const state = { ...populated, favorites: [tools[16].id], worldClock: { cityIds: [], format: "24h" as const } };
  expect(legacySnapshot(JSON.stringify(v1(state))).state).toEqual(state);
  const exported = backup(state);
  expect(parseBackup(JSON.stringify(exported))).toEqual(state);
});

test.each([
  { theme: "auto" }, { theme: false }, { schemaVersion: 5 }, { schemaVersion: "1" },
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

test.each(["{", "null", "[]", "{}", '{"schemaVersion":1}'])("preserves unreadable %s until recovery", (raw) => {
  const current = legacySnapshot(raw);
  expect(current.status).toBe("invalid");
  expect(current.raw).toBe(raw);
  expect(matchesConfirmation(legacySnapshot("other"), { action: "reset", original: current })).toBe(false);
});

test("future schema and unavailable storage are protected", () => {
  const original = legacySnapshot('{"schemaVersion":2}');
  expect(original.status).toBe("unsupported");
  expect(matchesConfirmation(unavailable("blocked"), { action: "restore", original, next: populated })).toBe(false);
});

test("replacements compare revisions and history clearing checks visits independently", () => {
  const original = { ...legacySnapshot(JSON.stringify(v1(populated))), source: "database" as const, revision: 1 };
  const latest = { ...original, revision: 2 };
  expect(matchesConfirmation(latest, { action: "reset", original })).toBe(false);
  expect(matchesConfirmation(latest, { action: "restore", original, next: defaults() })).toBe(false);
  expect(matchesConfirmation(latest, { action: "recent", original })).toBe(true);
  expect(matchesConfirmation({ ...latest, state: defaults() }, { action: "recent", original })).toBe(false);
});

test("reset keeps valid initialized preferences and restore replaces everything", () => {
  const original = legacySnapshot(JSON.stringify(v1(populated)));
  expect(update(populated, { action: "reset", original })).toEqual(defaults());
  expect(update(defaults(), { action: "restore", original, next: populated })).toEqual(populated);
});

test("favorites are available-only, idempotent and removable", () => {
  const state = defaults();
  expect(setFavorite(state, { ...tools[16], available: false }, true)).toBe(state);
  const added = setFavorite(state, first, true);
  expect(added.favorites).toEqual([first.id]);
  expect(setFavorite(added, first, true)).toBe(added);
  expect(setFavorite(added, first, false)).toEqual(state);
});

test("only available visits are recorded and revisits move to the top", () => {
  expect(recordVisit(populated, { ...tools[16], available: false })).toBe(populated);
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
  { format: "other" }, { backupVersion: 5 }, { exportedAt: "yesterday" },
  { state: undefined }, { extra: "secret" },
])("rejects an invalid envelope (%#)", (patch) => {
  expect(() => parseBackup(JSON.stringify({ ...backup(defaults()), ...patch }))).toThrow();
});

test("v3 round trips preserve event order through clock rollback, ties and revisits", () => {
  const at = (time: string) => new Date("2026-12-14T" + time + ":00Z");
  const sorted = recordVisit(recordVisit(defaults(), tools[2], at("14:30")), tools[3], at("15:00"));
  const restored = parseBackup(JSON.stringify(backup(sorted)));
  const rolled = recordVisit(restored, tools[16], at("14:01"));
  expect(rolled.recents).toEqual([
    { toolId: tools[16].id, lastVisited: at("14:01").toISOString() }, ...sorted.recents,
  ]);
  expect(parseBackup(JSON.stringify(backup(rolled)))).toEqual(rolled);
  const tied = recordVisit(rolled, tools[2], at("14:01"));
  expect(tied.recents).toEqual([
    { toolId: tools[2].id, lastVisited: at("14:01").toISOString() }, ...rolled.recents.slice(0, 2),
  ]);
  expect(isPreferences(tied)).toBe(true);
});

test("city selection remains idempotent at capacity", () => {
  const full = { ...populated, worldClock: { ...populated.worldClock, cityIds: cities.slice(0, 20).map(c => c.id) } };
  expect(update(full, { action: "city", selected: true, id: cities[0].id })).toBe(full);
  expect(update(full, { action: "city", selected: true, id: cities[20].id })).toBeNull();
});

test("all Batch 4 tools round-trip favorites and recent IDs through v4 backups", () => {
  const additions = tools.slice(-15);
  expect(additions).toHaveLength(15);
  let state = defaults();
  for (const tool of additions) {
    state = recordVisit(setFavorite(state, tool, true), tool, date);
  }
  expect(isPreferences(state)).toBe(true);
  expect(parseBackup(JSON.stringify(backup(state)))).toEqual(state);
  expect(state.schemaVersion).toBe(4);
});
