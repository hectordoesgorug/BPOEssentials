"use client";
import { useState } from "react";
import { alphabet, renderResponse, spell } from "@/lib/communication";
import { fresh, tokens, type Template } from "@/lib/records";
import { usePreferences } from "./preferences";
import { Panel, Copy, attempt } from "./workbench";

const builtins = [
  ["Email", "Follow up", "Hello {{name}},\n\nI’m following up on {{topic}}. Could you confirm whether {{next_step}} works for you?\n\nThank you,\n{{sender}}"],
  ["Live chat", "Welcome", "Hi {{name}}, you’re chatting with {{agent}}. What can I help you with today?"],
  ["Customer support", "Case update", "I’m checking on case {{reference}}. I’ll share the next update by {{time}}, even if we’re still investigating."],
  ["Call scripts", "Confirm next steps", "Before we wrap up, I’ll {{action}} by {{date}}. Is there anything else you’d like me to check?"],
  ["General professional communication", "Shift handoff", "For the next shift: {{task}} is {{status}}. Please check with {{contact}} about {{question}}."],
].map(([category, title, body], i) => ({ id: String(i), category, title, body }));

function Preview({ body }: { body: string }) {
  const [values, set] = useState<Record<string, string>>({});
  const { names, preview, missing } = renderResponse(body, values);
  return <>
    <div className="fields">
      {names.map(name => <label key={name}>{name}
        <input
          maxLength={2000}
          value={Object.hasOwn(values, name) ? values[name] : ""}
          onChange={e => set({ ...values, [name]: e.target.value })} />
      </label>)}
    </div>
    <output className="summary">{preview}</output>
    {missing && <small>Complete all fields within the response limit to copy.</small>}
    <Copy label="Copy response" value={missing ? "" : preview} />
  </>;
}

export function Templates() {
  const { snapshot, save, pending } = usePreferences();
  const custom = snapshot?.records?.templates ?? [];
  const all = [...builtins, ...custom];
  const [q, search] = useState(""), [category, filter] = useState(""), [id, select] = useState("0");
  const [draft, set] = useState<Template>(), [message, report] = useState("");
  const selected = all.find(v => v.id === id);
  const saved = custom.find(v => v.id === id);
  const matches = all.filter(v => (!category || category === v.category) && (v.title + " " + v.body).toLowerCase().includes(q.toLowerCase()));
  const durable = snapshot?.status === "ready";
  const error = draft ? attempt(() => tokens(draft.body)).error : "";
  async function commit(item: Template, remove = false) {
    if (remove && !confirm("Delete this custom template?")) return;
    if (await save({ action: "record", store: "templates", item, remove, generation: snapshot?.generation ?? 0 })) {
      set(undefined);
      select(remove ? "0" : item.id);
      report(remove ? "Template deleted." : "Template saved.");
      search("");
      filter("");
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
      <small>Use {"{{name}}"} for a field. Repeat a name to reuse its value. Prefix literal braces with a backslash. Only the definition is saved.</small>
      {error && <p role="alert">{error}</p>}
      <div className="actions">
        <button
          className="primary"
          disabled={!durable || !!error || ![draft.title, draft.body, draft.category].every(s => s.trim())}
          onClick={() => commit(draft)}>Save template</button>
        <button onClick={() => { if (confirm("Discard template edits?")) set(undefined); }}>Cancel</button>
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
      <label>Category
        <select value={category} onChange={e => filter(e.target.value)}>
          <option value="">All categories</option>
          {[...new Set(all.map(v => v.category))].map(c => <option key={c}>{c}</option>)}
        </select>
      </label>
      {matches.map(v => <button className="text-left" aria-pressed={v.id === id} key={v.id} onClick={() => {
        select(v.id);
        report("");
      }}>{v.title}<br />
        <small>{v.category}</small>
      </button>)}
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
        <Preview key={selected.id + ":" + saved?.revision} body={selected.body} /></>}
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
        <button onClick={() => {
          set("");
          report("");
        }}>Clear</button>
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
