"use client";
import { useEffect, useState } from "react";
import { Segmented } from "../segmented";
import { Copy, Panel } from "../workbench";
import { Picker, JobStatus, useJob } from "../batch3/shared";
import { pdfWork } from "@/lib/batch3/pdf-client";
import { pdfLimits } from "@/lib/batch3/pdf-limits";
import { checkFiles, downloadFile, extensionParts, mobileLayout, numbered } from "@/lib/batch3/files";
import { formatBytes } from "@/lib/device-information";
import { appearanceDocx, blockText, editableDocx, extractWord, type TextBlock } from "@/lib/batch4/pdf-word";
import { useToolReset } from "./use-tool-reset";

type Source={file:File;pages:number;features:string[]};
export function PdfToWord() {
  const job=useJob(),[mobile,setMobile]=useState(false);
  const [source,setSource]=useState<Source>();
  const [mode,setMode]=useState<"Editable Text"|"Preserve Appearance">("Editable Text");
  const [dpi,setDpi]=useState(150),[pages,setPages]=useState(true),[ack,setAck]=useState(false);
  const [blocks,setBlocks]=useState<TextBlock[]>(),[missing,setMissing]=useState<number[]>([]);
  const [text,setText]=useState(""),[result,setResult]=useState<Blob>();
  useEffect(()=>{const update=()=>setMobile(mobileLayout());update();window.addEventListener("resize",update);return ()=>window.removeEventListener("resize",update);},[]);
  const limits=pdfLimits(mobile);
  function invalidate(){job.reset();setBlocks(undefined);setMissing([]);setText("");setResult(undefined);}
  function reset(){invalidate();setSource(undefined);setMode("Editable Text");setDpi(150);setPages(true);setAck(false);}
  useToolReset("pdf-to-word-converter",reset);
  function load(files:File[]){
    if(source&&!window.confirm("Replace the current PDF and conversion?"))return;
    void job.run(async(signal,report)=>{
      checkFiles(files,1,limits.input,limits.total);
      const {counts,features}=await pdfWork({kind:"inspect",files,limits,readOnly:true,raster:true},signal,report);
      return {file:files[0],pages:counts[0],features:features?.[0]?Object.entries(features[0]).filter(([,v])=>v).map(([k])=>k):[]};
    },v=>{invalidate();setSource(v);setAck(false);});
  }
  function convert(){
    if(!source)return;
    invalidate();
    void job.run(async(signal,report)=>mode==="Editable Text"
      ?{kind:"text" as const,...await extractWord(source.file,limits,signal,report)}
      :{kind:"image" as const,blob:await appearanceDocx(source.file,dpi,limits,mobile,signal,report)},v=>{
        if(v.kind==="text"){setBlocks(v.blocks);setMissing(v.missing);setText(blockText(v.blocks,pages));}
        else setResult(v.blob);
      });
  }
  function exportDocx(){
    if(!source||!blocks)return;
    void job.run(async signal=>{
      const blob=await editableDocx(text,blocks,pages,signal);
      if(blob.size>limits.output)throw Error("The Word document exceeds the output limit.");
      return blob;
    },setResult);
  }
  const name=source?numbered(extensionParts(source.file.name)[0],"-converted",".docx"):"converted.docx";
  return <>
    <Panel>
      <Picker label="PDF document" accept=".pdf,application/pdf" disabled={job.busy} onFiles={load}/>
      {source&&<p className="break-all">{source.file.name} · {formatBytes(source.file.size)} · {source.pages} pages</p>}
      <Segmented label="Conversion mode" options={["Editable Text","Preserve Appearance"]} value={mode} disabled={job.busy}
        onChange={v=>{invalidate();setMode(v);setAck(false);}}/>
      {mode==="Editable Text"?<>
        <p className="text-sm text-muted-foreground">Reading order may be ambiguous. Columns, tables, equations and mixed formatting can change.</p>
        <label className="check"><input type="checkbox" checked={pages} disabled={job.busy} onChange={e=>{invalidate();setPages(e.target.checked);}}/> Preserve page breaks</label>
      </>:<>
        <Segmented label="Resolution" options={["96 DPI","150 DPI","200 DPI"]} value={dpi+" DPI"} disabled={job.busy}
          onChange={v=>{invalidate();setDpi(parseInt(v));}}/>
        <p className="text-sm text-muted-foreground">Pages become images in Word. Text within them is not directly editable.</p>
      </>}
      {source&&<section className="grid gap-2 rounded-xl border border-control p-3">
        <p>Conversion creates a new document. Links, forms, annotations, signatures and Content Credentials may be lost.</p>
        {!!source.features.length&&<p>Detected features · {source.features.join(", ")}</p>}
        <label className="check"><input type="checkbox" checked={ack} disabled={job.busy} onChange={e=>{invalidate();setAck(e.target.checked);}}/> I acknowledge possible feature loss.</label>
      </section>}
      <div className="actions"><button className="primary" disabled={!source||!ack||job.busy} onClick={convert}>Convert PDF</button></div>
      <JobStatus job={job}/>
    </Panel>
    {blocks&&<Panel>
      <h2>Editable text</h2>
      {!!missing.length&&<p role="alert" className="text-error">No extractable text on pages {missing.join(", ")}. Missing-text indicators are included.</p>}
      <label>Converted text<textarea className="text-editor" value={text} disabled={job.busy} onChange={e=>{setText(e.target.value);setResult(undefined);}}/></label>
      <div className="actions"><Copy value={text}/>
        <button onClick={()=>downloadFile({name:name.replace(/\.docx$/i,".txt"),file:new Blob([text.replace(/\f/gu,"\n")],{type:"text/plain"})})}>Download TXT</button>
        <button disabled={job.busy} onClick={exportDocx}>Generate DOCX</button></div>
    </Panel>}
    {result&&<Panel><h2>Word document ready</h2><p>{formatBytes(result.size)}</p>
      <div className="actions"><button className="primary" onClick={()=>downloadFile({name,file:result})}>Download DOCX</button></div></Panel>}
  </>;
}
