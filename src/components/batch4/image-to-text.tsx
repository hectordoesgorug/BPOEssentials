"use client";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { ClearButton } from "../clear-button";
import { Segmented } from "../segmented";
import { Copy, Panel } from "../workbench";
import { Picker, JobStatus, useJob } from "../batch3/shared";
import { downloadFile, mobileLayout } from "@/lib/batch3/files";
import { languages, openOcrImage, ocrPixels, paragraphs, recognizeImage, validRegion, type Language, type Region } from "@/lib/batch4/ocr";
import { useToolReset } from "./use-tool-reset";

const emptyRegion=():Region=>({x:0,y:0,width:0,height:0});
function format(text:string,lines:boolean,join:boolean) {
  return join?paragraphs(text):lines?text.trim():text.split(/\s+/u).join(" ").trim();
}
export function ImageToText() {
  const job=useJob(),jobRef=useRef(job);
  useEffect(()=>{jobRef.current=job;});
  const [mobile,setMobile]=useState(false);
  useEffect(()=>{const update=()=>setMobile(mobileLayout());update();window.addEventListener("resize",update);return ()=>window.removeEventListener("resize",update);},[]);
  const [source,setSource]=useState<{file:File;bitmap:ImageBitmap}>();
  const [mode,setMode]=useState<"Whole Image"|"Rectangular Region">("Whole Image");
  const [region,setRegion]=useState<Region>(emptyRegion),[bounds,setBounds]=useState<Region>(emptyRegion);
  const [language,setLanguage]=useState<Language>("eng");
  const [gray,setGray]=useState(false),[contrast,setContrast]=useState(false);
  const [lines,setLines]=useState(true),[reconstruct,setReconstruct]=useState(false);
  const [output,setOutput]=useState(""),[raw,setRaw]=useState(""),[confidence,setConfidence]=useState<number>();
  const [progress,setProgress]=useState<{stage:string;amount:number}>();
  const [paused,setPaused]=useState(false),[attempt,setAttempt]=useState(0);
  const dirty=useRef(false),canvas=useRef<HTMLCanvasElement>(null),anchor=useRef<{x:number;y:number}|null>(null);
  const formatRef=useRef({lines,reconstruct});
  useEffect(()=>{formatRef.current={lines,reconstruct};},[lines,reconstruct]);
  useEffect(()=>()=>{source?.bitmap.close();},[source]);
  useEffect(()=>{
    const c=canvas.current;if(!c||!source)return;
    const {width,height}=source.bitmap,scale=Math.min(1,900/Math.max(width,height));
    c.width=Math.max(1,Math.round(width*scale));c.height=Math.max(1,Math.round(height*scale));
    c.getContext("2d")?.drawImage(source.bitmap,0,0,c.width,c.height);
    return ()=>{c.width=0;c.height=0;};
  },[source]);
  useEffect(()=>{
    if(!source||paused||anchor.current)return;
    const r=mode==="Whole Image"?{x:0,y:0,width:source.bitmap.width,height:source.bitmap.height}:bounds;
    if(!validRegion(r,source.bitmap.width,source.bitmap.height))return;
    const controller=new AbortController();
    const timer=window.setTimeout(()=>{
      if(dirty.current&&!window.confirm("Replace your edited text with a new recognition result?")){
        setPaused(true);return;
      }
      dirty.current=false;
      const current=jobRef.current;
      current.reset();setOutput("");setRaw("");setConfidence(undefined);setProgress(undefined);
      void current.run(async signal=>{
        const combined=AbortSignal.any([signal,controller.signal]);
        try{return await recognizeImage(source.bitmap,r,language,gray,contrast,combined,(stage,amount)=>{if(!combined.aborted)setProgress({stage,amount});});}
        finally{if(!combined.aborted)setProgress(undefined);}
      },result=>{setRaw(result.text);setOutput(format(result.text,formatRef.current.lines,formatRef.current.reconstruct));setConfidence(result.confidence);});
    },350);
    return ()=>{window.clearTimeout(timer);controller.abort();};
  },[source,mode,bounds,language,gray,contrast,paused,attempt]);
  function clear(){
    job.reset();setSource(undefined);setRegion(emptyRegion());setBounds(emptyRegion());
    setOutput("");setRaw("");setConfidence(undefined);setProgress(undefined);
    setPaused(false);setAttempt(0);dirty.current=false;anchor.current=null;
  }
  function reset(){
    clear();setMode("Whole Image");setLanguage("eng");
    setGray(false);setContrast(false);setLines(true);setReconstruct(false);
  }
  useToolReset("image-to-text",reset);
  function load(files:File[]) {
    if(source&&!window.confirm("Replace the current image and recognized text?"))return;
    job.reset();setPaused(true);
    void job.run(async signal=>{
      if(files.length!==1)throw Error("Choose one image.");
      const {bitmap}=await openOcrImage(files[0],mobileLayout());
      if(signal.aborted){bitmap.close();signal.throwIfAborted();}
      return {file:files[0],bitmap};
    },value=>{
      const r={x:0,y:0,width:value.bitmap.width,height:value.bitmap.height};
      dirty.current=false;setSource(value);setRegion(r);setBounds(r);setOutput("");setRaw("");setConfidence(undefined);setPaused(false);
    });
  }
  function point(event:PointerEvent<SVGSVGElement>){
    const rect=event.currentTarget.getBoundingClientRect();
    return {x:Math.max(0,Math.min(source!.bitmap.width,Math.round((event.clientX-rect.left)/rect.width*source!.bitmap.width))),
      y:Math.max(0,Math.min(source!.bitmap.height,Math.round((event.clientY-rect.top)/rect.height*source!.bitmap.height)))};
  }
  function select(event:PointerEvent<SVGSVGElement>,finish=false){
    if(!anchor.current||!source)return;
    const p=point(event),a=anchor.current,r={x:Math.min(a.x,p.x),y:Math.min(a.y,p.y),width:Math.abs(a.x-p.x),height:Math.abs(a.y-p.y)};
    setRegion(r);
    if(finish){anchor.current=null;setBounds(r);setPaused(false);}
  }
  function changeFormat(nextLines:boolean,nextJoin:boolean){
    if(dirty.current&&raw&&!window.confirm("Replace your edited text with the formatted recognition result?"))return;
    dirty.current=false;setLines(nextLines);setReconstruct(nextJoin);
    if(raw)setOutput(format(raw,nextLines,nextJoin));
  }
  function changed(){setPaused(false);}
  function cancel(){setPaused(true);job.cancel();setProgress(undefined);}
  const valid=!!source&&validRegion(region,source.bitmap.width,source.bitmap.height);
  return <>
    <Panel>
      <div className="flex flex-wrap items-end gap-4">
        <Segmented label="Recognition area" options={["Whole Image","Rectangular Region"]} value={mode}
          onChange={v=>{setMode(v);changed();}}/>
        <label>Language<select value={language} onChange={e=>{setLanguage(e.target.value as Language);changed();}}>
          {Object.entries(languages).map(([code,name])=><option key={code} value={code}>{name}</option>)}
        </select></label>
        <fieldset className="flex flex-wrap gap-3">
          <legend className="mb-1 text-sm font-medium">Recognition settings</legend>
          <label className="check"><input type="checkbox" checked={gray} onChange={e=>{setGray(e.target.checked);changed();}}/> Grayscale</label>
          <label className="check"><input type="checkbox" checked={contrast} onChange={e=>{setContrast(e.target.checked);changed();}}/> Enhance contrast</label>
          <label className="check"><input type="checkbox" checked={lines} onChange={e=>changeFormat(e.target.checked,reconstruct)}/> Preserve line breaks</label>
          <label className="check"><input type="checkbox" checked={reconstruct} onChange={e=>changeFormat(lines,e.target.checked)}/> Reconstruct paragraphs</label>
        </fieldset>
      </div>
    </Panel>
    <div className="grid min-w-0 gap-4 md:grid-cols-2">
      <Panel className="content-start">
        <div className="actions justify-between"><h2 className="text-lg font-semibold">Source image</h2>
          <ClearButton description="Cancel loading and recognition. Clear the image, region and text. Keep recognition and formatting settings." onClick={clear}>Clear</ClearButton>
        </div>
        <p className="text-sm text-muted-foreground">JPEG, PNG or WebP · 25 MiB · {ocrPixels(mobile).pixels/1e6} MP limit</p>
        {!source&&<Picker label="Source image" accept="image/jpeg,image/png,image/webp" onFiles={load}/>}
        {source&&<>
          <p className="break-all">{source.file.name} · {source.bitmap.width} × {source.bitmap.height}</p>
          <div className="relative w-fit max-w-full">
            <canvas ref={canvas} aria-label="Source image preview" role="img" className="block h-auto max-w-full"/>
            {mode==="Rectangular Region"&&<svg aria-label="Select recognition region" className="absolute inset-0 h-full w-full touch-none"
              viewBox={"0 0 "+source.bitmap.width+" "+source.bitmap.height}
              onPointerDown={e=>{anchor.current=point(e);e.currentTarget.setPointerCapture(e.pointerId);}}
              onPointerMove={e=>select(e)} onPointerUp={e=>select(e,true)}
              onPointerCancel={()=>{anchor.current=null;setRegion(bounds);}}>
              <rect width={source.bitmap.width} height={source.bitmap.height} fill="transparent"/>
              <rect x={region.x} y={region.y} width={Math.max(0,region.width)} height={Math.max(0,region.height)}
                fill="rgba(38,200,180,.18)" stroke="#13a895" strokeWidth={Math.max(source.bitmap.width,source.bitmap.height)/250}/>
            </svg>}
          </div>
          {mode==="Rectangular Region"&&<>
            <div className="grid gap-3 sm:grid-cols-2">
              {(["x","y","width","height"] as const).map(key=><label key={key}>{key} (px)<input type="number" min={0} step={1}
                value={region[key]} onChange={e=>{const r={...region,[key]:Number(e.target.value)};setRegion(r);setBounds(r);changed();}}/></label>)}
            </div>
            {!valid&&<p role="alert">Choose a nonempty region inside the image.</p>}
          </>}

        </>}
        <p className="text-sm text-muted-foreground">Recognition works best on clear printed text. Handwriting and complex layouts may be inaccurate.</p>
      </Panel>
      <Panel className="content-start">
        <h2 className="text-lg font-semibold">Recognized text</h2>
        <div className="actions">
          <button disabled={!source||job.busy||(mode==="Rectangular Region"&&!valid)} onClick={()=>{setPaused(false);setAttempt(n=>n+1);}}>Retry</button>
          <Copy value={output}/>
          <button disabled={!output} onClick={()=>downloadFile({name:"recognized.txt",file:new Blob([output],{type:"text/plain"})})}>Download TXT</button>
        </div>
        <label>Edit text<textarea className="text-editor !min-h-64" value={output} disabled={confidence===undefined||job.busy}
          onChange={e=>{dirty.current=true;setOutput(e.target.value);}}/></label>
        {confidence!==undefined&&<p>Estimated confidence · {confidence}%</p>}
        {job.busy&&progress&&<div><p role="status">{progress.stage}</p><progress aria-label="OCR progress" max={1} value={progress.amount}/></div>}
        {!source&&<p className="text-sm text-muted-foreground">Upload an image to recognize its text automatically.</p>}
        {paused&&source&&<p className="text-sm text-muted-foreground">Recognition paused. Retry when ready.</p>}
        {job.busy?<button onClick={cancel}>Cancel</button>:<JobStatus job={job}/>}
      </Panel>
    </div>
  </>;
}
