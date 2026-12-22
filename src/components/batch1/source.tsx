"use client";
import { ClearButton } from "@/components/clear-button";

import { useRef, useState } from "react";
import { Upload, RotateCcw } from "lucide-react";
import { readSource, textLimit } from "@/lib/batch1/source";

export function SourceControls({onChange,clear}:{onChange:(v:string)=>void;clear:()=>void}) {
  const input=useRef<HTMLInputElement>(null), request=useRef(0);
  const [error,setError]=useState("");
  return <div className="flex flex-wrap items-center gap-2">
    <label className="icon-button cursor-pointer" title="Upload text"><Upload size={18} aria-hidden/>
      <input ref={input} className="sr-only" type="file" accept=".txt,.md,.json" aria-label="Upload text" onChange={async e=>{
        const file=e.target.files?.[0];e.target.value="";if(!file)return;
        const id=++request.current;setError("");
        try {const text=await readSource(file);if(id===request.current)onChange(text);}
        catch(err){if(id===request.current)setError(err instanceof Error?err.message:"Import failed.");}
      }}/></label>
    <ClearButton description={"Clear the source text. Keep the workspace settings."} type="button" className="text-action text-muted-foreground hover:bg-hover" onClick={()=>{request.current++;setError("");clear();}}><RotateCcw size={16} aria-hidden/> Clear</ClearButton>
    {error&&<span role="alert" className="text-error">{error}</span>}
  </div>;
}
export function SourceArea({value,onChange}:{value:string;onChange:(v:string)=>void}) {
  return <textarea aria-label="Text" className="text-editor batch1-editor" maxLength={textLimit} placeholder="Type or paste text here…" value={value} onChange={e=>onChange(e.target.value)}/>;
}
