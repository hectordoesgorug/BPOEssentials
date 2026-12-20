import { bytes, empty, fields, serialized, storageLimit, stores, validRecords, type Collections, type Item, type Store } from "./records";
import { resetDue } from "./productivity";
import { resetPreferences, resetStore } from "./tool-reset";
import { invoiceStore, clearInvoice } from "./invoice-draft";
import {
  migrate, migrateV2, migrateV3, defaults, isPreferences, normalizePreferences, legacySnapshot, matchesConfirmation, storageKey, unavailable, update,
  type Mutation, type Preferences, type Snapshot,
} from "./preferences";

const storeName = "preferences";
const key = "state";

export function openPreferences(disconnected: (message: string) => void): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("bpo-essentials", 5);
    let blocked = false;
    request.onblocked = () => {
      blocked = true;
      reject(new Error("Database opening is blocked. Close other app tabs and reload."));
    };
    request.onupgradeneeded = event => {
      const tx = request.transaction!;
      if (blocked) return tx.abort();
      const db = request.result;
      if (event.oldVersion === 4) {
        if (db.objectStoreNames.length !== 5 || ![storeName, ...stores].every(name => db.objectStoreNames.contains(name))) return tx.abort();
        db.createObjectStore(invoiceStore);
        return;
      }
      if (event.oldVersion === 2 || event.oldVersion === 3) {
        const oldStores = ["templates", "checklists", "notes"];
        if (db.objectStoreNames.length !== 4 || ![storeName, ...oldStores].every(name => db.objectStoreNames.contains(name))) return tx.abort();
        db.createObjectStore("hashtagCollections", { keyPath: "id" });
        db.createObjectStore(invoiceStore);
        const records = empty();
        for (const name of oldStores) {
          const all = tx.objectStore(name).getAll();
          all.onsuccess = () => {
            const rows = all.result.map((row: Record<string, unknown>) => name === "checklists"
              ? { ...row, accent: "neutral", oneOffTasks: [] }
              : name === "notes" ? { ...row, accent: "neutral" } : row);
            records[name as Store] = rows as never;
            const target = tx.objectStore(name);
            for (const row of rows) target.put(row);
          };
        }
        records.hashtagCollections = [];
        const request = tx.objectStore(storeName).openCursor(key);
        request.onsuccess = () => {
          const cursor = request.result;
          const entry = cursor?.value;
          if (!cursor) {
            if (stores.some(name => records[name].length)) tx.abort();
            return;
          }
          const state = event.oldVersion === 2 ? migrateV2(entry?.state) : migrateV3(entry?.state);
          if (!fields(entry, ["state", "revision", "generation"]) || !state ||
              typeof entry.revision !== "number" || !Number.isSafeInteger(entry.revision + 1) || entry.revision < 1 ||
              typeof entry.generation !== "number" || !Number.isSafeInteger(entry.generation + 1) || entry.generation < 0 ||
              !validRecords(records,true) || bytes(serialized(state,records)) > storageLimit) return tx.abort();
          cursor.update({ state, revision: entry.revision + 1, generation: entry.generation + 1 });
        };
        return;
      }
      if (event.oldVersion === 0) db.createObjectStore(storeName);
      if (db.objectStoreNames.length !== 1 || !db.objectStoreNames.contains(storeName)) return tx.abort();
      for (const name of stores) db.createObjectStore(name, { keyPath: "id" });
      db.createObjectStore(invoiceStore);
      if (!event.oldVersion) return;
      const store = tx.objectStore(storeName);
      const read = store.openCursor(key);
      read.onsuccess = () => {
        const value = read.result?.value;
        const initial = read.result ? null : legacy();
        const state = read.result ? migrate(value?.state) : initial?.state;
        const revision = read.result ? value?.revision + 1 : 1;
        if (!state || !Number.isSafeInteger(revision) || revision < 1 ||
            (read.result ? !fields(value,["state","revision"]) || revision < 2 : initial?.status !== "ready")) return tx.abort();
        store.put({ revision, state, generation: 0 }, key);
      };
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      if (blocked) return db.close();
      db.onversionchange = () => {
        db.close();
        disconnected("The database version changed. Reload to reconnect.");
      };
      db.onclose = () => disconnected("The database connection closed. Reload to reconnect.");
      resolve(db);
    };
  });
}

function committed(state: Preferences, revision: number, records: Collections, generation: number): Snapshot {
  return { state, revision, records, generation, status: "ready", source: "database", raw: serialized(state, records) };
}

function decode(value: unknown, records: Collections): Snapshot {
  const entry = value as { generation?: number; revision?: number; state?: Preferences } | null;
  const revision = typeof entry?.revision === "number" && Number.isSafeInteger(entry.revision) && entry.revision > 0
    ? entry.revision : 0;
  const state = normalizePreferences(entry?.state);
  if (revision &&
      entry && Object.keys(entry).length === 3 && Number.isSafeInteger(entry.generation) && entry.generation! >= 0 && state && validRecords(records,true)) {
    return committed(state, revision, records, entry.generation!);
  }
  const version = entry?.state?.schemaVersion;
  return {
    state: defaults(), revision, source: "database", raw: JSON.stringify({value,records}),
    status: Number.isInteger(version) && version !== 4 ? "unsupported" : "invalid",
  };
}

function legacy(): Snapshot {
  try {
    return legacySnapshot(localStorage.getItem(storageKey));
  } catch {
    return unavailable("Cannot check older preferences. Allow storage and reload.");
  }
}

type Result = { snapshot: Snapshot; written: boolean; error?: string };

