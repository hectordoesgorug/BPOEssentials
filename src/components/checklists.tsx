"use client";
import { useRecordConfirmation } from "./use-record-confirmation";
import { ClearButton } from "@/components/clear-button";


import { useEffect, useEffectEvent, useState } from "react";
import { ChevronDown, ChevronUp, Plus } from "lucide-react";
import { boundary, resetDue } from "@/lib/productivity";
import { fresh, type Checklist, type OneOffTask } from "@/lib/records";
import { usePreferences } from "./preferences";
import { AccentSelector, accentClass } from "./accent-selector";
import { Panel } from "./workbench";

export function ChecklistResets() {
  const { snapshot, save } = usePreferences();
  const check = useEffectEvent(() => {
    if (snapshot?.status !== "ready") return;
    if (snapshot.records?.checklists.some(list => resetDue(list) !== list)) void save({ action: "daily" });
  });
  useEffect(() => {
    const run = () => check();
    run();
    const id = setInterval(run, 15000);
    document.addEventListener("visibilitychange", run);
    window.addEventListener("focus", run);
    window.addEventListener("pageshow", run);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", run);
      window.removeEventListener("focus", run);
      window.removeEventListener("pageshow", run);
    };
  }, [snapshot?.revision]);
  return null;
}

type TaskAction = "up" | "down" | "edit" | "delete" | "toggle";

