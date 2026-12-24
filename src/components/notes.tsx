"use client";
import { createContext, useContext, useRef, useState, useEffect, useLayoutEffect, useEffectEvent, type ReactNode } from "react";
import { numbered, portableName } from "@/lib/batch3/files";
import { useRecordConfirmation } from "./use-record-confirmation";
import { fresh, type Note } from "@/lib/records";
import { countText } from "@/lib/text";
import { usePreferences } from "./preferences";
import { AccentSelector, accentClass } from "./accent-selector";
import { Copy as CopyIcon, Download, Pin, Trash2, NotebookPen, Pencil } from "lucide-react";
import { Panel, download } from "./workbench";
import { FormattedNote, NoteBody } from "./note-body";
import { Segmented } from "./segmented";
import { EmptyState } from "./empty-state";

type Edit = { note: Note; generation: number };
function useEditor(path: string) {
  const { snapshot, save } = usePreferences();
  const [selected, select] = useState(""), [draft, show] = useState<Edit>();
  const [status, report] = useState("");
  const current = useRef<Edit | undefined>(undefined);
  const busy = useRef(false);
  const failed = useRef(false);
  const timeout = useRef<number | undefined>(undefined);
  const resetToken = useRef(0);
  useEffect(() => {
    const reset = (event: Event) => {
      if ((event as CustomEvent<string>).detail !== "notes") return;
      resetToken.current++;
      clearTimeout(timeout.current);
      current.current = undefined;
      failed.current = false;
      show(undefined); select(""); report("");
    };
    window.addEventListener("bpo-tool-reset", reset);
    return () => window.removeEventListener("bpo-tool-reset", reset);
  }, []);

  async function flush() {
    const token = resetToken.current;
    const submitted = current.current;
    if (!submitted || busy.current) return;
    clearTimeout(timeout.current);
    busy.current = true;
    report("Saving…");
    let revision = 0;
    const ok = await save({
      action: "record", store: "notes", item: submitted.note, generation: submitted.generation,
      committed: r => { revision = r; }
    });
    busy.current = false;
    if (token !== resetToken.current) return;
    failed.current = !ok;
    if (!ok) {
      report("Save failed or conflicting edit. Your draft is still here.");
      return;
    }
    if (current.current === submitted) {
      current.current = undefined;
      show(undefined);
      report("Saved");
    } else if (current.current) {
      // Rebase only our own newer keystrokes on the revision just committed.
      current.current = { ...current.current, note: { ...current.current.note, revision } };
      show(current.current);
      void flush();
    }
  }
  function edit(note: Note, immediate = false) {
    const next = { note, generation: draft?.generation ?? snapshot?.generation ?? 0 };
    failed.current = false;
    current.current = next;
    show(next);
    select(note.id);
    report("Unsaved");
    clearTimeout(timeout.current);
    if (immediate) void flush();
    else timeout.current = window.setTimeout(flush, 500);
  }
  const leave = useEffectEvent(() => { if (!failed.current && path !== "/tools/notes") void flush(); });
  useLayoutEffect(() => { leave(); }, [path]);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (current.current) {
        e.preventDefault();
        e.returnValue = true;
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      clearTimeout(timeout.current);
    };
  }, []);
  function close() {
    if (busy.current) return;
    if (current.current && !confirm("Discard the unsaved draft?")) return;
    clearTimeout(timeout.current);
    current.current = undefined;
    show(undefined);
    select("");
    report("");
  }
  return { selected, select, draft, edit, status, flush, close, report };
}
const Context = createContext<ReturnType<typeof useEditor> | null>(null);
export function NotesProvider({ path, children }: { path: string; children: ReactNode }) {
  const editor = useEditor(path);
  return <Context value={editor}>{children}</Context>;
}
export function Notes() {
  const { snapshot, save, pending } = usePreferences();
  const { selected, select, draft, edit, status, flush, close, report } = useContext(Context)!;
  const [q, search] = useState(""), [sort, order] = useState("updatedAt");
  const [copyMessage, setCopyMessage] = useState("");
  const [editing, setEditing] = useState(false);
  const rows = snapshot?.records?.notes ?? [];
  const note = draft?.note ?? rows.find(n => n.id === selected);
  const visible = rows.filter(n => (n.title + " " + n.body).toLowerCase().includes(q.toLowerCase())).sort((a, b) =>
    Number(b.pinned) - Number(a.pinned) || (sort === "title" ? a.title.localeCompare(b.title) :
      sort === "createdAt" ? Date.parse(b.createdAt) - Date.parse(a.createdAt) : Date.parse(b.updatedAt) - Date.parse(a.updatedAt)) || a.id.localeCompare(b.id));
  const counts = countText(note?.body ?? "");
  const durable = snapshot?.status === "ready";
  const deletion = useRecordConfirmation(draft ? undefined : note, snapshot?.generation);
  async function remove(item: Note) {
    if (deletion.activate() && await save({ action: "record", store: "notes", item, remove: true, generation: snapshot?.generation ?? 0 })) close();
  }
  return <>
    <p className="page-intro">Notes and backups are private workplace data. This app does not encrypt them. Avoid confidential client details on shared devices.</p>
    <div className="grid items-start gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div className={note ? "hidden md:block" : ""}>
        <Panel>
          <button
            className="primary"
            disabled={!durable || !!draft}
            onClick={() => { setEditing(true); edit({ ...fresh(), title: "", body: "", pinned: false, accent: "neutral" }, true); }}>New note</button>
          <label>Search notes<input type="search" value={q} onChange={e => search(e.target.value)} /></label>
          <Segmented label="Sort by" options={["Last modified","Created","Title"]}
            value={sort==="updatedAt"?"Last modified":sort==="createdAt"?"Created":"Title"}
            onChange={value=>order(value==="Last modified"?"updatedAt":value==="Created"?"createdAt":"title")}/>
          {!visible.length && <small>{!snapshot ? "Loading notes…" : !durable ? "Storage unavailable." : "No notes found."}</small>}
          {visible.map(n => <button
            key={n.id}
            disabled={!!draft}
            aria-pressed={n.id === selected}
            className={`record-accent-border ${accentClass(n.accent)} text-left ${n.id === selected ? "bg-selected" : "bg-surface"}`}
            onClick={() => {
              select(n.id);
              setEditing(false);
              report("");
            }}>
            <span className="record-accent-heading font-semibold">{n.pinned ? "Pinned · " : ""}{n.title || "Untitled"}</span><br />
            <small>{n.body.slice(0, 60)}</small>
          </button>)}
        </Panel>
      </div>
      {!note && (durable ? <EmptyState icon={NotebookPen} title={rows.length ? "No note selected" : "No notes yet"}>
        {rows.length ? "Select a note to view or edit it." : "Create a note to get started."}
      </EmptyState> : <Panel><p role="status">{!snapshot ? "Loading notes..." : "Storage unavailable."}</p></Panel>)}
      {note && <Panel className={`record-accent-border ${accentClass(note.accent)}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button disabled={!!pending} onClick={() => { close(); setEditing(false); }}>Back to notes</button>
          <div className="flex flex-wrap items-center gap-1" role="toolbar" aria-label="Note actions">
            {!editing && !draft && <button type="button" className="icon-button" title="Edit note" aria-label="Edit note" onClick={() => setEditing(true)}><Pencil size={20} aria-hidden /></button>}
            <button className="icon-button" title={note.pinned ? "Unpin note" : "Pin note"} aria-label={note.pinned ? "Unpin note" : "Pin note"} aria-pressed={note.pinned} onClick={() => edit({ ...note, pinned: !note.pinned })}>
              <Pin size={20} fill={note.pinned ? "currentColor" : "none"} aria-hidden />
            </button>
            <button className="icon-button" title="Download note as text" aria-label="Download note as text" onClick={() => {
              try { download(numbered(portableName(note.title.trim() || "Untitled"), "", ".txt"), note.body, "text/plain"); } catch { report("Download failed. Copy the note instead."); }
            }}><Download size={20} aria-hidden /></button>
            <button className="icon-button" title="Copy note" aria-label="Copy note" disabled={!note.body} onClick={async () => {
              try { await navigator.clipboard.writeText(note.body); setCopyMessage("Copied"); }
              catch { setCopyMessage("Copy blocked. Select the note and copy manually."); }
            }}><CopyIcon size={20} aria-hidden /></button>
            <button type="button" className={deletion.armed ? "text-error bg-error/10" : "icon-button text-error"}
              title={deletion.armed ? "Confirm Delete" : "Delete note"} aria-label={deletion.armed ? "Confirm Delete" : "Delete note"}
              disabled={!!draft || !durable || !!pending} onBlur={deletion.cancel} onClick={() => void remove(note)}>
              {deletion.armed ? "Confirm Delete" : <Trash2 size={20} aria-hidden />}
            </button>
            <span className="sr-only" role="status">{deletion.armed && "Activate again within five seconds to delete this note. Escape cancels."}</span>
          </div>
        </div>
        {!editing && !draft ? <>
          <h2 className="text-lg font-semibold">{note.title || "Untitled"}</h2>
          <FormattedNote value={note.body}/>
        </> : <>
        <AccentSelector name="note-accent" value={note.accent ?? "neutral"}
          onChange={accent => edit({ ...note, accent })} />
        <label>Note title
          <input maxLength={200} value={note.title} onChange={e => edit({ ...note, title: e.target.value })} />
        </label>
        <NoteBody key={note.id} value={note.body} onChange={body => edit({ ...note, body })} />
        </>}
        <small className="mt-2 text-xs text-muted-foreground">{counts.words} words · {counts.characters} characters<br />Created
          {new Date(note.createdAt).toLocaleString()}<br />Modified
          {new Date(note.updatedAt).toLocaleString()}
        </small>
        <p role="status">{status} {copyMessage}</p>
        {draft && <button disabled={!!pending} onClick={() => flush()}>Save now</button>}
      </Panel>}
    </div>
  </>;
}
