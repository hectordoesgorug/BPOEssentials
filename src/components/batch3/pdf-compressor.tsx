"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Download } from "lucide-react";
import { Segmented } from "../segmented";
import { Panel } from "../workbench";
import { JobStatus, Picker, useJob } from "./shared";
import { checkFiles, downloadFile, extensionParts, numbered, type OutputFile, MiB, mobileLayout } from "@/lib/batch3/files";
import { formatBytes } from "@/lib/device-information";
import { pdfLimits, pdfInspectionBudget } from "@/lib/batch3/pdf-limits";
import { pdfWork } from "@/lib/batch3/pdf-client";
import { compressPdf, compressionPresets, sizeChange, type CompressionMode, type CompressionProgress, type RasterSettings } from "@/lib/batch3/pdf-compress";
import { PagePreview } from "./pdf-preview";
import { EmptyState } from "../empty-state";
import { FileText } from "lucide-react";

const modes:CompressionMode[]=["Structural Optimization","Raster Compression"];
const presets=[...Object.keys(compressionPresets),"Custom"] as Preset[];
type Preset=keyof typeof compressionPresets | "Custom";

export function PdfCompressor(){
  const [source,setSource]=useState<{file:File;pages:number;navigation:boolean;credentials:boolean}>();
  const [mode,setMode]=useState<CompressionMode>("Raster Compression");
  const [preset,setPreset]=useState<Preset>("Balanced");
  const [settings,setSettings]=useState<RasterSettings>({...compressionPresets.Balanced,grayscale:false});
  const [ackRaster,setAckRaster]=useState(false),[ackNav,setAckNav]=useState(false),[ackCred,setAckCred]=useState(false);
  const [result,setResult]=useState<(OutputFile & {mode:CompressionMode})>();
  const [progress,setProgress]=useState<CompressionProgress>();
  const job=useJob();
  const [mobile,setMobile]=useState(false);
  useEffect(()=>{
    const update=()=>setMobile(mobileLayout());
    update();window.addEventListener("resize",update);
    return ()=>window.removeEventListener("resize",update);
  },[]);
  const limits=useMemo(()=>pdfLimits(mobile),[mobile]);
  function invalidate(){setResult(undefined);setProgress(undefined);job.reset();}
  function load(files:File[]){
    if(source&&!window.confirm("Replace the current PDF and discard its result?"))return;
    void job.run(async(signal,report)=>{
      checkFiles(files,1,limits.input,limits.total);
      const {counts,navigation,credentials}=await pdfWork({kind:"inspect",files,limits,readOnly:false,
        assessNavigation:true,assessCredentials:true},signal,report);
      return {file:files[0],pages:counts[0],navigation:navigation[0],credentials:credentials[0]};
    },value=>{setResult(undefined);setSource(value);setAckRaster(false);setAckNav(false);setAckCred(false);});
  }
  function run(){
    if(!source)return;
    setResult(undefined);setProgress(undefined);
    void job.run(async(signal,report)=>{
      try{
        const file=await compressPdf(source.file,mode,settings,limits,
          {navigation:source.navigation&&ackNav,credentials:source.credentials&&ackCred,raster:ackRaster},signal,report,
          value=>{if(!signal.aborted)setProgress(value);});
        return {file,name:numbered(extensionParts(source.file.name)[0],"-compressed",".pdf"),mode};
      }finally{if(!signal.aborted)setProgress(undefined);}
    },setResult);
  }
  const allowed=!!source&&(!source.navigation||ackNav)&&(!source.credentials||ackCred)&&(mode!=="Raster Compression"||ackRaster);
  const changeSetting=(patch:Partial<RasterSettings>)=>{invalidate();setSettings(s=>({...s,...patch}));};
  const change=result&&source?sizeChange(source.file.size,result.file.size):undefined;
  const cancelling=job.status==="Cancelling…";
  return <>
    <div className="@container"><div className="grid items-start gap-4 @[52rem]:grid-cols-2">
    <div className="grid min-w-0 gap-4"><Panel>
      <Picker label="PDF document" accepted={!!source} action="Replace PDF" accept=".pdf,application/pdf" disabled={job.busy} onFiles={load}>
        <p className="mt-2 text-sm text-muted-foreground">Limit · {limits.input/MiB} MiB, {limits.pages} pages. Decoded inspection budget · {pdfInspectionBudget/MiB} MiB.</p>
      </Picker>
      {source&&<div className="grid gap-1 break-all">
        <p><strong>{source.file.name}</strong></p>
        <p>{formatBytes(source.file.size)} · {source.pages} {source.pages===1?"page":"pages"}</p>
      </div>}
      {source&&<><div className="grid gap-3 [&_span]:px-2.5">
        <Segmented label="Compression mode" options={modes} value={mode} disabled={job.busy} onChange={value=>{
          invalidate();setMode(value);setAckRaster(false);setAckNav(false);setAckCred(false);
        }}/>
        {mode==="Raster Compression"&&<Segmented label="Raster preset" options={presets} value={preset} disabled={job.busy} onChange={value=>{
          invalidate();setPreset(value);
          if(value!=="Custom")setSettings(s=>({...s,...compressionPresets[value]}));
        }}/>}
      </div>
      {mode==="Structural Optimization"?<p className="text-sm text-muted-foreground">Rewrites PDF structures without rasterizing pages. Already optimized PDFs may not become smaller.</p>:
        <fieldset disabled={job.busy} className="grid gap-3">
          {preset!=="Custom"?<p className="text-sm text-muted-foreground">{settings.dpi} DPI · {settings.quality}% JPEG quality</p>:
            <div className="grid gap-3 sm:grid-cols-2">
              <label>Resolution (DPI)<input type="number" min={72} max={300} step={1} value={settings.dpi||""} onChange={e=>changeSetting({dpi:Number(e.target.value)})}/></label>
              <label>JPEG quality (%)<input type="number" min={1} max={100} step={1} value={settings.quality||""} onChange={e=>changeSetting({quality:Number(e.target.value)})}/></label>
            </div>}
          <label className="check"><input type="checkbox" checked={settings.grayscale} onChange={e=>changeSetting({grayscale:e.target.checked})}/> Grayscale</label>
          <section className="grid gap-2 rounded-xl border border-error/50 bg-error/10 p-4">
            <h2 className="text-error">Raster compression removes PDF features</h2>
            <p className="text-sm">Selectable and searchable text, vector graphics, links, bookmarks and other original features may be lost. JPEG quality may reduce visual detail.</p>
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
      </>}
      {job.busy&&progress?<div className="grid gap-2">
        <p role="status" className="text-sm text-muted-foreground">{cancelling?"Cancelling…":progress.stage}
          {!cancelling&&progress.total!==undefined&&` · ${progress.completed} of ${progress.total} pages completed`}</p>
        <progress className="limit-progress" aria-label="Compression progress"
          max={!cancelling?progress.total:undefined} value={!cancelling?progress.completed:undefined}/>
        <div className="actions"><button type="button" onClick={job.cancel} disabled={cancelling}>Cancel</button></div>
      </div>:<JobStatus job={job}/>}
    </Panel>
    {result&&source&&change&&<Panel>
      <h2>Compression result</h2>
      <div className="grid grid-cols-[auto_auto_minmax(0,1fr)] items-start gap-3 rounded-xl bg-selected/50 p-4">
        <div><p className="text-sm text-muted-foreground">Before</p><p className="text-2xl font-semibold tabular-nums">{formatBytes(source.file.size)}</p></div>
        <ArrowRight size={20} className="mt-6 text-muted-foreground" aria-hidden/>
        <div className="flex min-w-0 flex-wrap items-end gap-2">
          <div><p className="text-sm text-muted-foreground">After</p><p className={"text-2xl font-semibold tabular-nums "+(change.direction==="smaller"?"text-success":change.direction==="larger"?"text-error":"text-foreground")}>{formatBytes(result.file.size)}</p></div>
          <span className={"rounded-full px-2 py-1 text-xs font-semibold "+(change.direction==="smaller"?"bg-success/10 text-success":change.direction==="larger"?"bg-error/10 text-error":"bg-hover text-muted-foreground")}>
            {change.direction==="unchanged"?"Unchanged":(Math.abs(change.percent)<0.01?"<0.01":Math.abs(change.percent).toFixed(2).replace(/\.?0+$/,""))+"% "+(change.direction==="smaller"?"smaller":"larger")}
          </span>
        </div>
      </div>
      {change.direction==="larger"&&<p role="alert" className="text-error">The output is larger. Retain the original file.</p>}
      <div className="actions"><button type="button" className="primary inline-flex items-center gap-2" onClick={()=>downloadFile(result)}><Download size={17} aria-hidden/> Download compressed PDF</button></div>
    </Panel>}
    </div>
    <Panel><h2 className="text-lg font-semibold">PDF preview</h2>
      {source?<div className={result?"@container":""}><div className={result?"grid gap-3 @[30rem]:grid-cols-2":"grid gap-3"}>
        <div className="grid min-w-0 content-start gap-2"><h3 className="font-semibold">Original</h3>
          <PagePreview file={source.file} page={1} limits={limits} label="Original first page"/></div>
        {result&&<div className="grid min-w-0 content-start gap-2"><h3 className="font-semibold">Compressed</h3>
          <PagePreview file={result.file} page={1} limits={limits} label="Compressed first page"/></div>}
      </div></div>:<EmptyState icon={FileText} title="No PDF loaded">Select a PDF to preview its first page.</EmptyState>}
    </Panel>
    </div></div>
  </>;
}
