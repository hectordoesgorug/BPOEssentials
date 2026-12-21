"use client";
import { useLayoutEffect, useRef, useState } from "react";
import { formatNote, inlineNote, type Format } from "@/lib/note-markdown";

function Inline({ text }: { text: string }) {
  return <>{inlineNote(text).map((part, i) => part.style === "bold" ? <strong key={i}>{part.text}</strong> :
    part.style === "bold-italic" ? <strong key={i}><em>{part.text}</em></strong> :
    part.style === "italic" ? <em key={i}>{part.text}</em> :
      part.style === "underline" ? <u key={i}>{part.text}</u> : <span key={i}>{part.text}</span>)}</>;
}

export function FormattedNote({value}:{value:string}) {
  return <div className="rounded border p-3 whitespace-pre-wrap break-words">
    {value.split("\n").map((line, i) => line.startsWith("# ") ? <h2 key={i} className="text-2xl font-bold"><Inline text={line.slice(2)}/></h2> :
      line.startsWith("## ") ? <h3 key={i} className="text-xl font-semibold"><Inline text={line.slice(3)}/></h3> :
        /^[-*] /.test(line) ? <div key={i} className="pl-4">• <Inline text={line.slice(2)}/></div> :
          <div key={i}>{line ? <Inline text={line}/> : <br/>}</div>)}
  </div>;
}

export function NoteBody({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [preview, setPreview] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const selection = useRef<{ start: number; end: number } | null>(null);
  useLayoutEffect(() => {
    if (selection.current && input.current) {
      input.current.focus();
      input.current.setSelectionRange(selection.current.start, selection.current.end);
      selection.current = null;
    }
  });
  function apply(format: Format) {
    if (!input.current) return;
    const result = formatNote(value, input.current.selectionStart, input.current.selectionEnd, format);
    if (result.value.length > 200000) return;
    selection.current = result;
    onChange(result.value);
  }
  const controls: [Format, string, string][] = [["h1", "H1", "Heading 1"], ["h2", "H2", "Heading 2"],
    ["normal", "Aa", "Normal text"], ["bold", "B", "Bold"], ["italic", "I", "Italic"],
    ["underline", "U", "Underline"], ["bullets", "Bullets", "Bulleted list"]];
  return <div className="grid gap-2">
    <div className="flex flex-wrap gap-2">
      {!preview && <div role="toolbar" aria-label="Note formatting" className="flex flex-wrap gap-1">
        {controls.map(([format, label, title]) => <button key={format} type="button" title={title} aria-label={title}
          onMouseDown={e => e.preventDefault()} onClick={() => apply(format)}>{label}</button>)}
      </div>}
      <button type="button" onClick={() => setPreview(!preview)}>{preview ? "Edit note" : "Preview"}</button>
    </div>
    {preview ? <div aria-label="Formatted note preview" className="min-h-72"><FormattedNote value={value}/></div> :
      <label>Note body<textarea ref={input} className="h-72" maxLength={200000} value={value} onChange={e => onChange(e.target.value)}/></label>}
    <small>Use # or ## for headings, **bold**, *italic*, ++underline++ and - for bullets. Formatting remains in the text.</small>
  </div>;
}