function ChecklistCard({ list, lists, expanded, toggle, snapshot, save, onDelete }: {
  list: Checklist; lists: Checklist[]; expanded: boolean; toggle: () => void;
  snapshot: NonNullable<ReturnType<typeof usePreferences>["snapshot"]>;
  save: ReturnType<typeof usePreferences>["save"]; onDelete: () => void;
}) {
  const [task, type] = useState(""), [oneOff, typeOneOff] = useState(""), [message, setMessage] = useState("");
  const recurring = list.tasks;
  const oneOffTasks = list.oneOffTasks ?? [];
  const clearing = useRecordConfirmation(expanded ? list : undefined, snapshot.generation);
  const completed = oneOffTasks.filter(item => item.completed).length;
  const total = recurring.length + oneOffTasks.length;
  const done = recurring.filter(item => item.completed).length + completed;
  async function commit(item: Checklist, remove = false) {
    const ok = await save({ action: "record", store: "checklists", item, remove, generation: snapshot.generation ?? 0 });
    if (ok) setMessage("");
    return ok;
  }
  function changeTasks(kind: "recurring" | "one-off", index: number, action: TaskAction) {
    const current = resetDue(list);
    const tasks = [...(kind === "recurring" ? current.tasks : current.oneOffTasks ?? [])];
    const item = tasks[index];
    if (action === "delete") {
      if (!confirm(`Delete ${kind === "recurring" ? "recurring" : "one-off"} task “${item.text}”?`)) return;
      tasks.splice(index, 1);
    } else if (action === "edit") {
      const text = prompt(`${kind === "recurring" ? "Recurring" : "One-off"} task (up to 500 characters)`, item.text)?.trim();
      if (!text) return;
      if (text.length > 500) return alert("Use up to 500 characters.");
      tasks[index] = { ...item, text };
    } else if (action === "toggle") tasks[index] = { ...item, completed: !item.completed };
    else tasks.splice(index + (action === "up" ? -1 : 1), 0, ...tasks.splice(index, 1));
    void commit(kind === "recurring" ? { ...current, tasks } : { ...current, oneOffTasks: tasks });
  }
  function addRecurring(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!task.trim()) return;
    if (recurring.length >= 200) return setMessage("This checklist already has 200 recurring tasks.");
    void commit({ ...resetDue(list), tasks: [...recurring, { id: crypto.randomUUID(), text: task.trim(), completed: false }] }).then(ok => { if (ok) type(""); });
  }
  function addOneOff(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!oneOff.trim()) return;
    if (oneOffTasks.length >= 200) return setMessage("This checklist already has 200 one-off tasks.");
    const item: OneOffTask = { id: crypto.randomUUID(), text: oneOff.trim(), completed: false };
    void commit({ ...resetDue(list), oneOffTasks: [...oneOffTasks, item] }).then(ok => { if (ok) typeOneOff(""); });
  }
  return <article aria-label={`Checklist: ${list.name}`} className={`checklist-card record-accent-card ${accentClass(list.accent)}`}>
    <div className="grid gap-3">
      <button type="button" className="flex min-w-0 items-center gap-3 text-left" aria-expanded={expanded} aria-controls={`checklist-${list.id}`} onClick={toggle}>
        <span className="min-w-0 flex-1 truncate text-xl font-semibold record-accent-heading">{list.name}</span>
        <span className="shrink-0 text-sm tabular-nums text-muted-foreground">{done}/{total}</span>
        {expanded ? <ChevronUp size={18} aria-hidden /> : <ChevronDown size={18} aria-hidden />}
      </button>
      <progress className="limit-progress" aria-label={`${list.name} completion`} value={done} max={total || 1} />
    </div>
    <div id={`checklist-${list.id}`} hidden={!expanded} className="mt-4 grid gap-4">
      {message && <p role="alert" className="text-error">{message}</p>}
      <AccentSelector name={`checklist-accent-${list.id}`} value={list.accent ?? "neutral"} onChange={accent => void commit({ ...list, accent })} />
      <div className="flex flex-wrap gap-2">
        <button onClick={() => {
          const name = prompt("New list name (up to 120 characters)", list.name)?.trim();
          if (!name) return;
          if (name.length > 120) return alert("Use up to 120 characters.");
          void commit({ ...resetDue(list), name });
        }}>Rename</button>
        <button onClick={() => {
          if (lists.length >= 100) return setMessage("You can save up to 100 checklists.");
          const name = `${list.name} copy`;
          if (name.length > 120) return setMessage("Rename this checklist to 114 characters or fewer before duplicating it.");
          void commit({ ...list, ...fresh(), name, lastReset: list.dailyEnabled ? boundary(list.resetTime) : null,
            tasks: list.tasks.map(item => ({ ...item, id: crypto.randomUUID(), completed: false })), oneOffTasks: [] });
        }}>Duplicate</button>
        <button className="text-error" onClick={() => {
          if (confirm(`Delete “${list.name}”? Its recurring tasks and associated one-off tasks will also be deleted.`)) void commit(list, true).then(ok => { if (ok) onDelete(); });
        }}>Delete list</button>
      </div>
      <section aria-label={`${list.name} recurring tasks`} className="grid min-w-0 gap-3 border-t pt-4">
        <div><h3 className="text-lg font-semibold">Recurring tasks</h3><p>{recurring.filter(item => item.completed).length} of {recurring.length} complete</p>
          <progress className="limit-progress" aria-label={`${list.name} recurring task progress`} value={recurring.filter(item => item.completed).length} max={recurring.length || 1} /></div>
        {!recurring.length && <p className="rounded-lg border border-dashed p-3 text-muted-foreground">No recurring tasks yet.</p>}
        {recurring.map((item, index) => <div className="flex min-w-0 flex-wrap items-center gap-2 border-b pb-2" key={item.id}>
          <label className="check min-w-0 basis-full sm:basis-auto sm:flex-1"><input type="checkbox" checked={item.completed} onChange={() => changeTasks("recurring", index, "toggle")} />{item.text}</label>
          <button disabled={!index} aria-label={`Move up recurring task ${item.text}`} onClick={() => changeTasks("recurring", index, "up")}>↑</button>
          <button disabled={index === recurring.length - 1} aria-label={`Move down recurring task ${item.text}`} onClick={() => changeTasks("recurring", index, "down")}>↓</button>
          <button onClick={() => changeTasks("recurring", index, "edit")}>Edit</button><button onClick={() => changeTasks("recurring", index, "delete")}>Delete</button>
        </div>)}
        <form className="flex items-end gap-2" onSubmit={addRecurring}>
          <label className="min-w-0 flex-1">New recurring task<input maxLength={500} value={task} onChange={event => type(event.target.value)} /></label>
          <button type="submit" className="icon-button" aria-label="Add recurring task" title="Add recurring task" disabled={!task.trim()}><Plus size={20} aria-hidden /></button>
        </form>
        <div className="grid gap-2 sm:grid-cols-2">
          <button disabled={!recurring.some(item => item.completed)} onClick={() => {
            if (confirm(`Reset recurring task completion in “${list.name}”? One-off task completion will stay unchanged.`)) void commit({ ...resetDue(list), tasks: recurring.map(item => ({ ...item, completed: false })) });
          }}>Reset recurring completion</button>
          <label className="check"><input type="checkbox" checked={list.dailyEnabled} onChange={event => void commit({ ...list, dailyEnabled: event.target.checked, lastReset: event.target.checked ? boundary(list.resetTime) : null })} />Automatic daily reset</label>
        </div>
        {list.dailyEnabled && <><label>Reset time (device local)<input type="time" defaultValue={list.resetTime} key={list.id + list.resetTime} onBlur={event => {
          const value = event.target.value;
          if (value && value !== list.resetTime) void commit({ ...list, resetTime: value, lastReset: boundary(value) });
        }} /></label><small>Missed resets run once on return. Moving west can delay the next reset.</small></>}
      </section>
      <section aria-label={`${list.name} one-off tasks`} className="grid min-w-0 gap-3 border-t pt-4">
        <div><h3 className="text-lg font-semibold">One-off tasks</h3><p>{completed} of {oneOffTasks.length} complete</p></div>
        {!oneOffTasks.length && <p className="rounded-lg border border-dashed p-3 text-muted-foreground">No one-off tasks. Add work that belongs only to this checklist.</p>}
        {oneOffTasks.map((item, index) => <div className="flex min-w-0 flex-wrap items-center gap-2 border-b pb-2" key={item.id}>
          <label className="check min-w-0 basis-full sm:basis-auto sm:flex-1"><input type="checkbox" checked={item.completed} onChange={() => changeTasks("one-off", index, "toggle")} />{item.text}</label>
          <button disabled={!index} aria-label={`Move up one-off task ${item.text}`} onClick={() => changeTasks("one-off", index, "up")}>↑</button>
          <button disabled={index === oneOffTasks.length - 1} aria-label={`Move down one-off task ${item.text}`} onClick={() => changeTasks("one-off", index, "down")}>↓</button>
          <button onClick={() => changeTasks("one-off", index, "edit")}>Edit</button><button onClick={() => changeTasks("one-off", index, "delete")}>Delete</button>
        </div>)}
        <form className="flex flex-wrap items-end gap-2" onSubmit={addOneOff}><label className="min-w-0 flex-1 basis-48">New one-off task<input maxLength={500} value={oneOff} onChange={event => typeOneOff(event.target.value)} /></label><button disabled={!oneOff.trim()}>Add one-off task</button></form>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <span role="status" className="text-sm">{clearing.armed &&
            `Clear ${completed} completed one-off task${completed === 1 ? "" : "s"} from “${list.name}”? Unfinished one-off tasks and all recurring tasks will remain.`}</span>
          <ClearButton description="Clear completed one-off tasks. Keep unfinished and recurring tasks."
            confirming={clearing.armed} disabled={!completed} onBlur={clearing.cancel} onClick={() => {
              if (clearing.activate()) void commit({ ...list, oneOffTasks: oneOffTasks.filter(item => !item.completed) });
            }}>Clear completed one-off tasks</ClearButton>
        </div>
      </section>
    </div>
  </article>;
}

