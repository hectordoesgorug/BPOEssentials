import { backupLimit, bytes, fields, isUtc, empty, serialized, settings, storageLimit, validRecords, validSettings, type Collections, type Item, type Store, type Settings } from "./records";
export { backupLimit } from "./records";
import { cities, cityLimit } from "./clock";
import { tools, type Tool } from "./tools";

export const storageKey = "bpo-essentials:state";

const cityIds = cities.map((city) => city.id);
const defaultCityIds = ["manila", "new-york", "london", "sydney"];
const maxRecents = 20;
const toolIds = tools.map((tool) => tool.id);

export type Preferences = Settings & {
  schemaVersion: 2;
  theme: "system" | "light" | "dark";
  favorites: string[];
  recents: { toolId: string; lastVisited: string }[];
  worldClock: { cityIds: string[]; format: "12h" | "24h" };
};

export function defaults(): Preferences {
  return {
    schemaVersion: 2, ...settings(),
    theme: "system",
    favorites: [],
    recents: [],
    worldClock: { cityIds: [...defaultCityIds], format: "12h" },
  };
}

function uniqueIds(value: unknown, known: string[], limit: number) {
  return Array.isArray(value) && value.length <= limit &&
    value.every((id) => known.includes(id)) && new Set(value).size === value.length;
}

const originalIds = ["word-character-counter","case-converter","text-cleaner","world-clock","caption-formatter","hashtag-organizer","json-formatter-validator","base64-encoder-decoder","url-encoder-decoder"];
export function migrate(value: unknown): Preferences | null {
  if (!fields(value, ["schemaVersion","theme","favorites","recents","worldClock"]) || value.schemaVersion !== 1) return null;
  const next = { ...defaults(), ...value, schemaVersion: 2 };
  return isPreferences(next) && next.favorites.every(id => originalIds.includes(id)) &&
    next.recents.every(r => originalIds.includes(r.toolId)) ? next : null;
}
export function isPreferences(value: unknown): value is Preferences {
  if (!fields(value, Object.keys(defaults())) || !validSettings(value)) return false;
  const { schemaVersion, theme, favorites, recents, worldClock } = value;
  if (schemaVersion !== 2 || (theme !== "system" && theme !== "light" && theme !== "dark") ||
      !uniqueIds(favorites, toolIds, toolIds.length) ||
      !fields(worldClock, ["cityIds", "format"]) ||
      !uniqueIds(worldClock.cityIds, cityIds, cityLimit) ||
      (worldClock.format !== "12h" && worldClock.format !== "24h") ||
      !Array.isArray(recents) || recents.length > maxRecents) return false;

  const seen = new Set<string>();
  for (const entry of recents) {
    if (!fields(entry, ["toolId", "lastVisited"]) ||
        typeof entry.toolId !== "string" || !toolIds.includes(entry.toolId) ||
        seen.has(entry.toolId) || !isUtc(entry.lastVisited)) return false;
    seen.add(entry.toolId);
  }
  return true;
}

export function setFavorite(state: Preferences, tool: Tool, selected: boolean): Preferences {
  if (selected === state.favorites.includes(tool.id) || (selected && !tool.available)) return state;
  const favorites = selected
    ? [...state.favorites, tool.id]
    : state.favorites.filter((id) => id !== tool.id);
  return { ...state, favorites };
}

export function recordVisit(state: Preferences, tool: Tool, now = new Date()): Preferences {
  if (!tool.available) return state;
  const entry = { toolId: tool.id, lastVisited: now.toISOString() };
  const others = state.recents.filter((item) => item.toolId !== tool.id);
  return { ...state, recents: [entry, ...others].slice(0, maxRecents) };
}

export function backup(state: Preferences, data = empty()) {
  const payload = serialized(state, data);
  if (!isPreferences(state) || bytes(payload) > storageLimit || !validRecords(data,true)) throw Error("Invalid data");
  return { format: "bpo-essentials-backup", backupVersion: 2, exportedAt: new Date().toISOString(), ...JSON.parse(payload) };
}

