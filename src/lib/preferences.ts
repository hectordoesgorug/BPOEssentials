import { backupLimit, bytes, fields, isUtc, empty, serialized, settings, storageLimit, validRecords, validSettings, type Collections, type Item, type Store, type Settings } from "./records";
export { backupLimit } from "./records";
import { cities, cityLimit } from "./clock";
import { tools, batch3ToolIds, type Tool } from "./tools";
import { minorUnits, type Currency } from "./batch3/invoice-calculation";

export const storageKey = "bpo-essentials:state";

const cityIds = cities.map((city) => city.id);
const defaultCityIds = ["manila", "new-york", "london", "sydney"];
const maxRecents = 20;
const toolIds = tools.map((tool) => tool.id);
const retiredIds = new Set(["caption-formatter", "hashtag-organizer"]);

type BatchPreferences = {
  imageFormat?: "image/jpeg" | "image/png" | "image/webp";
  imageQuality?: number;
  pdfDpi?: number;
  fontSize?: number;
  invoiceCurrency?: Currency;
  paper?: "A4" | "Letter";
};

const batchDefaults = { imageFormat: "image/png", imageQuality: 85, pdfDpi: 150, fontSize: 26, invoiceCurrency: "PHP", paper: "A4" } as const;

export function batchSettings(state: Preferences): Required<BatchPreferences> {
  return { ...batchDefaults, ...state.batch3 };
}

export function withBatchSettings(state: Preferences, patch: BatchPreferences): Preferences {
  const batch3 = { ...state.batch3, ...patch };
  for (const key of Object.keys(batchDefaults) as Array<keyof BatchPreferences>) {
    if (batch3[key] === batchDefaults[key]) delete batch3[key];
  }
  if (Object.keys(batch3).length) return { ...state, batch3 };
  const next = { ...state };
  delete next.batch3;
  return next;
}

function validBatch(value: unknown): boolean {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const bounded = (n: unknown, min: number, max: number) => typeof n === "number" && Number.isInteger(n) && n >= min && n <= max;
  return Object.entries(value).every(([key, field]) => {
    switch (key) {
      case "imageFormat": return ["image/jpeg", "image/png", "image/webp"].includes(String(field)) && typeof field === "string";
      case "imageQuality": return bounded(field, 5, 95);
      case "pdfDpi": return bounded(field, 72, 300);
      case "fontSize": return bounded(field, 12, 96);
      case "invoiceCurrency": return typeof field === "string" && Object.hasOwn(minorUnits, field);
      case "paper": return field === "A4" || field === "Letter";
      default: return false;
    }
  });
}

export type Preferences = Settings & {
  schemaVersion: 4;
  batch3?: BatchPreferences;
  theme: "system" | "light" | "dark";
  favorites: string[];
  recents: { toolId: string; lastVisited: string }[];
  worldClock: { cityIds: string[]; format: "12h" | "24h" };
};

