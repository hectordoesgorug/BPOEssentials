"use client";

import { useRef, useState } from "react";
import { TextWorkspace } from "../text-workspace";
import { Panel } from "../workbench";
import { SegmentedTabs } from "../segmented";
import { useToolReset } from "../batch4/use-tool-reset";
import { ExportButtons, documentExport } from "./export";
import { scoreAudit, type Category, type Critical } from "@/lib/batch2/work";

function today() {
  const d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
function starter() {
  return {
    categories: [
      { id: 1, name: "Communication", metrics: [{ id: 2, name: "Clarity and tone", weight: "25", score: "" }] },
      { id: 3, name: "Resolution", metrics: [{ id: 4, name: "Accurate resolution", weight: "50", score: "" }] },
      { id: 5, name: "Compliance", metrics: [{ id: 6, name: "Required procedures", weight: "25", score: "" }] }
    ] as Category[],
    critical: [{ id: 7, name: "Sensitive information disclosed", checked: false }] as Critical[]
  };
}
export default function Audit() {
  const [form, setForm] = useState(starter), id = useRef(8);
  const [details, setDetails] = useState(() => ({ contact: "", date: "", audit: today(), evaluator: "", agent: "", department: "" }));
  const [tab, setTab] = useState<"Form" | "Edit Form">("Form");
  const [disposition, setDisposition] = useState("Resolved");
  useToolReset("qa-call-chat-audit-scorecard", () => {
    setForm(starter()); setDetails({ contact: "", date: "", audit: today(), evaluator: "", agent: "", department: "" });
    setDisposition("Resolved"); setTab("Form");
  });
  const criticalFail = form.critical.some(c => c.checked);
  const score = scoreAudit(form.categories, form.critical, disposition === "Auto-Fail");
  function category(cid: number, update: (c: Category) => Category) {
    setForm(f => ({ ...f, categories: f.categories.map(c => c.id === cid ? update(c) : c) }));
  }
  function metric(cid: number, mid: number, field: "name" | "weight" | "score", value: string) {
    category(cid, c => ({ ...c, metrics: c.metrics.map(m => m.id === mid ? { ...m, [field]: value } : m) }));
  }
  function critical(cid: number, patch: Partial<Critical>) {
    setForm(f => ({ ...f, critical: f.critical.map(c => c.id === cid ? { ...c, ...patch } : c) }));
  }
  const shownDisposition = criticalFail ? "Auto-Fail" : disposition;
  const formatScore = (n: number | undefined) => n === undefined ? "Incomplete" : n.toFixed(2) + "%";
  function build(format: string) {
    return documentExport(format, [
      "QA & Call/Chat Audit Scorecard", ...Object.entries(details).map(([k, v]) => k + ": " + v),
      "Disposition: " + shownDisposition, "Final score: " + formatScore(score.effective),
      ...(score.failed ? ["Raw score: " + formatScore(score.raw)] : []),
      ...form.critical.map(c => "Critical: " + c.name + " — " + (c.checked ? "Yes" : "No")),
      ...form.categories.flatMap(c => [c.name, ...c.metrics.map(m => m.name + " | Weight " + m.weight + "% | Score " + m.score)])
    ]);
  }
  const fields = [["contact", "Contact ID"], ["date", "Contact Date"], ["audit", "Audit Date"],
    ["evaluator", "Evaluator"], ["agent", "Agent"], ["department", "Department"]] as const;
  return <TextWorkspace id="qa-call-chat-audit-scorecard"><Panel>
    <div className="grid gap-3 sm:grid-cols-3">{fields.map(([key, label]) => <label key={key}>{label}
      <input type={key === "date" || key === "audit" ? "date" : "text"} placeholder={key === "contact" ? "Call/Chat/Email ID" : undefined}
        aria-label={key === "date" ? "Contact Date (Call/Chat/Email Date)" : label} value={details[key]}
        onChange={e => setDetails({ ...details, [key]: e.target.value })}/></label>)}</div>
    <div className="grid gap-3 sm:grid-cols-2">
      <label>Disposition<select disabled={criticalFail} value={shownDisposition} onChange={e => setDisposition(e.target.value)}>
        {["Resolved", "Escalated", "Callback", "Auto-Fail"].map(v => <option key={v}>{v}</option>)}</select></label>
      <div>Calculated Score<strong className="block">{formatScore(score.effective)}</strong>
        {score.failed && <small>Raw score: {formatScore(score.raw)}</small>}</div>
    </div>
    <SegmentedTabs label="Scorecard" options={["Form", "Edit Form"]} value={tab} onChange={setTab} id="audit-tab" panel="audit-panel" ribbon/>
    <div role="tabpanel" id="audit-panel" aria-labelledby={"audit-tab" + (tab === "Form" ? 0 : 1)} className="grid gap-4">
      {tab === "Form" ? <>
        <fieldset className="grid gap-2"><legend className="font-semibold">Auto-Fail / Critical</legend>
          {form.critical.map(c => <label key={c.id} className="flex items-center gap-2"><input type="checkbox" checked={c.checked}
            onChange={e => critical(c.id, { checked: e.target.checked })}/>{c.name}</label>)}
        </fieldset>
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_minmax(4rem,6rem)] gap-2 text-sm font-semibold">
          <span>Category</span><span>Metric</span><span>Weight</span><span>Score</span></div>
        {form.categories.map(c => <section key={c.id} className="grid gap-2">
          {c.metrics.map(m => <div key={m.id} className="grid items-center grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_minmax(4rem,6rem)] gap-2">
            <span className="break-words">{c.name}</span><span className="break-words">{m.name}</span><span>{m.weight}%</span>
            <input aria-label={"Score for " + m.name} placeholder="0–100 / N/A" value={m.score} onChange={e => metric(c.id, m.id, "score", e.target.value)}/>
          </div>)}
        </section>)}
      </> : <>
        <p className="text-sm text-muted-foreground">Edit this starter template to match your own audit requirements.</p>
        {form.categories.map(c => <section key={c.id} className="panel grid gap-3 p-3">
          <label>Category<input value={c.name} onChange={e => category(c.id, v => ({ ...v, name: e.target.value }))}/></label>
          {c.metrics.map(m => <div key={m.id} className="grid items-end gap-2 sm:grid-cols-[1fr_6rem_auto]">
            <label>Metric<input value={m.name} onChange={e => metric(c.id, m.id, "name", e.target.value)}/></label>
            <label>Weight (%)<input value={m.weight} onChange={e => metric(c.id, m.id, "weight", e.target.value)}/></label>
            <button onClick={() => category(c.id, v => ({ ...v, metrics: v.metrics.filter(x => x.id !== m.id) }))}>Remove metric</button>
          </div>)}
          <div className="actions"><button onClick={() => { const mid = id.current++; category(c.id, v => ({ ...v, metrics: [...v.metrics, { id: mid, name: "", weight: "", score: "" }] })); }}>Add metric</button>
            <button onClick={() => setForm(f => ({ ...f, categories: f.categories.filter(v => v.id !== c.id) }))}>Remove category</button></div>
        </section>)}
        <button className="justify-self-start" onClick={() => { const cid = id.current++; setForm(f => ({ ...f, categories: [...f.categories, { id: cid, name: "", metrics: [] }] })); }}>Add category</button>
        {form.critical.map(c => <div key={c.id} className="grid gap-2 sm:grid-cols-[1fr_auto]">
          <label>Critical criterion<input value={c.name} onChange={e => critical(c.id, { name: e.target.value })}/></label>
          <button onClick={() => setForm(f => ({ ...f, critical: f.critical.filter(v => v.id !== c.id) }))}>Remove criterion</button>
        </div>)}
        <button className="justify-self-start" onClick={() => { const cid = id.current++; setForm(f => ({ ...f, critical: [...f.critical, { id: cid, name: "", checked: false }] })); }}>Add critical criterion</button>
      </>}
    </div>
    <p role="status">Total weight: {score.weight}%</p>
    {!score.valid && <p className="text-error">Complete category and metric definitions with positive weights totaling 100%.</p>}
    {score.valid && !score.complete && <p>Complete every score with 0–100 or N/A.</p>}
    {score.valid && score.complete && score.raw === undefined && <p>All metrics are N/A. No weighted score is available.</p>}
    <div className="flex justify-end"><ExportButtons formats={["PDF", "DOCX"]} build={build}
      disabled={!score.valid || !score.complete || score.raw === undefined || form.critical.some(c => !c.name.trim())}/></div>
  </Panel></TextWorkspace>;
}
