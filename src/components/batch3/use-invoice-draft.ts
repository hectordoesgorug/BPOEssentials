"use client";

import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { openPreferences, storageFailure } from "@/lib/preference-store";
import { readInvoice, writeInvoice, type SavedInvoice } from "@/lib/invoice-draft";

function same(a: SavedInvoice | undefined, b: SavedInvoice | undefined) {
  if (!a || !b) return a === b;
  const { logo: x, ...left } = a, { logo: y, ...right } = b;
  return x?.blob === y?.blob && x?.name === y?.name && JSON.stringify(left) === JSON.stringify(right);
}

export function useInvoiceDraft(value: SavedInvoice, restore: (draft: SavedInvoice) => void, enabled: boolean) {
  const [status, setStatus] = useState("Loading invoice draft…");
  const [ready, setReady] = useState(false);
  const db = useRef<IDBDatabase | null>(null);
  const token = useRef("");
  const committed = useRef<SavedInvoice | undefined>(undefined);
  const latest = useRef<SavedInvoice | undefined>(undefined);
  const busy = useRef<Promise<void> | null>(null);
  const failed = useRef(false);
  const mounted = useRef(false);
  const timer = useRef<number | undefined>(undefined);
  const apply = useEffectEvent(restore);
  const notify = useRef<BroadcastChannel | null>(null);

  const flush = useCallback(() => {
    if (busy.current || !db.current || failed.current || !latest.current || same(latest.current, committed.current)) return;
    const connection = db.current;
    const run = async () => {
      while (latest.current && !same(latest.current, committed.current)) {
        const submitted = latest.current;
        if (mounted.current) setStatus("Saving invoice draft…");
        try {
          token.current = await writeInvoice(connection, token.current, submitted);
          committed.current = submitted;
          try { notify.current?.postMessage({ invoice: true }); } catch { /* The write is committed. */ }
        } catch (error) {
          failed.current = true;
          if (mounted.current) setStatus("Draft not saved. " + storageFailure(error) + " Leaving may lose changes.");
          break;
        }
      }
      if (mounted.current && !failed.current) setStatus("Invoice draft saved locally.");
    };
    const task = run().finally(() => { busy.current = null; });
    busy.current = task;
  }, []);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    mounted.current = true;
    let channel: BroadcastChannel | undefined;
    async function refresh() {
      const connection = db.current;
      if (!connection) return;
      try {
        const entry = await readInvoice(connection);
        if (!active || entry.token === token.current) return;
        if (busy.current || (latest.current && !same(latest.current, committed.current))) {
          failed.current = true;
          setStatus("Draft changed in another tab. Reload to review before saving. Leaving may lose changes.");
          return;
        }
        token.current = entry.token;
        committed.current = entry.value ?? undefined;
        latest.current = undefined;
        if (entry.value) apply(entry.value);
        else window.dispatchEvent(new CustomEvent("bpo-tool-reset", { detail: "invoice-generator" }));
        setReady(true);
      } catch (error) { if (active) setStatus(storageFailure(error)); }
    }
    void openPreferences(message => {
      db.current = null;
      if (active) { setReady(false); setStatus(message); }
    }).then(async connection => {
      if (!active) { connection.close(); return; }
      db.current = connection;
      const entry = await readInvoice(connection);
      if (!active) return;
      token.current = entry.token;
      committed.current = entry.value ?? undefined;
      if (entry.value) apply(entry.value);
      setStatus(entry.value ? "Invoice draft saved locally." : "No saved invoice draft.");
      setReady(true);
      try {
        channel = new BroadcastChannel("bpo-essentials:preferences");
        notify.current = channel;
        channel.onmessage = () => { if (!busy.current) void refresh(); };
      } catch { /* Focus refresh remains available. */ }
      window.addEventListener("focus", refresh);
    }).catch(error => { if (active) setStatus("Invoice storage unavailable. " + storageFailure(error)); });
    const warn = (event: BeforeUnloadEvent) => {
      if (latest.current && !same(latest.current, committed.current)) { event.preventDefault(); event.returnValue = true; }
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      active = false; mounted.current = false;
      window.removeEventListener("focus", refresh);
      window.removeEventListener("beforeunload", warn);
      window.clearTimeout(timer.current);
      // Drain the latest queued edit before closing the connection on navigation.
      flush();
      const connection = db.current;
      void (busy.current ?? Promise.resolve()).finally(() => connection?.close());
      channel?.close(); notify.current = null;
      db.current = null;
    };
  }, [enabled, flush]);

  useEffect(() => {
    if (!ready) return;
    if (!latest.current && !committed.current) {
      // Defaults are not persisted until the user changes them.
      committed.current = value;
    }
    latest.current = value;
    window.clearTimeout(timer.current);
    if (!same(value, committed.current)) {
      setStatus("Unsaved invoice changes…");
      timer.current = window.setTimeout(flush, 300);
    }
    return () => window.clearTimeout(timer.current);
  }, [value, ready, flush]);

  return { status, ready };
}
