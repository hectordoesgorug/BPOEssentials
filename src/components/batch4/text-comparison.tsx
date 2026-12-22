"use client";
import { ClearButton } from "@/components/clear-button";

import { useEffect, useRef, useState } from "react";
import type { Comparison, Granularity } from "@/lib/text-comparison";
import { textLimit } from "@/lib/text-limits";
import { displayRows } from "@/lib/comparison-display";
import { download } from "@/components/workbench";
import { Segmented } from "@/components/segmented";
import { button, Panel, Check, CopyButton, message } from "./shared";

export function TextComparison() {
  const [original, setOriginal] = useState(""), [modified, setModified] = useState("");
  const [granularity, setGranularity] = useState<Granularity>("Line");
  const [view, setView] = useState("Side by side");
  const [ignoreWhitespace, setWhitespace] = useState(false), [ignoreCase, setCase] = useState(false), [hide, setHide] = useState(false);
  const [result, setResult] = useState<Comparison | null>(null), [status, setStatus] = useState(""), [busy, setBusy] = useState(false);
  const [cancelled, setCancelled] = useState(false);
  const worker = useRef<Worker | null>(null), timer = useRef<ReturnType<typeof setTimeout> | null>(null), revision = useRef(0);
  function release() {
    worker.current?.terminate(); worker.current = null;
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }
  function invalidate() {
    revision.current++; release(); setBusy(false); setResult(null); setStatus(""); setCancelled(false);
  }
  useEffect(() => {
    if (!original || !modified || cancelled) return;
    const debounce = setTimeout(() => {
      setBusy(true);
      try {
        const current = new Worker(new URL("../../lib/text-comparison.worker.ts", import.meta.url), { type: "module" });
        worker.current = current;
        const finish = () => {
          if (worker.current !== current) return false;
          release(); setBusy(false); return true;
        };
        current.onmessage = (e: MessageEvent<{ result?: Comparison; error?: string }>) => {
          if (finish()) { setResult(e.data.result ?? null); setStatus(e.data.error ?? "Comparison complete."); }
        };
        current.onerror = () => { if (finish()) setStatus("Comparison worker failed."); };
        timer.current = setTimeout(() => { if (finish()) setStatus("Comparison timed out."); }, 6000);
        current.postMessage({ original, modified, options: { granularity, ignoreWhitespace, ignoreCase } });
      } catch (error) { release(); setBusy(false); setStatus(message(error)); }
    }, 300);
    return () => { clearTimeout(debounce); release(); };
  }, [original, modified, granularity, ignoreWhitespace, ignoreCase, cancelled]);
  function edit(which: "original" | "modified", value: string) {
    if (value === (which === "original" ? original : modified)) return;
    if (value.length > textLimit) { setStatus("Edit rejected. Limit 200,000 UTF-16 units."); return; }
    invalidate(); (which === "original" ? setOriginal : setModified)(value);
  }
  async function importFile(which: "original" | "modified", file?: File) {
    if (!file) return;
    const request = ++revision.current;
    try {
      if ((!file.name.toLowerCase().endsWith(".txt") && file.type !== "text/plain") || file.size > textLimit * 4) throw new Error("Choose a plain text file within the input limit.");
      const value = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
      if (value.includes("\0") || value.length > textLimit) throw new Error("The file exceeds the limit or contains binary data.");
      if (request === revision.current) edit(which, value);
    } catch (error) { if (request === revision.current) setStatus(message(error)); }
  }
  async function paste(which: "original" | "modified") {
    const request = ++revision.current;
    try { const value = await navigator.clipboard.readText(); if (request === revision.current) edit(which, value); }
    catch { if (request === revision.current) setStatus("Clipboard unavailable. Paste into the text field."); }
  }
  const rows = result ? displayRows(result.changes).filter(r => !hide || r.changed) : [];
  const copyText = rows.flatMap(r => r.changed
    ? [r.left && "- " + r.left.parts.map(p => p.text).join(""), r.right && "+ " + r.right.parts.map(p => p.text).join("")].filter(Boolean)
    : ["  " + (r.left?.parts.map(p => p.text).join("") ?? "")]).join("\n");
  function renderLine(line: NonNullable<typeof rows[number]["left"]> | undefined, sign: string) {
    return line && <><span className="text-muted-foreground">{line.number} {line.changed ? sign : " "} </span>
      {line.parts.map((part, i) => <span key={i} className={part.kind === "added" ? "text-success" : part.kind === "removed" ? "text-error" : ""}>{part.text.replace(/\r/g, "")}</span>)}</>;
  }
  return <>
    <Panel title="Comparison settings">
      <div className="grid gap-3 sm:grid-cols-2">
        <Segmented label="Compare by" value={granularity} options={["Line", "Word", "Character"]} onChange={v => { invalidate(); setGranularity(v); }} />
        <Segmented label="View" value={view} options={["Side by side", "Unified"]} onChange={setView} />
      </div>
      <div className="flex flex-wrap gap-4">
        <Check label="Ignore whitespace" checked={ignoreWhitespace} onChange={v => { invalidate(); setWhitespace(v); }} />
        <Check label="Ignore case" checked={ignoreCase} onChange={v => { invalidate(); setCase(v); }} />
        <Check label="Hide unchanged" checked={hide} onChange={setHide} />
      </div>
      {busy && <button className={button + " justify-self-start"} onClick={() => { release(); setBusy(false); setResult(null); setCancelled(true); setStatus("Comparison cancelled."); }}>Cancel</button>}
      <p role="status" className="text-sm text-muted-foreground">{busy ? "Comparing…" : status}</p>
    </Panel>
    <Panel>
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold">Text inputs</h2>
        <div className="flex flex-wrap gap-2">
          <button className={button} onClick={() => { if (original === modified) return; invalidate(); setOriginal(modified); setModified(original); }}>Swap</button>
          <ClearButton description={"Clear both texts and comparison results."} className={button} onClick={() => { if (!original && !modified) return; invalidate(); setOriginal(""); setModified(""); }}>Clear</ClearButton>
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {(["original", "modified"] as const).map(which => <div key={which} className="grid min-w-0 gap-2">
          <label className="font-medium" htmlFor={which}>{which === "original" ? "Original text" : "Modified text"}</label>
          <textarea id={which} className="text-editor" value={which === "original" ? original : modified} onChange={e => edit(which, e.target.value)} spellCheck={false} />
          <div className="flex flex-wrap items-center gap-2">
            <button className={button} onClick={() => paste(which)}>Paste {which}</button>
            <label className={button + " focus-within:outline-2 focus-within:outline-accent"}>Import {which}<input className="sr-only" type="file" accept=".txt,text/plain" onChange={e => { void importFile(which, e.target.files?.[0]); e.target.value = ""; }} /></label>
          </div>
        </div>)}
      </div>
    </Panel>
    {result && <Panel title="Comparison result">
      <p>Added lines {result.counts.added} · Removed lines {result.counts.removed} · Unchanged lines {result.counts.unchanged}</p>
      <div className="flex flex-wrap gap-2"><CopyButton value={copyText} label="Copy result" />
        <button className={button} onClick={() => download("comparison.diff", result.patch, "text/plain")}>Download patch</button></div>
      <div className="max-h-[32rem] overflow-auto rounded-lg border font-mono text-sm">
        {rows.map((r, index) => view === "Side by side" ?
          <div key={index} className="grid grid-cols-2 border-b last:border-0">
            <div className="min-w-0 border-r p-2 whitespace-pre-wrap break-words">{renderLine(r.left, "−")}</div>
            <div className="min-w-0 p-2 whitespace-pre-wrap break-words">{renderLine(r.right, "+")}</div>
          </div> :
          <div key={index} className="border-b last:border-0">
            {r.changed ? <>{r.left && <div className="p-2 whitespace-pre-wrap break-words">{renderLine(r.left, "−")}</div>}
              {r.right && <div className="p-2 whitespace-pre-wrap break-words">{renderLine(r.right, "+")}</div>}</> :
              <div className="p-2 whitespace-pre-wrap break-words">{renderLine(r.left, " ")}</div>}
          </div>)}
        {!rows.length && <p className="p-3">{hide ? "No changed lines." : "No text to compare."}</p>}
      </div>
    </Panel>}
  </>;
}
