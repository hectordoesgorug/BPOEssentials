import { cities } from "./clock";

export const backupLimit = 12 * 1024 * 1024;
export const storageLimit = 10 * 1024 * 1024;
export const bytes = (text: string) => new TextEncoder().encode(text).length;
export const stores = ["templates", "checklists", "notes", "hashtagCollections"] as const;
export type Store = typeof stores[number];
export type Meta = { id: string; createdAt: string; updatedAt: string; revision: number };
export type Note = Meta & { title: string; body: string; pinned: boolean; accent?: Accent };
export type Template = Meta & { title: string; category: string; body: string; subject?: string };
export type Accent = "neutral" | "teal" | "blue" | "green" | "orange" | "purple" | "pink" | "amber";
export type OneOffTask = { id: string; text: string; completed: boolean };
export type Checklist = Meta & {
  name: string; tasks: { id: string; text: string; completed: boolean }[];
  accent?: Accent; oneOffTasks?: OneOffTask[];
  dailyEnabled: boolean; resetTime: string; lastReset: null | { date: string; instant: string };
};
export type HashtagCollection = Meta & { name: string; tags: string[] };
export type Collections = { notes: Note[]; templates: Template[]; checklists: Checklist[]; hashtagCollections: HashtagCollection[] };
export type Item = Note | Template | Checklist | HashtagCollection;
export function empty(): Collections { return { templates: [], checklists: [], notes: [], hashtagCollections: [] }; }
export function fresh(): Meta {
  const now = new Date().toISOString();
  return { id: crypto.randomUUID(), createdAt: now, updatedAt: now, revision: 0 };
}

export type Schedule = { location: string; days: number[]; start: string; end: string };
export type Settings = {
  converter: { source: string | null; destinations: string[]; format: "12h" | "24h" };
  planner: { locations: Schedule[]; intervalMinutes: number; durationMinutes: number };
  workingDays: { excludedWeekdays: number[] };
  timer: { countdown: number; focus: number; shortBreak: number; longBreak: number; workplace: number; sound: boolean; autoTransition: boolean };
  clockSchedules: Record<string, { days: number[]; start: string; end: string }>;
};
export const defaultClockSchedule = { days: [1, 2, 3, 4, 5], start: "09:00", end: "17:00" };
export function settings(): Settings {
  return {
    converter: { source: null, destinations: [], format: "12h" },
    planner: { locations: [], intervalMinutes: 30, durationMinutes: 30 },
    workingDays: { excludedWeekdays: [6, 7] },
    timer: { countdown: 15, focus: 25, shortBreak: 5, longBreak: 15, workplace: 60, sound: false, autoTransition: false },
    clockSchedules: {},
  };
}

export function fields(value: unknown, keys: string[]): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value) &&
    Object.keys(value).length === keys.length && keys.every((key) => Object.hasOwn(value, key));
}
export function isUtc(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?Z$/.test(value)) return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 19) === value.slice(0, 19);
}
const unique = (items: unknown[]) => new Set(items).size === items.length;
const range = (v: unknown, min: number, max: number) => typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;
const days = (v: unknown) => Array.isArray(v) && unique(v) && v.every(n => range(n, 1, 7));
const time = (v: unknown) => typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
export function locationZone(id: string) {
  return cities.find(c => "city:" + c.id === id)?.zone ?? id.slice(5);
}
function location(id: unknown) {
  if (typeof id !== "string" || id.length > 105) return false;
  if (id.startsWith("city:")) return cities.some(c => id === "city:" + c.id);
  if (!/^zone:[A-Za-z_]+(?:\/[\w+-]+)*$/.test(id)) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: locationZone(id) });
    return true;
  }
  catch { return false; }
}
export function validSettings({ converter: c, planner: p, workingDays: w, timer: t, clockSchedules }: Record<string, unknown>) {
  const base = settings();
  if (!fields(c, Object.keys(base.converter)) || !Array.isArray(c.destinations) ||
    (c.format !== "12h" && c.format !== "24h") ||
    !fields(p, Object.keys(base.planner)) || !Array.isArray(p.locations) || p.locations.length > 20 ||
    ![15, 30, 60].some(n => n === p.intervalMinutes) || !range(p.durationMinutes, 1, 1440) ||
    !fields(w, ["excludedWeekdays"]) || !Array.isArray(w.excludedWeekdays) || w.excludedWeekdays.length > 6 || !days(w.excludedWeekdays) ||
    !fields(t, Object.keys(base.timer)) || typeof clockSchedules !== "object" || clockSchedules === null || Array.isArray(clockSchedules)) return false;
  const ids = c.source === null ? c.destinations : [c.source, ...c.destinations];
  return ids.length <= 20 && unique(ids) && ids.every(location) &&
    p.locations.every(v => fields(v, ["location", "days", "start", "end"]) && location(v.location) &&
      Array.isArray(v.days) && v.days.length && days(v.days) && time(v.start) && time(v.end) && v.start !== v.end) &&
    unique(p.locations.map(v => v.location)) && Object.entries(clockSchedules).length <= 20 &&
    Object.entries(clockSchedules).every(([id, s]) => cities.some(c => c.id === id) && fields(s, ["days", "start", "end"]) && Array.isArray(s.days) && s.days.length > 0 && days(s.days) && time(s.start) && time(s.end) && s.start !== s.end) &&
    Object.entries(t).every(([k, v]) => ["sound", "autoTransition"].includes(k) ? typeof v === "boolean" : range(v, 1, 180));
}

