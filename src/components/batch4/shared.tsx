"use client";
import { useState, type ReactNode } from "react";

export const button = "text-action border border-control hover:bg-hover disabled:opacity-50";
export const primary = "text-action bg-accent text-surface hover:underline disabled:opacity-50";
export const field = "tool-field w-full";
export function Panel({ title, children }: { title?: string; children: ReactNode }) {
  return <section className="panel mb-4 grid min-w-0 gap-4 p-4 sm:p-5">{title && <h2 className="text-lg font-semibold">{title}</h2>}{children}</section>;
}
export function Select({ label, value, options, onChange }: { label: string; value: string; options: readonly string[]; onChange: (v: string) => void }) {
  return <label className="grid min-w-0 gap-1 text-sm font-medium">{label}
    <select className={field} value={value} onChange={e => onChange(e.target.value)}>
      {options.map(o => <option key={o}>{o}</option>)}
    </select>
  </label>;
}
export function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" className="size-5 accent-accent" checked={checked} onChange={e => onChange(e.target.checked)} />{label}</label>;
}
export function CopyButton({ value, label = "Copy" }: { value: string; label?: string }) {
  const [status, setStatus] = useState("");
  return <span className="inline-flex flex-wrap items-center gap-2"><button className={button} disabled={!value} onClick={async () => {
    try { await navigator.clipboard.writeText(value); setStatus("Copied."); }
    catch { setStatus("Clipboard unavailable. Select and copy the result."); }
  }}>{label}</button><small role="status">{status}</small></span>;
}
export function message(error: unknown) { return error instanceof Error ? error.message : "The operation failed."; }
