"use client";
import { ClearButton } from "@/components/clear-button";


import { useEffect, useMemo, useRef, useState } from "react";
import { FileText } from "lucide-react";
import { Segmented } from "../segmented";
import { Panel } from "../workbench";
import { EmptyState } from "../empty-state";
import { JobStatus, Picker, useJob } from "./shared";
import { PagePreview } from "./pdf-preview";
import { Comparison } from "./comparison";
import { downloadFile, extensionParts, MiB, mobileLayout, numbered, storeZip, uniqueOutputNames, type OutputFile } from "@/lib/batch3/files";
import { formatBytes } from "@/lib/device-information";
import { pdfLimits, pdfInspectionBudget } from "@/lib/batch3/pdf-limits";
import { checkPdfBatch, checkPdfOutputs } from "@/lib/batch3/pdf-batch";
import { pdfWork } from "@/lib/batch3/pdf-client";
import { compressPdf, compressionPresets, sizeChange, type CompressionMode, type CompressionProgress, type RasterSettings } from "@/lib/batch3/pdf-compress";

const modes:CompressionMode[]=["Structural Optimization","Raster Compression"];
type Preset=keyof typeof compressionPresets|"Custom";
const presets=[...Object.keys(compressionPresets),"Custom"] as Preset[];
type Source={id:number;file:File;pages:number;navigation:boolean;credentials:boolean};
type Outcome={id:number;output?:OutputFile;error?:string};

