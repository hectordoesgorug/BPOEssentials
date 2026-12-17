"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Segmented } from "../segmented";
import { Copy, Panel } from "../workbench";
import { Picker, JobStatus, useJob } from "../batch3/shared";
import { openPdf, renderPage } from "@/lib/batch3/pdf-client";
import { pdfLimits } from "@/lib/batch3/pdf-limits";
import { dispose } from "@/lib/batch3/images";
import { checkFiles, downloadFile, extensionParts, mobileLayout, numbered } from "@/lib/batch3/files";
import { pdfWork } from "@/lib/batch3/pdf-client";
import { formatBytes } from "@/lib/device-information";
import { appearanceDocx, blockText, editableDocx, extractWord, type TextBlock } from "@/lib/batch4/pdf-word";
import { useToolReset } from "./use-tool-reset";

type Source={file:File;pages:number;features:string[]};

function PagePreview({file,page,dpi,limits,label}:{file:Blob;page:number;dpi?:number;limits:ReturnType<typeof pdfLimits>;label:string}) {
  const canvas=useRef<HTMLCanvasElement>(null),[error,setError]=useState(""),[loading,setLoading]=useState(true);
  useEffect(()=>{
    const controller=new AbortController(),c=canvas.current!;
    void (async()=>{
      const handle=await openPdf(file,controller.signal);
      try{
        const p=await handle.pdf.getPage(page),base=p.getViewport({scale:1});
        const scale=dpi?dpi/72:Math.min(1.5,650/Math.max(base.width,base.height));
        await renderPage(p,c,p.getViewport({scale}),limits,controller.signal,1);
        if(!controller.signal.aborted)setLoading(false);
      }finally{await handle.close();}
    })().catch(e=>{if(!controller.signal.aborted){setError(e instanceof Error?e.message:"Preview failed.");setLoading(false);}});
    return ()=>{controller.abort();dispose(c);};
  },[file,page,dpi,limits]);
  return <div className="min-w-0">
    {loading&&<p role="status">Loading preview…</p>}
    {error&&<p role="alert">{error}</p>}
    <canvas ref={canvas} role="img" aria-label={label} className="mx-auto block h-auto max-w-full bg-white shadow-sm" hidden={loading||!!error}/>
  </div>;
}

