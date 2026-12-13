"use client";

import { createContext, useContext, useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { defaults, hasLocks, mutatePreferences, readPreferences, storageKey, type Mutation, type Snapshot } from "../lib/preferences";
import { tools } from "../lib/tools";

export function useLocalPreferences(path: string) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [error, setError] = useState("");
  const current = useRef<Snapshot | null>(null);
  const [waiting, setWaiting] = useState(0);
  const [delayed, setDelayed] = useState(false);
  const busy = waiting > 0;
  useEffect(() => {
    if (!busy) return;
    const timer = window.setTimeout(() => setDelayed(true), 300);
    return () => {
      window.clearTimeout(timer);
      setDelayed(false);
    };
  }, [busy]);

  function show(next: Snapshot) {
    current.current = next;
    setSnapshot(next);
  }

  const previousPath = useRef<string | null>(null);

  useLayoutEffect(() => {
    function refresh(event?: StorageEvent) {
      if (event && event.key !== null && event.key !== storageKey) return;
      if (event) {
        try {
          if (event.storageArea !== window.localStorage) return;
        } catch {
          // Refresh the warning if the browser revoked access.
        }
      }
      const latest = readPreferences();
      if (latest.raw !== current.current?.raw || latest.status !== current.current.status) show(latest);
    }
    refresh();
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, []);

  async function save(op: Mutation) {
    if (!snapshot) return false;
    setWaiting(count => count + 1);
    try {
      return await mutatePreferences(op, () => current.current ?? snapshot, (next, failure) => {
        show(next);
        if (failure || op.action !== "visit") setError(failure ?? "");
      });
    } finally {
      setWaiting(count => count - 1);
    }
  }

  const visit = useEffectEvent((route: string) => {
    const tool = tools.find((entry) => entry.available && entry.route === route);
    if (tool && snapshot) void save({ action: "visit", tool, now: new Date() });
  });
  const ready = snapshot !== null;
  useEffect(() => {
    if (!ready || previousPath.current === path) return;
    previousPath.current = path;
    visit(path);
  }, [path, ready]);

  const state = snapshot?.state ?? defaults();
  return { state, snapshot, error, save, coordinated: !!snapshot && hasLocks(), delayed };
}

export const PreferencesContext = createContext<ReturnType<typeof useLocalPreferences> | null>(null);

export function usePreferences() {
  const preferences = useContext(PreferencesContext);
  if (!preferences) throw new Error("Preferences require the application shell");
  return preferences;
}

export function StorageNotice() {
  const { snapshot, error, coordinated, delayed } = usePreferences();
  const status = snapshot?.status;
  return (
    <>
      {delayed && <p role="status" className="mb-4 text-sm">Waiting to update local preferences…</p>}
      {snapshot && !coordinated && (
        <p role="alert" className="panel mb-4 p-4 text-error">
          Web Locks are unavailable. Changes are temporary. Use HTTPS or localhost in a browser with Web Locks to save safely.
        </p>
      )}
      {status === "unavailable" && (
        <p role="alert" className="panel mb-4 p-4 text-error">
          Browser storage is unavailable. Changes are temporary. Allow site storage and reload to save changes.
        </p>
      )}
      {(status === "invalid" || status === "unsupported") && (
        <p role="alert" className="panel mb-4 p-4 text-error">
          {status === "invalid" ? "Saved data is unreadable." : "Saved data uses an unsupported version."}
          {" "}The original record is untouched. Changes are temporary.
          {coordinated && " In Settings, restore a valid backup or clear all data to start over."}
        </p>
      )}
      {error && <p role="alert" className="panel mb-4 p-4 text-error">{error}</p>}
    </>
  );
}
