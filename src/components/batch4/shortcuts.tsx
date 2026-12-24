"use client";
import { useState } from "react";
import { shortcuts, shortcutCategories, shortcutSources, systems, type System } from "@/lib/shortcuts";
import { AppWindow, ListFilter, Monitor } from "lucide-react";
import { FilterMenu } from "../filter-menu";
import { Panel } from "../workbench";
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
    <Panel>
      <h2>Find shortcuts</h2>
      <div className="career-filters flex min-w-0 flex-wrap items-end gap-3">
        <label className="min-w-0 grow basis-48">Search actions or keys<input type="search" value={query} onChange={e => setQuery(e.target.value)} /></label>
        <FilterMenu label="Operating system" icon={Monitor} value={system} options={systems} allowAll={false}
          onChange={v => { setSystem(v as System); setApp("All"); }} />
        <FilterMenu label="Application or desktop" icon={AppWindow} value={app === "All" ? "" : app} options={apps} onChange={v => setApp(v || "All")} />
        <FilterMenu label="Command category" icon={ListFilter} value={category === "All" ? "" : category} options={shortcutCategories} onChange={v => setCategory(v || "All")} />
      </div>
      <p role="status">{matches.length} shortcuts found.</p>
    </Panel>
    <Panel><h2>Shortcuts</h2>
      {matches.length ? <ul className="grid gap-2 md:grid-cols-2">{matches.map(s => <li key={JSON.stringify([s.system,s.app,s.action,s.keys])} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3">
        <div className="min-w-0"><strong>{s.action}</strong><p className="text-sm text-muted-foreground">{s.app} · {s.category}</p></div>
        <kbd title={s.note} className="rounded border bg-background px-2 py-1">{displayKeys(s.keys)}{s.note&&<span className="sr-only"> · {s.note}</span>}</kbd>
      </li>)}</ul> : <p>No shortcuts match these filters.</p>}
      <p className="text-sm text-muted-foreground">Shortcuts can vary by application, keyboard layout and desktop settings. Super is usually the Windows key.</p>
      <div className="flex flex-wrap gap-3 text-sm">{shortcutSources.map(([label, url]) => <a key={label} className="underline" href={url}>{label}</a>)}</div>
    </Panel>
  </>;
}
