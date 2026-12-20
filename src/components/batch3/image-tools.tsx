"use client";

import { useEffect, useRef, useState } from "react";
import { Panel } from "../workbench";
import { usePreferences } from "../preferences";
import { batchSettings, withBatchSettings } from "@/lib/preferences";
import { checkFiles, extensionParts, imageExtension, imageFormats, MiB, mobileLayout, uniqueOutputNames, type ImageFormat } from "@/lib/batch3/files";
import { decode, desktopPixels, dispose, mobilePixels, type ImageResult } from "@/lib/batch3/images";
import type { ResizeOptions } from "@/lib/batch3/image-geometry";
import { processImageFile } from "@/lib/batch3/image-client";
import { Downloads, JobStatus, Picker, useJob } from "./shared";
import { imagePresets } from "@/lib/batch3/image-presets";

const accept = imageFormats.join(",");
const label = (type: ImageFormat) => type==="image/jpeg"?"JPEG":type.slice(6).toUpperCase();
const sizes = (mobile:boolean) => ({ pixels: mobile?mobilePixels:desktopPixels, output:(mobile?15:25)*MiB, total:(mobile?50:100)*MiB });
type Result = { original:File; result:ImageResult; name:string };

function CanvasPreview({file, description}: {file:Blob;description:string}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let active = true;
    void decode(file).then(({bitmap})=>{
      try {
        if (!active) return;
        const scale=Math.min(1,360/bitmap.width,270/bitmap.height);
        canvas.width=Math.max(1,Math.round(bitmap.width*scale));
        canvas.height=Math.max(1,Math.round(bitmap.height*scale));
        canvas.getContext("2d")?.drawImage(bitmap,0,0,canvas.width,canvas.height);
      } finally {bitmap.close();}
    }).catch(()=>{ if(active) dispose(canvas); });
    return ()=>{active=false;dispose(canvas);};
  },[file]);
  return <canvas role="img" aria-label={description} ref={ref} className="max-w-full rounded border bg-surface" />;
}

