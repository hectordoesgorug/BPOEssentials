"use client";

import { useEffect, useState } from "react";
import { Segmented } from "../segmented";
import { Panel } from "../workbench";
import { JobStatus, Picker, useJob } from "./shared";
import { checkFiles, downloadFile, extensionParts, numbered, type OutputFile, MiB, mobileLayout } from "@/lib/batch3/files";
import { pdfLimits, pdfInspectionBudget } from "@/lib/batch3/pdf-limits";
import { pdfWork } from "@/lib/batch3/pdf-client";
import { compressPdf, compressionPresets, sizeChange, type CompressionMode, type RasterSettings } from "@/lib/batch3/pdf-compress";

const modes:CompressionMode[]=["Structural Optimization","Raster Compression"];
type Preset=keyof typeof compressionPresets | "Custom";
const formatSize=(bytes:number)=>bytes.toLocaleString()+" bytes";

export function PdfCompressor(){
  const [source,setSource]=useState<{file:File;pages:number;navigation:boolean;credentials:boolean}>();
  const [mode,setMode]=useState<CompressionMode>("Structural Optimization");
  const [preset,setPreset]=useState<Preset>("Balanced");
  const [settings,setSettings]=useState<RasterSettings>({...compressionPresets.Balanced,grayscale:false});
  const [ackRaster,setAckRaster]=useState(false),[ackNav,setAckNav]=useState(false),[ackCred,setAckCred]=useState(false);
  const [result,setResult]=useState<(OutputFile & {mode:CompressionMode})>();
  const job=useJob();
  const [mobile,setMobile]=useState(false);
  useEffect(()=>{
    const update=()=>setMobile(mobileLayout());
    update();window.addEventListener("resize",update);
    return ()=>window.removeEventListener("resize",update);
  },[]);
  const limits=pdfLimits(mobile);
  function invalidate(){setResult(undefined);job.reset();}
  function load(files:File[]){
    if(source&&!window.confirm("Replace the current PDF and discard its result?"))return;
    setResult(undefined);
    void job.run(async(signal,report)=>{
      checkFiles(files,1,limits.input,limits.total);
      const {counts,navigation,credentials}=await pdfWork({kind:"inspect",files,limits,readOnly:false,
        assessNavigation:true,assessCredentials:true},signal,report);
      return {file:files[0],pages:counts[0],navigation:navigation[0],credentials:credentials[0]};
    },value=>{setSource(value);setAckRaster(false);setAckNav(false);setAckCred(false);});
  }
  function run(){
    if(!source)return;
    setResult(undefined);
    void job.run(async(signal,report)=>{
      const file=await compressPdf(source.file,mode,settings,limits,
        {navigation:source.navigation&&ackNav,credentials:source.credentials&&ackCred,raster:ackRaster},signal,report);
      return {file,name:numbered(extensionParts(source.file.name)[0],"-compressed",".pdf"),mode};
    },setResult);
  }
  const allowed=!!source&&(!source.navigation||ackNav)&&(!source.credentials||ackCred)&&(mode!=="Raster Compression"||ackRaster);
  const changeSetting=(patch:Partial<RasterSettings>)=>{invalidate();setSettings(s=>({...s,...patch}));};
  const change=result&&source?sizeChange(source.file.size,result.file.size):undefined;
  return <>
    <Panel>
      <Picker label="PDF document" accept=".pdf,application/pdf" disabled={job.busy} onFiles={load}>
        <p className="mt-2 text-sm text-muted-foreground">Limit · {limits.input/MiB} MiB, {limits.pages} pages. Decoded inspection budget · {pdfInspectionBudget/MiB} MiB.</p>
      </Picker>
      {source&&<div className="grid gap-1 break-all">
        <p><strong>{source.file.name}</strong></p>
        <p>{formatSize(source.file.size)} · {source.pages} {source.pages===1?"page":"pages"}</p>
        <div className="actions"><button type="button" onClick={()=>downloadFile({file:source.file,name:source.file.name})}>Download original</button></div>
      </div>}
      <Segmented label="Compression mode" options={modes} value={mode} disabled={job.busy} onChange={value=>{
        invalidate();setMode(value);setAckRaster(false);setAckNav(false);setAckCred(false);
      }}/>
      {mode==="Structural Optimization"?<p className="text-sm text-muted-foreground">Rewrite supported PDF structures without rasterizing pages. Savings and preservation are not guaranteed.</p>:
        <fieldset disabled={job.busy} className="grid gap-3">
          <legend className="mb-2 font-semibold">Raster settings</legend>
          <label className="grid gap-1">Preset<select value={preset} onChange={event=>{
            invalidate();const value=event.target.value as Preset;setPreset(value);
            if(value!=="Custom")setSettings(s=>({...s,...compressionPresets[value]}));
          }}>{[...Object.keys(compressionPresets),"Custom"].map(value=><option key={value}>{value}</option>)}</select></label>
          {preset!=="Custom"?<p>{settings.dpi} DPI · {settings.quality}% JPEG quality</p>:
            <div className="grid gap-3 sm:grid-cols-2">
              <label>Resolution (DPI)<input type="number" min={72} max={300} step={1} value={settings.dpi||""} onChange={e=>changeSetting({dpi:Number(e.target.value)})}/></label>
              <label>JPEG quality (%)<input type="number" min={1} max={100} step={1} value={settings.quality||""} onChange={e=>changeSetting({quality:Number(e.target.value)})}/></label>
            </div>}
          <label className="check"><input type="checkbox" checked={settings.grayscale} onChange={e=>changeSetting({grayscale:e.target.checked})}/> Grayscale</label>
          <section className="grid gap-2 rounded-xl border border-error/50 bg-error/10 p-4">
            <h2 className="text-error">Raster compression removes PDF features</h2>
            <p>Selectable and searchable text, vector graphics, links, bookmarks and other original features may be lost. JPEG quality may reduce visual detail.</p>
            <label className="check"><input type="checkbox" checked={ackRaster} onChange={e=>{invalidate();setAckRaster(e.target.checked);}}/> I acknowledge raster feature loss.</label>
          </section>
        </fieldset>}
      {source?.navigation&&<section className="grid gap-2 rounded-xl border border-error/50 p-4">
        <p>Some links or bookmarks cannot be reliably preserved. Continuing removes navigation from the output.</p>
        <label className="check"><input type="checkbox" disabled={job.busy} checked={ackNav} onChange={e=>{invalidate();setAckNav(e.target.checked);}}/> I acknowledge navigation loss.</label>
      </section>}
      {source?.credentials&&<section className="grid gap-2 rounded-xl border border-error/50 p-4">
        <p>Content Credentials cannot be preserved in the modified PDF. Continuing removes them. Content authenticity has not been verified.</p>
        <label className="check"><input type="checkbox" disabled={job.busy} checked={ackCred} onChange={e=>{invalidate();setAckCred(e.target.checked);}}/> I acknowledge Content Credentials loss.</label>
      </section>}
      <div className="actions"><button type="button" className="primary" disabled={!allowed||job.busy} onClick={run}>Compress PDF</button></div>
      <JobStatus job={job}/>
    </Panel>
    {result&&source&&change&&<Panel>
      <h2>Compression result</h2>
      <p>Mode · {result.mode}</p>
      <p>Original · {formatSize(source.file.size)}</p>
      <p>Output · {formatSize(result.file.size)}</p>
      <p>{change.direction==="unchanged"?"Unchanged size":Math.abs(change.percent).toFixed(2)+"% "+(change.direction==="smaller"?"smaller":"larger")}</p>
      {change.direction==="larger"&&<p role="alert" className="text-error">The output is larger. Retain the original file.</p>}
      <div className="actions"><button type="button" onClick={()=>downloadFile(result)}>Download compressed PDF</button></div>
    </Panel>}
  </>;
}
