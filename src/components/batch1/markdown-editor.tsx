"use client";
import { useRef, useState } from "react";
import { Download } from "lucide-react";
import { TextWorkspace } from "@/components/text-workspace";
import { Panel, Copy, download } from "@/components/workbench";
import { downloadFile } from "@/lib/batch3/files";
import { useToolReset } from "@/components/batch4/use-tool-reset";
import { plainMarkdown } from "@/lib/batch1/markdown";
import { FormattingBar, MarkdownPreview, useFormatting } from "./markdown-view";
import { SourceControls } from "./source";
export default function MarkdownEditor(){
  const [source,setSource]=useState(""),[menu,setMenu]=useState(false),[busy,setBusy]=useState(false),[status,setStatus]=useState("");
  const version=useRef(0);
  function change(v:string){version.current++;setSource(v);setStatus("");setBusy(false);}
  const input=useRef<HTMLTextAreaElement>(null);
  const editor=useFormatting(source,change,input);
  useToolReset("markdown-editor",()=>{change("");setMenu(false);});
  async function exportFile(type:"TXT"|"MD"|"PDF"|"DOCX"){
    const id=++version.current;setMenu(false);setStatus("");setBusy(true);
    try{
      if(type==="TXT"||type==="MD")download("document."+type.toLowerCase(),type==="TXT"?plainMarkdown(source):source,"text/plain");
      else{
        const mod=await import("@/lib/batch1/markdown-export");
        const file=await (type==="PDF"?mod.exportPdf(source):mod.exportDocx(source));
        if(id!==version.current)return;
        downloadFile({name:"document."+type.toLowerCase(),file});
      }
      if(id===version.current)setStatus("Download started.");
    }catch(e){if(id===version.current)setStatus(e instanceof Error?e.message:"Export failed. Try again.");}
    finally{if(id===version.current)setBusy(false);}
  }
  return <TextWorkspace id="markdown-editor"><div className="grid items-start gap-4 lg:grid-cols-2">
    <Panel><h2>Text</h2>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <FormattingBar apply={editor.apply} insert={editor.insert}/>
        <SourceControls onChange={change} clear={()=>change("")}/>
      </div>
      <textarea ref={input} aria-label="Markdown source" className="text-editor batch1-editor" maxLength={200000} placeholder="Write Markdown here…" value={source} onChange={e=>change(e.target.value)}/>
    </Panel>
    <Panel><div className="flex flex-wrap items-center justify-between gap-2"><h2>Preview</h2>
      <div className="flex items-center gap-2"><Copy value={plainMarkdown(source)}/>
        <div className="relative" onKeyDown={e=>{if(e.key==="Escape")setMenu(false);}}>
          <button aria-label="Download format" aria-expanded={menu} disabled={!source||busy} onClick={()=>setMenu(!menu)}><Download size={18}/></button>
          {menu&&<div className="absolute right-0 z-20 grid rounded border border-control bg-surface p-1">{(["TXT","MD","PDF","DOCX"] as const).map(t=><button key={t} onClick={()=>void exportFile(t)}>{t}</button>)}</div>}
        </div></div></div>
      {source?<MarkdownPreview value={source}/>:<p className="text-muted-foreground">Your preview will appear here.</p>}
      <p role="status">{busy?"Preparing download…":status}</p>
      <small>PDF exports use rendered page images. DOCX preserves editable text and supported formatting.</small>
    </Panel>
  </div></TextWorkspace>;
}
