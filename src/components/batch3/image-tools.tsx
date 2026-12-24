"use client";
import { ClearButton } from "@/components/clear-button";


import { useEffect, useRef, useState } from "react";
import { Image as ImageIcon } from "lucide-react";
import { Panel } from "../workbench";
import { EmptyState } from "../empty-state";
import { Segmented } from "../segmented";
import { usePreferences } from "../preferences";
import { batchSettings, withBatchSettings } from "@/lib/preferences";
import { checkFiles, downloadFile, extensionParts, imageFormats, MiB, mobileLayout, storeZip, uniqueOutputNames, zipEstimate, type ImageFormat } from "@/lib/batch3/files";
import { decode, dispose, desktopPixels, mobilePixels } from "@/lib/batch3/images";
import { conversionExtension, conversionFormats, conversionPreview, type ConversionFormat } from "@/lib/batch3/image-conversion";
import { convertImageFile, processImageFile } from "@/lib/batch3/image-client";
import { imagePresets } from "@/lib/batch3/image-presets";
import type { ResizeOptions } from "@/lib/batch3/image-geometry";
import { JobStatus, Picker, useJob } from "./shared";
import { formatBytes } from "@/lib/device-information";
import { SizeComparison } from "./size-comparison";
import { Comparison } from "./comparison";

type Source={id:number;file:File;width:number;height:number};
type Result={id:number;file:Blob;name:string;type:ConversionFormat;width:number;height:number;missed:boolean};
type Mode="compress"|"resize"|"convert";
const formatLabel=(type:ConversionFormat)=>type==="image/jpeg"?"JPEG":type==="image/svg+xml"?"SVG (embedded raster)":
  type==="image/x-icon"?"ICO (256 × 256)":type.slice(6).toUpperCase();
const imageLimits=()=>({pixels:mobileLayout()?mobilePixels:desktopPixels,output:(mobileLayout()?15:25)*MiB,total:(mobileLayout()?50:100)*MiB});

function ImagePreview({file,description,type}:{file:Blob;description:string;type?:ConversionFormat}){
  const ref=useRef<HTMLCanvasElement>(null);
  const [state,setState]=useState<"loading"|"ready"|"error">("loading");
  useEffect(()=>{
    const canvas=ref.current;if(!canvas)return;
    let active=true;
    void (async()=>{
      const input=type?await conversionPreview(file,type):file;
      const {bitmap}=await decode(input);
      try{
        if(!active)return;
        const scale=Math.min(1,1400/bitmap.width,1400/bitmap.height);
        canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
        const ctx=canvas.getContext("2d");if(!ctx)throw Error("Canvas unavailable.");
        ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);setState("ready");
      }finally{bitmap.close();}
    })().catch(()=>{if(active)setState("error");});
    return()=>{active=false;dispose(canvas);};
  },[file,type]);
  return <div>{state==="loading"&&<p role="status">Loading preview…</p>}
    {state==="error"&&<p role="alert">This image preview is unavailable.</p>}
    <canvas ref={ref} role="img" aria-label={description} hidden={state!=="ready"} className="mx-auto block max-h-[44rem] max-w-full object-contain"/></div>;
}