export function importData(text: string): { next: Preferences; records: Collections; version: number } {
  if (bytes(text) > backupLimit) throw Error("Backup too large");
  const data = JSON.parse(text);
  const keys = ["format","backupVersion","exportedAt","state"];
  if (data?.format !== "bpo-essentials-backup" || !isUtc(data.exportedAt)) throw Error("Invalid backup");
  if (data.backupVersion === 1 && fields(data,keys)) {
    const next = migrate(data.state);
    if (next) return { next, records: empty(), version: 1 };
  }
  if (data.backupVersion === 2 && fields(data,[...keys,...Object.keys(empty())]) &&
      isPreferences(data.state) && validRecords(data,false)) {
    const { state, templates, notes, checklists } = data;
    const records = { templates, notes, checklists } as Collections;
    if (bytes(serialized(state,records)) <= storageLimit) return { next: state, records, version: 2 };
  }
  throw Error("Invalid or unsupported backup");
}
export function parseBackup(text: string) { return importData(text).next; }

export type Snapshot = {
  records?: Collections;
  generation?: number;
  state: Preferences;
  status: "ready" | "unavailable" | "invalid" | "unsupported";
  source: "database" | "legacy" | "memory";
  revision: number;
  raw: string | null;
  reason?: string;
};

export function unavailable(reason: string, state = defaults()): Snapshot {
  return { status: "unavailable", state, revision: 0, source: "memory", raw: null, reason };
}

export function legacySnapshot(raw: string | null): Snapshot {
  const base = { state: defaults(), raw, revision: 0, source: "legacy" as const };
  if (raw === null) return { ...base, status: "ready" };
  try {
    const value = JSON.parse(raw);
    const state = migrate(value);
    if (state) return { ...base, state, status: "ready" };
    if (Number.isInteger(value?.schemaVersion) && value.schemaVersion !== 1) {
      return { ...base, status: "unsupported" };
    }
  } catch {
    // Leave malformed records untouched for explicit recovery.
  }
  return { ...base, status: "invalid" };
}

export type Mutation =
  | { action: "daily" }
  | { action: "settings"; change: (current: Preferences) => Preferences }
  | { action: "record"; store: Store; item: Item; remove?: boolean; generation: number; committed?: (revision: number) => void }
  | { action: "theme"; theme: Preferences["theme"] }
  | { action: "favorite"; tool: Tool; selected: boolean }
  | { action: "visit"; tool: Tool; now: Date }
  | { action: "city"; id: string; selected: boolean }
  | { action: "format"; format: Preferences["worldClock"]["format"] }
  | { action: "restore"; original: Snapshot; next: Preferences; records?: Collections }
  | { action: "recent" | "reset"; original: Snapshot };

export function update(state: Preferences, op: Mutation): Preferences | null {
  const clock = state.worldClock;
  switch (op.action) {
    case "settings": return op.change(state);
    case "daily":
    case "record": return state;
    case "theme": return { ...state, theme: op.theme };
    case "favorite": return setFavorite(state, op.tool, op.selected);
    case "visit": return recordVisit(state, op.tool, op.now);
    case "format": return { ...state, worldClock: { ...clock, format: op.format } };
    case "city": {
      if (clock.cityIds.includes(op.id) === op.selected) return state;
      if (op.selected && clock.cityIds.length >= cityLimit) return null;
      const cityIds = op.selected ? [...clock.cityIds, op.id] : clock.cityIds.filter(id => id !== op.id);
      return { ...state, worldClock: { ...clock, cityIds } };
    }
    case "recent": return { ...state, recents: [] };
    case "reset": return defaults();
    case "restore": return op.next;
  }
}

export function matchesConfirmation(current: Snapshot, op: Mutation) {
  if (!("original" in op)) return true;
  const { original } = op;
  if (current.status === "unavailable" || original.status === "unavailable") return false;
  if (op.action === "recent") {
    return current.status === "ready" && original.status === "ready" &&
      JSON.stringify(current.state.recents) === JSON.stringify(original.state.recents);
  }
  return current.source === original.source && current.status === original.status &&
    current.revision === original.revision && current.raw === original.raw;
}
