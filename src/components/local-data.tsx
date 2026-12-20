"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { openPreferences } from "@/lib/preference-store";
import { readInvoice } from "@/lib/invoice-draft";
import { controlledButton } from "@/lib/utils";
import { Download, History, Trash2, Upload } from "lucide-react";
import { backup, backupLimit, importData, type Snapshot } from "../lib/preferences";
import { usePreferences } from "./preferences";

const confirmations = {
  restore: {
    title: "Replace local data?",
    detail: "This replaces backed-up records and preferences. The separate invoice draft stays untouched. Existing records won’t be merged.",
    button: "Replace local data",
  },
  recent: {
    title: "Clear Recently Used?",
    detail: "This removes the list of recent tools. Your favorites and other preferences will stay the same.",
    button: "Clear Recently Used",
  },
  reset: {
    title: "Clear all BPO Essentials data?",
    detail: "This removes templates, notes, checklists, legacy hashtag collections, the invoice draft, favorites, recent tools and tool settings and resets appearance to System. This also removes the older app copy in localStorage after reset. Exported backups and other site data are unaffected.",
    button: "Clear All Data",
  },
};

type ConfirmationRequest = ({ action: "restore" } & ReturnType<typeof importData>) | { action: "reset" | "recent" };

function counts(data: Snapshot["records"]) {
  return data ? data.templates.length + " templates, " + data.checklists.length + " checklists, " + data.notes.length + " notes" : "no saved records";
}