export function ImageTools({ mode }: {mode:"compress" | "resize" | "convert"}) {
  const prefs=usePreferences(), settings=batchSettings(prefs.state);
  const [files,setFiles]=useState<File[]>([]);
  const [results,setResults]=useState<Result[]>([]);
  const [failures,setFailures]=useState<string[]>([]);
  const [selected,setSelected]=useState(0);
  const [acceptMiss,setAcceptMiss]=useState(false);
  const [overrides,setOverrides]=useState<Record<number,ImageFormat>>({});
  const [target,setTarget]=useState("");
  const [format,setFormat]=useState<ImageFormat>();
  const [compressionFormat,setCompressionFormat]=useState<ImageFormat|"">("image/webp");
  const [preset,setPreset]=useState("");
  const [quality,setQuality]=useState<number>();
  const [background,setBackground]=useState("#ffffff");
  const [units,setUnits]=useState("pixels");
  const [percent,setPercent]=useState(50);
  const [resize,setResize]=useState<ResizeOptions>({width:1280,height:720,mode:"fit",lock:true});
  const job=useJob();
  const visible=results[selected], q=quality??settings.imageQuality, type=format??settings.imageFormat;
  const lossy=mode==="compress"?(compressionFormat?compressionFormat!=="image/png":!files.length||files.some(file=>file.type!=="image/png")):
    files.length?files.some((_,i)=>(overrides[i]??type)!=="image/png"):type!=="image/png";
  const zipCap=sizes(typeof window !== "undefined" && mobileLayout()).total;
  const backgroundField=<label className="grid gap-1">Background<input className="w-full" type="color" value={background}
    onChange={event=>{setBackground(event.target.value);invalidate();}}/></label>;
  function invalidate(){setResults([]);setFailures([]);setAcceptMiss(false);setSelected(0);}
  function clear(){
    job.reset();setFiles([]);invalidate();setOverrides({});setTarget("");setFormat(undefined);
    setCompressionFormat("image/webp");setQuality(undefined);setBackground("#ffffff");setPreset("");
    setUnits("pixels");setPercent(50);setResize({width:1280,height:720,mode:"fit",lock:true});
  }
  function start(){
    const mobile=mobileLayout(), limits=sizes(mobile);
    void job.run(async(signal,report)=>{
      checkFiles(files,50,25*MiB,(mobile?60:125)*MiB);
      const retained:Result[]=[], rejected:string[]=[];
      let bytes=0;
      for(const [index,file] of files.entries()){
        signal.throwIfAborted();
        report("Processing "+(index+1)+" of "+files.length);
        try {
          const result=await processImageFile(file,{
            type:mode==="convert"?overrides[index]??type:mode==="compress"?compressionFormat||undefined:undefined,
            quality:q/100,background,limits:limits.pixels,outputLimit:limits.output,
            resize:mode==="resize"?{...resize,percent:units==="percent"?percent:undefined}:undefined,
            target:mode!=="resize"&&target ? Math.round(Number(target)*1024) : undefined
          },signal);
          if(bytes+result.blob.size>limits.total)throw Error("Retained output limit reached.");
          bytes+=result.blob.size;
          retained.push({original:file,result,name:extensionParts(file.name)[0]+"."+imageExtension(result.type)});
        } catch(error) {
          signal.throwIfAborted();
          rejected.push(file.name+" — "+(error instanceof Error?error.message:"Processing failed."));
        }
      }
      return {retained,rejected};
    },({retained,rejected})=>{setResults(retained);setFailures(rejected);setSelected(0);setAcceptMiss(false);});
  }
  return <>
    <Panel>
      <Picker label="Images" multiple accepted={!!files.length} action="Replace images" accept={accept} disabled={job.busy} onFiles={selection=>{
        try {checkFiles(selection,50,25*MiB,(mobileLayout()?60:125)*MiB);
          if(results.length&&!window.confirm("Replace the current images and discard their results?"))return;
          setFiles(selection);setOverrides({});invalidate();job.setError("");
        }catch(error){job.setError((error as Error).message);}
      }}/>
      {!!files.length&&<div><p>{files.length} {files.length===1?"image":"images"} selected</p>
        <ul className="break-all text-sm text-muted-foreground">{files.map((file,i)=><li key={i}>{file.name}</li>)}</ul></div>}
      <fieldset disabled={job.busy} className="grid gap-4">
        {mode==="convert"&&<label className="grid gap-1">Output format<select value={type} onChange={event=>{
          const value=event.target.value as ImageFormat;setFormat(value);invalidate();
          void prefs.save({action:"settings",change:state=>withBatchSettings(state,{imageFormat:value})});
        }}>{imageFormats.map(value=><option key={value} value={value}>{label(value)}</option>)}</select></label>}
        {mode==="compress"&&<label className="grid gap-1">Output format<select value={compressionFormat} onChange={event=>{setCompressionFormat(event.target.value as ImageFormat|"");invalidate();}}>
          {imageFormats.map(value=><option key={value} value={value}>{label(value)}</option>)}
          <option value="">Keep original format</option></select></label>}
        {mode!=="resize"&&<>
          <div className="grid items-end gap-3 sm:grid-cols-2 @2xl:grid-cols-3">
            <label className="grid gap-1">JPEG/WebP quality ({q}%)<input type="range" min={5} max={95} value={q} disabled={!lossy}
              onChange={event=>{setQuality(Number(event.target.value));invalidate();}}
              onBlur={()=>{if(quality!==undefined)void prefs.save({action:"settings",change:state=>withBatchSettings(state,{imageQuality:quality})});}}/></label>
            <label className="grid gap-1">Target size in KiB (optional)<input type="number" min={1} value={target}
              onChange={event=>{setTarget(event.target.value);invalidate();}}/></label>
            {backgroundField}
          </div>
          <p className="text-sm text-muted-foreground">PNG is lossless. Quality adjustments cannot guarantee a smaller PNG. Choose WebP or JPEG for lossy compression. Dimensions are preserved.</p>
        </>}
        {mode==="resize"&&<>
          <label className="grid gap-1">Resize units<select value={units} onChange={event=>{setPreset("");setUnits(event.target.value);invalidate();}}>
            <option value="pixels">Pixels</option><option value="percent">Percentage</option></select></label>
          {units==="pixels"&&<div className="grid gap-2"><h3 className="font-semibold">Presets</h3>
            <small>Convenient dimensions for drafting. Platform requirements may change.</small>
            {Object.entries(imagePresets).map(([category,entries])=><div key={category} className="grid gap-1"><p className="text-sm font-semibold">{category}</p>
              <div className="flex flex-wrap gap-2">{entries.map(([name,width,height])=>{
                const id=category+":"+name;
                return <button type="button" key={id} className="flex flex-col items-start justify-center text-left" aria-pressed={preset===id} onClick={()=>{
                  setPreset(id);setResize({...resize,width,height,lock:false});invalidate();
                }}><span>{name}</span><span className="text-xs">{width} × {height}</span></button>;
              })}</div></div>)}</div>}
          <div className="grid items-end gap-3 sm:grid-cols-2 @3xl:grid-cols-4">
            {units==="pixels"?<>
              <label className="grid gap-1">Width<input type="number" min={1} value={resize.width}
                onChange={event=>{setPreset("");setResize({...resize,width:Number(event.target.value),axis:"width"});invalidate();}}/></label>
              <label className="grid gap-1">Height<input type="number" min={1} value={resize.height}
                onChange={event=>{setPreset("");setResize({...resize,height:Number(event.target.value),axis:"height"});invalidate();}}/></label>
            </>:<label className="grid gap-1">Percentage<input type="number" min={1} value={percent} onChange={event=>{setPercent(Number(event.target.value));invalidate();}}/></label>}
            <label className="grid gap-1">Sizing mode<select value={resize.pad?"pad":resize.mode} onChange={event=>{
              const value=event.target.value;setResize({...resize,mode:value==="pad"?"fit":value as ResizeOptions["mode"],pad:value==="pad"});invalidate();
            }}><option value="fit">Fit</option><option value="pad">Padded fit</option><option value="fill">Center fill</option><option value="stretch">Stretch</option></select></label>
            {backgroundField}
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-1">
            <label className="check"><input type="checkbox" checked={resize.lock} onChange={event=>{setPreset("");setResize({...resize,lock:event.target.checked});invalidate();}}/> Lock aspect ratio</label>
            <label className="check"><input type="checkbox" checked={!!resize.noUpscale} onChange={event=>{setResize({...resize,noUpscale:event.target.checked});invalidate();}}/> Prevent upscaling</label>
          </div>
        </>}
        {mode==="convert"&&files.map((file,index)=><label key={index} className="grid gap-1 break-all">Format for {file.name}
          <select value={overrides[index]??""} onChange={event=>{
            const value=event.target.value as ImageFormat|"";
            setOverrides(previous=>{const next={...previous};if(value)next[index]=value;else delete next[index];return next;});invalidate();
          }}><option value="">Use batch format</option>{imageFormats.map(value=><option key={value} value={value}>{label(value)}</option>)}</select></label>)}
      </fieldset>
      <div className="actions"><button type="button" className="primary" disabled={!files.length||job.busy} onClick={start}>
        {mode==="compress"?"Compress images":mode==="resize"?"Resize images":"Convert images"}</button>
        <button type="button" onClick={clear}>Clear</button></div>
      <JobStatus job={job}/>
      {!!failures.length&&<ul role="alert" className="break-all text-error">{failures.map((entry,i)=><li key={i}>{entry}</li>)}</ul>}
    </Panel>
    {visible&&<Panel><h2 className="text-lg font-semibold">Image comparison</h2>
      {results.length>1&&<label>Result <select value={selected} onChange={event=>setSelected(Number(event.target.value))}>{results.map((item,i)=><option value={i} key={i}>{item.original.name}</option>)}</select></label>}
      <div className="grid gap-4 sm:grid-cols-2">
        <div><p>Original · {visible.original.size.toLocaleString()} bytes</p><CanvasPreview file={visible.original} description="Original image"/></div>
        <div><p>Output · {visible.result.blob.size.toLocaleString()} bytes · {visible.result.width} × {visible.result.height}</p>
          <CanvasPreview file={visible.result.blob} description="Processed image"/></div>
      </div>
      {mode!=="resize"&&<><p>Format: {label(visible.result.type)}</p>
        <p>{visible.result.blob.size===visible.original.size?"Size unchanged":visible.result.blob.size<visible.original.size?"Size reduction: "+(100*(1-visible.result.blob.size/visible.original.size)).toFixed(1)+"%":"Size increase: "+(100*(visible.result.blob.size/visible.original.size-1)).toFixed(1)+"%"}</p>
        {target&&<p>{visible.result.missed?"Target missed":"Target achieved"}</p>}
        {visible.result.missed&&visible.result.type==="image/png"&&<p>For a smaller file, consider selecting WebP or JPEG if the format suits your image.</p>}</>}
      {results.some(item=>item.result.missed)&&<label><input type="checkbox" checked={acceptMiss} onChange={event=>setAcceptMiss(event.target.checked)}/> Accept the smallest available result for images that missed the target.</label>}
    </Panel>}
    <Downloads entries={uniqueOutputNames(results.filter(item=>!item.result.missed||acceptMiss).map(item=>({name:item.name,file:item.result.blob})))} limit={zipCap} job={job} zipSingle/>
  </>;
}
