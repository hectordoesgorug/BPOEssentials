"use client";

import { createContext, useContext, useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { defaults, storageKey, unavailable, update, type Mutation, type Snapshot } from "../lib/preferences";
import { initialize, openPreferences, removeLegacyCopy, storageFailure, transact } from "../lib/preference-store";
import { tools } from "../lib/tools";

function warnOnDeparture(event: BeforeUnloadEvent) {
  event.preventDefault();
  event.returnValue = true;
}

export function useLocalPreferences(path: string) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [manual, setManual] = useState(0);
  const [pending, setPending] = useState(0);
  const current = useRef<Snapshot | null>(null);
  const database = useRef<IDBDatabase | null>(null);
  const channel = useRef<BroadcastChannel | null>(null);
  const departures = useRef(0);
  const previousPath = useRef<string | null>(null);

  function show(next: Snapshot) {
    current.current = next;
    setSnapshot(next);
  }

  useLayoutEffect(() => {
    let active = true;
    let connection: IDBDatabase | undefined;
    let refreshAfterOpen = false;

    function disconnect(reason: string) {
      if (!active) return;
      database.current = null;
      connection?.close();
      show(unavailable(reason, current.current?.state));
    }

    async function refresh() {
      const db = database.current;
      if (!db || !current.current) {
        refreshAfterOpen = true;
        return;
      }
      try {
        const before = current.current;
        const { snapshot: latest } = await transact(db, "read");
        if (!active || db !== database.current) return;
        const prior = current.current;
        if (latest.status === "ready" && latest.revision > (prior?.revision ?? 0)) show(latest);
        if (latest.status === "unavailable" && prior?.source === "legacy") return;
        if (latest.status !== "ready" && prior === before && latest.raw !== prior?.raw) show(latest);
      } catch (error) {
        if (active && db === database.current) disconnect(storageFailure(error));
      }
    }

    function compatibility(event: StorageEvent) {
      if (event.key === storageKey && event.newValue !== null && current.current?.source === "database") {
        setNotice("Older preferences changed in another tab. Close or refresh older tabs. Their edits won’t be imported.");
      }
    }

    async function start() {
      try {
        connection = await openPreferences(disconnect);
        if (!active) return connection.close();
        database.current = connection;
        const first = await initialize(connection);
        if (!active || database.current !== connection) return;
        show(first);
        if (refreshAfterOpen && first.status !== "unavailable") void refresh();
      } catch (error) {
        disconnect(storageFailure(error));
      }
    }

    try {
      channel.current = new BroadcastChannel("bpo-essentials:preferences");
      channel.current.onmessage = async event => {
        await refresh();
        if (event.data?.toolReset && typeof event.data.toolReset === "string") {
          window.dispatchEvent(new CustomEvent("bpo-tool-reset", { detail: event.data.toolReset }));
        }
      };
    } catch {
      // Focus and page restoration also refresh from the authoritative store.
    }
    window.addEventListener("storage", compatibility);
    window.addEventListener("focus", refresh);
    window.addEventListener("pageshow", refresh);
    document.addEventListener("visibilitychange", refresh);
    void start();
    return () => {
      active = false;
      window.removeEventListener("storage", compatibility);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("pageshow", refresh);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("beforeunload", warnOnDeparture);
      channel.current?.close();
      channel.current = null;
      connection?.close();
      database.current = null;
      current.current = null;
    };
  }, []);

  async function save(op: Mutation) {
    const db = database.current;
    const prior = current.current;
    if (!prior) return false;
    if (op.action === "tool-reset" && (!db || prior.status !== "ready")) {
      setError("Saved data could not be reset. Check browser storage and try again.");
      return false;
    }
    const user = op.action !== "visit" && op.action !== "daily";
    const protect = user && prior.status !== "unavailable" && (prior.status === "ready" || "original" in op);
    if (protect && ++departures.current === 1) window.addEventListener("beforeunload", warnOnDeparture);
    if (user) setManual(count => count + 1);
    setPending(count => count + 1);
    try {
      let base = prior;
      if (db && (prior.status === "ready" || "original" in op)) {
        const result = await transact(db, op);
        if (database.current !== db) return false;
        base = result.snapshot;
        if (result.error || result.written) {
          show(base);
          if (result.error) {
            setError(result.error);
            return false;
          }
          if (user) setError("");
          if (op.action === "record") op.committed?.(base.revision);
          try {
            channel.current?.postMessage(op.action === "tool-reset" ? { toolReset: op.id } : base.revision);
          } catch {
            // Notification failure cannot undo a committed transaction.
          }
          if (op.action === "tool-reset") {
            window.dispatchEvent(new CustomEvent("bpo-tool-reset", { detail: op.id }));
          }
          if (op.action === "reset") {
            try {
              removeLegacyCopy();
              setNotice("");
            } catch {
              setNotice("Preferences reset, but older local data could not be removed. Allow storage and clear again.");
              return "partial" as const;
            }
          }
          return true;
        }
      }
      if (op.action === "daily") return false;
      if (op.action === "record") {
        setError("Cannot save this record. Check storage and retry.");
        return false;
      }
      if ("original" in op) return false;
      const state = update(base.state, op);
      if (!state) {
        setError("Couldn’t add this city. Remove a city before adding another.");
        return false;
      }
      show({ ...base, state });
      if (user) setError("");
      return true;
    } catch (error) {
      setError("Couldn’t save changes. " + storageFailure(error));
      return false;
    } finally {
      if (protect && --departures.current === 0) window.removeEventListener("beforeunload", warnOnDeparture);
      if (user) setManual(count => count - 1);
      setPending(count => count - 1);
    }
  }

  async function forExport() {
    const db = database.current;
    const latest = current.current;
    if (pending || departures.current || !latest) throw new Error("Busy");
    if (latest.status !== "ready") return latest;
    if (!db) throw new Error("Disconnected");
    const result = await transact(db, "read");
    if (result.snapshot.status !== "ready" || !result.snapshot.revision) throw new Error("Unavailable");
    return result.snapshot;
  }

  const visit = useEffectEvent((route: string) => {
    const tool = tools.find((entry) => entry.available && entry.route === route);
    if (tool) void save({ action: "visit", tool, now: new Date() });
  });
  const ready = snapshot !== null;
  useEffect(() => {
    if (!ready || previousPath.current === path) return;
    previousPath.current = path;
    visit(path);
  }, [path, ready]);

  return { state: snapshot?.state ?? defaults(), snapshot, error, notice, save, pending, manual, forExport };
}

