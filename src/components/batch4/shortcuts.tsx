"use client";
import { useState } from "react";
import { shortcuts, shortcutCategories, shortcutSources, systems, type System } from "@/lib/shortcuts";
import { field, Panel, Select } from "./shared";
export function ShortcutDirectory() {
  const [system, setSystem] = useState<System>("Windows"), [app, setApp] = useState("All"), [category, setCategory] = useState("All"), [query, setQuery] = useState("");
  const apps = [...new Set(shortcuts.filter(s => s.system === system).map(s => s.app))];
  const matches = shortcuts.filter(s => s.system === system && (app === "All" || app === s.app) && (category === "All" || category === s.category) &&
    [s.action, s.keys, s.app, s.category].some(v => v.toLowerCase().includes(query.trim().toLowerCase())));
  return <>
    <Panel title="Find shortcuts">
      <div className="grid gap-3 sm:grid-cols-3">
        <Select label="Operating system" value={system} options={systems} onChange={v => { setSystem(v as System); setApp("All"); }} />
        <Select label="Application or desktop" value={app} options={["All", ...apps]} onChange={setApp} />
        <Select label="Command category" value={category} options={["All", ...shortcutCategories]} onChange={setCategory} />
      </div>
      <label className="grid gap-1">Search actions or keys<input className={field} type="search" value={query} onChange={e => setQuery(e.target.value)} /></label>
      <p role="status">{matches.length} shortcuts found.</p>
    </Panel>
    <Panel title="Shortcuts">
      {matches.length ? <ul className="grid gap-2">{matches.map(s => <li key={s.app + s.action} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3">
        <div><strong>{s.action}</strong><p className="text-sm text-muted-foreground">{s.app} · {s.category}{s.note && " · " + s.note}</p></div>
        <kbd className="rounded border bg-background px-2 py-1">{s.keys}</kbd>
      </li>)}</ul> : <p>No shortcuts match these filters.</p>}
      <p className="text-sm text-muted-foreground">Shortcuts can vary by application, keyboard layout and desktop settings. Super is usually the Windows key.</p>
      <div className="flex flex-wrap gap-3 text-sm">{shortcutSources.map(([label, url]) => <a key={label} className="underline" href={url}>{label}</a>)}</div>
    </Panel>
  </>;
}