export function tokens(body: string) {
  const parts: (string | { name: string })[] = [];
  const names = new Set<string>();
  let pos = 0;
  for (const match of body.matchAll(/\\(?:\{\{|\}\}|\\)|\{\{([a-zA-Z][a-zA-Z0-9_]{0,39})\}\}|\{\{|\}\}/g)) {
    parts.push(body.slice(pos, match.index));
    if (match[1]) {
      names.add(match[1]);
      if (names.size > 50) throw Error("Use up to 50 different placeholders.");
      parts.push({ name: match[1] });
    } else if (match[0].startsWith("\\")) parts.push(match[0].slice(1));
    else throw Error("Use {{name}} with a letter first and up to 40 letters, digits or underscores.");
    pos = match.index + match[0].length;
  }
  parts.push(body.slice(pos));
  return { names: [...names], parts };
}

export function templateTokens(body: string, subject = "") {
  const names = [...new Set([...tokens(subject).names, ...tokens(body).names])];
  if (names.length > 50) throw Error("Use up to 50 different placeholders across subject and body.");
  return names;
}

const uuid = (v: unknown) => typeof v === "string" && /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/.test(v);
const text = (v: unknown, max: number, blank = false) => typeof v === "string" && v.length <= max &&
  (blank || !!v.trim()) && !/[\ud800-\udfff]/u.test(v);
export const limits = { notes: 500, templates: 250, checklists: 100, hashtagCollections: 100 };
function validRecord(store: Store, v: unknown, local: boolean) {
  const keys = ["id", "createdAt", "updatedAt", ...(local ? ["revision"] : [])];
  const extra = store === "checklists" ? ["name", "tasks", "accent", "oneOffTasks", "dailyEnabled", "resetTime", "lastReset"] :
    store === "hashtagCollections" ? ["name", "tags"] :
    store === "notes" ? ["title", "body", "pinned", "accent"] : ["title", "body", "category", "subject"];
  if (!fields(v, [...keys, ...extra.filter(key => key !== "subject" || (typeof v === "object" && v !== null && Object.hasOwn(v, key)))]) || !uuid(v.id) || !isUtc(v.createdAt) || !isUtc(v.updatedAt) ||
    (local && !range(v.revision, 1, Number.MAX_SAFE_INTEGER))) return false;
  if (store === "notes") return text(v.title, 200, true) && text(v.body, 200000, true) && typeof v.pinned === "boolean" && accents.has(v.accent as Accent);
  if (store === "hashtagCollections") return text(v.name, 80) && Array.isArray(v.tags) && v.tags.length <= 500 && v.tags.every(tag => text(tag, 100) && tag.startsWith("#"));
  if (store === "templates") {
    if (!text(v.title, 120) || !text(v.category, 60) || !text(v.body, 20000) ||
      (v.subject !== undefined && !text(v.subject, 200, true))) return false;
    try {
      templateTokens(v.body as string, (v.subject as string | undefined) ?? "");
      return true;
    } catch { return false; }
  }
  const marker = v.lastReset;
  return text(v.name, 120) && accents.has(v.accent as Accent) && Array.isArray(v.oneOffTasks) && v.oneOffTasks.length <= 200 &&
    v.oneOffTasks.every(t => fields(t, ["id", "text", "completed"]) && uuid(t.id) && text(t.text, 500) && typeof t.completed === "boolean") && unique(v.oneOffTasks.map(t => t.id)) && Array.isArray(v.tasks) && v.tasks.length <= 200 &&
    v.tasks.every(t => fields(t, ["id", "text", "completed"]) && uuid(t.id) && text(t.text, 500) && typeof t.completed === "boolean") &&
    unique(v.tasks.map(t => t.id)) && time(v.resetTime) && typeof v.dailyEnabled === "boolean" &&
    (v.dailyEnabled ? fields(marker, ["date", "instant"]) && typeof marker.date === "string" &&
      isUtc(marker.date + "T00:00:00Z") && isUtc(marker.instant) : marker === null);
}
const accents = new Set<Accent>(["neutral", "teal", "blue", "green", "orange", "purple", "pink", "amber"]);
export function validRecords(data: Record<string, unknown>, local: boolean) {
  return stores.every(store => {
    const rows = data[store];
    return Array.isArray(rows) && rows.length <= limits[store] && rows.every(row => validRecord(store, row, local)) &&
      unique(rows.map(row => row.id));
  });
}
export function serialized(state: unknown, data: Collections) {
  return JSON.stringify({ state, ...data }, (key, value) => key === "revision" ? undefined : value);
}