function download(snapshot: Snapshot) {
  const data = backup(snapshot.state, snapshot.records);
  const blob = new Blob([JSON.stringify(data)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  try {
    const link = document.createElement("a");
    link.href = url;
    link.download = `bpo-essentials-backup-${data.exportedAt.slice(0, 10)}.json`;
    link.click();
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
  }
}

export function LocalData() {
  const { snapshot, state, save, pending: outstanding, forExport, error } = usePreferences();
  const input = useRef<HTMLInputElement>(null);
  const restoreButton = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState<(ConfirmationRequest & { original: Snapshot }) | null>(null);
  const latest = useRef(snapshot);
  useLayoutEffect(() => { latest.current = snapshot; }, [snapshot]);
  const [saving, setSaving] = useState(false);
  const [reading, setReading] = useState(false);
  const [message, setMessage] = useState("");
  const [failure, setFailure] = useState("");
  const [invoiceUsage, setInvoiceUsage] = useState<number | null | undefined>(undefined);
  useEffect(() => {
    if (snapshot?.status !== "ready") return;
    let active = true;
    async function refresh() {
      try {
        const db = await openPreferences(() => {});
        try {
          const { value } = await readInvoice(db);
          const size = value ? new TextEncoder().encode(JSON.stringify({ ...value, logo: value.logo?.name })).length + (value.logo?.blob.size ?? 0) : null;
          if (active) setInvoiceUsage(size);
        } finally { db.close(); }
      } catch { if (active) setInvoiceUsage(undefined); }
    }
    void refresh();
    let channel: BroadcastChannel | undefined;
    try { channel = new BroadcastChannel("bpo-essentials:preferences"); channel.onmessage = () => void refresh(); } catch { /* Focus refresh remains available. */ }
    window.addEventListener("focus", refresh);
    return () => { active = false; channel?.close(); window.removeEventListener("focus", refresh); };
  }, [snapshot?.status, snapshot?.revision]);
  const unavailable = !snapshot || snapshot.status === "unavailable" ||
    (snapshot.status === "unsupported" && snapshot.source === "database");
  const busy = !!outstanding || saving || reading;
  const bytes = new TextEncoder().encode(snapshot?.raw ?? "").length;
  const confirmation = pending && confirmations[pending.action];

  useLayoutEffect(() => {
    const modal = dialog.current;
    if (!pending || !modal) return;
    // WebKit doesn't focus a clicked button. Establish the native return target
    // after file reading has re-enabled Restore and before opening the dialog.
    if (pending.action === "restore") restoreButton.current?.focus();
    modal.showModal();
    // A tall dialog otherwise scrolls past the warning to reach Cancel.
    if (modal.scrollHeight > modal.clientHeight) {
      modal.querySelector("h2")?.focus();
      modal.scrollTop = 0;
    } else {
      modal.querySelector("button")?.focus();
    }
  }, [pending]);

  function clearFeedback() {
    setMessage("");
    setFailure("");
  }

  function ask(request: ConfirmationRequest) {
    clearFeedback();
    if (latest.current) setPending({ ...request, original: latest.current });
  }

  async function confirm() {
    if (!pending || saving) return;
    dialog.current?.close();
    // The triggering action is disabled during the save and may stay disabled.
    document.getElementById("local-title")?.focus();
    setSaving(true);
    const applied = await save(pending);
    if (!dialog.current) return;
    setSaving(false);
    if (applied === "partial") {
      setFailure("Preferences reset. Cleanup of the older copy is incomplete.");
    } else if (applied) {
      setMessage(pending.action === "restore" ? "Backup restored."
        : pending.action === "reset" ? "Local data cleared." : "Recently Used cleared.");
    } else {
      setFailure("Nothing was replaced. Review the warning above before trying again.");
    }
  }

  async function exportBackup() {
    clearFeedback();
    try {
      const latest = await forExport();
      if (!dialog.current) return;
      download(latest);
      setMessage(latest.status !== "ready" ? "Download requested for temporary preferences only. These values aren’t saved." :
        error ? "Download requested for committed preferences only. Failed edits are excluded." :
        "Download requested. Check your browser’s downloads.");
    } catch {
      setFailure("Cannot export safely. Check saved data and browser permissions, then try again.");
    }
  }

  async function readFile(file: File) {
    clearFeedback();
    if (file.size > backupLimit) {
      setFailure("This file exceeds the 12 MiB backup limit.");
      return;
    }
    setReading(true);
    try {
      const text = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
      const next = importData(text);
      if (dialog.current) ask({ action: "restore", ...next });
    } catch {
      setFailure("Cannot read this backup. Choose a valid BPO Essentials version 1, 2, 3 or 4 JSON backup.");
    } finally {
      setReading(false);
    }
  }

  return (
    <section className="panel mb-5 p-5 sm:p-7 [container-type:inline-size]" aria-labelledby="local-title">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="local-title" tabIndex={-1} className="text-lg font-semibold">Local data</h2>
        <span className="rounded-lg bg-selected px-3 py-1 text-sm font-medium text-accent">
          {unavailable ? "Usage unavailable" : `About ${bytes.toLocaleString()} ${bytes === 1 ? "byte" : "bytes"} stored`}
        </span>
      </div>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        Data stays in this browser profile for this site’s origin. It won’t sync across devices.
        Clearing browser data can remove it. Local storage isn’t encrypted by the app and can be read by scripts or software with access.
      </p>
      <p className="mt-2 text-sm">Separate invoice draft · {invoiceUsage === undefined ? "Usage unavailable" :
        invoiceUsage === null ? "No draft saved" : "About " + invoiceUsage.toLocaleString() + " bytes stored"}</p>
      <div className="my-5 border-y py-5">
        <h3 className="font-semibold">Backup and restore</h3>
        <p className="mt-1 mb-4 text-sm leading-6 text-muted-foreground">
          Backups may contain private notes, tasks, templates and preferences. Keep them safe.
          {snapshot && snapshot.status !== "ready" && " Export includes temporary preferences only. "}
          Restore replaces backed-up records and preferences from a JSON file up to 12 MiB. The separate invoice draft stays untouched. Legacy hashtag collections remain in backups and are removed by Clear All Data. A retired copy from older versions stays until Clear All Data.
        </p>
        <div className="grid gap-3 sm:grid-cols-2 @3xl:w-1/2">
          <button {...controlledButton} className="data-action" disabled={!snapshot || busy} onClick={exportBackup}>
            <Download size={18} aria-hidden /> Export backup
          </button>
          <input autoComplete="off" type="file" accept=".json,application/json" ref={input} hidden aria-label="Backup file" disabled={unavailable || busy}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) void readFile(file);
            }}
          />
          <button {...controlledButton} ref={restoreButton} className="data-action" disabled={unavailable || busy} onClick={() => input.current?.click()}>
            <Upload size={18} aria-hidden /> {reading ? "Checking backup…" : "Restore backup"}
          </button>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 @3xl:w-1/2">
        <button {...controlledButton} className="data-action" disabled={busy || snapshot?.status !== "ready" || !state.recents.length}
          onClick={event => { event.currentTarget.focus(); ask({ action: "recent" }); }}>
          <History size={18} aria-hidden /> Clear Recently Used
        </button>
        <button {...controlledButton} className="data-action text-error" disabled={unavailable || busy} onClick={event => { event.currentTarget.focus(); ask({ action: "reset" }); }}>
          <Trash2 size={18} aria-hidden /> Clear All Data
        </button>
      </div>
      {saving && <p role="status" className="mt-4 text-sm">Updating local data…</p>}
      {message && <p role="status" className="mt-4 text-sm text-success">{message}</p>}
      {failure && <p role="alert" className="mt-4 text-sm text-error">{failure}</p>}

      <dialog ref={dialog} aria-labelledby="confirm-title" aria-describedby="confirm-detail"
        className="panel m-auto w-[calc(100%-2rem)] max-w-md p-6 text-foreground backdrop:bg-black/50"
        onClose={event => {
          // Escape can queue a close event that arrives after the next confirmation opens.
          if (event.currentTarget.open) return;
          if (pending?.action === "restore" && document.activeElement === document.body) restoreButton.current?.focus();
          setPending(null);
        }}>
        <h2 id="confirm-title" tabIndex={-1} className="text-lg font-semibold">{confirmation?.title}</h2>
        <p id="confirm-detail" className="my-4 text-muted-foreground">{confirmation?.detail}
          {pending?.action === "restore" && <>
            <span className="block">Current: {counts(pending.original.records)}.</span>
            <span className="block">Incoming: {counts(pending.records)}.</span>
            {pending.version === 1 && <strong>Version 1 removes all newer saved records and resets new settings.</strong>}
          </>}</p>
        <div className="flex flex-wrap justify-end gap-3">
          <button className="data-action" onClick={() => dialog.current?.close()}>Cancel</button>
          <button className="data-action text-error" onClick={confirm}>{confirmation?.button}</button>
        </div>
      </dialog>
    </section>
  );
}
