"use client";

import { useRef, useState } from "react";
import { X } from "lucide-react";
import { TextWorkspace } from "../text-workspace";
import { Panel } from "../workbench";
import { Segmented } from "../segmented";
import { useToolReset } from "../batch4/use-tool-reset";
import { ExportButtons, documentExport } from "./export";
import { amountText, cents, contactExport, currencies, quota, salesTotals, type Contact } from "@/lib/batch2/work";
import type { Currency } from "@/lib/batch3/invoice-calculation";

export default function Sales() {
  const [entries, setEntries] = useState<Contact[]>([]), next = useRef(0);
  const [conversion, setConversion] = useState<"Yes" | "No">("Yes");
  const [amount, setAmount] = useState(""), [notes, setNotes] = useState(""), [error, setError] = useState("");
  const [rate, setRate] = useState(""), [count, setCount] = useState(""), [target, setTarget] = useState("");
  const [currency, setCurrency] = useState<Currency>("USD"), [clear, setClear] = useState(false);
  useToolReset("sales-conversion-tracker", () => {
    setEntries([]); setConversion("Yes"); setAmount(""); setNotes(""); setError("");
    setRate(""); setCount(""); setTarget(""); setCurrency("USD"); setClear(false);
  });
  const totals = salesTotals(entries);
  const parse = (r: string, c: string, a: string) => { try { return { value: quota(r, c, a), error: "" }; }
    catch (e) { return { value: undefined, error: (e as Error).message }; } };
  const rq = parse(rate, "", ""), cq = parse("", count, ""), aq = parse("", "", target);
  const r = rq.value?.rate, c = cq.value?.count, a = aq.value?.amount;
  const errors = [rq.error, cq.error, aq.error].filter(Boolean);
  const percentage = (n: number) => n.toFixed(2).replace(/\.?0+$/, "") + "%";
  const metrics: { label: string; value: string; target?: boolean; met?: boolean }[] = [
    { label: "Contacts", value: String(totals.contacts) },
    { label: "Conversion Rate", value: percentage(totals.rate), target: r !== undefined, met: r !== undefined && totals.rate >= r },
    { label: "Sales", value: amountText(totals.amount, currency) },
    { label: "Count to Quota", value: totals.count + " / " + (c ?? "—"), target: c !== undefined, met: c !== undefined && totals.count >= c },
    { label: "Amount to Quota", value: amountText(totals.amount, currency) + " / " + (a === undefined ? "—" : amountText(a, currency)),
      target: a !== undefined, met: a !== undefined && totals.amount >= a }
  ];
  const summary = [...metrics.map(m => m.label + ": " + m.value), "Rate quota: " + (r ?? "None"),
    "Count quota: " + (c ?? "None"), "Amount quota: " + (a === undefined ? "None" : amountText(a, currency))];
  function add() {
    try {
      const value = conversion === "Yes" ? cents(amount) : 0n;
      const entry = { id: String(++next.current), converted: conversion === "Yes", cents: value, notes, time: Date.now() };
      setEntries(old => [...old, entry]);
      setAmount(""); setNotes(""); setError(""); setClear(false);
    } catch (e) { setError((e as Error).message); }
  }
  function build(format: string) {
    const delimiter = format === "TSV" ? "\t" : ",";
    if (format === "CSV" || format === "TSV") return new Blob([contactExport(entries, currency, summary, delimiter)], { type: "text/plain" });
    const lines = [...summary, "", ...entries.map(e => [new Date(e.time).toISOString(), e.converted ? "Yes" : "No",
      amountText(e.cents, currency), e.notes].join(" | "))];
    if (format === "TXT") return new Blob([lines.join("\n")], { type: "text/plain" });
    return documentExport(format, lines);
  }
  return <TextWorkspace id="sales-conversion-tracker">
    <Panel>
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-5">{metrics.map(m => <div key={m.label}
        className={"rounded-lg border border-control p-3 " + (!entries.length || m.target === false && m.label.includes("Quota") ? "text-muted-foreground" :
          m.target ? m.met ? "text-success" : "text-error" : "")}>
        <div className="text-sm">{m.label}</div><strong className="break-words text-lg">{m.value}</strong>
      </div>)}</div>
      <div className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[auto_1fr_1fr_auto]">
        <Segmented label="Conversion?" options={["Yes", "No"]} value={conversion} onChange={v => { setConversion(v); if (v === "No") setAmount(""); }}/>
        <label>Sales<input inputMode="decimal" disabled={conversion === "No"} value={amount} onChange={e => setAmount(e.target.value)}/></label>
        <label>Notes<input value={notes} onChange={e => setNotes(e.target.value)}/></label>
        <button className="primary" onClick={add}>Add</button>
      </div>
      {error && <p role="alert" className="text-error">{error}</p>}
      <details className="panel p-3"><summary className="cursor-pointer font-semibold">Set Quota</summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label>Rate (%)<input inputMode="decimal" value={rate} onChange={e => setRate(e.target.value)}/></label>
          <label>Count<input inputMode="numeric" value={count} onChange={e => setCount(e.target.value)}/></label>
          <label>Amount ({currency})<input inputMode="decimal" value={target} onChange={e => setTarget(e.target.value)}/></label>
          <label>Currency<select value={currency} onChange={e => setCurrency(e.target.value as Currency)}>{currencies.map(v => <option key={v}>{v}</option>)}</select></label>
        </div>
        {errors.map((v, i) => <p key={i} role="alert" className="text-error">{v}</p>)}
      </details>
      <div className="overflow-x-auto"><table className="w-full text-left"><thead><tr>{["Count", "Timestamp", "Amount", "Notes", ""].map((v, i) => <th key={i} className="p-2">{v}</th>)}</tr></thead>
        <tbody>{entries.filter(e => e.converted).map((e, i) => <tr key={e.id} className="border-t border-control">
          <td className="p-2">{i + 1}</td><td className="p-2">{new Date(e.time).toLocaleString()}</td>
          <td className="p-2">{amountText(e.cents, currency)}</td><td className="break-words p-2">{e.notes}</td>
          <td><button aria-label={"Delete conversion " + (i + 1)} onClick={() => setEntries(old => old.filter(v => v.id !== e.id))}><X size={16}/></button></td>
        </tr>)}</tbody></table></div>
      <button className="justify-self-start" disabled={!entries.length} onClick={() => setEntries(old => old.slice(0, -1))}>Undo Last Contact</button>
      <div className="flex flex-wrap items-start justify-end gap-2">
        <ExportButtons formats={["CSV", "TSV", "TXT", "PDF", "DOCX"]} disabled={!entries.length || !!errors.length} build={build}/>
        <button disabled={!entries.length} onClick={() => { if (clear) { setEntries([]); setClear(false); } else setClear(true); }}>{clear ? "Confirm Clear" : "Clear"}</button>
        {clear && <button onClick={() => setClear(false)}>Cancel</button>}
      </div>
    </Panel>
  </TextWorkspace>;
}
