"use client";
import { useState } from "react";
import { shortcuts, shortcutCategories, shortcutSources, systems, type System } from "@/lib/shortcuts";
import { Segmented } from "@/components/segmented";
import { field, Panel } from "./shared";
function displayKeys(keys: string) {
  return keys.replace(/\bPage Up\b/g,"PG UP").replace(/\bPage Down\b/g,"PG DN")
    .replace(/\bLeft\b/g,"←").replace(/\bRight\b/g,"→");
}
function searchable(value: string) {
  return value.toLowerCase().replaceAll("←","left").replaceAll("→","right")
    .replace(/\bpg up\b/g,"page up").replace(/\bpg dn\b/g,"page down").trim();
}
export function ShortcutDirectory() {
  const [system, setSystem] = useState<System>("Windows"), [app, setApp] = useState("All"), [category, setCategory] = useState("All"), [query, setQuery] = useState("");
  const apps = [...new Set(shortcuts.filter(s => s.system === system).map(s => s.app))];
  const matches = shortcuts.filter(s => s.system === system && (app === "All" || app === s.app) && (category === "All" || category === s.category) &&
    [s.action, s.keys, displayKeys(s.keys), s.app, s.category].some(v => searchable(v).includes(searchable(query))));
  return <>
    <Panel title="Find shortcuts">
      <Segmented label="Operating system" value={system} options={systems} onChange={v => { setSystem(v); setApp("All"); }} />
      <Segmented label="Application or desktop" value={app} options={["All", ...apps]} onChange={setApp} />
      <fieldset className="min-w-0">
        <legend className="mb-1 text-sm font-medium">Command category</legend>
        <div className="flex flex-wrap gap-2">{["All", ...shortcutCategories].map(option =>
          <button key={option} type="button" className={"text-action border " + (category === option ? "border-accent bg-selected text-accent" : "border-control hover:bg-hover")} aria-pressed={category === option} onClick={() => setCategory(option)}>{option}</button>
        )}</div>
      </fieldset>
      <label className="grid gap-1">Search actions or keys<input className={field} type="search" value={query} onChange={e => setQuery(e.target.value)} /></label>
      <p role="status">{matches.length} shortcuts found.</p>
    </Panel>
    <Panel title="Shortcuts">
      {matches.length ? <ul className="grid gap-2 md:grid-cols-2">{matches.map(s => <li key={JSON.stringify([s.system,s.app,s.action,s.keys])} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3">
        <div className="min-w-0"><strong>{s.action}</strong><p className="text-sm text-muted-foreground">{s.app} · {s.category}</p></div>
        <kbd title={s.note} className="rounded border bg-background px-2 py-1">{displayKeys(s.keys)}{s.note&&<span className="sr-only"> · {s.note}</span>}</kbd>
      </li>)}</ul> : <p>No shortcuts match these filters.</p>}
      <p className="text-sm text-muted-foreground">Shortcuts can vary by application, keyboard layout and desktop settings. Super is usually the Windows key.</p>
      <div className="flex flex-wrap gap-3 text-sm">{shortcutSources.map(([label, url]) => <a key={label} className="underline" href={url}>{label}</a>)}</div>
    </Panel>
  </>;
}
