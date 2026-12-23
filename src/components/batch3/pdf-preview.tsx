"use client";
import { useEffect, useRef, useState } from "react";
import { openPdf, renderPage } from "@/lib/batch3/pdf-client";
import { dispose } from "@/lib/batch3/images";
import type { pdfLimits } from "@/lib/batch3/pdf-limits";
import { PreviewPage, PreviewWindow, usePreviewZoom, type PageSize } from "../preview-toolbar";

export function PagePreview({file,page,dpi,limits,label,large=false,zoomable=false}:{file:Blob;page:number;dpi?:number;limits:ReturnType<typeof pdfLimits>;label:string;large?:boolean;zoomable?:boolean}) {
  const canvas=useRef<HTMLCanvasElement>(null),[error,setError]=useState(""),[loading,setLoading]=useState(true);
  const [size,setSize]=useState<PageSize>({width:612,height:792});
  const [rendered,setRendered]=useState<{file:Blob;page:number;dpi?:number}>();
  const controls=usePreviewZoom(size);
  useEffect(()=>{
    const controller=new AbortController(),c=canvas.current!;
    void (async()=>{
      const handle=await openPdf(file,controller.signal);
      try{
        const p=await handle.pdf.getPage(page),base=p.getViewport({scale:1});
        if(!controller.signal.aborted)setSize({width:base.width,height:base.height});
        const scale=dpi?dpi/72:Math.min(large?3:1.5,(large?1400:650)/Math.max(base.width,base.height),
          Math.sqrt(limits.pixels/(base.width*base.height)),limits.side/Math.max(base.width,base.height));
        await renderPage(p,c,p.getViewport({scale}),limits,controller.signal,1);
        if(!controller.signal.aborted){setRendered({file,page,dpi});setError("");setLoading(false);}
      }finally{await handle.close();}
    })().catch(e=>{if(!controller.signal.aborted){setError(e instanceof Error?e.message:"Preview failed.");setLoading(false);}});
    return ()=>{controller.abort();dispose(c);};
  },[file,page,dpi,limits,large]);
  const drawing=<canvas ref={canvas} role="img" aria-label={label} className={zoomable?"block h-full w-full bg-white":"mx-auto block h-auto max-w-full bg-white shadow-sm"}
    hidden={loading||!!error||rendered?.file!==file||rendered?.page!==page||rendered?.dpi!==dpi}/>;
  return <div className="min-w-0">
    {loading&&<p role="status">Loading preview…</p>}
    {error&&<p role="alert">{error}</p>}
    {zoomable?<PreviewWindow controls={controls} label={label}><PreviewPage size={size} zoom={controls.zoom}>{drawing}</PreviewPage></PreviewWindow>:drawing}
  </div>;
}

