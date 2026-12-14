import {
  defaults, isPreferences, legacySnapshot, matchesConfirmation, storageKey, unavailable, update,
  type Mutation, type Preferences, type Snapshot,
} from "./preferences";

const storeName = "preferences";
const key = "state";

export function openPreferences(disconnected: (message: string) => void): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("bpo-essentials", 1);
    let blocked = false;
    request.onblocked = () => {
      blocked = true;
      reject(new Error("Database opening is blocked. Close other app tabs and reload."));
    };
    request.onupgradeneeded = () => {
      if (blocked) request.transaction?.abort();
      else request.result.createObjectStore(storeName);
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

function committed(state: Preferences, revision: number): Snapshot {
  return { state, revision, status: "ready", source: "database", raw: JSON.stringify(state) };
}

function decode(value: unknown): Snapshot {
  const entry = value as { revision?: number; state?: Preferences } | null;
  const revision = typeof entry?.revision === "number" && Number.isSafeInteger(entry.revision) && entry.revision > 0
    ? entry.revision : 0;
  if (revision &&
      entry && Object.keys(entry).length === 2 && isPreferences(entry.state)) {
    return committed(entry.state, revision);
  }
  const version = entry?.state?.schemaVersion;
  return {
    state: defaults(), revision, source: "database", raw: JSON.stringify(value) ?? "undefined",
    status: Number.isInteger(version) && version !== 1 ? "unsupported" : "invalid",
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
    const tx = db.transaction(storeName, action === "read" ? "readonly" : "readwrite");
    const store = tx.objectStore(storeName);
    let result: Result;
    let failure: unknown;
    tx.onabort = () => reject(failure ?? tx.error ?? new Error("Transaction aborted. Check site storage and try again."));
    tx.oncomplete = () => resolve(result);
    const request = store.openCursor(key);
    request.onsuccess = () => {
      try {
        const cursor = request.result;
        const checkLegacy = action === "initialize" ||
          (typeof action !== "string" && "original" in action && action.original.source === "legacy");
        const current = cursor ? decode(cursor.value) : checkLegacy ? legacy() :
          unavailable("The preference record is missing. Reload to check storage.");
        result = { snapshot: current, written: false };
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
        store.put({ revision, state: next }, key);
        result = { snapshot: committed(next, revision), written: true };
      } catch (error) {
        failure = error;
        tx.abort();
      }
    };
  });
}

export async function initialize(db: IDBDatabase) {
  const initial = await transact(db, "initialize");
  if (!initial.written) return initial.snapshot;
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
