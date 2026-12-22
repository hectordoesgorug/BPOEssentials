"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { downloadFile } from "@/lib/batch3/files";

export function ExportButtons({ formats, build, disabled = false, name = "export" }: {
  formats: readonly string[]; build: (format: string) => Promise<Blob> | Blob; disabled?: boolean; name?: string;
}) {
  const [menu, setMenu] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState("");
  const trigger = useRef<HTMLButtonElement>(null), items = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { if (menu) items.current?.querySelector("button")?.focus(); }, [menu]);
  async function save(format: string) {
    setMenu(false); setBusy(true); setError("");
    try { downloadFile({ name: name + "." + format.toLowerCase(), file: await build(format) }); }
    catch (e) { setError(e instanceof Error ? e.message : "Export failed."); }
    finally { setBusy(false); }
  }
  return <div className="grid justify-items-end gap-2">
    <div className="relative flex" onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setMenu(false); }}
      onKeyDown={e => {
        if (e.key === "Escape") { setMenu(false); trigger.current?.focus(); }
        if (!menu || !["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
        e.preventDefault();
        const buttons = Array.from(items.current?.querySelectorAll("button") ?? []);
        const i = buttons.indexOf(document.activeElement as HTMLButtonElement);
        buttons[e.key === "Home" ? 0 : e.key === "End" ? buttons.length - 1 : (i + (e.key === "ArrowDown" ? 1 : -1) + buttons.length) % buttons.length]?.focus();
      }}>
      <div className="inline-flex overflow-hidden rounded-lg border border-control">
      <button className="border-0 rounded-none" disabled={disabled || busy} onClick={() => void save(formats[0])}>Download {formats[0]}</button>
      {formats.length > 1 && <button ref={trigger} aria-label="Download format" aria-haspopup="menu" aria-expanded={menu}
        className="rounded-none border-0 border-l border-control" disabled={disabled || busy} onClick={() => setMenu(!menu)}>▾</button>}
      </div>
      {menu && <div ref={items} role="menu" className="batch1-download-menu">{formats.slice(1).map(f =>
        <button key={f} role="menuitem" onClick={() => { trigger.current?.focus(); void save(f); }}>{f}</button>)}</div>}
    </div>
    {error && <p role="alert">{error}</p>}
  </div>;
}

export async function documentExport(format: string, lines: string[]) {
  if (format === "DOCX") {
    const { Document, Packer, Paragraph } = await import("docx");
    return Packer.toBlob(new Document({ sections: [{ children: lines.map(text => new Paragraph({ text })) }] }));
  }
  const { exportPdf } = await import("@/lib/batch1/markdown-export");
  return exportPdf(lines.join("\n"), true);
}
