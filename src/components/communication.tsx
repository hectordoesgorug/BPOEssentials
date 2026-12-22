"use client";
import { ClearButton } from "@/components/clear-button";

import { useState } from "react";
import { alphabet, renderResponse, spell } from "@/lib/communication";
import { fresh, templateTokens, type Template } from "@/lib/records";
import { builtins } from "@/lib/builtin-templates";
import { usePreferences } from "./preferences";
import { Panel, Copy, attempt } from "./workbench";
import { useToolReset } from "./batch4/use-tool-reset";

const categoryColors:Record<string,string>={
  Email:"blue","Live Chat":"teal","Customer Support":"orange","Call Scripts":"purple",
  "General Professional Communication":"green",
};
function Preview({ body, subject = "" }: { body: string; subject?: string }) {
  const [values, set] = useState<Record<string, string>>({});
  const names = templateTokens(body, subject);
  const response = renderResponse(body, values);
  const heading = renderResponse(subject, values);
  const { preview } = response;
  const missing = response.missing || heading.missing;
  return <>
    <div className="fields">
      {names.map(name => <label key={name}>{name}
        <input
          maxLength={2000}
          value={Object.hasOwn(values, name) ? values[name] : ""}
          onChange={e => set({ ...values, [name]: e.target.value })} />
      </label>)}
    </div>
    {subject && <><output className="summary">Subject: {heading.preview}</output><Copy label="Copy subject" value={heading.missing ? "" : heading.preview}/></>}
    <output className="summary">{preview}</output>
    {missing && <small>Complete all fields within the response limit to copy.</small>}
    <Copy label="Copy response" value={missing ? "" : preview} />
  </>;
}

