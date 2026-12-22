"use client";

import { useRef, useState } from "react";
import { X } from "lucide-react";
import { TextWorkspace } from "../text-workspace";
import { Panel } from "../workbench";
import { SegmentedTabs } from "../segmented";
import { useToolReset } from "../batch4/use-tool-reset";
import { ExportButtons } from "./export";
import { scoreAudit, type Category, type Critical } from "@/lib/batch2/work";
import { portableName } from "@/lib/batch3/files";
import { auditExport } from "@/lib/batch2/audit-export";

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
  const [draft, setDraft] = useState<ReturnType<typeof starter>>();
  const [passing, setPassing] = useState(""), [formError, setFormError] = useState("");
  const [details, setDetails] = useState(() => ({ contact: "", date: "", audit: today(), evaluator: "", agent: "", department: "" }));
  const [tab, setTab] = useState<"Form" | "Edit Form">("Form");
  const [disposition, setDisposition] = useState("Resolved");
  useToolReset("qa-call-chat-audit-scorecard", () => {
    setForm(starter()); setDetails({ contact: "", date: "", audit: today(), evaluator: "", agent: "", department: "" });
    setDisposition("Resolved"); setTab("Form"); setDraft(undefined); setPassing(""); setFormError("");
  });
  const criticalFail = form.critical.some(c => c.checked);
  const score = scoreAudit(form.categories, form.critical, disposition === "Auto-Fail");
  function updateForm(update: (f: ReturnType<typeof starter>) => ReturnType<typeof starter>) {
    if (tab === "Edit Form") setDraft(f => f ? update(f) : f);
    else setForm(update);
  }
  function category(cid: number, update: (c: Category) => Category) {
    updateForm(f => ({ ...f, categories: f.categories.map(c => c.id === cid ? update(c) : c) }));
  }
  function metric(cid: number, mid: number, field: "name" | "weight" | "score", value: string) {
    category(cid, c => ({ ...c, metrics: c.metrics.map(m => m.id === mid ? { ...m, [field]: value } : m) }));
  }
  function critical(cid: number, patch: Partial<Critical>) {
    updateForm(f => ({ ...f, critical: f.critical.map(c => c.id === cid ? { ...c, ...patch } : c) }));
  }
  const shownDisposition = criticalFail ? "Auto-Fail" : disposition;
  const formatScore = (n: number | undefined) => n === undefined ? "Incomplete" : n.toFixed(2) + "%";
  const validPassing = !passing || /^\d{1,3}(?:\.\d{1,2})?$/.test(passing) && Number(passing) >= 1 && Number(passing) <= 100;
  const tone = score.failed ? "text-error" : !validPassing || !passing || score.effective === undefined ? "" :
    score.effective >= Number(passing) ? "text-success" : "text-error";
  const editing = draft ?? form;
  function changeTab(v: "Form" | "Edit Form") {
    if (v === tab) return;
    setDraft(v === "Edit Form" ? structuredClone(form) : undefined); setFormError(""); setTab(v);
  }
  function saveForm() {
    if (!draft || !scoreAudit(draft.categories, draft.critical, false).valid || draft.critical.some(c => !c.name.trim())) {
      setFormError("Complete all definitions and set weights to 100% before saving."); return;
    }
    setForm(draft); setDraft(undefined); setFormError(""); setTab("Form");
  }
  function clearAudit() {
    setDetails({ contact: "", date: "", audit: today(), evaluator: "", agent: "", department: "" });
    setDisposition("Resolved");
    setForm(f => ({ categories: f.categories.map(c => ({ ...c, metrics: c.metrics.map(m => ({ ...m, score: "" })) })),
      critical: f.critical.map(c => ({ ...c, checked: false })) }));
  }
  function build(format: string) {
    return auditExport(format, { details: [["Contact ID", details.contact], ["Contact Date", details.date], ["Audit Date", details.audit],
      ["Evaluator", details.evaluator], ["Agent", details.agent], ["Department", details.department]],
      disposition: shownDisposition, passing: passing ? passing + "%" : "Not set", final: formatScore(score.effective),
      raw: score.failed ? formatScore(score.raw) : undefined, critical: form.critical, categories: form.categories });
  }
  const fields = [["contact", "Contact ID"], ["date", "Contact Date"], ["audit", "Audit Date"],
    ["evaluator", "Evaluator"], ["agent", "Agent"], ["department", "Department"]] as const;
  return <TextWorkspace id="qa-call-chat-audit-scorecard"><Panel>
    <div className="grid gap-3 sm:grid-cols-3">{fields.map(([key, label]) => <label key={key}>{label}
      <input type={key === "date" || key === "audit" ? "date" : "text"} placeholder={key === "contact" ? "Call/Chat/Email ID" : undefined}
        aria-label={key === "date" ? "Contact Date (Call/Chat/Email Date)" : label} value={details[key]}
        onChange={e => setDetails({ ...details, [key]: e.target.value })}/></label>)}</div>
    <div className="grid gap-3 sm:grid-cols-3">
      <label>Disposition<select disabled={criticalFail} value={shownDisposition} onChange={e => setDisposition(e.target.value)}>
        {["Resolved", "Escalated", "Callback", "Auto-Fail"].map(v => <option key={v}>{v}</option>)}</select></label>
      <label>Passing Rate (%)<input inputMode="decimal" value={passing} onChange={e => setPassing(e.target.value)} aria-invalid={!validPassing}/>
        {!validPassing && <small className="text-error">Enter 1–100%.</small>}</label>
      <div className={tone}>Final Score<strong className="block text-2xl">{formatScore(score.effective)}</strong>
        {score.failed && <small>Raw score: {formatScore(score.raw)}</small>}</div>
    </div>
    <SegmentedTabs label="Scorecard" options={["Form", "Edit Form"]} value={tab} onChange={changeTab} id="audit-tab" panel="audit-panel" ribbon/>
    <div role="tabpanel" id="audit-panel" aria-labelledby={"audit-tab" + (tab === "Form" ? 0 : 1)} className="grid gap-4">
      {tab === "Form" ? <>
        <fieldset className="grid gap-2"><legend className="font-semibold">Auto-Fail / Critical</legend>
          {form.critical.map(c => <label key={c.id} className="flex items-center gap-2"><input type="checkbox" checked={c.checked}
            onChange={e => critical(c.id, { checked: e.target.checked })}/>{c.name}</label>)}
        </fieldset>
        <hr className="border-control"/>
        <div className="hidden gap-2 text-sm font-semibold sm:grid sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_minmax(8rem,9rem)]">
          <span>Category</span><span>Metric</span><span>Weight</span><span>Score</span></div>
        {form.categories.map(c => <section key={c.id} className="grid gap-2">
          {c.metrics.map(m => <div key={m.id} className="grid grid-cols-[minmax(0,1fr)_minmax(8rem,9rem)] items-center gap-2 border-b border-control pb-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_minmax(8rem,9rem)] sm:border-0 sm:pb-0">
            <span className="col-span-2 break-words sm:col-span-1"><small className="sm:hidden">Category · </small>{c.name}</span>
            <span className="col-span-2 break-words sm:col-span-1"><small className="sm:hidden">Metric · </small>{m.name}</span>
            <span><small className="sm:hidden">Weight · </small>{m.weight}%</span>
            <label><span className="text-sm sm:hidden">Score</span><input aria-label={"Score for " + m.name} placeholder="0–100 / N/A" value={m.score} onChange={e => metric(c.id, m.id, "score", e.target.value)}/></label>
          </div>)}
        </section>)}
      </> : <>
        <p className="text-sm text-muted-foreground">Edit this starter template to match your own audit requirements.</p>
        {editing.categories.map(c => <section key={c.id} className="panel grid gap-3 p-3">
          {!c.metrics.length && <label>Category<input value={c.name} onChange={e => category(c.id, v => ({ ...v, name: e.target.value }))}/></label>}
          {c.metrics.map(m => <div key={m.id} className="grid items-end gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_6rem_auto]">
            <label>Category<input value={c.name} onChange={e => category(c.id, v => ({ ...v, name: e.target.value }))}/></label>
            <label>Metric<input value={m.name} onChange={e => metric(c.id, m.id, "name", e.target.value)}/></label>
            <label>Weight (%)<input value={m.weight} onChange={e => metric(c.id, m.id, "weight", e.target.value)}/></label>
            <button aria-label="Remove metric" onClick={() => category(c.id, v => ({ ...v, metrics: v.metrics.filter(x => x.id !== m.id) }))}><X size={16}/></button>
          </div>)}
          <div className="actions"><button onClick={() => { const mid = id.current++; category(c.id, v => ({ ...v, metrics: [...v.metrics, { id: mid, name: "", weight: "", score: "" }] })); }}>Add metric</button>
            <button onClick={() => setDraft(f => f && ({ ...f, categories: f.categories.filter(v => v.id !== c.id) }))}>Remove category</button></div>
        </section>)}
        <button className="justify-self-start" onClick={() => { const cid = id.current++; setDraft(f => f && ({ ...f, categories: [...f.categories, { id: cid, name: "", metrics: [] }] })); }}>Add category</button>
        {editing.critical.map(c => <div key={c.id} className="grid gap-2 sm:grid-cols-[1fr_auto]">
          <label>Critical/Auto-fail Triggers<input value={c.name} onChange={e => critical(c.id, { name: e.target.value })}/></label>
          <button aria-label="Remove criterion" onClick={() => setDraft(f => f && ({ ...f, critical: f.critical.filter(v => v.id !== c.id) }))}><X size={16}/></button>
        </div>)}
        <button className="justify-self-start" onClick={() => { const cid = id.current++; setDraft(f => f && ({ ...f, critical: [...f.critical, { id: cid, name: "", checked: false }] })); }}>Add critical criterion</button>
      </>}
    </div>
    <p role="status">Total weight: {tab === "Edit Form" ? scoreAudit(editing.categories, editing.critical, false).weight : score.weight}%</p>
    {!score.valid && <p className="text-error">Complete category and metric definitions with positive weights totaling 100%.</p>}
    {score.valid && !score.complete && <p>Complete every score with 0–100 or N/A.</p>}
    {score.valid && score.complete && score.raw === undefined && <p>All metrics are N/A. No weighted score is available.</p>}
    {formError && <p role="alert" className="text-error">{formError}</p>}
    <div className="flex flex-wrap justify-end gap-2">{tab === "Edit Form" ? <button className="primary" onClick={saveForm}>Save Form</button> : <>
      <ExportButtons formats={["PDF", "DOCX"]} build={build} name={details.contact.trim() ? "QA-" + portableName(details.contact.trim()).slice(0, 100) : "QA-Scorecard"}
        disabled={!validPassing || !score.valid || !score.complete || score.raw === undefined || form.critical.some(c => !c.name.trim())}/>
      <button onClick={clearAudit}>Clear</button></>}</div>
  </Panel></TextWorkspace>;
}