export function PdfCompressor(){
  const [sources,setSources]=useState<Source[]>([]),sequence=useRef(0);
  const [outcomes,setOutcomes]=useState<Outcome[]>([]),[selected,setSelected]=useState(0);
  const [mode,setMode]=useState<CompressionMode>("Raster Compression"),[preset,setPreset]=useState<Preset>("Balanced");
  const [settings,setSettings]=useState<RasterSettings>({...compressionPresets.Balanced,grayscale:false});
  const [ackRaster,setAckRaster]=useState(false),[ackNav,setAckNav]=useState(false),[ackCred,setAckCred]=useState(false);
  const [progress,setProgress]=useState(""),[admissionError,setAdmissionError]=useState("");
  const [stage,setStage]=useState<CompressionProgress>();
  const [mobile,setMobile]=useState(false);
  const job=useJob(),limits=useMemo(()=>pdfLimits(mobile),[mobile]);
  useEffect(()=>{const update=()=>setMobile(mobileLayout());update();window.addEventListener("resize",update);return()=>window.removeEventListener("resize",update);},[]);
  const source=sources[selected],outcome=outcomes.find(item=>item.id===source?.id);
  const outputs=uniqueOutputNames(outcomes.flatMap(item=>item.output?[item.output]:[]));
  const failed=outcomes.filter(item=>item.error);
  const ready=!!outcomes.length&&!!outputs.length;
  const needsNav=sources.some(s=>s.navigation),needsCred=sources.some(s=>s.credentials);
  const allowed=!!sources.length&&(!needsNav||ackNav)&&(!needsCred||ackCred)&&(mode!=="Raster Compression"||ackRaster);
  function invalidate(){job.reset();setOutcomes([]);setProgress("");setStage(undefined);}
  function resetConsent(){setAckRaster(false);setAckNav(false);setAckCred(false);}
  function clear(){
    invalidate();setSources([]);setSelected(0);setAdmissionError("");resetConsent();
    setMode("Raster Compression");setPreset("Balanced");setSettings({...compressionPresets.Balanced,grayscale:false});
  }
  function cancel(){
    if(!progress){job.cancel();return;}
    job.reset();setStage(undefined);setProgress("");
    setOutcomes(sources.map(item=>({id:item.id,error:"Cancelled"})));
  }
  function load(files:File[]){
    void job.run(async(signal,report)=>{
      const accepted=[...sources],errors:string[]=[];
      for(const file of files){
        signal.throwIfAborted();
        try{
          checkPdfBatch([...accepted.map(s=>s.file),file],accepted.map(s=>s.pages),mobileLayout());
          report("Inspecting "+file.name);
          const caps=pdfLimits(mobileLayout());
          const inspection=await pdfWork({kind:"inspect",files:[file],limits:caps,readOnly:false,assessNavigation:true,assessCredentials:true},signal,report);
          const entry={id:++sequence.current,file,pages:inspection.counts[0],navigation:inspection.navigation[0],credentials:inspection.credentials[0]};
          checkPdfBatch([...accepted.map(s=>s.file),file],[...accepted.map(s=>s.pages),entry.pages],mobileLayout());
          accepted.push(entry);
        }catch(error){signal.throwIfAborted();errors.push(file.name+" — "+(error instanceof Error?error.message:"Inspection failed."));}
      }
      return {accepted,errors};
    },({accepted,errors})=>{
      setAdmissionError(errors.join("\n"));
      if(accepted.length!==sources.length){setSources(accepted);invalidate();resetConsent();}
    });
  }
  function remove(index:number){
    invalidate();resetConsent();setAdmissionError("");
    setSources(before=>before.filter((_,i)=>i!==index));setSelected(i=>Math.max(0,Math.min(i-(index<i?1:0),sources.length-2)));
  }
  function start(){
    if(!allowed||job.busy)return;
    invalidate();
    void job.run(async(signal,report)=>{
      const caps=pdfLimits(mobileLayout());
      checkPdfBatch(sources.map(s=>s.file),sources.map(s=>s.pages),mobileLayout());
      const results:Outcome[]=[],retained:OutputFile[]=[];
      for(const [index,item] of sources.entries()){
        signal.throwIfAborted();
        const prefix="Document "+(index+1)+" of "+sources.length+" · "+item.file.name;
        setProgress(prefix);report(prefix);
        try{
          const file=await compressPdf(item.file,mode,settings,caps,{
            navigation:item.navigation&&ackNav,credentials:item.credentials&&ackCred,raster:ackRaster
          },signal,message=>{if(!signal.aborted){setProgress(prefix);report(prefix+" · "+message);}},
          value=>{if(!signal.aborted)setStage(value);});
          const output={file,name:numbered(extensionParts(item.file.name)[0],"-compressed",".pdf")};
          checkPdfOutputs(uniqueOutputNames([...retained,output]),caps.output,retained.length>0);
          retained.push(output);results.push({id:item.id,output});
        }catch(error){signal.throwIfAborted();results.push({id:item.id,error:error instanceof Error?error.message:"Compression failed."});}
      }
      return results;
    },value=>{setOutcomes(value);setProgress("");setStage(undefined);});
  }
  function download(){
    if(!ready||job.busy)return;
    if(outputs.length===1){downloadFile(outputs[0]);return;}
    void job.run((signal,report)=>storeZip(outputs,limits.output,signal,report),file=>downloadFile({name:"compressed-pdfs.zip",file}));
  }
  function change(){invalidate();}
  const changeSetting=(patch:Partial<RasterSettings>)=>{change();setSettings(s=>({...s,...patch}));};
  const changePercent=source&&outcome?.output?sizeChange(source.file.size,outcome.output.file.size):undefined;
  return <div className="@container"><div className="grid items-start gap-4 @[52rem]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
    <div className="grid min-w-0 gap-4"><Panel>
      <p className="text-sm text-muted-foreground">Limit · {mobile?3:5} PDFs, {limits.input/MiB} MiB each, {limits.total/MiB} MiB combined, {limits.pages} pages. Decoded inspection budget · {pdfInspectionBudget/MiB} MiB per PDF. Output / ZIP · {limits.output/MiB} MiB.</p>
      <Picker label="PDF documents" multiple accepted={!!sources.length} action="Add PDF" accept=".pdf,application/pdf" disabled={job.busy} onFiles={load}/>
      {!!admissionError&&<p role="alert" className="whitespace-pre-wrap break-words">{admissionError}</p>}
      {!!sources.length&&<>
        <ul className="grid gap-2">{sources.map((item,index)=>{
          const result=outcomes.find(o=>o.id===item.id);
          return <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-2">
            <div className="min-w-0 break-all text-sm"><strong>{item.file.name}</strong><p>{formatBytes(item.file.size)} · {item.pages} pages · {result?.error?"Failed: "+result.error:result?.output?"Completed":"Ready"}</p></div>
            <button type="button" aria-label={"Remove "+item.file.name} onClick={()=>remove(index)}>Remove</button>
          </li>;
        })}</ul>
        <fieldset disabled={job.busy} className="grid gap-3">
          <Segmented label="Compression mode" options={modes} value={mode} onChange={value=>{change();setMode(value);resetConsent();}}/>
          {mode==="Raster Compression"&&<Segmented label="Raster preset" options={presets} value={preset} onChange={value=>{
            change();setPreset(value);if(value!=="Custom")setSettings(s=>({...s,...compressionPresets[value]}));
          }}/>}
          {mode==="Structural Optimization"?<p className="text-sm text-muted-foreground">Rewrites PDF structures without rasterizing pages. Already optimized PDFs may not become smaller.</p>:<>
            {preset==="Custom"?<div className="grid gap-3 sm:grid-cols-2">
              <label>Resolution (DPI)<input type="number" min={72} max={300} value={settings.dpi||""} onChange={e=>changeSetting({dpi:Number(e.target.value)})}/></label>
              <label>JPEG quality (%)<input type="number" min={1} max={100} value={settings.quality||""} onChange={e=>changeSetting({quality:Number(e.target.value)})}/></label>
            </div>:<p className="text-sm text-muted-foreground">{settings.dpi} DPI · {settings.quality}% JPEG quality</p>}
            <label className="check"><input type="checkbox" checked={settings.grayscale} onChange={e=>changeSetting({grayscale:e.target.checked})}/> Grayscale</label>
            <section className="grid gap-2 rounded-xl border border-error/50 bg-error/10 p-4">
              <h2 className="text-error">Raster compression removes PDF features</h2>
              <p className="text-sm">Selectable and searchable text, vector graphics, links, bookmarks and other original features may be lost. JPEG quality may reduce visual detail.</p>
              <label className="check"><input type="checkbox" checked={ackRaster} onChange={e=>{change();setAckRaster(e.target.checked);}}/> I acknowledge raster feature loss.</label>
            </section>
          </>}
          {needsNav&&<section className="grid gap-2 rounded-xl border border-error/50 p-4">
            <p className="text-sm">Navigation may be lost in {sources.filter(s=>s.navigation).map(s=>s.file.name).join(", ")}.</p>
            <label className="check"><input type="checkbox" checked={ackNav} onChange={e=>{change();setAckNav(e.target.checked);}}/> I acknowledge navigation loss.</label>
          </section>}
          {needsCred&&<section className="grid gap-2 rounded-xl border border-error/50 p-4">
            <p className="text-sm">Content Credentials cannot be preserved in {sources.filter(s=>s.credentials).map(s=>s.file.name).join(", ")}. Content authenticity has not been verified.</p>
            <label className="check"><input type="checkbox" checked={ackCred} onChange={e=>{change();setAckCred(e.target.checked);}}/> I acknowledge Content Credentials loss.</label>
          </section>}
        </fieldset>
        <div className="actions">
          <button type="button" className="primary" disabled={job.busy||(ready?false:!allowed)} onClick={ready?download:start}>
            {ready?(failed.length?"Download successful files":"Download"):"Compress PDF"}</button>
          <ClearButton description={"Clear selected PDFs, results and compression settings."} type="button" onClick={clear}>Clear</ClearButton>
        </div>
      </>}
      {job.busy&&progress&&<p role="status" className="text-sm">{progress}</p>}
      {job.busy&&stage&&<span className="text-sm text-muted-foreground">{stage.stage}</span>}
      {job.busy&&stage&&<progress aria-label="Compression progress" className="limit-progress" max={stage.total} value={stage.completed}/>}
      <JobStatus job={{...job,cancel}}/>
    </Panel>
      {!!outcomes.length&&<Panel><h2>Compression results</h2>
        {failed.length>0&&<p role="alert">The batch was incomplete. Only successful files can be downloaded.</p>}
        <ul className="grid gap-2">{sources.map(item=>{
          const result=outcomes.find(o=>o.id===item.id),change=result?.output&&sizeChange(item.file.size,result.output.file.size);
          return <li key={item.id} className="break-all text-sm"><strong>{item.file.name}</strong>
            {result?.error?<p role={result.error==="Cancelled"?"status":undefined}>{result.error==="Cancelled"?"Cancelled":"Failed: "+result.error}</p>:result?.output&&change?<>
              <div className="flex flex-wrap items-end gap-3">
                <div><span className="text-xs text-muted-foreground">Before</span><p className="text-lg font-semibold">{formatBytes(item.file.size)}</p></div>
                <span aria-hidden>→</span>
                <div><span className="text-xs text-muted-foreground">After</span><p className={"text-lg font-semibold "+(change.direction==="smaller"?"text-success":"")}>{formatBytes(result.output.file.size)}</p></div>
                <span className={"rounded-full px-2 py-1 text-xs font-medium "+(change.direction==="smaller"?"bg-success/10 text-success":"bg-hover text-muted-foreground")}>
                  {change.direction==="unchanged"?"Unchanged":Math.abs(change.percent).toFixed(2)+"% "+change.direction}</span>
              </div>
              {change.direction==="larger"&&<p className="text-error">The output is larger. Retain the original file.</p>}
            </>:<p>No output</p>}</li>;
        })}</ul>
      </Panel>}
    </div>
    <div className="grid min-w-0 gap-4">
      <Panel><h2 className="text-lg font-semibold">PDF preview</h2>
        {source?<><div className="flex flex-wrap items-center justify-center gap-2">
          <button disabled={selected===0} onClick={()=>setSelected(i=>i-1)}>Previous document</button>
          <span className="break-all text-sm">{selected+1} of {sources.length} · {source.file.name}</span>
          <button disabled={selected===sources.length-1} onClick={()=>setSelected(i=>i+1)}>Next document</button>
        </div>
        {outcome?.output?<Comparison key={source.id+":"+outcome.output.name} outputLabel="Compressed"
          originalDetails={formatBytes(source.file.size)} outputDetails={formatBytes(outcome.output.file.size)+(changePercent?" · "+changePercent.direction:"")}
          original={<PagePreview file={source.file} page={1} limits={limits} label="Original first page" large/>}
          output={<PagePreview file={outcome.output.file} page={1} limits={limits} label="Compressed first page" large/>}/>:
          <PagePreview key={source.id} file={source.file} page={1} limits={limits} label="Original first page" large/>}</>:
          <EmptyState icon={FileText} title="No PDF loaded">Select a PDF to preview its first page.</EmptyState>}
      </Panel>
    </div>
  </div></div>;
}