export function defaults(): Preferences {
  return {
    schemaVersion: 4, ...settings(),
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
  if (!Array.isArray(value.favorites) || !value.favorites.every(id => originalIds.includes(id)) ||
      !Array.isArray(value.recents) || !value.recents.every(entry => fields(entry, ["toolId","lastVisited"]) && typeof entry.toolId === "string" && originalIds.includes(entry.toolId))) return null;
  const next = { ...defaults(), ...value, schemaVersion: 4 };
  return normalizePreferences(next);
}

// Validate retired references before removing them from active navigation.
export function normalizePreferences(value: unknown): Preferences | null {
  if (isPreferences(value)) return value;
  if (typeof value !== "object" || value === null || !("favorites" in value) || !("recents" in value)) return null;
  const { favorites, recents } = value;
  if (!Array.isArray(favorites) || favorites.length > toolIds.length + retiredIds.size ||
      new Set(favorites).size !== favorites.length || !Array.isArray(recents) || recents.length > maxRecents) return null;
  const seen = new Set<string>();
  for (const entry of recents) {
    if (!fields(entry, ["toolId","lastVisited"]) || typeof entry.toolId !== "string" ||
        seen.has(entry.toolId) || !isUtc(entry.lastVisited)) return null;
    seen.add(entry.toolId);
  }
  const normalized = { ...value, favorites: favorites.filter(id => !retiredIds.has(id)),
    recents: recents.filter(entry => !retiredIds.has(entry.toolId)) };
  return isPreferences(normalized) ? normalized : null;
}
export function isPreferences(value: unknown): value is Preferences {
  const optional = typeof value === "object" && value !== null && Object.hasOwn(value, "batch3");
  if (!fields(value, [...Object.keys(defaults()), ...(optional ? ["batch3"] : [])]) ||
      (optional && !validBatch(value.batch3)) || !validSettings(value)) return false;
  const { schemaVersion, theme, favorites, recents, worldClock } = value;
  if (schemaVersion !== 4 || (theme !== "system" && theme !== "light" && theme !== "dark") ||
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

export function migrateV2(value: unknown): Preferences | null {
  const oldKeys = Object.keys(defaults()).filter(k => k !== "clockSchedules");
  if (!fields(value, oldKeys) || value.schemaVersion !== 2) return null;
  const next = { ...defaults(), ...value, schemaVersion: 4 };
  const normalized = normalizePreferences(next);
  return normalized && !normalized.favorites.some(id => batch3ToolIds.has(id)) &&
    !normalized.recents.some(entry => batch3ToolIds.has(entry.toolId)) ? normalized : null;
}

export function migrateV3(value: unknown): Preferences | null {
  const oldKeys = Object.keys(defaults()).filter(k => k !== "clockSchedules");
  if (!fields(value, [...oldKeys, ...(typeof value === "object" && value !== null && Object.hasOwn(value, "batch3") ? ["batch3"] : [])]) || value.schemaVersion !== 3) return null;
  const next = { ...defaults(), ...value, schemaVersion: 4 };
  return normalizePreferences(next);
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
  return { format: "bpo-essentials-backup", backupVersion: 4, exportedAt: new Date().toISOString(), ...JSON.parse(payload) };
}

function migrateCollections(value: Record<string, unknown>, local: boolean): Collections | null {
  const old = ["templates", "checklists", "notes"];
  const current = [...old, "hashtagCollections"];
  const keys = Object.keys(value);
  const hasNewStore = keys.includes("hashtagCollections");
  if (keys.length !== (hasNewStore ? current.length : old.length) || !old.every(k => keys.includes(k)) || (local && !hasNewStore)) return null;
  const alreadyCurrent = hasNewStore;
  const migrated = {
    templates: value.templates,
    notes: Array.isArray(value.notes) ? value.notes.map(n => alreadyCurrent ? n : ({ ...n as object, accent: "neutral" })) : value.notes,
    checklists: Array.isArray(value.checklists) ? value.checklists.map(c => alreadyCurrent ? c : ({ ...c as object, accent: "neutral", oneOffTasks: [] })) : value.checklists,
    hashtagCollections: hasNewStore ? value.hashtagCollections : [],
  };
  return validRecords(migrated, local) ? migrated as Collections : null;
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
  const backupVersion = data.backupVersion;
  if ([2, 3, 4].includes(backupVersion) && fields(data, [...keys, ...(backupVersion === 4 ? Object.keys(empty()) : ["templates", "checklists", "notes"])])) {
    const next = backupVersion === 2 ? migrateV2(data.state) : backupVersion === 3 ? migrateV3(data.state) : normalizePreferences(data.state);
    const records = migrateCollections(Object.fromEntries(Object.keys(empty()).filter(k => Object.hasOwn(data, k)).map(k => [k, data[k]])), false);
    if (next && records && bytes(serialized(next,records)) <= storageLimit) return { next, records, version: Number(backupVersion) };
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
  | { action: "tool-reset"; id: string }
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
    case "tool-reset": return state;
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
  if (current.status === "unavailable" || (current.status === "unsupported" && current.source === "database") || original.status === "unavailable") return false;
  if (op.action === "recent") {
    return current.status === "ready" && original.status === "ready" &&
      JSON.stringify(current.state.recents) === JSON.stringify(original.state.recents);
  }
  return current.source === original.source && current.status === original.status &&
    current.revision === original.revision && current.raw === original.raw;
}
