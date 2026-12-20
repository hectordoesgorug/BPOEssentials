"use client";

import { useState, type ReactNode, type PointerEvent } from "react";

export function Comparison({original,output,outputLabel,originalDetails,outputDetails}:{
  original:ReactNode;output:ReactNode;outputLabel:string;originalDetails?:string;outputDetails?:string;
}){
  const [position,setPosition]=useState(50);
  function move(event:PointerEvent<HTMLDivElement>){
    const bounds=event.currentTarget.getBoundingClientRect();
    setPosition(Math.max(0,Math.min(100,Math.round((event.clientX-bounds.left)/bounds.width*100))));
  }
  return <div className="grid min-w-0 gap-2">
    <div className="flex flex-wrap justify-between gap-2 text-sm"><span>Original{originalDetails&&" · "+originalDetails}</span>
      <span>{outputLabel}{outputDetails&&" · "+outputDetails}</span></div>
    <div className="relative flex h-[clamp(16rem,42vw,44rem)] min-w-0 touch-pan-y select-none items-center justify-center overflow-hidden rounded-lg border bg-hover"
      onPointerDown={event=>{event.currentTarget.setPointerCapture(event.pointerId);move(event);}}
      onPointerMove={event=>{if(event.currentTarget.hasPointerCapture(event.pointerId))move(event);}}>
      <div className="comparison-layer absolute inset-0">{original}</div>
      <div className="comparison-layer absolute inset-0" style={{clipPath:"inset(0 0 0 "+position+"%)"}}>{output}</div>
      <div aria-hidden className="pointer-events-none absolute inset-y-0 w-0.5 bg-foreground shadow" style={{left:position+"%"}}>
        <span className="absolute top-1/2 grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-background bg-foreground text-background">↔</span>
      </div>
    </div>
    <label className="grid gap-1 text-sm">Comparison position
      <input type="range" min={0} max={100} value={position} aria-label="Comparison position"
        aria-valuetext={position+"% original"} onChange={event=>setPosition(Number(event.target.value))}/>
    </label>
  </div>;
}