export function Checklists() {
  const { snapshot, pending, save } = usePreferences();
  const [name, rename] = useState("");
  const [message, setMessage] = useState("");
  const [expanded, setExpanded] = useState<string[]>([]);
  const lists = snapshot?.records?.checklists ?? [];
  const ready = snapshot?.status === "ready";
  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) return;
    if (lists.length >= 100) return setMessage("You can save up to 100 checklists.");
    const item: Checklist = { ...fresh(), name: name.trim(), tasks: [], accent: "neutral", oneOffTasks: [], dailyEnabled: false, resetTime: "04:00", lastReset: null };
    if (await save({ action: "record", store: "checklists", item, generation: snapshot?.generation ?? 0 })) {
      rename(""); setExpanded(current => current.includes(item.id) ? current : [...current, item.id]); setMessage("");
    }
  }
  return <Panel>
    {!snapshot ? <p>Loading checklists…</p> : !ready ? <p>Storage unavailable. Reconnect to edit checklists.</p> : null}
    {message && <p role="alert" className="text-error">{message}</p>}
    <fieldset className="grid gap-4" disabled={!!pending || !ready}>
      <form className="flex flex-wrap items-end gap-3" onSubmit={create}>
        <label className="min-w-0 flex-1">New checklist<input maxLength={120} value={name} onChange={event => rename(event.target.value)} /></label>
        <button className="primary" disabled={!name.trim()}>New checklist</button>
      </form>
      {lists.length ? <div className="checklist-grid">{lists.map(list => <ChecklistCard key={list.id} list={list} lists={lists}
        expanded={expanded.includes(list.id)} toggle={() => setExpanded(current => current.includes(list.id) ? current.filter(id => id !== list.id) : [...current, list.id])}
        snapshot={snapshot!} save={save} onDelete={() => setExpanded(current => current.filter(id => id !== list.id))} />)}</div> :
        <p className="rounded-lg border border-dashed p-5 text-center text-muted-foreground">Create a checklist to get started.</p>}
    </fieldset>
  </Panel>;
}
