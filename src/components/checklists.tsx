"use client";

import { useEffect, useEffectEvent, useState } from "react";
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

type OneOffAction = "up" | "down" | "edit" | "delete" | "toggle";

export function Checklists() {
  const { snapshot, pending, save } = usePreferences();
  const [selected, select] = useState("");
  const [name, rename] = useState("");
  const [task, type] = useState("");
  const [oneOff, typeOneOff] = useState("");
  const [message, setMessage] = useState("");
  const lists = snapshot?.records?.checklists ?? [];
  const list = lists.find(item => item.id === selected) ?? lists[0];
  const recurring = list?.tasks ?? [];
  const oneOffTasks = list?.oneOffTasks ?? [];
  const done = recurring.filter(item => item.completed).length;
  const oneOffDone = oneOffTasks.filter(item => item.completed).length;

  async function commit(item: Checklist, remove = false) {
    const ok = await save({ action: "record", store: "checklists", item, remove, generation: snapshot?.generation ?? 0 });
    if (ok) {
      select(remove ? "" : item.id);
      setMessage("");
    }
    return ok;
  }

  function changeRecurring(index: number, action: OneOffAction) {
    if (!list) return;
    const current = resetDue(list);
    const tasks = [...current.tasks];
    const item = tasks[index];
    if (action === "delete") {
      if (!confirm(`Delete recurring task “${item.text}”?`)) return;
      tasks.splice(index, 1);
    } else if (action === "edit") {
      const text = prompt("Recurring task (up to 500 characters)", item.text)?.trim();
      if (!text) return;
      if (text.length > 500) return alert("Use up to 500 characters.");
      tasks[index] = { ...item, text };
    } else if (action === "toggle") tasks[index] = { ...item, completed: !item.completed };
    else tasks.splice(index + (action === "up" ? -1 : 1), 0, ...tasks.splice(index, 1));
    void commit({ ...current, tasks });
  }

  function changeOneOff(index: number, action: OneOffAction) {
    if (!list) return;
    const current = resetDue(list);
    const tasks = [...(current.oneOffTasks ?? [])];
    const item = tasks[index];
    if (action === "delete") {
      if (!confirm(`Delete one-off task “${item.text}”?`)) return;
      tasks.splice(index, 1);
    } else if (action === "edit") {
      const text = prompt("One-off task (up to 500 characters)", item.text)?.trim();
      if (!text) return;
      if (text.length > 500) return alert("Use up to 500 characters.");
      tasks[index] = { ...item, text };
    } else if (action === "toggle") tasks[index] = { ...item, completed: !item.completed };
    else tasks.splice(index + (action === "up" ? -1 : 1), 0, ...tasks.splice(index, 1));
    void commit({ ...current, oneOffTasks: tasks });
  }

  function addOneOff(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!list || !oneOff.trim()) return;
    if (oneOffTasks.length >= 200) {
      setMessage("This checklist already has 200 one-off tasks.");
      return;
    }
    const item: OneOffTask = { id: crypto.randomUUID(), text: oneOff.trim(), completed: false };
    void commit({ ...resetDue(list), oneOffTasks: [...oneOffTasks, item] }).then(ok => { if (ok) typeOneOff(""); });
  }

  return <Panel>
    {!snapshot ? <p>Loading checklists…</p> : snapshot.status !== "ready" ? <p>Storage unavailable. Reconnect to edit checklists.</p> : null}
    {message && <p role="alert" className="text-error">{message}</p>}
    <fieldset className="grid gap-4" disabled={!!pending || snapshot?.status !== "ready"}>
      <form className="actions" onSubmit={async event => {
        event.preventDefault();
        if (!name.trim()) return;
        if (lists.length >= 100) {
          setMessage("You can save up to 100 checklists.");
          return;
        }
        if (await commit({ ...fresh(), name: name.trim(), tasks: [], accent: "neutral", oneOffTasks: [], dailyEnabled: false, resetTime: "04:00", lastReset: null })) rename("");
      }}>
        <label className="flex-1">Checklist name
          <input maxLength={120} value={name} onChange={event => rename(event.target.value)} />
        </label>
        <button className="primary" disabled={!name.trim()}>Create list</button>
      </form>
      {list ? <>
        <label>Checklist
          <select value={list.id} onChange={event => {
            select(event.target.value);
            type("");
            typeOneOff("");
            setMessage("");
          }}>
            {lists.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>

        <section className={`record-accent-card ${accentClass(list.accent)}`} aria-label={`Checklist card: ${list.name}`}>
          <div className="actions">
            <h2 className="min-w-0 flex-1 text-xl font-semibold record-accent-heading">{list.name}</h2>
            <button onClick={() => {
              const next = prompt("New list name (up to 120 characters)", list.name)?.trim();
              if (!next) return;
              if (next.length > 120) return alert("Use up to 120 characters.");
              void commit({ ...resetDue(list), name: next });
            }}>Rename</button>
            <button onClick={() => {
              if (lists.length >= 100) {
                setMessage("You can save up to 100 checklists.");
                return;
              }
              const copyName = `${list.name} copy`;
              if (copyName.length > 120) {
                setMessage("Rename this checklist to 114 characters or fewer before duplicating it.");
                return;
              }
              void commit({ ...list, ...fresh(), name: copyName, lastReset: list.dailyEnabled ? boundary(list.resetTime) : null,
                tasks: list.tasks.map(item => ({ ...item, id: crypto.randomUUID(), completed: false })), oneOffTasks: [] });
            }}>Duplicate</button>
            <button className="text-error" onClick={() => {
              if (confirm(`Delete “${list.name}”? Its recurring tasks and associated one-off tasks will also be deleted.`)) void commit(list, true);
            }}>Delete list</button>
          </div>
          <AccentSelector name="checklist-accent" value={list.accent ?? "neutral"} onChange={accent => void commit({ ...list, accent })} />
        </section>

        <section aria-labelledby="recurring-heading" className="grid min-w-0 gap-3">
          <div>
            <h2 id="recurring-heading" className="text-lg font-semibold">Recurring tasks</h2>
            <p>{done} of {recurring.length} complete · {Math.round(done * 100 / (recurring.length || 1))}%</p>
            <progress className="limit-progress" aria-label="Recurring task progress" value={done} max={recurring.length || 1} />
          </div>
          {!recurring.length && <p className="rounded-lg border border-dashed p-3 text-muted-foreground">No recurring tasks yet. Add tasks you want to reuse.</p>}
          {recurring.map((item, index) => <div className="actions min-w-0 border-b pb-2" key={item.id}>
            <label className="check min-w-0 flex-1">
              <input type="checkbox" checked={item.completed} onChange={() => changeRecurring(index, "toggle")} />{item.text}
            </label>
            <button disabled={!index} aria-label={`Move up recurring task ${item.text}`} onClick={() => changeRecurring(index, "up")}>↑</button>
            <button disabled={index === recurring.length - 1} aria-label={`Move down recurring task ${item.text}`} onClick={() => changeRecurring(index, "down")}>↓</button>
            <button onClick={() => changeRecurring(index, "edit")}>Edit</button>
            <button onClick={() => changeRecurring(index, "delete")}>Delete</button>
          </div>)}
          <form className="actions" onSubmit={async event => {
            event.preventDefault();
            if (!task.trim()) return;
            if (recurring.length >= 200) {
              setMessage("This checklist already has 200 recurring tasks.");
              return;
            }
            if (await commit({ ...resetDue(list), tasks: [...recurring, { id: crypto.randomUUID(), text: task.trim(), completed: false }] })) type("");
          }}>
            <label className="flex-1">New recurring task
              <input maxLength={500} value={task} onChange={event => type(event.target.value)} />
            </label>
            <button disabled={!task.trim()}>Add recurring task</button>
          </form>
          <div className="grid gap-2 sm:grid-cols-2">
            <button disabled={!done} onClick={() => {
              if (confirm(`Reset recurring task completion in “${list.name}”? One-off task completion will stay unchanged.`)) {
                void commit({ ...resetDue(list), tasks: recurring.map(item => ({ ...item, completed: false })) });
              }
            }}>Reset recurring completion</button>
            <label className="check">
              <input type="checkbox" checked={list.dailyEnabled}
                onChange={event => void commit({ ...list, dailyEnabled: event.target.checked, lastReset: event.target.checked ? boundary(list.resetTime) : null })} />
              Automatic daily reset
            </label>
          </div>
          {list.dailyEnabled && <label>Reset time (device local)
            <input type="time" defaultValue={list.resetTime} key={list.id + list.resetTime}
              onBlur={event => {
                const value = event.target.value;
                if (value && value !== list.resetTime) void commit({ ...list, resetTime: value, lastReset: boundary(value) });
              }} />
          </label>}
          {list.dailyEnabled && <small>Missed resets run once on return. Moving west can delay the next reset.</small>}
        </section>

        <section aria-labelledby="one-off-heading" className="grid min-w-0 gap-3 border-t pt-4">
          <div>
            <h2 id="one-off-heading" className="text-lg font-semibold">One-off tasks for {list.name}</h2>
            <p>{oneOffDone} of {oneOffTasks.length} complete</p>
            <progress className="limit-progress" aria-label="One-off task progress" value={oneOffDone} max={oneOffTasks.length || 1} />
          </div>
          {!oneOffTasks.length && <p className="rounded-lg border border-dashed p-3 text-muted-foreground">No one-off tasks. Add work that belongs only to this checklist.</p>}
          {oneOffTasks.map((item, index) => <div className="actions min-w-0 border-b pb-2" key={item.id}>
            <label className="check min-w-0 flex-1">
              <input type="checkbox" checked={item.completed} onChange={() => changeOneOff(index, "toggle")} />{item.text}
            </label>
            <button disabled={!index} aria-label={`Move up one-off task ${item.text}`} onClick={() => changeOneOff(index, "up")}>↑</button>
            <button disabled={index === oneOffTasks.length - 1} aria-label={`Move down one-off task ${item.text}`} onClick={() => changeOneOff(index, "down")}>↓</button>
            <button onClick={() => changeOneOff(index, "edit")}>Edit</button>
            <button onClick={() => changeOneOff(index, "delete")}>Delete</button>
          </div>)}
          <form className="actions" onSubmit={addOneOff}>
            <label className="flex-1">New one-off task
              <input maxLength={500} value={oneOff} onChange={event => typeOneOff(event.target.value)} />
            </label>
            <button disabled={!oneOff.trim()}>Add one-off task</button>
          </form>
          <button disabled={!oneOffDone} onClick={() => {
            if (!confirm(`Clear ${oneOffDone} completed one-off task${oneOffDone === 1 ? "" : "s"} from “${list.name}”? Unfinished one-off tasks and all recurring tasks will remain.`)) return;
            void commit({ ...resetDue(list), oneOffTasks: oneOffTasks.filter(item => !item.completed) });
          }}>Clear completed one-off tasks</button>
        </section>
      </> : <p>Create a checklist to get started.</p>}
    </fieldset>
  </Panel>;
}
