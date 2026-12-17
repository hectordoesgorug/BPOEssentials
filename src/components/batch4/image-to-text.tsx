"use client";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Segmented } from "../segmented";
import { Copy, Panel } from "../workbench";
import { Picker, JobStatus, useJob } from "../batch3/shared";
import { downloadFile, mobileLayout } from "@/lib/batch3/files";
import { languages, openOcrImage, ocrPixels, paragraphs, recognizeImage, validRegion, type Language, type Region } from "@/lib/batch4/ocr";
import { useToolReset } from "./use-tool-reset";

export function ImageToText() {
  const job=useJob();
  const [mobile,setMobile]=useState(false);
  useEffect(()=>{const update=()=>setMobile(mobileLayout());update();window.addEventListener("resize",update);return ()=>window.removeEventListener("resize",update);},[]);
  const [source,setSource]=useState<{file:File;bitmap:ImageBitmap}>();
  const [mode,setMode]=useState<"Whole Image"|"Rectangular Region">("Whole Image");
  const [region,setRegion]=useState<Region>({x:0,y:0,width:0,height:0});
  const [language,setLanguage]=useState<Language>("eng");
  const [gray,setGray]=useState(false),[contrast,setContrast]=useState(false);
  const [lines,setLines]=useState(true),[reconstruct,setReconstruct]=useState(false);
  const [output,setOutput]=useState(""),[confidence,setConfidence]=useState<number>();
  const [progress,setProgress]=useState<{stage:string;amount:number}>();
  const canvas=useRef<HTMLCanvasElement>(null);
  const anchor=useRef<{x:number;y:number}|null>(null);
  useEffect(()=>()=>{source?.bitmap.close();},[source]);
  useEffect(()=>{
    const c=canvas.current;
    if(!c||!source)return;
    const {width,height}=source.bitmap,scale=Math.min(1,900/Math.max(width,height));
    c.width=Math.max(1,Math.round(width*scale));c.height=Math.max(1,Math.round(height*scale));
    c.getContext("2d")?.drawImage(source.bitmap,0,0,c.width,c.height);
    return ()=>{c.width=0;c.height=0;};
  },[source]);
  function invalidate(){job.reset();setOutput("");setConfidence(undefined);setProgress(undefined);}
  function reset(){invalidate();setSource(undefined);setMode("Whole Image");setLanguage("eng");
    setRegion({x:0,y:0,width:0,height:0});setGray(false);setContrast(false);setLines(true);setReconstruct(false);}
  useToolReset("image-to-text",reset);
  function load(files:File[]) {
    if(source&&!window.confirm("Replace the current image and recognized text?"))return;
    void job.run(async signal=>{
      if(files.length!==1)throw Error("Choose one image.");
      const {bitmap,info}=await openOcrImage(files[0],mobileLayout());
      if(signal.aborted){bitmap.close();signal.throwIfAborted();}
      return {file:files[0],bitmap,info};
    },value=>{
      setSource(value);setRegion({x:0,y:0,width:value.bitmap.width,height:value.bitmap.height});
      setOutput("");setConfidence(undefined);setProgress(undefined);
    });
  }
  function point(event:PointerEvent<SVGSVGElement>){
    const rect=event.currentTarget.getBoundingClientRect();
    return {x:Math.max(0,Math.min(source!.bitmap.width,Math.round((event.clientX-rect.left)/rect.width*source!.bitmap.width))),
      y:Math.max(0,Math.min(source!.bitmap.height,Math.round((event.clientY-rect.top)/rect.height*source!.bitmap.height)))};
  }
  function select(event:PointerEvent<SVGSVGElement>){
    if(!anchor.current||!source)return;
    const p=point(event),a=anchor.current;
    invalidate();setRegion({x:Math.min(a.x,p.x),y:Math.min(a.y,p.y),width:Math.abs(a.x-p.x),height:Math.abs(a.y-p.y)});
  }
  const valid=!!source&&validRegion(region,source.bitmap.width,source.bitmap.height);
  function run(){
    if(!source)return;
    const r=mode==="Whole Image"?{x:0,y:0,width:source.bitmap.width,height:source.bitmap.height}:region;
    setOutput("");setConfidence(undefined);
    void job.run(async signal=>{
      try{return await recognizeImage(source.bitmap,r,language,gray,contrast,signal,(stage,amount)=>setProgress({stage,amount}));}
      finally{if(!signal.aborted)setProgress(undefined);}
    },result=>{setOutput(reconstruct?paragraphs(result.text):lines?result.text.trim():result.text.split(/\s+/u).join(" ").trim());setConfidence(result.confidence);});
  }
  return <>
    <Panel>
      <Picker label="Source image" accept="image/jpeg,image/png,image/webp" disabled={job.busy} onFiles={load}>
        <p className="text-sm text-muted-foreground">JPEG, PNG or WebP · 25 MiB · {ocrPixels(mobile).pixels/1e6} MP limit</p>
      </Picker>
      {source&&<>
        <p className="break-all">{source.file.name} · {source.bitmap.width} × {source.bitmap.height}</p>
        <div className="relative w-fit max-w-full">
          <canvas ref={canvas} aria-label="Source image preview" role="img" className="block h-auto max-w-full"/>
          {mode==="Rectangular Region"&&<svg className="absolute inset-0 h-full w-full touch-none" viewBox={"0 0 "+source.bitmap.width+" "+source.bitmap.height}
            onPointerDown={e=>{if(job.busy)return;anchor.current=point(e);e.currentTarget.setPointerCapture(e.pointerId);}}
            onPointerMove={select} onPointerUp={e=>{select(e);anchor.current=null;}} onPointerCancel={()=>{anchor.current=null;}}>
            <rect x={region.x} y={region.y} width={Math.max(0,region.width)} height={Math.max(0,region.height)}
              fill="rgba(38,200,180,.18)" stroke="#13a895" strokeWidth={Math.max(source.bitmap.width,source.bitmap.height)/250}/>
          </svg>}
        </div>
      </>}
      <Segmented label="Recognition area" options={["Whole Image","Rectangular Region"]} value={mode} disabled={job.busy}
        onChange={v=>{invalidate();setMode(v);}}/>
      {mode==="Rectangular Region"&&source&&<div className="grid gap-3 sm:grid-cols-4">
        {(["x","y","width","height"] as const).map(key=><label key={key}>{key} (px)<input type="number" min={0} step={1}
          value={region[key]} disabled={job.busy} onChange={e=>{invalidate();setRegion(r=>({...r,[key]:Number(e.target.value)}));}}/></label>)}
        {!valid&&<p role="alert" className="text-error">Choose a nonempty region inside the image.</p>}
      </div>}
      <label>Language<select value={language} disabled={job.busy} onChange={e=>{invalidate();setLanguage(e.target.value as Language);}}>
        {Object.entries(languages).map(([code,name])=><option key={code} value={code}>{name}</option>)}
      </select></label>
      <fieldset disabled={job.busy} className="grid gap-2">
        <legend className="font-semibold">Recognition settings</legend>
        {([["Grayscale",gray,setGray],["Enhance contrast",contrast,setContrast],["Preserve line breaks",lines,setLines],
          ["Reconstruct paragraphs",reconstruct,setReconstruct]] as const).map(([label,value,set])=>
          <label className="check" key={label}><input type="checkbox" checked={value} onChange={e=>{invalidate();set(e.target.checked);}}/> {label}</label>)}
      </fieldset>
      <p className="text-sm text-muted-foreground">Recognition works best on clear printed text. Handwriting and complex layouts may be inaccurate.</p>
      <div className="actions"><button className="primary" disabled={!source||job.busy||(mode==="Rectangular Region"&&!valid)} onClick={run}>Recognize text</button></div>
      {job.busy&&progress&&<div><p role="status">{progress.stage}</p><progress aria-label="OCR progress" max={1} value={progress.amount}/></div>}
      <JobStatus job={job}/>
    </Panel>
    {confidence!==undefined&&<Panel>
      <h2>Recognized text</h2><p>Estimated confidence · {confidence}%</p>
      <label>Edit text<textarea className="text-editor" value={output} onChange={e=>setOutput(e.target.value)}/></label>
      <div className="actions"><Copy value={output}/><button disabled={!output} onClick={()=>downloadFile({name:"recognized.txt",file:new Blob([output],{type:"text/plain"})})}>Download TXT</button></div>
    </Panel>}
  </>;
}