export function ImageTools({mode}:{mode:Mode}){
  const prefs=usePreferences(),settings=batchSettings(prefs.state),job=useJob(),sequence=useRef(0);
  const [sources,setSources]=useState<Source[]>([]),[results,setResults]=useState<Result[]>([]);
  const [mobile,setMobile]=useState(false);
  useEffect(()=>{const update=()=>setMobile(mobileLayout());update();window.addEventListener("resize",update);return()=>window.removeEventListener("resize",update);},[]);
  const [errors,setErrors]=useState<string[]>([]),[admission,setAdmission]=useState("");
  const [selected,setSelected]=useState(0),[acceptMiss,setAcceptMiss]=useState(false);
  const [overrides,setOverrides]=useState<Record<number,ConversionFormat>>({});
  const [target,setTarget]=useState(""),[format,setFormat]=useState<ConversionFormat>();
  const [compressionFormat,setCompressionFormat]=useState<ImageFormat|"">("image/webp");
  const [preset,setPreset]=useState(""),[quality,setQuality]=useState<number>();
  const [background,setBackground]=useState("#ffffff"),[units,setUnits]=useState("pixels"),[percent,setPercent]=useState(50);
  const [resize,setResize]=useState<ResizeOptions>({width:1280,height:720,mode:"fit",lock:true});
  const q=quality??settings.imageQuality, type=format??settings.imageFormat;
  const source=sources[selected],result=results.find(r=>r.id===source?.id);
  const previewSources=mode==="convert"&&results.length?sources.filter(s=>results.some(r=>r.id===s.id)):sources;
  const previewIndex=previewSources.findIndex(s=>s.id===source?.id);
  const lossy=compressionFormat?compressionFormat!=="image/png":sources.some(s=>s.file.type!=="image/png");
  const ready=results.length>0,missed=results.some(r=>r.missed);
  function invalidate(){job.reset();setResults([]);setErrors([]);setAcceptMiss(false);setSelected(0);}
  function clear(){
    invalidate();setSources([]);setSelected(0);setAdmission("");setOverrides({});setTarget("");setFormat(undefined);
    setCompressionFormat("image/webp");setQuality(undefined);setBackground("#ffffff");setPreset("");setUnits("pixels");setPercent(50);
    setResize({width:1280,height:720,mode:"fit",lock:true});
  }
  function load(files:File[]){
    void job.run(async(signal,report)=>{
      const accepted=[...sources],rejected:string[]=[],limits=imageLimits();
      for(const file of files){
        signal.throwIfAborted();
        try{
          checkFiles([...accepted.map(s=>s.file),file],50,25*MiB,(mobileLayout()?60:125)*MiB);
          report("Checking "+file.name);
          const {info,bitmap}=await decode(file,limits.pixels);
          bitmap.close();signal.throwIfAborted();
          const rotated=info.orientation>=5;
          accepted.push({id:++sequence.current,file,width:rotated?info.h:info.w,height:rotated?info.w:info.h});
        }catch(error){signal.throwIfAborted();rejected.push(file.name+" — "+(error instanceof Error?error.message:"Invalid image."));}
      }
      return {accepted,rejected};
    },({accepted,rejected})=>{
      setAdmission(rejected.join("\n"));
      if(accepted.length!==sources.length){invalidate();setSources(accepted);}
    });
  }
  function remove(index:number){
    invalidate();setAdmission("");const id=sources[index].id;
    setSources(before=>before.filter((_,i)=>i!==index));setSelected(i=>Math.max(0,Math.min(i-(index<i?1:0),sources.length-2)));
    setOverrides(before=>{const next={...before};delete next[id];return next;});
  }
  function start(){
    if(!sources.length||job.busy)return;
    invalidate();
    void job.run(async(signal,report)=>{
      const limits=imageLimits(),retained:Result[]=[],rejected:string[]=[];
      checkFiles(sources.map(s=>s.file),50,25*MiB,(mobileLayout()?60:125)*MiB);
      for(const [index,item] of sources.entries()){
        signal.throwIfAborted();report("Processing image "+(index+1)+" of "+sources.length+" · "+item.file.name);
        try{
          const options={type:mode==="compress"?compressionFormat||undefined:undefined,quality:q/100,background,
            limits:limits.pixels,outputLimit:limits.output,resize:mode==="resize"?{...resize,percent:units==="percent"?percent:undefined}:undefined,
            target:mode==="compress"&&target?Math.round(Number(target)*1024):undefined};
          const output=mode==="convert"?await convertImageFile(item.file,overrides[item.id]??type,options,signal):
            await processImageFile(item.file,options,signal);
          signal.throwIfAborted();
          const entry={id:item.id,file:output.blob,type:output.type,width:output.width,height:output.height,missed:output.missed,
            name:extensionParts(item.file.name)[0]+"."+conversionExtension(output.type)};
          const next=uniqueOutputNames([...retained,entry]);
          if((next.length>1?zipEstimate(next):entry.file.size)>limits.total)throw Error("The retained output or ZIP exceeds the limit.");
          retained.push(entry);
        }catch(error){signal.throwIfAborted();rejected.push(item.file.name+" — "+(error instanceof Error?error.message:"Processing failed."));}
      }
      return {retained,rejected};
    },({retained,rejected})=>{
      setResults(retained);setErrors(rejected);setAcceptMiss(false);
      if(mode==="convert"&&retained.length)setSelected(sources.findIndex(s=>s.id===retained[0].id));
    });
  }
  function download(){
    if(!ready||missed&&!acceptMiss)return;
    const entries=uniqueOutputNames(results.map(r=>({name:r.name,file:r.file})));
    if(entries.length===1){downloadFile(entries[0]);return;}
    void job.run((signal,report)=>storeZip(entries,imageLimits().total,signal,report),file=>downloadFile({name:"images.zip",file}));
  }
  const change=()=>invalidate();
  const backgroundField=<label className="grid gap-1">Background<input type="color" value={background} onChange={e=>{change();setBackground(e.target.value);}}/></label>;
  const formats=(values:readonly ConversionFormat[])=>values.map(value=><option key={value} value={value}>{formatLabel(value)}</option>);
  const detail=(w:number,h:number,size:number)=>w+" × "+h+" · "+(mode==="compress"?formatBytes(size):size.toLocaleString()+" bytes");
  return <div className="@container"><div className="grid items-start gap-4 @[52rem]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
    <Panel>
      <p className="text-sm text-muted-foreground">Limit · 50 images, 25 MiB each, {mobile?60:125} MiB combined. {mobile?"12 MP / 4,096 px":"24 MP / 8,192 px"} per image. Output / ZIP · {mobile?50:100} MiB.</p>
      <Picker label="Images" multiple accepted={!!sources.length} action="Add images" accept={imageFormats.join(",")} disabled={job.busy} onFiles={load}/>
      {admission&&<p role="alert" className="whitespace-pre-wrap break-words">{admission}</p>}
      {!!sources.length&&<>
        <ul className="grid gap-2">{sources.map((item,index)=><li key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-2">
          <div className="min-w-0 break-all text-sm"><strong>{item.file.name}</strong><p>{detail(item.width,item.height,item.file.size)} · {results.some(r=>r.id===item.id)?"Completed":"Selected"}</p></div>
          <button aria-label={"Remove "+item.file.name} onClick={()=>remove(index)}>Remove</button>
        </li>)}</ul>
        <fieldset disabled={job.busy} className="grid gap-3">
          {mode==="convert"&&<>
            <label>Output format<select value={type} onChange={e=>{change();const value=e.target.value as ConversionFormat;setFormat(value);
              if(imageFormats.some(f=>f===value))void prefs.save({action:"settings",change:s=>withBatchSettings(s,{imageFormat:value as ImageFormat})});
            }}>{formats(conversionFormats)}</select></label>
            <p className="text-sm text-muted-foreground">JPEG and WebP use 95% quality. SVG embeds a raster image. ICO fits one image into a transparent 256 × 256 icon.</p>
            {sources.map(item=><label key={item.id} className="break-all">Format for {item.file.name}
              <select value={overrides[item.id]??""} onChange={e=>{change();const value=e.target.value as ConversionFormat|"";
                setOverrides(old=>{const next={...old};if(value)next[item.id]=value;else delete next[item.id];return next;});}}>
                <option value="">Use batch format</option>{formats(conversionFormats)}</select></label>)}
          </>}
          {mode==="compress"&&<>
            <label>Output format<select value={compressionFormat} onChange={e=>{change();setCompressionFormat(e.target.value as ImageFormat|"");}}>
              {formats(imageFormats)}<option value="">Keep original format</option></select></label>
            <label>JPEG/WebP quality ({q}%)<input type="range" min={5} max={95} value={q} disabled={!lossy}
              onChange={e=>{change();setQuality(Number(e.target.value));}} onBlur={()=>{if(quality!==undefined)void prefs.save({action:"settings",change:s=>withBatchSettings(s,{imageQuality:quality})});}}/></label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label>Target size in KiB (optional)<input type="number" min={1} value={target} onChange={e=>{change();setTarget(e.target.value);}}/></label>
              {backgroundField}
            </div>
            <p className="text-sm text-muted-foreground">PNG is lossless. Quality adjustments cannot guarantee a smaller PNG.</p>
          </>}
          {mode==="resize"&&<>
            <Segmented label="Resize units" options={["pixels","percent"]} labels={{pixels:"Pixels",percent:"Percentage"}} value={units}
              onChange={value=>{change();setPreset("");setUnits(value);}}/>
            {units==="pixels"&&<div className="grid gap-2"><h3 className="font-semibold">Presets</h3>
              <small>Convenient dimensions for drafting. Platform requirements may change.</small>
              {Object.entries(imagePresets).map(([category,entries])=><div key={category} className="grid gap-1"><p className="text-sm font-semibold">{category}</p>
                <div className="flex flex-wrap gap-2">{entries.map(([name,width,height])=>{
                  const id=category+":"+name;return <button key={id} aria-pressed={preset===id} onClick={()=>{change();setPreset(id);setResize({...resize,width,height,lock:false});}}>
                    {name} · {width} × {height}</button>;
                })}</div></div>)}
            </div>}
            <div className="grid gap-3 sm:grid-cols-2">
              {units==="pixels"?<>
                <label>Width<input type="number" min={1} value={resize.width} onChange={e=>{change();setPreset("");setResize({...resize,width:Number(e.target.value),axis:"width"});}}/></label>
                <label>Height<input type="number" min={1} value={resize.height} onChange={e=>{change();setPreset("");setResize({...resize,height:Number(e.target.value),axis:"height"});}}/></label>
              </>:<label>Percentage<input type="number" min={1} value={percent} onChange={e=>{change();setPercent(Number(e.target.value));}}/></label>}
              <label>Sizing mode<select value={resize.pad?"pad":resize.mode} onChange={e=>{change();const v=e.target.value;setResize({...resize,mode:v==="pad"?"fit":v as ResizeOptions["mode"],pad:v==="pad"});}}>
                <option value="fit">Fit</option><option value="pad">Padded fit</option><option value="fill">Center fill</option><option value="stretch">Stretch</option></select></label>
              {backgroundField}
            </div>
            <label className="check"><input type="checkbox" checked={resize.lock} onChange={e=>{change();setPreset("");setResize({...resize,lock:e.target.checked});}}/> Lock aspect ratio</label>
            <label className="check"><input type="checkbox" checked={!!resize.noUpscale} onChange={e=>{change();setResize({...resize,noUpscale:e.target.checked});}}/> Prevent upscaling</label>
          </>}
        </fieldset>
        {errors.length>0&&<div role="alert"><p>Processing was incomplete.</p><ul>{errors.map((error,i)=><li key={i}>{error}</li>)}</ul></div>}
        {mode==="compress"&&(ready||errors.length>0)&&<section className="grid gap-2" aria-label="Image result">
          <h2>Compression results</h2>
          <ul className="grid gap-3">{sources.map(item=>{
            const output=results.find(entry=>entry.id===item.id);
            return <li key={item.id} className="text-sm">
              <strong className="break-all">{item.file.name}</strong>
              {output ? <>
                <SizeComparison before={item.file.size} after={output.file.size}/>
                <p>{output.width} × {output.height} · {formatLabel(output.type)}</p>
                {target&&<p>{output.missed?"Target missed":"Target achieved"}</p>}
                {output.missed&&output.type==="image/png"&&<p>For a smaller file, consider selecting WebP or JPEG if the format suits your image.</p>}
              </> : <p className="text-error">Compression failed. No output for this image.</p>}
            </li>;
          })}</ul>
        </section>}
        {result&&source&&mode==="resize"&&<div className="grid gap-1 text-sm" aria-label="Image result">
          <p>{detail(source.width,source.height,source.file.size)} → {detail(result.width,result.height,result.file.size)}</p>
          {source.file.size>0&&<p>{result.file.size===source.file.size?"Size unchanged":
            (100*Math.abs(1-result.file.size/source.file.size)).toFixed(1)+(result.file.size<source.file.size?"% smaller":"% larger")}</p>}
        </div>}
        {missed&&<label className="check"><input type="checkbox" checked={acceptMiss} onChange={e=>setAcceptMiss(e.target.checked)}/> Accept the smallest available results that missed the target.</label>}
        <div className="actions"><button className="primary" disabled={job.busy||ready&&missed&&!acceptMiss} onClick={ready?download:start}>
          {ready?(errors.length?"Download successful files":"Download"):mode==="compress"?"Compress":mode==="resize"?"Resize":"Convert"}</button>
          <ClearButton description={"Clear selected images, results and image settings."} onClick={clear}>Clear</ClearButton></div>
      </>}
      <JobStatus job={job}/>
    </Panel>
    <Panel><h2 className="text-lg font-semibold">{mode==="convert"?"Output preview":"Image preview"}</h2>
      {source&&mode==="convert"&&!results.length?<EmptyState icon={ImageIcon} title="No output yet">Convert the selected images to preview the output.</EmptyState>:
      source?<>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button disabled={previewIndex<=0} onClick={()=>setSelected(sources.indexOf(previewSources[previewIndex-1]))}>Previous image</button>
          <span className="break-all text-sm">{previewIndex+1} of {previewSources.length} · {source.file.name}</span>
          <button disabled={previewIndex>=previewSources.length-1} onClick={()=>setSelected(sources.indexOf(previewSources[previewIndex+1]))}>Next image</button>
        </div>
        {mode==="convert"?result?<><p className="text-sm">{formatLabel(result.type)} · {detail(result.width,result.height,result.file.size)}</p>
          <ImagePreview key={result.id} file={result.file} type={result.type} description="Converted image"/></>:<p>No output for this image.</p>:
          result?<Comparison key={source.id+":"+result.name} outputLabel={mode==="resize"?"Resized":"Compressed"}
            originalDetails={detail(source.width,source.height,source.file.size)} outputDetails={detail(result.width,result.height,result.file.size)}
            original={<ImagePreview file={source.file} description="Original image"/>} output={<ImagePreview file={result.file} description="Processed image"/>}/>:
            <><p className="text-sm">Original · {detail(source.width,source.height,source.file.size)}</p><ImagePreview key={source.id} file={source.file} description="Original image"/></>}
      </>:<EmptyState icon={ImageIcon} title="No image loaded">Select images to preview them here.</EmptyState>}
    </Panel>
  </div></div>;
}
