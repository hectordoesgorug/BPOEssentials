"use client";
import { useState, type ReactNode } from "react";
import { IconCopy } from "./batch1/polish-controls";

export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`workbench panel mb-5 grid min-w-0 gap-4 p-4 sm:p-6 ${className}`}>{children}</section>;
}
export function Copy({ value, label = "Copy" }: { value: string; label?: string }) {
  const visibleLabel = ["Copy Report", "Copy content", "Copy result", "Copy conversion", "Copy summary", "Copy plain text", "Copy sampled HEX"].includes(label) ? "Copy" : label;
  return <IconCopy value={value} label={label} visibleLabel={visibleLabel} />;
}
export function download(name: string, value: string, type: string) {
  const url = URL.createObjectURL(new Blob([value], { type: type + ";charset=utf-8" }));
  try {
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
  }
  finally { window.setTimeout(() => URL.revokeObjectURL(url), 30000); }
}
export function Days({ days, change }: { days: number[]; change: (next: number[]) => void }) {
  return <div className="actions">
    {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((name, i) =>
      <button
        key={name}
        aria-label={["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"][i]}
        aria-pressed={days.includes(i + 1)}
        onClick={() => change(days.includes(i + 1) ? days.filter(d => d !== i + 1) : [...days, i + 1])}>{name}
      </button>)}
  </div>;
}
export function attempt<T>(run: () => T) {
  try { return { value: run(), error: "" }; }
  catch (e) { return { value: undefined, error: e instanceof Error ? e.message : "Check your inputs." }; }
}
export function Calculate({ run, render }: { run: () => string; render?: (value: string) => ReactNode }) {
  const [result, set] = useState({ value: "" as string | undefined, error: "" });
  return <><div className="actions">
    <button className="primary" onClick={() => set(attempt(run))}>Calculate</button>
    {result.value && <Copy label="Copy summary" value={result.value} />}
  </div>
    {result.error && <p role="alert" className="text-error">{result.error}</p>}
    {result.value && <output className={render ? "" : "summary"}>{render ? render(result.value) : result.value}</output>}</>;
}
