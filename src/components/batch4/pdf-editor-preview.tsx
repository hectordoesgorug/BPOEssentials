"use client";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { openPdf, renderPage } from "@/lib/batch3/pdf-client";
import { dispose } from "@/lib/batch3/images";
import type { PdfLimits } from "@/lib/batch3/pdf-core";
import { blankView, overlayMatrix, type EditorPage, type Overlay, type Point, type View } from "@/lib/batch4/pdf-editor";
import type { PageSize } from "../preview-toolbar";

export function EditorPreview({page,limits,objects,selected,onView,onSize,onDown,onMove,onUp}:{
  page:EditorPage;limits:PdfLimits;objects:Overlay[];selected?:string;onView:(v:View|undefined)=>void;
  onSize:(size:PageSize)=>void;
  onDown:(p:Point,id:string|undefined,resize:boolean)=>void;onMove:(p:Point)=>void;onUp:(p:Point)=>void;
}) {
  const canvas=useRef<HTMLCanvasElement>(null),svg=useRef<SVGSVGElement>(null);
  const [view,setView]=useState<View>(),[error,setError]=useState("");
  const [images,setImages]=useState<Record<string,string>>({});
  useEffect(()=>{
    let active=true;
    const entries=objects.filter(o=>o.image);
    if(entries.length)void Promise.all(entries.map(async o=>{
      const url=await new Promise<string>((resolve,reject)=>{
        const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=reject;reader.readAsDataURL(o.image!);
      });
      return [o.id,url] as const;
    })).then(values=>{if(active)setImages(Object.fromEntries(values));}).catch(()=>{});
    return ()=>{active=false;};
  },[objects]);
  useEffect(()=>{
    const c=canvas.current;if(!c)return;
    const controller=new AbortController();
    let close:(()=>Promise<void>)|undefined;
    setView(undefined);onView(undefined);setError("");
    void (async()=>{
      if(!page.source){
        const v=blankView(page.width,page.height,page.rotation);
        onSize({width:v.width,height:v.height});
        c.width=Math.ceil(v.width);c.height=Math.ceil(v.height);
        const ctx=c.getContext("2d");if(ctx){ctx.fillStyle="white";ctx.fillRect(0,0,c.width,c.height);}
        setView(v);onView(v);return;
      }
      const handle=await openPdf(page.source,controller.signal);close=handle.close;
      try{
        const p=await handle.pdf.getPage(page.index+1),base=p.getViewport({scale:1,rotation:(p.rotate+page.rotation)%360});
        controller.signal.throwIfAborted();onSize({width:base.width,height:base.height});
        const v=p.getViewport({scale:Math.min(1.5,1000/Math.max(base.width,base.height)),rotation:(p.rotate+page.rotation)%360});
        await renderPage(p,c,v,limits,controller.signal,1);
        controller.signal.throwIfAborted();setView(v);onView(v);
      }finally{await handle.close();close=undefined;}
    })().catch(e=>{if(!controller.signal.aborted)setError(e instanceof Error?e.message:"Preview failed.");});
    return ()=>{controller.abort();if(close)void close();dispose(c);};
  },[page,limits,onView,onSize]);
  function position(e:PointerEvent<SVGSVGElement>):Point {
    const rect=e.currentTarget.getBoundingClientRect();
    return {x:Math.max(0,Math.min(view!.width,(e.clientX-rect.left)*view!.width/rect.width)),
      y:Math.max(0,Math.min(view!.height,(e.clientY-rect.top)*view!.height/rect.height))};
  }
  return <div className="min-w-0">
    {error&&<p role="alert" className="text-error">{error}</p>}
    <div className="relative w-full min-w-0 border border-control bg-white">
      <canvas ref={canvas} role="img" aria-label="PDF page preview" className="block h-auto w-full"/>
      {view&&<svg ref={svg} aria-label="Page overlay workspace" className="absolute inset-0 h-full w-full touch-none"
        viewBox={"0 0 "+view.width+" "+view.height}
        onPointerDown={e=>{
          const target=e.target as Element,group=target.closest("[data-object]");
          e.currentTarget.setPointerCapture(e.pointerId);
          onDown(position(e),group?.getAttribute("data-object")??undefined,!!target.closest("[data-resize]"));
        }}
        onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))onMove(position(e));}}
        onPointerUp={e=>{onUp(position(e));if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);}}
        onPointerCancel={e=>onUp(position(e))}>
        <rect width={view.width} height={view.height} fill="transparent"/>
        {objects.map(o=><g key={o.id} data-object={o.id} transform={"matrix("+overlayMatrix(o,view).join(" ")+")"}>
          {o.kind==="Text"?<text x={0} y={o.height*.85} fontSize={Math.min(o.height*.75,o.width/Math.max(.01,o.textWidth??2))} fontFamily="Helvetica, Arial, sans-serif" fontWeight={o.bold?"bold":"normal"} fill={o.color}>{o.text}</text>:
            o.kind==="Image"?<image width={o.width} height={o.height} href={images[o.id]} preserveAspectRatio="none"/>:
            o.kind==="Freehand"?<polyline points={(o.points??[]).map(p=>p.x*o.width+","+p.y*o.height).join(" ")} fill="none" stroke={o.color} strokeWidth={1}/>:
            o.kind==="Line"?<line x1={0} y1={o.height} x2={o.width} y2={0} stroke={o.color} strokeWidth={1}/>:
            <rect width={o.width} height={o.height} fill={o.kind==="Whiteout"?"white":o.color} opacity={o.kind==="Highlight"?.35:1}/>}
          <rect width={o.width} height={o.height} fill="transparent" stroke={selected===o.id?"#168e80":"none"} strokeWidth={1}/>
          {selected===o.id&&<rect data-resize="true" x={o.width-5} y={o.height-5} width={10} height={10} fill="#168e80"/>}
        </g>)}
      </svg>}
    </div>
  </div>;
}
