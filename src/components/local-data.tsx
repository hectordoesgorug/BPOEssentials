"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { Download, History, Trash2, Upload } from "lucide-react";
import { backup, backupLimit, defaults, parseBackup, type Preferences } from "../lib/preferences";
import { usePreferences } from "./preferences";

const confirmations = {
  restore: {
    title: "Replace local data?",
    detail: "This backup will replace your appearance, favorites, recent tools and World Clock preferences. Existing data won’t be merged.",
    button: "Replace local data",
  },
  recent: {
    title: "Clear Recently Used?",
    detail: "This removes the list of recent tools. Your favorites and other preferences will stay the same.",
    button: "Clear Recently Used",
  },
  reset: {
    title: "Clear all BPO Essentials data?",
    detail: "This removes favorites, recent tools and World Clock preferences and resets appearance to System. Exported backups and other site data are unaffected.",
    button: "Clear All Data",
  },
};

type ConfirmationRequest = { action: "restore"; next: Preferences } | { action: "reset" | "recent" };

function download(state: Preferences) {
  const data = backup(state);
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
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
  const { snapshot, state, save } = usePreferences();
  const input = useRef<HTMLInputElement>(null);
  const restoreButton = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState<(ConfirmationRequest & { original: typeof snapshot }) | null>(null);
  const [reading, setReading] = useState(false);
  const [message, setMessage] = useState("");
  const [failure, setFailure] = useState("");
  const unavailable = !snapshot || snapshot.status === "unavailable";
  const canExport = snapshot?.status === "ready" || snapshot?.status === "unavailable";
  const bytes = new TextEncoder().encode(snapshot?.raw ?? "").length;
  const confirmation = pending && confirmations[pending.action];

  useLayoutEffect(() => {
    if (pending) dialog.current?.showModal();
  }, [pending]);

  function clearFeedback() {
    setMessage("");
    setFailure("");
  }

  function ask(request: ConfirmationRequest) {
    clearFeedback();
    setPending({ ...request, original: snapshot });
  }

  function confirm() {
    if (!pending) return;
    dialog.current?.close();
    if (pending.original !== snapshot) {
      setFailure("Local data changed. Review the latest settings and try again.");
      return;
    }
    const { action } = pending;
    const next = pending.action === "restore" ? pending.next
      : action === "reset" ? defaults() : { ...state, recents: [] };
    if (save(next, action === "recent" ? "edit" : action)) {
      setMessage(action === "restore" ? "Backup restored."
        : action === "reset" ? "Local data cleared." : "Recently Used cleared.");
    } else {
      setFailure("Nothing was replaced. Check storage permissions and free space, then reload and retry.");
    }
  }

  function exportBackup() {
    clearFeedback();
    try {
      download(state);
      setMessage("Download requested. Check your browser’s downloads.");
    } catch {
      setFailure("Couldn’t start the download. Check browser permissions and try again.");
    }
  }

  async function readFile(file: File) {
    clearFeedback();
    if (file.size > backupLimit) {
      setFailure("This file exceeds the 1 MiB backup limit.");
      return;
    }
    setReading(true);
    try {
      const text = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
      const next = parseBackup(text);
      if (dialog.current) ask({ action: "restore", next });
    } catch {
      setFailure("Cannot read this backup. Choose a valid BPO Essentials version 1 JSON backup.");
    } finally {
      setReading(false);
    }
  }

  return (
    <section className="panel mb-5 p-5 sm:p-7" aria-labelledby="local-title">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="local-title" className="text-lg font-semibold">Local data</h2>
        <span className="rounded-lg bg-selected px-3 py-1 text-sm font-medium text-accent">
          {unavailable ? "Usage unavailable" : `About ${bytes.toLocaleString()} ${bytes === 1 ? "byte" : "bytes"} stored`}
        </span>
      </div>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        Data stays in this browser profile for this site’s origin. It won’t sync across devices.
        Clearing browser data can remove it. Local storage isn’t encrypted by the app and can be read by scripts or software with access.
      </p>
      <div className="my-5 border-y py-5">
        <h3 className="font-semibold">Backup and restore</h3>
        <p className="mt-1 mb-4 text-sm leading-6 text-muted-foreground">
          Backups may contain private preferences and activity. Keep them safe.
          Restore replaces all local app data with a JSON backup up to 1 MiB.
        </p>
        <div className="flex flex-wrap gap-3">
          <button className="data-action" disabled={!canExport || reading} onClick={exportBackup}>
            <Download size={18} aria-hidden /> Export backup
          </button>
          <input type="file" accept=".json,application/json" ref={input} hidden aria-label="Backup file"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) void readFile(file);
            }}
          />
          <button ref={restoreButton} className="data-action" disabled={unavailable || reading} onClick={() => input.current?.click()}>
            <Upload size={18} aria-hidden /> {reading ? "Checking backup…" : "Restore backup"}
          </button>
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        <button className="data-action" disabled={reading || snapshot?.status !== "ready" || !state.recents.length}
          onClick={() => ask({ action: "recent" })}>
          <History size={18} aria-hidden /> Clear Recently Used
        </button>
        <button className="data-action text-error" disabled={unavailable || reading} onClick={() => ask({ action: "reset" })}>
          <Trash2 size={18} aria-hidden /> Clear All Data
        </button>
      </div>
      {message && <p role="status" className="mt-4 text-sm text-success">{message}</p>}
      {failure && <p role="alert" className="mt-4 text-sm text-error">{failure}</p>}

      <dialog ref={dialog} aria-labelledby="confirm-title" aria-describedby="confirm-detail"
        className="panel m-auto w-[calc(100%-2rem)] max-w-md p-6 text-foreground backdrop:bg-black/50"
        onClose={() => {
          if (pending?.action === "restore") restoreButton.current?.focus();
          setPending(null);
        }}>
        <h2 id="confirm-title" className="text-lg font-semibold">{confirmation?.title}</h2>
        <p id="confirm-detail" className="my-4 text-muted-foreground">{confirmation?.detail}</p>
        <div className="flex flex-wrap justify-end gap-3">
          <button className="data-action" onClick={() => dialog.current?.close()}>Cancel</button>
          <button className="data-action text-error" onClick={confirm}>{confirmation?.button}</button>
        </div>
      </dialog>
    </section>
  );
}
