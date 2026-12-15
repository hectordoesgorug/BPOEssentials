"use client";
import { useEffect, useEffectEvent, useState } from "react";
import { boundary, resetDue } from "@/lib/productivity";
import { fresh, type Checklist } from "@/lib/records";
import { usePreferences } from "./preferences";
import { Panel } from "./workbench";

export function ChecklistResets() {
  const { snapshot, save } = usePreferences();
  const check = useEffectEvent(() => {
    if (snapshot?.status !== "ready") return;
    if (snapshot.records?.checklists.some(list => resetDue(list) !== list)) void save({action:"daily"});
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

export function Checklists() {
  const { snapshot, pending, save } = usePreferences();
  const [selected, select] = useState(""), [name, rename] = useState(""), [task, type] = useState("");
  const lists = snapshot?.records?.checklists ?? [];
  const list = lists.find(l => l.id === selected) ?? lists[0];
  const done = list?.tasks.filter(t => t.completed).length ?? 0;
  async function commit(item: Checklist, remove = false) {
    const ok = await save({ action: "record", store: "checklists", item, remove, generation: snapshot?.generation ?? 0 });
    if (ok) select(remove ? "" : item.id);
    return ok;
  }
  function change(index: number, action: "up" | "down" | "edit" | "delete" | "toggle") {
    const current = resetDue(list);
    const tasks = [...current.tasks];
    const t = tasks[index];
    if (action === "delete") {
      if (!confirm("Delete this task?")) return;
      tasks.splice(index, 1);
    } else if (action === "edit") {
      const text = prompt("Task (up to 500 characters)", t.text)?.trim();
      if (!text) return;
      if (text.length > 500) return alert("Use up to 500 characters.");
      tasks[index] = { ...t, text };
    } else if (action === "toggle") tasks[index] = { ...t, completed: !t.completed };
    else tasks.splice(index + (action === "up" ? -1 : 1), 0, ...tasks.splice(index, 1));
    void commit({ ...current, tasks });
  }
  return <Panel>
    {!snapshot ? <p>Loading lists…</p> : snapshot.status !== "ready" ? <p>Storage unavailable. Reconnect to edit lists.</p> : null}
    <fieldset className="grid gap-4" disabled={!!pending || snapshot?.status !== "ready"}>
      <form
        className="actions"
        onSubmit={async e => {
          e.preventDefault();
          if (name.trim() && await commit({ ...fresh(), name: name.trim(), tasks: [], accent: "neutral", oneOffTasks: [], dailyEnabled: false, resetTime: "04:00", lastReset: null })) rename("");
        }}>
        <label className="flex-1">Checklist name
          <input maxLength={120} value={name} onChange={e => rename(e.target.value)} />
        </label>
        <button className="primary" disabled={!name.trim()}>Create list</button>
      </form>
      {list ? <><label>Checklist
        <select value={list.id} onChange={e => {
          select(e.target.value);
          type("");
        }}>
          {lists.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
      </label>
        <div className="actions">
          <button
            onClick={() => {
              const next = prompt("New list name", list.name)?.trim();
              if (next) void commit({ ...resetDue(list), name: next });
            }}>Rename</button>
          <button
            onClick={() => commit({ ...list, ...fresh(), name: (list.name + " copy").slice(0, 120), lastReset: list.dailyEnabled ? boundary(list.resetTime) : null, tasks: list.tasks.map(t => ({ ...t, id: crypto.randomUUID(), completed: false })) })}>Duplicate</button>
          <button onClick={() => { if (confirm("Delete checklist and all its tasks?")) void commit(list, true); }}>Delete list</button>
        </div>
        <h2>{done} of {list.tasks.length} complete · {Math.round(done * 100 / (list.tasks.length || 1))}%</h2>
        <progress className="w-full accent-accent" aria-label="Checklist progress" value={done} max={list.tasks.length || 1} />
        {list.tasks.map((t, i) => <div className="actions border-b pb-2" key={t.id}>
          <label className="check flex-1">
            <input type="checkbox" checked={t.completed} onChange={() => change(i, "toggle")} />{t.text}
          </label>
          <button disabled={!i} aria-label={"Move up " + t.text} onClick={() => change(i, "up")}>↑</button>
          <button disabled={i === list.tasks.length - 1} aria-label={"Move down " + t.text} onClick={() => change(i, "down")}>↓</button>
          <button onClick={() => change(i, "edit")}>Edit</button>
          <button onClick={() => change(i, "delete")}>Delete</button>
        </div>)}
        <form
          className="actions"
          onSubmit={async e => {
            e.preventDefault();
            const current = resetDue(list);
            if (task.trim() && await commit({ ...current, tasks: [...current.tasks, { id: crypto.randomUUID(), text: task.trim(), completed: false }] })) type("");
          }}>
          <label className="flex-1">New task
            <input maxLength={500} value={task} onChange={e => type(e.target.value)} />
          </label>
          <button disabled={!task.trim() || list.tasks.length >= 200}>Add task</button>
        </form>
        <button
          disabled={!done}
          onClick={() => {
            if (confirm("Clear completion for this list?")) void commit({ ...resetDue(list), tasks: list.tasks.map(t => ({ ...t, completed: false })) });
          }}>Reset completion</button>
        <label className="check">
          <input
            type="checkbox"
            checked={list.dailyEnabled}
            onChange={e => commit({ ...list, dailyEnabled: e.target.checked, lastReset: e.target.checked ? boundary(list.resetTime) : null })} />Automatic daily reset</label>
        {list.dailyEnabled && <label>Reset time (device local)
          <input
            type="time"
            defaultValue={list.resetTime}
            key={list.id + list.resetTime}
            onBlur={e => {
              const time = e.target.value;
              if (time && time !== list.resetTime) void commit({ ...list, resetTime: time, lastReset: boundary(time) });
            }} />
        </label>}
        <small>Missed resets run once on return. Moving west can delay the next reset.</small>
      </> : <p>Create a checklist to get started.</p>}
    </fieldset>
  </Panel>;
}
