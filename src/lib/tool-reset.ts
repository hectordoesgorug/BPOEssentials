import { defaults, withBatchSettings, type Preferences } from "./preferences";
import type { Store } from "./records";

const recordStores: Record<string, Store | undefined> = {
  notes: "notes", "daily-checklist": "checklists",
  "communication-templates": "templates", "hashtag-organizer": "hashtagCollections",
};

export function resetStore(id: string): Store | undefined { return recordStores[id]; }

// Only preferences owned by one tool can be reset independently.
export function resetPreferences(state: Preferences, id: string): Preferences {
  const initial = defaults();
  switch (id) {
    case "world-clock": return { ...state, worldClock: initial.worldClock, clockSchedules: initial.clockSchedules };
    case "time-zone-converter": return { ...state, converter: initial.converter };
    case "meeting-planner": return { ...state, planner: initial.planner };
    case "date-working-days-calculator": return { ...state, workingDays: initial.workingDays };
    case "focus-break-timer": return { ...state, timer: initial.timer };
    case "image-format-converter": return withBatchSettings(state, { imageFormat: "image/png" });
    case "font-browser-preview": return withBatchSettings(state, { fontSize: 26 });
    case "invoice-generator": return withBatchSettings(state, { invoiceCurrency: "PHP", paper: "A4" });
    default: return state;
  }
}

export function hasToolStorage(id: string) {
  return !!resetStore(id) || ["world-clock", "time-zone-converter", "meeting-planner",
    "date-working-days-calculator", "focus-break-timer", "image-format-converter",
    "font-browser-preview", "invoice-generator"].includes(id);
}
