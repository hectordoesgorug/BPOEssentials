"use client";

import { useRef, useState } from "react";
import { X } from "lucide-react";
import { TextWorkspace } from "../text-workspace";
import { Panel } from "../workbench";
import { SegmentedTabs } from "../segmented";
import { useToolReset } from "../batch4/use-tool-reset";
import { ExportButtons } from "./export";
import { scoreAudit, type Category, type Critical, type Metric } from "@/lib/batch2/work";
import { portableName } from "@/lib/batch3/files";
import { auditExport } from "@/lib/batch2/audit-export";

function starter() {
  let id = 0;
  const categories: Category[] = [
    ["Resolution", "70", "All key information was provided.", "Provided the most appropriate solution.", "Answered all queries adequately.", "Escalated the case as needed."],
    ["Communication", "10", "Used efficient probing questions.", "Adhered to the script or guidelines.", "Was efficient in handling the case (AHT).", "Adhered to customer hold guidelines.", "Used appropriate tone and empathy."],
    ["Compliance", "20", "Confirmed account holder information.", "Used online knowledgebase tool.", "Left complete case documentation.", "Followed SOPs."]
  ].map(([name, weight, ...metrics]) => ({ id: ++id, name, weight, metrics: metrics.map(name => ({
    id: ++id, name, passed: false, na: false, feedback: ""
  })) }));
  const critical: Critical[] = ["Sensitive information disclosed", "Dropped/abandoned call", "Failed to escalate when requested"]
    .map(name => ({ id: ++id, name, checked: false }));
  return { categories, critical };
}
const emptyDetails = { contact: "", channel: "", date: "", evaluator: "", agent: "", department: "" };
function localDate() {
  const d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
export default function Audit() {
  const [form, setForm] = useState(starter), id = useRef(100);
  const [draft, setDraft] = useState<ReturnType<typeof starter>>();
  const [passing, setPassing] = useState(""), [formError, setFormError] = useState("");
  const [details, setDetails] = useState(emptyDetails);
  const [tab, setTab] = useState<"Form" | "Edit Form">("Form");
  const [disposition, setDisposition] = useState("");
  useToolReset("qa-call-chat-audit-scorecard", () => {
    setForm(starter()); setDetails(emptyDetails); setDisposition("");
    setTab("Form"); setDraft(undefined); setPassing(""); setFormError("");
  });
  const criticalFail = form.critical.some(c => c.checked);
  const score = scoreAudit(form.categories, form.critical, disposition === "Auto-Fail");
  const validPassing = !passing || /^\d{1,3}(?:\.\d{1,2})?$/.test(passing) && Number(passing) >= 1 && Number(passing) <= 100;
  const tone = score.failed ? "text-error" : !validPassing || !passing || score.effective === undefined ? "" :
    score.effective >= Number(passing) ? "text-success" : "text-error";
  const format = (n: number | undefined) => n === undefined ? "N/A" : n.toFixed(2) + "%";
  function category(cid: number, update: (c: Category) => Category, editing = false) {
    const change = (f: ReturnType<typeof starter>) => ({ ...f, categories: f.categories.map(c => c.id === cid ? update(c) : c) });
    if (editing) setDraft(f => f && change(f)); else setForm(change);
  }
  function metric(cid: number, mid: number, patch: Partial<Metric>, editing = false) {
    category(cid, c => ({ ...c, metrics: c.metrics.map(m => m.id === mid ? { ...m, ...patch } : m) }), editing);
  }
  function changeTab(v: "Form" | "Edit Form") {
    if (v === tab) return;
    setDraft(v === "Edit Form" ? structuredClone(form) : undefined); setFormError(""); setTab(v);
  }
  function saveForm() {
    if (!draft || !scoreAudit(draft.categories, draft.critical, false).valid || draft.critical.some(c => !c.name.trim())) {
      setFormError("Complete all definitions and set category weights to 100% before saving."); return;
    }
    setForm(draft); setDraft(undefined); setFormError(""); setTab("Form");
  }
  function clearAudit() {
    setDetails(emptyDetails); setDisposition("");
    setForm(f => ({ categories: f.categories.map(c => ({ ...c, metrics: c.metrics.map(m => ({ ...m, passed: false, na: false, feedback: "" })) })),
      critical: f.critical.map(c => ({ ...c, checked: false })) }));
  }
  function build(kind: string) {
    return auditExport(kind, { details: [["Contact ID", details.contact], ["Channel", details.channel], ["Contact Date", details.date],
      ["Audit Date", localDate()], ["Evaluator", details.evaluator], ["Agent", details.agent], ["Department/Team", details.department]],
      disposition: criticalFail ? "Auto-Fail" : disposition || "Not set", passing: passing ? passing + "%" : "Not set", final: format(score.effective),
      raw: score.failed && score.raw !== undefined ? format(score.raw) : undefined, critical: form.critical, categories: form.categories });
  }
  function field(key: keyof typeof details, label: string, placeholder?: string, type = "text") {
    return <label>{label}<input type={type} placeholder={placeholder} value={details[key]}
      onChange={e => setDetails({ ...details, [key]: e.target.value })}/></label>;
  }
  const editing = draft ?? form;
  return <TextWorkspace id="qa-call-chat-audit-scorecard"><Panel>
    <div className="grid gap-3 sm:grid-cols-3">
      {field("contact", "Contact ID", "Call/Chat/Email ID")}
      <label>Channel<select value={details.channel} onChange={e => setDetails({ ...details, channel: e.target.value })}>
        <option value="">Select channel</option>{["Phone", "Email", "Chat"].map(v => <option key={v}>{v}</option>)}
      </select></label>
      {field("date", "Contact Date", undefined, "date")}
      {field("evaluator", "Evaluator", "Quality Analyst's Name")}
      {field("agent", "Agent", "Agent's Name")}
      {field("department", "Department/Team", "CS/TS/Sales")}
    </div>
    <div className="grid gap-3 sm:grid-cols-3">
      <label>Disposition<select disabled={criticalFail} value={criticalFail ? "Auto-Fail" : disposition} onChange={e => setDisposition(e.target.value)}>
        <option value="" disabled>Resolved</option>
        {["Resolved", "Escalated", "Callback", "Auto-Fail"].map(v => <option key={v}>{v}</option>)}
      </select></label>
      <label>Passing Rate (%)<input inputMode="decimal" placeholder="90%" value={passing} onChange={e => setPassing(e.target.value.replace(/%$/, ""))} aria-invalid={!validPassing}/>
        {!validPassing && <small className="text-error">Enter 1–100%.</small>}</label>
      <div className={tone}>Final Score<strong className="block text-2xl">{format(score.effective)}</strong>
        {score.failed && score.raw !== undefined && <small>Raw score: {format(score.raw)}</small>}</div>
    </div>
    <SegmentedTabs label="Scorecard" options={["Form", "Edit Form"]} value={tab} onChange={changeTab} id="audit-tab" panel="audit-panel" ribbon/>
    <div role="tabpanel" id="audit-panel" aria-labelledby={"audit-tab" + (tab === "Form" ? 0 : 1)} className="grid gap-4">
      {tab === "Form" ? <>
        <fieldset className="grid gap-2"><legend className="font-semibold">Critical / Auto-Fail</legend>
          {form.critical.map(c => <label key={c.id} className="flex items-center gap-2"><input type="checkbox" checked={c.checked}
            onChange={e => setForm(f => ({ ...f, critical: f.critical.map(v => v.id === c.id ? { ...v, checked: e.target.checked } : v) }))}/>{c.name}</label>)}
        </fieldset>
        <hr className="border-control"/>
        <div className="overflow-x-auto"><table className="w-full min-w-[42rem] border-collapse text-left text-sm [&_td]:border [&_td]:border-control [&_td]:p-2 [&_th]:border [&_th]:border-control [&_th]:p-2">
          <thead><tr>{["Category", "Weight", "Metric", "Passed", "N/A", "Feedback"].map(v => <th key={v} scope="col">{v}</th>)}</tr></thead>
          {form.categories.map(c => <tbody key={c.id}>{c.metrics.map((m, i) => <tr key={m.id}>
            {i === 0 && <><td rowSpan={c.metrics.length}>{c.name}</td><td rowSpan={c.metrics.length}>{c.weight}%</td></>}
            <th scope="row" className="border border-control p-2 font-normal">{m.name}</th>
            <td><input aria-label={"Passed: " + m.name} type="checkbox" checked={m.passed} disabled={m.na}
              onChange={e => metric(c.id, m.id, { passed: e.target.checked })}/></td>
            <td><input aria-label={"N/A: " + m.name} type="checkbox" checked={m.na}
              onChange={e => metric(c.id, m.id, { na: e.target.checked, passed: e.target.checked ? false : m.passed })}/></td>
            <td><textarea aria-label={"Feedback: " + m.name} rows={2} className="min-h-11 min-w-32" value={m.feedback}
              onChange={e => metric(c.id, m.id, { feedback: e.target.value })}/></td>
          </tr>)}</tbody>)}
        </table></div>
      </> : <>
        {editing.categories.map(c => <section key={c.id} className="panel grid gap-3 p-3">
          <div className="grid items-end gap-2 sm:grid-cols-[1fr_7rem_auto]">
            <label>Category<input value={c.name} onChange={e => category(c.id, v => ({ ...v, name: e.target.value }), true)}/></label>
            <label>Weight (%)<input value={c.weight} onChange={e => category(c.id, v => ({ ...v, weight: e.target.value }), true)}/></label>
            <button className="h-11" aria-label="Remove category" onClick={() => setDraft(f => f && ({ ...f, categories: f.categories.filter(v => v.id !== c.id) }))}><X size={16}/></button>
          </div>
          {c.metrics.map(m => <div key={m.id} className="grid items-end gap-2 grid-cols-[1fr_auto]">
            <label>Metric<input value={m.name} onChange={e => metric(c.id, m.id, { name: e.target.value }, true)}/></label>
            <button className="h-11" aria-label="Remove metric" onClick={() => category(c.id, v => ({ ...v, metrics: v.metrics.filter(x => x.id !== m.id) }), true)}><X size={16}/></button>
          </div>)}
          <button className="justify-self-start" onClick={() => { const mid = ++id.current; category(c.id, v => ({ ...v, metrics: [...v.metrics,
            { id: mid, name: "", passed: false, na: false, feedback: "" }] }), true); }}>Add metric</button>
        </section>)}
        <button className="justify-self-start" onClick={() => { const cid = ++id.current; setDraft(f => f && ({ ...f,
          categories: [...f.categories, { id: cid, name: "", weight: "", metrics: [] }] })); }}>Add category</button>
        {editing.critical.map(c => <div key={c.id} className="grid grid-cols-[1fr_auto] items-end gap-2">
          <label>Critical/Auto-fail Triggers<input value={c.name} onChange={e => setDraft(f => f && ({ ...f,
            critical: f.critical.map(v => v.id === c.id ? { ...v, name: e.target.value } : v) }))}/></label>
          <button className="h-11" aria-label="Remove criterion" onClick={() => setDraft(f => f && ({ ...f, critical: f.critical.filter(v => v.id !== c.id) }))}><X size={16}/></button>
        </div>)}
        <button className="justify-self-start" onClick={() => { const cid = ++id.current; setDraft(f => f && ({ ...f,
          critical: [...f.critical, { id: cid, name: "", checked: false }] })); }}>Add critical criterion</button>
      </>}
    </div>
    <p role="status">Total weight: {scoreAudit(editing.categories, editing.critical, false).weight}%</p>
    {formError && <p role="alert" className="text-error">{formError}</p>}
    <div className="flex flex-wrap justify-end gap-2">{tab === "Edit Form" ? <button className="primary" onClick={saveForm}>Save Form</button> : <>
      <ExportButtons formats={["PDF", "DOCX"]} build={build} name={details.contact.trim() ? "QA-" + portableName(details.contact.trim()).slice(0, 100) : "QA-Scorecard"}
        disabled={!validPassing || !score.valid || form.critical.some(c => !c.name.trim())}/>
      <button onClick={clearAudit}>Clear</button></>}</div>
  </Panel></TextWorkspace>;
}