export function Templates() {
  const { snapshot, save, pending } = usePreferences();
  const custom = snapshot?.records?.templates ?? [];
  const all = [...builtins, ...custom];
  const [q, search] = useState(""), [id, select] = useState("");
  const [expanded,setExpanded]=useState<string[]>([]);
  const [draft, set] = useState<Template>(), [message, report] = useState("");
  useToolReset("communication-templates",()=>{search("");select("");setExpanded([]);set(undefined);report("");});
  const selected = all.find(v => v.id === id);
  const saved = custom.find(v => v.id === id);
  const standard=["Email","Live Chat","Customer Support","Call Scripts","General Professional Communication"];
  const categoryName=(value:string)=>standard.find(c=>c.toLowerCase()===value.toLowerCase())??value;
  const categories=[...new Set([...standard,...all.map(v=>categoryName(v.category))])];
  const matches = all.filter(v => (v.title + " " + v.body + " " + v.category).toLowerCase().includes(q.trim().toLowerCase()));
  const durable = snapshot?.status === "ready";
  const error = draft ? attempt(() => templateTokens(draft.body, draft.subject)).error : "";
  async function commit(item: Template, remove = false) {
    if (remove && !confirm("Delete this custom template?")) return;
    if (await save({ action: "record", store: "templates", item, remove, generation: snapshot?.generation ?? 0 })) {
      set(undefined);
      select(remove ? "" : item.id);
      report(remove ? "Template deleted." : "Template saved.");
      search("");
      if(!remove)setExpanded(before=>[...new Set([...before,categoryName(item.category)])]);
    } else report("Could not save. Keep a copy or review the latest version.");
  }
  if (draft) return <Panel>
    <h2>{draft.revision ? "Edit template" : "New template"}</h2>
    <fieldset disabled={!!pending} className="grid gap-4">
      <label>Title
        <input value={draft.title} maxLength={120} onChange={e => set({ ...draft, title: e.target.value })} />
      </label>
      <label>Category
        <input value={draft.category} maxLength={60} onChange={e => set({ ...draft, category: e.target.value })} />
      </label>
      <label>Template body
        <textarea maxLength={20000} value={draft.body} onChange={e => set({ ...draft, body: e.target.value })} />
      </label>
      <label>Subject (optional)
        <input maxLength={200} value={draft.subject ?? ""} onChange={e => set({ ...draft, subject: e.target.value })}/>
      </label>
      <small>Use {"{{name}}"} for a field. Repeat a name to reuse its value. Prefix literal braces with a backslash. Only the definition is saved.</small>
      {error && <p role="alert">{error}</p>}
      <div className="actions">
        <button
          className="primary"
          disabled={!durable || !!error || ![draft.title, draft.body, draft.category].every(s => s.trim())}
          onClick={() => commit(draft)}>Save template</button>
        <button onClick={() => { set(undefined); }}>Cancel</button>
      </div>
    </fieldset>
    <p role="status">{message}</p>
  </Panel>;
  return <div className="text-columns items-start">
    <Panel>
      <button
        className="primary"
        disabled={!durable}
        onClick={() => {
          report("");
          set({ ...fresh(), title: "", category: "", body: "" });
        }}>New template</button>
      <label>Search templates<input type="search" value={q} onChange={e => search(e.target.value)} /></label>
      {selected&&<p className="text-sm text-muted-foreground">Selected · {selected.title}</p>}
      {categories.map(category=>{
        const entries=matches.filter(v=>categoryName(v.category)===category);
        if(q.trim()&&!entries.length)return null;
        const open=expanded.includes(category)||!!q.trim();
        return <div key={category} className={"record-accent-card p-2 record-accent-"+(categoryColors[category]??"neutral")}>
          <button className="record-accent-heading w-full text-left font-semibold" aria-expanded={open} onClick={()=>{
            if(open){setExpanded(before=>before.filter(c=>c!==category));}
            else setExpanded(before=>[...before,category]);
          }}>{category} · {entries.length}</button>
          {open&&<div className="mt-2 grid gap-1">{entries.map(v=><button className="text-left" aria-pressed={v.id===id} key={v.id}
            onClick={()=>{select(v.id);setExpanded(before=>[...new Set([...before,category])]);report("");}}>{v.title}</button>)}</div>}
        </div>;
      })}
      {!matches.length && <p>No matching templates.</p>}
    </Panel>
    <Panel>
      {selected && <><small>{saved ? "Custom template" : "Built-in · read only"}</small><h2>{selected.title}</h2>
        <div className="actions">
          <button
            disabled={!durable}
            onClick={() => {
              report("");
              set({ ...selected, ...fresh(), title: (selected.title + " copy").slice(0, 120) });
            }}>Duplicate</button>
          {saved && <><button onClick={() => {
            report("");
            set(saved);
          }}>Edit</button><button disabled={!!pending} onClick={() => commit(saved, true)}>Delete</button></>}
        </div>
        <Preview key={selected.id + ":" + saved?.revision} body={selected.body} subject={selected.subject} /></>}
      {!selected&&<p className="text-muted-foreground">Select a template to preview it.</p>}
      <p role="status">{message}</p>
    </Panel>
  </div>;
}

export function Phonetic() {
  const [input, set] = useState(""), [query, search] = useState(""), [error, report] = useState("");
  const output = spell(input);
  const matches = alphabet.map((word, i) => ({ word, letter: String.fromCharCode(i + 65) })).filter(({ word, letter }) =>
    (letter + " " + word).toLowerCase().replace("-", "").includes(query.trim().toLowerCase().replace("-", "")));
  return <>
    <Panel>
      <label>Text to spell
        <textarea
          value={input}
          onChange={e => {
            if (e.target.value.length > 20000) return report("Edit rejected. Use up to 20,000 UTF-16 units.");
            set(e.target.value);
            report("");
          }} />
      </label>
      {error && <p role="alert">{error}</p>}
      <small>Spaces and line breaks are labeled. Punctuation stays literal. Other characters use Unicode codes.</small>
      <output className="summary max-h-72 overflow-auto">{output || "Enter text to see its spelling."}</output>
      <div className="actions">
        <Copy label="Copy conversion" value={output} />
        <ClearButton description={"Clear the text to spell. Keep the alphabet search."} onClick={() => {
          set("");
          report("");
        }}>Clear</ClearButton>
      </div>
    </Panel>
    <Panel>
      <h2>ICAO/NATO alphabet</h2>
      <label>Find letter or word<input type="search" value={query} onChange={e => search(e.target.value)} /></label>
      <div className="fields">
        {matches.map(({ word, letter }) => <Copy key={letter} value={word} label={letter + " · " + word} />)}
      </div>
      {!matches.length && <p>No matches.</p>}
      <small>Select a word to copy it.</small>
    </Panel>
  </>;
}
