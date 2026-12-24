"use client";
import { ClearButton } from "@/components/clear-button";

import { useEffect, useRef, useState } from "react";
import { generateNumbers, passwordGroups, passwordSpace, entropyBits, parseEffWords, generatePassphrase, type GroupName, characterGroups } from "@/lib/secure-generation";
import { download } from "@/components/workbench";
import { button, primary, field, Panel, Select, Check, CopyButton, message } from "./shared";
import { Segmented } from "@/components/segmented";

export function NumberGenerator() {
  const [min, setMin] = useState("1"), [max, setMax] = useState("100"), [count, setCount] = useState("5");
  const [mode, setMode] = useState("Integer"), [places, setPlaces] = useState("2"), [unique, setUnique] = useState(false), [sort, setSort] = useState<"None" | "Ascending" | "Descending">("None");
  const [values, setValues] = useState<string[]>([]), [status, setStatus] = useState("");
  const [stale, setStale] = useState(false);
  function clear() { setStatus(""); setStale(values.length > 0); }
  function generate() {
    setStatus("");
    try { setValues(generateNumbers(min, max, mode === "Integer" ? 0 : Number(places), Number(count), unique, sort)); setStale(false); setStatus("Generated."); }
    catch (e) { setStatus(message(e) + (values.length ? " Previous results retained." : "")); }
  }
  return <>
    <Panel title="Number settings">
      <div className={"grid gap-2 " + (mode === "Decimal" ? "grid-cols-4" : "grid-cols-3")}>
        {([["Minimum", min, setMin], ["Maximum", max, setMax], ["Count", count, setCount]] as const).map(([label, value, setter]) =>
          <label key={label} className="grid min-w-0 gap-1 text-sm">{label}<input className={field + " min-w-0"} inputMode="decimal" value={value} onChange={e => { clear(); setter(e.target.value); }} /></label>)}
        {mode === "Decimal" && <Select label="Decimal places" value={places} options={["1", "2", "3", "4", "5", "6"]} onChange={v => { clear(); setPlaces(v); }} />}
      </div>
      <div className="flex flex-wrap gap-4">
        <Segmented label="Number type" value={mode} options={["Integer", "Decimal"]} onChange={v => { clear(); setMode(v); }} />
        <Segmented label="Sort" value={sort} options={["None", "Ascending", "Descending"]} onChange={v => { clear(); setSort(v as typeof sort); }} />
      </div>
      <Check label="Unique results" checked={unique} onChange={v => { clear(); setUnique(v); }} />
      <button className={primary + " justify-self-start"} onClick={generate}>Generate</button>
      <p role="status">{status}</p>
    </Panel>
    {values.length > 0 && <Panel title="Results"><div aria-label="Generated numbers" className={"grid max-h-80 gap-2 overflow-auto rounded-xl border border-accent bg-selected p-4 text-accent " + (values.length === 1 ? "text-center text-5xl font-bold" : "grid-cols-[repeat(auto-fit,minmax(7rem,1fr))] text-xl font-bold")}>{values.map((value, i) => <span key={i} className="break-all tabular-nums">{value}</span>)}</div>
      {stale && <p role="status">Previous results. Generate again to copy or download.</p>}
      <div className="flex flex-wrap gap-2"><CopyButton value={stale ? "" : values.join("\n")} /><button className={button} disabled={stale} onClick={() => download("random-numbers.txt", values.join("\n"), "text/plain")}>Download TXT</button></div>
    </Panel>}
  </>;
}

