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

export const preferenceLock = "bpo-essentials:preferences";

export type Mutation =
  | { action: "theme"; theme: Preferences["theme"] }
  | { action: "favorite"; tool: Tool; selected: boolean }
  | { action: "visit"; tool: Tool; now: Date }
  | { action: "city"; id: string; selected: boolean }
  | { action: "format"; format: Preferences["worldClock"]["format"] }
  | { action: "restore"; original: Snapshot; next: Preferences }
  | { action: "recent" | "reset"; original: Snapshot };

export function hasLocks() {
  try {
    return typeof navigator.locks?.request === "function";
  } catch {
    return false;
  }
}

function update(state: Preferences, op: Mutation): Preferences | null {
  const clock = state.worldClock;
  switch (op.action) {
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

type Publish = (snapshot: Snapshot, error?: string) => void;

// File reads and user confirmation happen before requesting the lock.
export async function mutatePreferences(op: Mutation, current: () => Snapshot, publish: Publish) {
  const coordinated = hasLocks();
  function apply() {
    const stored = readPreferences();
    const temporary = !coordinated || stored.status !== "ready";
    const prior = current();
    const base = temporary && prior.raw === stored.raw && prior.status === stored.status ? prior : stored;
    function fail(message: string) {
      publish(base, message);
      return false;
    }

    if ("original" in op) {
      if (!coordinated || stored.status === "unavailable" || op.original.status === "unavailable") {
        return fail("Safe storage is unavailable. Nothing was replaced.");
      }
      const changed = op.action === "recent"
        ? stored.status !== "ready" || op.original.status !== "ready" ||
          JSON.stringify(stored.state.recents) !== JSON.stringify(op.original.state.recents)
        : stored.raw !== op.original.raw;
      if (changed) return fail("Local data changed. Review the latest settings and try again.");
    }

    const next = update(base.state, op);
    if (!next) return fail("Couldn’t add this city. Remove a city before adding another.");
    if (!isPreferences(next)) return fail("Invalid preferences. No changes were saved.");
    if (temporary && !("original" in op)) {
      publish({ ...base, state: next });
      return true;
    }

    const raw = op.action === "reset" ? null : JSON.stringify(next);
    try {
      if (raw === null) window.localStorage.removeItem(storageKey);
      else window.localStorage.setItem(storageKey, raw);
    } catch (error) {
      return fail(error instanceof DOMException && error.name === "QuotaExceededError"
        ? "Couldn’t save changes. Browser storage is full. Free space and try again."
        : "Couldn’t save changes. Check browser storage permissions and free space, then try again.");
    }
    publish({ state: next, raw, status: "ready" });
    return true;
  }

  try {
    if (!coordinated) return apply();
    return await navigator.locks.request(preferenceLock, { mode: "exclusive" }, async () => {
      const applied = apply();
      // Chromium can grant the next tab's lock before its storage cache sees this write.
      // Publish immediately, then allow one frame's worth of time for propagation.
      if (applied && current().status === "ready") {
        await new Promise(resolve => setTimeout(resolve, 16));
      }
      return applied;
    });
  } catch {
    publish(readPreferences(), "Couldn’t lock local data. Changes were not saved. Try again.");
    return false;
  }
}
