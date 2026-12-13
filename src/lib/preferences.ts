import { cities, cityLimit } from "./clock";
import { tools, type Tool } from "./tools";

export const storageKey = "bpo-essentials:state";
export const backupLimit = 1024 * 1024;
const cityIds = cities.map((city) => city.id);
const defaultCityIds = ["manila", "new-york", "london", "sydney"];
const maxRecents = 20;
const toolIds = tools.map((tool) => tool.id);

export type Preferences = {
  schemaVersion: 1;
  theme: "system" | "light" | "dark";
  favorites: string[];
  recents: { toolId: string; lastVisited: string }[];
  worldClock: { cityIds: string[]; format: "12h" | "24h" };
};

export function defaults(): Preferences {
  return {
    schemaVersion: 1,
    theme: "system",
    favorites: [],
    recents: [],
    worldClock: { cityIds: [...defaultCityIds], format: "12h" },
  };
}

function fields(value: unknown, keys: string[]): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value) &&
    Object.keys(value).length === keys.length && keys.every((key) => Object.hasOwn(value, key));
}

function uniqueIds(value: unknown, known: string[], limit: number) {
  return Array.isArray(value) && value.length <= limit &&
    value.every((id) => known.includes(id)) && new Set(value).size === value.length;
}

function isUtc(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?Z$/.test(value)) {
    return false;
  }
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 19) === value.slice(0, 19);
}

export function isPreferences(value: unknown): value is Preferences {
  if (!fields(value, ["schemaVersion", "theme", "favorites", "recents", "worldClock"])) return false;
  const { schemaVersion, theme, favorites, recents, worldClock } = value;
  if (schemaVersion !== 1 || (theme !== "system" && theme !== "light" && theme !== "dark") ||
      !uniqueIds(favorites, toolIds, toolIds.length) ||
      !fields(worldClock, ["cityIds", "format"]) ||
      !uniqueIds(worldClock.cityIds, cityIds, cityLimit) ||
      (worldClock.format !== "12h" && worldClock.format !== "24h") ||
      !Array.isArray(recents) || recents.length > maxRecents) return false;

  let previous = Infinity;
  const seen = new Set<string>();
  for (const entry of recents) {
    if (!fields(entry, ["toolId", "lastVisited"]) ||
        typeof entry.toolId !== "string" || !toolIds.includes(entry.toolId) ||
        seen.has(entry.toolId) || !isUtc(entry.lastVisited)) return false;
    const time = Date.parse(entry.lastVisited);
    if (time > previous) return false;
    previous = time;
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

export function backup(state: Preferences) {
  if (!isPreferences(state)) throw new Error("Invalid preferences");
  return {
    format: "bpo-essentials-backup",
    backupVersion: 1,
    exportedAt: new Date().toISOString(),
    state,
  };
}

export function parseBackup(text: string): Preferences {
  const data: unknown = JSON.parse(text);
  if (!fields(data, ["format", "backupVersion", "exportedAt", "state"]) ||
      data.format !== "bpo-essentials-backup" || data.backupVersion !== 1 ||
      !isUtc(data.exportedAt) || !isPreferences(data.state)) {
    throw new Error("Invalid or unsupported backup");
  }
  return data.state;
}

export type Snapshot = {
  state: Preferences;
  raw: string | null;
  status: "ready" | "unavailable" | "invalid" | "unsupported";
};

export function readPreferences(): Snapshot {
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(storageKey);
  } catch {
    return { state: defaults(), raw: null, status: "unavailable" };
  }
  if (raw === null) return { state: defaults(), raw, status: "ready" };
  try {
    const state = JSON.parse(raw);
    if (isPreferences(state)) return { state, raw, status: "ready" };
    if (Number.isInteger(state?.schemaVersion) && state.schemaVersion !== 1) {
      return { state: defaults(), raw, status: "unsupported" };
    }
  } catch {
    // Leave malformed records untouched for explicit recovery.
  }
  return { state: defaults(), raw, status: "invalid" };
}

export function writePreferences(current: Snapshot, next: Preferences, action: "edit" | "restore" | "reset"): Snapshot {
  if (!isPreferences(next)) throw new Error("Invalid preferences");
  if (action === "edit" && current.status !== "ready") return { ...current, state: next };
  const storage = window.localStorage;
  if (current.status === "unavailable" || storage.getItem(storageKey) !== current.raw) {
    throw new Error("Storage unavailable or changed");
  }
  const raw = action === "reset" ? null : JSON.stringify(next);
  if (raw === null) storage.removeItem(storageKey);
  else storage.setItem(storageKey, raw);
  return { state: next, raw, status: "ready" };
}