export function PasswordGenerator() {
  const [mode, setMode] = useState("Password"), [length, setLength] = useState("20"), [words, setWords] = useState("6"), [pin, setPin] = useState("6"), [count, setCount] = useState("1");
  const [selected, setSelected] = useState<GroupName[]>(["Lowercase", "Uppercase", "Digits", "Symbols"]);
  const [symbols, setSymbols] = useState(characterGroups.Symbols), [exclude, setExclude] = useState("");
  const [ambiguous, setAmbiguous] = useState(false), [required, setRequired] = useState(true);
  const [results, setResults] = useState<string[]>([]), [entropy, setEntropy] = useState(0), [status, setStatus] = useState(""), [busy, setBusy] = useState(false);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  function clear() { request.current?.abort(); request.current = null; setBusy(false); setResults([]); setStatus(""); }
  async function generate() {
    clear();
    const controller = new AbortController(); request.current = controller; setBusy(true);
    try {
      const n = Number(count);
      if (!Number.isInteger(n) || n < 1 || n > 20) throw new Error("Count must be between 1 and 20.");
      let output: string[], bits: number;
      if (mode === "Passphrase") {
        const wordCount = Number(words);
        if (!Number.isInteger(wordCount) || wordCount < 1 || wordCount > 12) throw new Error("Use 1 to 12 words.");
        const response = await fetch("/data/eff-large-wordlist.txt", { signal: controller.signal, cache: "force-cache" });
        if (!response.ok) throw new Error("Could not load the local word list.");
        const list = parseEffWords(await response.text());
        output = Array.from({ length: n }, () => generatePassphrase(list, wordCount));
        bits = wordCount * Math.log2(7776);
      } else {
        const size = Number(mode === "PIN" ? pin : length);
        if (mode === "PIN" && (!Number.isInteger(size) || size < 1 || size > 12)) throw new Error("Use 1 to 12 digits.");
        const groups = mode === "PIN" ? [Array.from(characterGroups.Digits)] : passwordGroups(selected, symbols, exclude, ambiguous);
        const space = passwordSpace(groups, size, mode === "Password" && required);
        bits = entropyBits(space.total);
        output = Array.from({ length: n }, () => space.sample());
      }
      if (!controller.signal.aborted) { setResults(output); setEntropy(bits); setStatus("Generated."); }
    } catch (e) { if (!controller.signal.aborted) setStatus(message(e)); }
    finally { if (request.current === controller) { setBusy(false); request.current = null; } }
  }
  return <>
    <Panel title="Generation settings">
      <div className="grid gap-3 sm:grid-cols-3">
        <Segmented label="Mode" value={mode} options={["Password", "Passphrase", "PIN"]} onChange={v => { clear(); setMode(v); }} />
        <label className="grid gap-1">{mode === "Passphrase" ? "Word count" : mode === "PIN" ? "Digits" : "Length"}
          <input className={field} type="number" min={1} max={mode === "Passphrase" || mode === "PIN" ? 12 : 128}
            value={mode === "Passphrase" ? words : mode === "PIN" ? pin : length}
            onChange={e => { clear(); (mode === "Passphrase" ? setWords : mode === "PIN" ? setPin : setLength)(e.target.value); }} /></label>
        <label className="grid gap-1">Results<input className={field} type="number" min={1} max={20} value={count} onChange={e => { clear(); setCount(e.target.value); }} /></label>
      </div>
      {mode === "Password" && <>
        <fieldset><legend className="font-medium">Character types</legend><div className="flex flex-wrap gap-4">
          {(Object.keys(characterGroups) as GroupName[]).map(group => <Check key={group} label={group} checked={selected.includes(group)}
            onChange={v => { clear(); setSelected(s => v ? [...s, group] : s.filter(x => x !== group)); }} />)}
        </div></fieldset>
        <div className="grid gap-3 sm:grid-cols-2"><label className="grid gap-1">Custom symbols<input className={field} value={symbols} onChange={e => { clear(); setSymbols(e.target.value); }} /></label>
        <label className="grid gap-1">Exclude characters<input className={field} value={exclude} onChange={e => { clear(); setExclude(e.target.value); }} /></label></div>
        <Check label="Avoid visually ambiguous characters" checked={ambiguous} onChange={v => { clear(); setAmbiguous(v); }} />
        <Check label="Require each selected type" checked={required} onChange={v => { clear(); setRequired(v); }} />
      </>}
      {mode === "Passphrase" && <p className="text-sm text-muted-foreground">Independent selections from the Electronic Frontier Foundation Long Wordlist, separated by hyphens.</p>}
      <button className={primary + " justify-self-start"} disabled={busy} onClick={generate}>Generate</button>
      <p role="status">{busy ? "Loading local word list…" : status}</p>
    </Panel>
    {results.length > 0 && <Panel title="Generated credentials">
      <p className="text-sm text-muted-foreground">Estimated entropy per result {entropy.toFixed(1)} bits, assuming secure uniform randomness. Results are temporary.</p>
      <ul className="grid gap-2">{results.map((value, i) => <li key={i} className="flex flex-wrap items-center gap-2 rounded-lg border p-3">
        <code className="min-w-0 flex-1 break-all text-lg font-semibold sm:text-xl">{mode === "Password" ? Array.from(value).map((c, j) => <span key={j} className={/\p{L}/u.test(c) ? "text-foreground" : /\p{N}/u.test(c) ? "text-accent" : "text-success"}>{c}</span>) : value}</code><CopyButton value={value} />
      </li>)}</ul>
      <div className="flex flex-wrap gap-2"><button className={button} disabled={busy} onClick={generate}>Regenerate</button><ClearButton description={"Clear generated passwords and status. Keep generator settings."} className={button} onClick={clear}>Clear results</ClearButton></div>
    </Panel>}
  </>;
}
