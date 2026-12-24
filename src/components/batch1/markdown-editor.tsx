"use client";
import { useLayoutEffect, useRef, useState, type UIEvent } from "react";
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
  const preview=useRef<HTMLDivElement>(null), downloadButton=useRef<HTMLButtonElement>(null), menuRef=useRef<HTMLDivElement>(null);
  const expected=useRef<{source?:number;preview?:number}>({});
  useLayoutEffect(()=>{if(menu)menuRef.current?.querySelector("button")?.focus();},[menu]);
  function sync(event:UIEvent<HTMLElement>,side:"source"|"preview"){
    const origin=event.currentTarget, pending=expected.current[side];
    delete expected.current[side];
    if(pending!==undefined&&Math.abs(origin.scrollTop-pending)<2)return;
    if(!window.matchMedia("(min-width: 64rem)").matches)return;
    const target=side==="source"?preview.current:input.current;
    const range=origin.scrollHeight-origin.clientHeight, targetRange=target?target.scrollHeight-target.clientHeight:0;
    if(!target||range<=0||targetRange<=0)return;
    const top=Math.max(0,Math.min(targetRange,origin.scrollTop/range*targetRange));
    if(Math.abs(target.scrollTop-top)<1)return;
    expected.current[side==="source"?"preview":"source"]=top;
    target.scrollTop=top;
  }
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
  return <TextWorkspace id="markdown-editor"><div className="grid items-start gap-4 lg:grid-cols-2 lg:items-stretch">
    <Panel className="lg:row-span-3 lg:grid-rows-subgrid">
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-2">
        <FormattingBar apply={editor.apply} insert={editor.insert} compact/>
        <SourceControls onChange={change} clear={()=>change("")}/>
      </div>
      <textarea ref={input} aria-label="Markdown source" className="text-editor batch1-markdown-pane" maxLength={200000} placeholder="Write Markdown here…" value={source} onScroll={e=>sync(e,"source")} onChange={e=>change(e.target.value)}/>
    </Panel>
    <Panel className="lg:row-span-3 lg:grid-rows-subgrid"><div className="flex min-h-11 flex-wrap items-center justify-between gap-2"><h2>Preview</h2>
      <div className="flex items-center gap-2"><Copy value={plainMarkdown(source)}/>
        <div className="relative" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setMenu(false);}}
          onKeyDown={e=>{
            if(e.key==="Escape"){setMenu(false);downloadButton.current?.focus();}
            if(!menu||!["ArrowDown","ArrowUp","Home","End"].includes(e.key))return;
            e.preventDefault();const buttons=Array.from(menuRef.current?.querySelectorAll("button")??[]);
            const i=buttons.indexOf(document.activeElement as HTMLButtonElement);
            buttons[e.key==="Home"?0:e.key==="End"?buttons.length-1:(i+(e.key==="ArrowDown"?1:-1)+buttons.length)%buttons.length]?.focus();
          }}>
          <button ref={downloadButton} aria-label="Download format" aria-haspopup="menu" aria-expanded={menu} disabled={!source||busy} onClick={()=>setMenu(!menu)}
            onKeyDown={e=>{if(e.key==="ArrowDown"&&!menu){e.preventDefault();setMenu(true);}}}><Download size={18}/></button>
          {menu&&<div ref={menuRef} role="menu" aria-label="Download formats" className="batch1-download-menu">{(["TXT","MD","PDF","DOCX"] as const).map(t=><button role="menuitem" key={t} onClick={()=>{downloadButton.current?.focus();void exportFile(t);}}>{t}</button>)}</div>}
        </div></div></div>
      <div ref={preview} className="batch1-markdown-pane batch1-preview-pane" onScroll={e=>sync(e,"preview")}>
        {source?<MarkdownPreview value={source}/>:<p className="text-muted-foreground">Your preview will appear here.</p>}
      </div>
      <div><p role="status">{busy?"Preparing download…":status}</p>
      <small>PDF exports use rendered page images. DOCX preserves editable text and supported formatting.</small></div>
    </Panel>
  </div></TextWorkspace>;
}