export const PreferencesContext = createContext<ReturnType<typeof useLocalPreferences> | null>(null);

export function usePreferences() {
  const preferences = useContext(PreferencesContext);
  if (!preferences) throw new Error("Preferences require the application shell");
  return preferences;
}

export function StorageNotice() {
  const { snapshot, error, pending, manual, notice } = usePreferences();
  const status = snapshot?.status;
  return (
    <>
      <span role="status" data-pending={pending} data-storage={status ?? "loading"}
        aria-live={pending && !manual ? "off" : "polite"}
        className="preference-status text-sm text-muted-foreground">
        <span className="[grid-area:1/1]">{!snapshot ? "Loading preferences…" : pending ? "Updating preferences…" : null}</span>
      </span>
      {status === "unavailable" && (
        <p role="alert" className="panel mb-4 p-4 text-error">
          Browser storage is unavailable. Changes are temporary. {snapshot?.reason}
        </p>
      )}
      {(status === "invalid" || status === "unsupported") && (
        <p role="alert" className="panel mb-4 p-4 text-error">
          {status === "invalid" ? "Saved data is unreadable." : "Saved data uses an unsupported version."}
          {" "}The original record is untouched. Changes are temporary. {status === "unsupported" && snapshot?.source === "database"
            ? "Open the compatible app version to manage saved data."
            : "In Settings, restore a valid backup or clear all data."}
        </p>
      )}
      {notice && <p role="alert" className="panel mb-4 p-4">{notice}</p>}
      {error && <p role="alert" className="panel mb-4 p-4 text-error">{error}</p>}
    </>
  );
}
