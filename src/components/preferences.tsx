"use client";

import { createContext, useContext, useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { defaults, readPreferences, recordVisit, storageKey, writePreferences, type Preferences, type Snapshot } from "../lib/preferences";
import { tools } from "../lib/tools";

export function useLocalPreferences(path: string) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [error, setError] = useState("");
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
      setSnapshot(readPreferences());
      setError("");
    }
    refresh();
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, []);

  function save(next: Preferences, action: "edit" | "restore" | "reset" = "edit") {
    if (!snapshot) return false;
    try {
      setSnapshot(writePreferences(snapshot, next, action));
      setError("");
      return true;
    } catch {
      setError("Couldn’t save changes. Check browser storage permissions and free space, then reload and try again.");
      return false;
    }
  }

  const visit = useEffectEvent((route: string) => {
    const tool = tools.find((entry) => entry.available && entry.route === route);
    if (tool && snapshot) save(recordVisit(snapshot.state, tool));
  });
  const ready = snapshot !== null;
  useEffect(() => {
    if (!ready || previousPath.current === path) return;
    previousPath.current = path;
    visit(path);
  }, [path, ready]);

  const state = snapshot?.state ?? defaults();
  function saveClock(worldClock: Preferences["worldClock"]) {
    return save({ ...state, worldClock });
  }

  return { state, snapshot, error, save, saveClock };
}

export const PreferencesContext = createContext<ReturnType<typeof useLocalPreferences> | null>(null);

export function usePreferences() {
  const preferences = useContext(PreferencesContext);
  if (!preferences) throw new Error("Preferences require the application shell");
  return preferences;
}

export function StorageNotice() {
  const { snapshot, error } = usePreferences();
  const status = snapshot?.status;
  return (
    <>
      {status === "unavailable" && (
        <p role="alert" className="panel mb-4 p-4 text-error">
          Browser storage is unavailable. Changes are temporary. Allow site storage and reload to save changes.
        </p>
      )}
      {(status === "invalid" || status === "unsupported") && (
        <p role="alert" className="panel mb-4 p-4 text-error">
          {status === "invalid" ? "Saved data is unreadable." : "Saved data uses an unsupported version."}
          {" "}The original record is untouched. Changes are temporary. In Settings, restore a valid backup or clear all data to start over.
        </p>
      )}
      {error && <p role="alert" className="panel mb-4 p-4 text-error">{error}</p>}
    </>
  );
}
