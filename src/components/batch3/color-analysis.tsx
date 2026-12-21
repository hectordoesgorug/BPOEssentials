"use client";

import { useEffect, useRef, useState } from "react";
import { Copy, Panel } from "../workbench";
import { downloadFile, imageFormats, mobileLayout } from "@/lib/batch3/files";
import { color, cssPalette, palette, pixelCoordinate, textPalette } from "@/lib/batch3/image-geometry";
import { context, decode, desktopPixels, dispose, encode, mobilePixels, surface } from "@/lib/batch3/images";
import { JobStatus, Picker, useJob } from "./shared";

export function ColorAnalysis() {
  const job=useJob(), canvas=useRef<HTMLCanvasElement>(null), source=useRef<ImageBitmap|null>(null);
  const [position,setPosition]=useState({x:0,y:0});
  const [sample,setSample]=useState<number[]>([]);
  const [count,setCount]=useState(6);
  const [filename,setFilename]=useState("");
  const [sampleData,setSampleData]=useState<Uint8ClampedArray|null>(null);
  useEffect(()=>()=>source.current?.close(),[]);
  const colors=sampleData?palette(sampleData,count):[];
  function choose(x:number,y:number,bitmap=source.current) {
    if(!bitmap)return;
    x=Math.max(0,Math.min(bitmap.width-1,x));y=Math.max(0,Math.min(bitmap.height-1,y));
    const one=surface(1,1),ctx=context(one);
    try{ctx.drawImage(bitmap,x,y,1,1,0,0,1,1);setSample([...ctx.getImageData(0,0,1,1).data]);setPosition({x,y});}
    finally{dispose(one);}
  }
  function load(file:File){
    void job.run(async signal=>{
      const {bitmap}=await decode(file,mobileLayout()?mobilePixels:desktopPixels);
      if(signal.aborted){bitmap.close();signal.throwIfAborted();}
      return bitmap;
    },bitmap=>{
      setFilename(file.name);
      source.current?.close();source.current=bitmap;
      const shown=canvas.current;
      if(!shown){bitmap.close();source.current=null;return;}
      const scale=Math.min(1,520/bitmap.width,420/bitmap.height);
      shown.width=Math.max(1,Math.round(bitmap.width*scale));shown.height=Math.max(1,Math.round(bitmap.height*scale));
      shown.getContext("2d")?.drawImage(bitmap,0,0,shown.width,shown.height);
      const ratio=Math.min(1,256/Math.max(bitmap.width,bitmap.height));
      const sampled=surface(Math.max(1,Math.round(bitmap.width*ratio)),Math.max(1,Math.round(bitmap.height*ratio)));
      try{
        const ctx=context(sampled);ctx.imageSmoothingEnabled=false;ctx.drawImage(bitmap,0,0,sampled.width,sampled.height);
        setSampleData(ctx.getImageData(0,0,sampled.width,sampled.height).data);choose(0,0,bitmap);
      }finally{dispose(sampled);}
    });
  }
  function exportPalette(type:string){
    void job.run(async()=>{
      if(type==="png"){
        const c=surface(colors.length*56,56),ctx=context(c);
        try{colors.forEach((item,i)=>{ctx.fillStyle=item.hex;ctx.fillRect(i*56,0,56,56);});
          return (await encode(c,"image/png",1)).blob;}finally{dispose(c);}
      }
      return new Blob([type==="css"?cssPalette(colors):type==="json"?JSON.stringify(colors,null,2):textPalette(colors)],
        {type:type==="json"?"application/json":type==="css"?"text/css":"text/plain"});
    },file=>downloadFile({name:"palette."+type,file}));
  }
  const current=sample[3]?color(sample.slice(0,3)):null;
  return <div className="@container"><div className="grid items-start gap-4 @[52rem]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
    <Panel><Picker label="Image to analyze" accepted={!!filename} action="Replace image" accept={imageFormats.join(",")} disabled={job.busy} onFiles={files=>{
      if(files.length!==1){job.setError("Choose one image.");return;}load(files[0]);
    }}/>
    {filename&&<p className="break-all text-sm">{filename}</p>}
    <canvas ref={canvas} width={0} height={0} role="img" aria-label="Image pixel picker. Use arrow keys to sample adjacent pixels." tabIndex={sampleData?0:undefined}
      className="max-w-full rounded border" onClick={event=>{
        const b=source.current;if(!b)return; const rect=event.currentTarget.getBoundingClientRect();
        const [x,y]=pixelCoordinate(rect,event.clientX,event.clientY,b.width,b.height);choose(x,y);
      }} onKeyDown={event=>{
        const delta:Record<string,number[]>={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
        const move=delta[event.key];if(move){event.preventDefault();choose(position.x+move[0],position.y+move[1]);}
      }}/>
    {sample.length>0&&<div className="grid gap-2"><p role="status">Pixel {position.x+1}, {position.y+1} · {current?
      current.hex+" · RGB "+current.rgb.join(", ")+" · HSL "+current.hsl.join(", "):"Transparent"}</p>
      {current&&<Copy label="Copy sampled HEX" value={current.hex}/>}</div>}
    <JobStatus job={job}/></Panel>
    <div className="@container"><Panel><h2 className="text-lg font-semibold">Representative colors</h2>
      {!sampleData&&<p className="text-sm text-muted-foreground">Select an image to analyze its colors.</p>}
      {sampleData&&<>
      <label>Colors <select value={count} onChange={event=>setCount(Number(event.target.value))}>{Array.from({length:15},(_,i)=>i+2).map(n=><option key={n}>{n}</option>)}</select></label>
      {!colors.length&&<p>This sample contains only transparent pixels.</p>}
      <ul className="grid gap-2 @[28rem]:grid-cols-2 @[42rem]:grid-cols-3">{colors.map((item,i)=><li key={i} className="grid min-w-0 gap-1 break-words rounded border p-2">
        <span className="h-8 rounded border" style={{background:item.hex}} aria-hidden/>
        <span>{item.hex} · {item.percent.toFixed(1)}%</span><span>RGB {item.rgb.join(", ")} · HSL {item.hsl.join(", ")}</span>
        <div className="actions"><Copy label="Copy HEX" value={item.hex}/><Copy label="Copy RGB" value={"rgb("+item.rgb.join(", ")+")"}/>
          <Copy label="Copy HSL" value={"hsl("+item.hsl[0]+", "+item.hsl[1]+"%, "+item.hsl[2]+"%)"}/></div></li>)}</ul>
      {!!colors.length&&<div className="actions">{["css","png","json","txt"].map(type=><button key={type} type="button" disabled={job.busy}
        onClick={()=>exportPalette(type)}>Download {type==="txt"?"text":type.toUpperCase()}</button>)}</div>}
      </>}</Panel></div>
  </div></div>;
}
