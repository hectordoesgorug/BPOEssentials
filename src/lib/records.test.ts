import { test, expect } from "vitest";
import { empty, fresh, serialized, bytes, storageLimit, backupLimit, validRecords, tokens, type Collections } from "./records";
import { defaults, importData, backup } from "./preferences";

test("version one migration preserves ordered settings and rejects unknown tools", () => {
  const state = { schemaVersion: 1, theme: "dark", favorites: ["world-clock"], recents: [], worldClock: { cityIds: [], format: "24h" } };
  const file = { format: "bpo-essentials-backup", backupVersion: 1, exportedAt: new Date().toISOString(), state };
  expect(importData(JSON.stringify(file))).toEqual({ version: 1, records: empty(), next: { ...defaults(), ...state, schemaVersion: 4 } });
  state.favorites.push("notes");
  expect(() => importData(JSON.stringify(file))).toThrow();
});

test("legacy v2/v3 backups migrate missing v4 fields and retain record identity", () => {
  const meta = { id: crypto.randomUUID(), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  const old = { templates: [], checklists: [{ ...meta, name: "Work", tasks: [], dailyEnabled: false, resetTime: "04:00", lastReset: null }], notes: [{ ...meta, title: "N", body: "body", pinned: true }] };
  for (const version of [2, 3]) {
    const state = { ...defaults(), schemaVersion: version, clockSchedules: undefined };
    delete (state as Partial<typeof state>).clockSchedules;
    const file = { format: "bpo-essentials-backup", backupVersion: version, exportedAt: new Date().toISOString(), state, ...old };
    const result = importData(JSON.stringify(file));
    expect(result.version).toBe(version);
    expect(result.next.schemaVersion).toBe(4);
    expect(result.records.checklists[0]).toMatchObject({ id: meta.id, accent: "neutral", oneOffTasks: [] });
    expect(result.records.notes[0]).toMatchObject({ id: meta.id, accent: "neutral" });
    expect(result.records.hashtagCollections).toEqual([]);
  }
});

test("v4 backup round trip includes saved hashtag collections and new record fields", () => {
  const data = empty();
  data.hashtagCollections = [{ ...fresh(), revision: 1, name: "Client tags", tags: ["#BPO", "#RemoteWork"] }];
  const exported = backup(defaults(), data);
  expect(exported.backupVersion).toBe(4);
  expect(importData(JSON.stringify(exported)).records.hashtagCollections).toEqual([{ id: data.hashtagCollections[0].id, createdAt: data.hashtagCollections[0].createdAt, updatedAt: data.hashtagCollections[0].updatedAt, name: "Client tags", tags: ["#BPO", "#RemoteWork"] }]);
});

test("a v3 backup at the serialized budget is rejected when v4 defaults would exceed it", () => {
  const state = { ...defaults(), schemaVersion: 3 } as Record<string, unknown>;
  delete state.clockSchedules;
  const legacy = {
    templates: [], checklists: [],
    notes: Array.from({ length: 53 }, () => ({ ...fresh(), title: "", body: "", pinned: false })),
  };
  let remaining = storageLimit - bytes(serialized(state, legacy as unknown as Collections));
  for (const note of legacy.notes) {
    note.body = "x".repeat(Math.min(200000, remaining));
    remaining -= note.body.length;
  }
  expect(bytes(serialized(state, legacy as unknown as Collections))).toBe(storageLimit);
  const file = { format: "bpo-essentials-backup", backupVersion: 3, exportedAt: new Date().toISOString(), state, ...legacy };
  expect(() => importData(JSON.stringify(file))).toThrow("Invalid or unsupported backup");
  expect(bytes(serialized(state, legacy as unknown as Collections))).toBe(storageLimit);
});

test("escaped UTF-8 payload fits exactly and exports within the input limit", () => {
  const state = defaults(), data = empty();
  data.notes = Array.from({ length: 53 }, () => ({ ...fresh(), revision: 1, title: "界\n", body: "", pinned: false, accent: "neutral" as const }));
  let remaining = storageLimit - bytes(serialized(state, data));
  for (const n of data.notes) {
    n.body = "a".repeat(Math.min(200000, remaining));
    remaining -= n.body.length;
  }
  expect(bytes(serialized(state, data))).toBe(storageLimit);
  const file = JSON.stringify(backup(state, data));
  const padded = file + " ".repeat(backupLimit - bytes(file));
  expect(importData(padded).records.notes).toHaveLength(53);
  expect(() => importData(padded + " ")).toThrow();
  data.notes[52].body += "x";
  expect(() => backup(state, data)).toThrow();
});
test("collection limits, duplicate IDs and placeholder limits", () => {
  const data = empty();
  data.templates = Array.from({ length: 250 }, () => ({ ...fresh(), revision: 1, title: "a", category: "b", body: "x" }));
  expect(validRecords(data, true)).toBe(true);
  data.templates.push({ ...data.templates[0], id: crypto.randomUUID() });
  expect(validRecords(data, true)).toBe(false);
  data.templates.pop();
  data.templates[1] = data.templates[0];
  expect(validRecords(data, true)).toBe(false);
  expect(() => tokens(Array.from({ length: 51 }, (_, i) => "{{a" + i + "}}").join(""))).toThrow();
});

test("all approved accent values and the v4 one-off collection limits validate", () => {
  const data = empty();
  const task = () => ({ id: crypto.randomUUID(), text: "synthetic", completed: true });
  data.checklists = [{ ...fresh(), revision: 1, name: "Daily", tasks: [], oneOffTasks: Array.from({ length: 200 }, task), accent: "neutral", dailyEnabled: false, resetTime: "04:00", lastReset: null }];
  data.notes = [{ ...fresh(), revision: 1, title: "Note", body: "text", pinned: false, accent: "neutral" }];
  expect(validRecords(data, true)).toBe(true);
  for (const accent of ["neutral", "teal", "blue", "green", "orange", "purple", "pink", "amber"] as const) {
    data.checklists[0]!.accent = accent;
    data.notes[0]!.accent = accent;
    expect(validRecords(data, true)).toBe(true);
  }
  data.checklists[0]!.oneOffTasks!.push(task());
  expect(validRecords(data, true)).toBe(false);
  data.checklists[0]!.oneOffTasks!.pop();
  data.checklists[0]!.accent = "red" as "neutral";
  expect(validRecords(data, true)).toBe(false);
});

test("saved hashtag collection count and names use the approved limits", () => {
  const data = empty();
  data.hashtagCollections = Array.from({ length: 100 }, () => ({ ...fresh(), revision: 1, name: "A".repeat(80), tags: ["#BPO"] }));
  expect(validRecords(data, true)).toBe(true);
  data.hashtagCollections.push({ ...fresh(), revision: 1, name: "Extra", tags: ["#BPO"] });
  expect(validRecords(data, true)).toBe(false);
  data.hashtagCollections.pop();
  data.hashtagCollections[0]!.name += "A";
  expect(validRecords(data, true)).toBe(false);
});

test("body lengths, task and record capacities are independent of the byte budget", () => {
  const data = empty();
  const tasks = Array.from({ length: 200 }, () => ({ id: crypto.randomUUID(), text: "x", completed: false }));
  data.checklists = Array.from({ length: 100 }, () => ({
    ...fresh(), revision: 1, name: "Start", tasks: [], accent: "neutral" as const, oneOffTasks: [], dailyEnabled: false, resetTime: "04:00", lastReset: null,
  }));
  data.checklists[0].tasks = tasks;
  data.notes = Array.from({ length: 500 }, () => ({ ...fresh(), revision: 1, title: "", body: "", pinned: false, accent: "neutral" as const }));
  data.notes[0].body = "😀".repeat(100000);
  data.templates = [{ ...fresh(), revision: 1, title: "T", category: "C", body: "t".repeat(20000) }];
  expect(validRecords(data, true)).toBe(true);
  for (const item of [data.notes[0], data.templates[0]]) {
    item.body += "x";
    expect(validRecords(data, true)).toBe(false);
    item.body = item.body.slice(0, -1);
  }
  tasks.push({ id: crypto.randomUUID(), text: "extra", completed: false });
  expect(validRecords(data, true)).toBe(false);
  tasks.pop();
  data.notes.push({ ...data.notes[1], id: crypto.randomUUID() });
  expect(validRecords(data, true)).toBe(false);
  data.notes.pop();
  data.checklists.push({ ...data.checklists[1], id: crypto.randomUUID() });
  expect(validRecords(data, true)).toBe(false);
});

test("a malformed final record, unknown preference field or unsupported version rejects the full import", () => {
  const data = empty();
  data.notes = [{ ...fresh(), revision: 1, title: "A", body: "body", pinned: false, accent: "neutral" }];
  const file = backup(defaults(), data);
  for (const patch of [
    { notes: [...file.notes, { ...file.notes[0], id: crypto.randomUUID(), pinned: 1 }] },
    { notes: [...file.notes, ...file.notes] },
    { state: { ...file.state, draft: "temporary" } },
    { state: { ...file.state, timer: { ...file.state.timer, focus: 181 } } },
    { state: { ...file.state, planner: { ...file.state.planner, durationMinutes: 1441 } } },
    { checklists: undefined }, { backupVersion: 5 },
  ]) expect(() => importData(JSON.stringify({ ...file, ...patch }))).toThrow();
});
