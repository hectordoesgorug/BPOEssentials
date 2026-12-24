"use client";
import { useRef, useState } from "react";
import { FormattingBar, MarkdownPreview, useFormatting } from "./batch1/markdown-view";
export function FormattedNote({value}:{value:string}) {
  return <div className="rounded border p-3"><MarkdownPreview value={value}/></div>;
}
export function NoteBody({value,onChange}:{value:string;onChange:(v:string)=>void}){
  const [preview,setPreview]=useState(false);
  const input=useRef<HTMLTextAreaElement>(null);
  const editor=useFormatting(value,onChange,input);
  return <div className="grid gap-2">
    <div className="flex flex-wrap gap-2">
      {!preview&&<FormattingBar apply={editor.apply} insert={editor.insert}/>}
      <button type="button" onClick={()=>setPreview(!preview)}>{preview?"Edit note":"Preview"}</button>
    </div>
    {preview?<div aria-label="Formatted note preview" className="min-h-72"><FormattedNote value={value}/></div>:
      <label>Note body<textarea ref={input} className="h-72" maxLength={200000} value={value} onChange={e=>onChange(e.target.value)}/></label>}
    <small>Use # or ## for headings, **bold**, *italic*, ++underline++ and - for bullets. Formatting remains in the text.</small>
  </div>;
}