// Cursor existence distinguishes an absent key from a stored malformed value.
// Keep every dependent write in the request callback while the transaction is active.
export function transact(db: IDBDatabase, action: "initialize" | "read" | Mutation): Promise<Result> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction([storeName,...stores,invoiceStore], action === "read" ? "readonly" : "readwrite");
    const store = tx.objectStore(storeName);
    let result: Result;
    let failure: unknown;
    tx.onabort = () => reject(failure ?? tx.error ?? new Error("Transaction aborted. Check site storage and try again."));
    tx.oncomplete = () => resolve(result);
    // Queue collection reads before the cursor so its callback sees one coherent snapshot.
    const records = empty();
    for (const name of stores) {
      const all = tx.objectStore(name).getAll();
      all.onsuccess = () => { records[name] = all.result; };
    }
    const request = store.openCursor(key);
    request.onsuccess = () => {
      try {
        const cursor = request.result;
        const checkLegacy = action === "initialize" ||
          (typeof action !== "string" && "original" in action && action.original.source === "legacy");
        const current = cursor ? decode(cursor.value, records) : checkLegacy ? legacy() :
          unavailable("The preference record is missing. Reload to check storage.");
        result = { snapshot: current, written: false };
        if (!cursor && stores.some(name => records[name].length)) throw Error("Missing preferences. Existing records were preserved.");
        if (action === "read" || (action === "initialize" && (cursor || current.status !== "ready"))) return;
        let next: Preferences | null = current.state;
        if (typeof action !== "string") {
          if (!matchesConfirmation(current, action)) {
            result.error = "Local data changed. Review the latest settings and try again.";
            return;
          }
          if (!("original" in action) && current.status !== "ready") return;
          next = update(current.state, action);
        }
        if (!next) {
          result.error = "Couldn’t add this city. Remove a city before adding another.";
          return;
        }
        const revision = current.revision + 1;
        if (!isPreferences(next) || !Number.isSafeInteger(revision)) {
          result.error = "Invalid preferences. No changes were saved.";
          return;
        }
        let generation = current.generation ?? 0;
        if (typeof action !== "string") {
          if (action.action === "restore" || action.action === "reset") {
            if (action.action === "reset") clearInvoice(tx);
            generation++;
            for (const name of stores) {
              const target = tx.objectStore(name);
              target.clear();
              const rows = action.action === "restore" ? action.records?.[name] ?? [] : [];
              const replaced: Item[] = records[name];
              replaced.splice(0, replaced.length, ...rows.map(row => ({ ...row, revision })));
              for (const row of records[name]) target.add(row);
            }
          } else if (action.action === "tool-reset") {
            if (action.id === "invoice-generator") clearInvoice(tx);
            next = resetPreferences(current.state, action.id);
            const name = resetStore(action.id);
            if (name) {
              generation++;
              tx.objectStore(name).clear();
              records[name] = [] as never;
            }
          } else if (action.action === "daily") {
            // Evaluate against the latest committed tasks. Concurrent wake-ups are idempotent.
            const now = new Date();
            let changed = false;
            records.checklists = records.checklists.map(list => {
              const due = resetDue(list,now);
              if (due === list) return list;
              changed = true;
              const saved = {...due, revision, updatedAt: now.toISOString()};
              tx.objectStore("checklists").put(saved);
              return saved;
            });
            if (!changed) return;
          } else if (action.action === "record") {
            const { store: name, item, remove } = action;
            const rows: Item[] = records[name];
            const index = rows.findIndex(row => row.id === item.id);
            if ((generation !== action.generation && index < 0) || (index < 0 ? item.revision !== 0 || remove : rows[index].revision !== item.revision)) {
              result.error = "Record changed or was deleted. Review the latest copy before saving.";
              return;
            }
            const target = tx.objectStore(name);
            if (remove) {
              rows.splice(index,1);
              target.delete(item.id);
            } else {
              const saved = { ...item, revision, updatedAt: new Date().toISOString() };
              rows[index < 0 ? rows.length : index] = saved;
              target.put(saved);
            }
          }
        }
        if (!validRecords(records,true) || !Number.isSafeInteger(generation)) throw Error("Invalid record or collection limit reached.");
        const snapshot = committed(next, revision, records, generation);
        if (bytes(snapshot.raw!) > storageLimit) throw Error("10 MiB storage limit reached. Export and free space first.");
        store.put({ revision, state: next, generation }, key);
        result = { snapshot, written: true };
      } catch (error) {
        failure = error;
        tx.abort();
      }
    };
  });
}

export async function initialize(db: IDBDatabase) {
  const initial = await transact(db, "initialize");
  if (initial.snapshot.status !== "ready") return initial.snapshot;
  const { snapshot } = await transact(db, "read");
  // A second tab may already have committed a later revision.
  if (snapshot.status !== "ready" || snapshot.revision < initial.snapshot.revision ||
      (snapshot.revision === initial.snapshot.revision && snapshot.raw !== initial.snapshot.raw)) {
    throw new Error("Could not verify preference initialization. Reload to check the saved data.");
  }
  return snapshot;
}

export function removeLegacyCopy() {
  // This step is deliberately separate from the already committed database reset.
  localStorage.removeItem(storageKey);
}

export function storageFailure(error: unknown) {
  if (error instanceof DOMException) {
    if (error.name === "VersionError") return "Unsupported database version. Open the latest app.";
    if (error.name === "QuotaExceededError") return "Browser storage is full. Free space and try again.";
    if (error.name === "SecurityError") return "Storage access denied. Check browser permissions and reload.";
    return "Storage operation failed. Check site permissions and reload.";
  }
  return error instanceof Error && !(error instanceof ReferenceError || error instanceof TypeError)
    ? error.message : "Allow site storage and reload.";
}
