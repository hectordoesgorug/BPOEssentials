import { test, expect } from "vitest";
import { empty, fresh, serialized, bytes, storageLimit, backupLimit, validRecords, tokens } from "./records";
import { defaults, importData, backup } from "./preferences";

test("version one migration preserves ordered settings and rejects unknown tools", () => {
  const state = { schemaVersion: 1, theme: "dark", favorites: ["world-clock"], recents: [], worldClock: { cityIds: [], format: "24h" } };
  const file = { format: "bpo-essentials-backup", backupVersion: 1, exportedAt: new Date().toISOString(), state };
  expect(importData(JSON.stringify(file))).toEqual({ version: 1, records: empty(), next: { ...defaults(), ...state, schemaVersion: 2 } });
  state.favorites.push("notes");
  expect(() => importData(JSON.stringify(file))).toThrow();
});

test("escaped UTF-8 payload fits exactly and exports within the input limit", () => {
  const state = defaults(), data = empty();
  data.notes = Array.from({ length: 53 }, () => ({ ...fresh(), revision: 1, title: "界\n", body: "", pinned: false }));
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

test("body lengths, task and record capacities are independent of the byte budget", () => {
  const data = empty();
  const tasks = Array.from({ length: 200 }, () => ({ id: crypto.randomUUID(), text: "x", completed: false }));
  data.checklists = Array.from({ length: 100 }, () => ({
    ...fresh(), revision: 1, name: "Start", tasks: [], dailyEnabled: false, resetTime: "04:00", lastReset: null,
  }));
  data.checklists[0].tasks = tasks;
  data.notes = Array.from({ length: 500 }, () => ({ ...fresh(), revision: 1, title: "", body: "", pinned: false }));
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
  data.notes = [{ ...fresh(), revision: 1, title: "A", body: "body", pinned: false }];
  const file = backup(defaults(), data);
  for (const patch of [
    { notes: [...file.notes, { ...file.notes[0], id: crypto.randomUUID(), pinned: 1 }] },
    { notes: [...file.notes, ...file.notes] },
    { state: { ...file.state, draft: "temporary" } },
    { state: { ...file.state, timer: { ...file.state.timer, focus: 181 } } },
    { state: { ...file.state, planner: { ...file.state.planner, durationMinutes: 1441 } } },
    { checklists: undefined }, { backupVersion: 3 },
  ]) expect(() => importData(JSON.stringify({ ...file, ...patch }))).toThrow();
});