export function PdfToWord() {
  const job=useJob(),jobRef=useRef(job),[mobile,setMobile]=useState(false);
  useEffect(()=>{jobRef.current=job;});
  const [source,setSource]=useState<Source>();
  const [mode,setMode]=useState<"Editable Text"|"Preserve Appearance">("Editable Text");
  const [dpi,setDpi]=useState(150),[pages,setPages]=useState(true),[ack,setAck]=useState(false);
  const [blocks,setBlocks]=useState<TextBlock[]>(),[missing,setMissing]=useState<number[]>([]);
  const [text,setText]=useState(""),[result,setResult]=useState<Blob>(),[ready,setReady]=useState(false);
  const [paused,setPaused]=useState(false),[attempt,setAttempt]=useState(0),[page,setPage]=useState(1),[editing,setEditing]=useState(false);
  useEffect(()=>{const update=()=>setMobile(mobileLayout());update();window.addEventListener("resize",update);return ()=>window.removeEventListener("resize",update);},[]);
  const limits=useMemo(()=>pdfLimits(mobile),[mobile]);
  function clear(){setBlocks(undefined);setMissing([]);setText("");setResult(undefined);setReady(false);setEditing(false);}
  function reset(){job.reset();clear();setSource(undefined);setMode("Editable Text");setDpi(150);setPages(true);setAck(false);setPaused(false);setPage(1);}
  useToolReset("pdf-to-word-converter",reset);
  useEffect(()=>{
    if(!source||!ack||paused)return;
    const controller=new AbortController();
    const timer=window.setTimeout(()=>{
      const current=jobRef.current;current.reset();clear();
      void current.run(async(signal,report)=>{
        const combined=AbortSignal.any([signal,controller.signal]);
        return mode==="Editable Text"
          ?{kind:"text" as const,...await extractWord(source.file,limits,combined,report)}
          :{kind:"image" as const,blob:await appearanceDocx(source.file,dpi,limits,mobile,combined,report)};
      },v=>{
        if(v.kind==="text"){setBlocks(v.blocks);setMissing(v.missing);setText(blockText(v.blocks,pages));}
        else setResult(v.blob);
        setReady(true);
      });
    },250);
    return ()=>{window.clearTimeout(timer);controller.abort();};
  // The job is owned by this conversion until its inputs change.
  },[source,ack,paused,attempt,mode,dpi,pages,limits,mobile]);
  function load(files:File[]){
    if(source&&!window.confirm("Replace the current PDF and conversion?"))return;
    job.reset();setPaused(true);
    void job.run(async(signal,report)=>{
      checkFiles(files,1,limits.input,limits.total);
      const {counts,features}=await pdfWork({kind:"inspect",files,limits,readOnly:true,raster:true},signal,report);
      return {file:files[0],pages:counts[0],features:features?.[0]?Object.entries(features[0]).filter(([,v])=>v).map(([k])=>k):[]};
    },v=>{clear();setSource(v);setAck(false);setPage(1);setPaused(false);});
  }
  function cancel(){setPaused(true);job.cancel();}
  function retry(){setPaused(false);setAttempt(n=>n+1);}
  function exportDocx(){
    if(!blocks)return;
    void job.run(async signal=>{
      const blob=await editableDocx(text,blocks,pages,signal);
      if(blob.size>limits.output)throw Error("The Word document exceeds the output limit.");
      return blob;
    },setResult);
  }
  const name=source?numbered(extensionParts(source.file.name)[0],"-converted",".docx"):"converted.docx";
  const original=blocks?blockText(blocks,pages):"";
  const edited=text!==original;
  const visible=blocks?.filter(b=>b.page===page)??[];
  const editedPage=pages?text.split("\f")[page-1]?.trim()??"":text;
  return <>
    <Panel>
      <Picker label="PDF document" accept=".pdf,application/pdf" onFiles={load}/>
      {source&&<p className="break-all">{source.file.name} · {formatBytes(source.file.size)} · {source.pages} pages</p>}
      <Segmented label="Conversion mode" options={["Editable Text","Preserve Appearance"]} value={mode}
        onChange={v=>{setMode(v);setAck(false);setPaused(false);setResult(undefined);setReady(false);}}/>
      {mode==="Editable Text"?<>
        <p className="text-sm text-muted-foreground">Reading order may be ambiguous. Columns, tables, equations and mixed formatting can change.</p>
        <label className="check"><input type="checkbox" checked={pages} onChange={e=>{setPages(e.target.checked);setPaused(false);setResult(undefined);}}/> Preserve page breaks</label>
      </>:<>
        <Segmented label="Resolution" options={["96 DPI","150 DPI","200 DPI"]} value={dpi+" DPI"}
          onChange={v=>{setDpi(parseInt(v));setPaused(false);setResult(undefined);}}/>
        <p className="text-sm text-muted-foreground">Pages become images in Word. Text within them is not directly editable.</p>
      </>}
      {source&&<section className="grid gap-2 rounded-xl border border-error/60 bg-error/5 p-3">
        <h3 className="font-semibold text-error">Feature loss warning</h3>
        <p>Conversion creates a new document. Links, forms, annotations, signatures and Content Credentials may be lost.</p>
        {!!source.features.length&&<p>Detected features · {source.features.join(", ")}</p>}
        <label className="check"><input type="checkbox" checked={ack} onChange={e=>{setAck(e.target.checked);setPaused(false);}}/> I acknowledge possible feature loss.</label>
      </section>}
      {job.busy?<button onClick={cancel}>Cancel</button>:<JobStatus job={job}/>}
      {source&&ack&&(paused||job.error)&&<button onClick={retry}>Retry conversion</button>}
    </Panel>
    <div className="grid min-w-0 gap-4 md:grid-cols-2">
      <Panel className="content-start">
        <h2 className="text-lg font-semibold">Original PDF</h2>
        {source?<><p className="break-all">{source.file.name} · {source.pages} pages</p>
          <div className="actions"><button disabled={page<=1} onClick={()=>setPage(p=>p-1)}>Previous</button>
            <label>Page<select aria-label="Preview page" value={page} onChange={e=>setPage(Number(e.target.value))}>
              {Array.from({length:source.pages},(_,i)=><option key={i} value={i+1}>Page {i+1}</option>)}
            </select></label>
            <button disabled={page>=source.pages} onClick={()=>setPage(p=>p+1)}>Next</button></div>
          <PagePreview key={source.file.name+source.file.lastModified+page+String(mobile)} file={source.file} page={page} limits={limits} label="Original PDF page preview"/>
        </>:<p className="text-muted-foreground">Upload a PDF to preview its pages.</p>}
      </Panel>
      <Panel className="content-start">
        <h2 className="text-lg font-semibold">Word document preview</h2>
        <p className="text-sm text-muted-foreground">Approximate preview. Word pagination and formatting may differ.</p>
        {!ready&&<p role="status">{job.busy?"Converting…":paused?"Conversion paused. Retry when ready.":"Acknowledge feature loss to convert the PDF."}</p>}
        {ready&&mode==="Editable Text"&&blocks&&<>
          {!!missing.length&&<p role="alert">No extractable text on pages {missing.join(", ")}. Missing-text indicators are included.</p>}
          <div className="actions"><button onClick={()=>setEditing(v=>!v)}>{editing?"View document":"Edit text"}</button>
            <Copy value={text}/>
            <button onClick={()=>downloadFile({name:name.replace(/\.docx$/i,".txt"),file:new Blob([text.replace(/\f/gu,"\n")],{type:"text/plain"})})}>Download TXT</button>
            <button disabled={job.busy} onClick={exportDocx}>Generate DOCX</button>
          </div>
          {editing?<label>Edit converted text<textarea className="text-editor" value={text} onChange={e=>{setText(e.target.value);setResult(undefined);}}/></label>:
            <div className="max-h-[42rem] min-h-56 overflow-auto bg-white p-6 text-slate-900 shadow-sm" aria-label="Approximate Word document">
              {pages&&<p className="mb-4 border-b border-slate-200 pb-2 text-xs text-slate-600">Page {page} of {source?.pages}</p>}
              {edited?editedPage.split("\n").map((line,i)=><p className="mb-3" key={i}>{line||" "}</p>):
                (pages?visible:blocks).map((b,i)=>b.heading?<h3 className="mb-3 text-xl font-bold" key={i}>{b.text}</h3>:
                  <p className="mb-3 leading-relaxed" key={i}>{b.text}</p>)}
            </div>}
        </>}
        {ready&&mode==="Preserve Appearance"&&source&&<>
          <p className="text-sm text-muted-foreground">Page {page} · {dpi} DPI · Image-based text is not directly editable.</p>
          <PagePreview key={source.file.name+source.file.lastModified+page+dpi+String(mobile)} file={source.file} page={page} dpi={dpi} limits={limits} label="Word appearance page preview"/>
        </>}
        {result&&<><p>Word document ready · {formatBytes(result.size)}</p>
          <button className="primary" onClick={()=>downloadFile({name,file:result})}>Download DOCX</button></>}
      </Panel>
    </div>
  </>;
}
