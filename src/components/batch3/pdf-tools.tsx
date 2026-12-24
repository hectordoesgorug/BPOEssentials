"use client";
import { ClearButton } from "@/components/clear-button";


import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { pdfLimits, pdfInspectionBudget } from "@/lib/batch3/pdf-limits";
import { Panel } from "../workbench";
import { checkFiles, downloadFile, extensionParts, imageExtension, imageFormats, MiB, mobileLayout, numbered, portableName, storeZip, type ImageFormat, type OutputFile } from "@/lib/batch3/files";
import { decode, dispose, encode } from "@/lib/batch3/images";
import { openPdf, pageChoices, pdfWork, placementTransform, rasterPage, renderPage, viewportSize, type PdfHandle } from "@/lib/batch3/pdf-client";
import type { PageGroup, PdfLimits, Placement } from "@/lib/batch3/pdf-core";
import type { PageViewport } from "pdfjs-dist";
import { PreviewPage, PreviewWindow, usePreviewZoom } from "../preview-toolbar";
import { ArrowDown, ArrowUp, GripVertical, Trash2 } from "lucide-react";
import { Segmented } from "../segmented";
import { EmptyState } from "../empty-state";
import { FileText } from "lucide-react";
import { JobStatus, Picker, useJob } from "./shared";

type Document = { id:string; file:File; pages:number; selection:string; navigation:boolean; credentials:boolean; handle?:PdfHandle };
type Mode = "merge"|"split"|"signature"|"raster";
type Visual = { kind:"signature"|"text"|"date"; text?:string; page:number; x:number; y:number; size:number; rotation:number; opacity:number; image:Blob };
type PageGeometry = { viewport:PageViewport;width:number;height:number };

// Two lanes keep thumbnail rendering bounded across the entire document.
const thumbnailLanes:Promise<void>[]=[Promise.resolve(),Promise.resolve()];
let nextLane=0;
async function thumbnailWork(signal:AbortSignal, work:()=>Promise<void>){
  const lane=nextLane++%thumbnailLanes.length;
  const task=thumbnailLanes[lane].then(()=>{signal.throwIfAborted();return work();});
  thumbnailLanes[lane]=task.catch(()=>{});
  return task;
}

function PdfCanvas({ handle,index,limits,thumbnail=false,onGeometry,onError }: {
  handle:PdfHandle;index:number;limits:PdfLimits;thumbnail?:boolean;
  onGeometry?:(box:PageGeometry)=>void;onError?:(error:string)=>void;
}) {
  const ref=useRef<HTMLCanvasElement>(null);
  const [error,setError]=useState("");
  useEffect(()=>{
    const canvas=ref.current;
    if(!canvas)return;
    const controller=new AbortController();
    const draw=async()=>{
      const page=await handle.pdf.getPage(index+1);
      controller.signal.throwIfAborted();
      const base=page.getViewport({scale:1});
      const side=thumbnail?100:Math.min(1200,limits.side,Math.sqrt(limits.pixels/((base.width*base.height)/Math.max(base.width,base.height)**2)));
      const viewport=page.getViewport({scale:Math.min(1,side/Math.max(base.width,base.height))});
      const geometry={viewport,...viewportSize(viewport,limits)};
      await renderPage(page,canvas,viewport,limits,controller.signal);
      onGeometry?.(geometry);
    };
    void (thumbnail?thumbnailWork(controller.signal,draw):draw()).catch(failure=>{
      if(!controller.signal.aborted){
        const reason=failure instanceof Error?failure.message:"Could not render the PDF preview.";
        setError(reason);onError?.(reason);
      }
    });
    return ()=>{controller.abort();dispose(canvas);};
  },[handle,index,limits,thumbnail,onGeometry,onError]);
  return <><canvas ref={ref} role="img" aria-label={(thumbnail?"Thumbnail":"Preview")+" of page "+(index+1)} className="block max-w-full"/>
    {error&&<small className="text-error">{error}</small>}</>;
}

function LazyThumbnail({handle,limits,index=0}:{handle:PdfHandle;limits:PdfLimits;index?:number}){
  const host=useRef<HTMLDivElement>(null);
  const [visible,setVisible]=useState(false);
  useEffect(()=>{
    if(!host.current)return;
    if(!("IntersectionObserver" in window)){const timer=globalThis.setTimeout(()=>setVisible(true),0);return ()=>globalThis.clearTimeout(timer);}
    const observer=new IntersectionObserver(entries=>{
      setVisible(entries[0].isIntersecting);
    },{rootMargin:"150px"});
    observer.observe(host.current);
    return ()=>observer.disconnect();
  },[]);
  return <div ref={host} className="flex min-h-24 w-full min-w-0 items-center justify-center">
    {visible&&<PdfCanvas handle={handle} index={index} limits={limits} thumbnail/>}
  </div>;
}

function WarningPanel({children}:{children:ReactNode}){
  return <section aria-label="PDF compatibility warning" className="grid gap-3 rounded-xl border border-error/50 bg-error/10 p-4 text-sm text-foreground">
    <h2 className="font-semibold text-error">PDF compatibility warning</h2>{children}
  </section>;
}

function localDate(){
  const now=new Date();
  return now.getFullYear()+"-"+String(now.getMonth()+1).padStart(2,"0")+"-"+String(now.getDate()).padStart(2,"0");
}

function basename(value:string,extension:string){
  const suffix=new RegExp("\\."+extension+"$","i");
  let stripped=value.trim();
  while(suffix.test(stripped))stripped=stripped.replace(suffix,"").trim();
  if(!stripped)throw Error("Enter an output file name.");
  return portableName(stripped);
}

async function textImage(value:string){
  const canvas=document.createElement("canvas");
  canvas.width=480;canvas.height=105;
  try{
    const ctx=canvas.getContext("2d");
    if(!ctx)throw Error("Canvas is unavailable.");
    ctx.font="40px sans-serif";
    const normalized=value.normalize("NFC");
    const width=Math.min(1920,Math.max(32,Math.ceil(ctx.measureText(normalized).width)+12));
    canvas.width=width;canvas.height=56;
    ctx.font="40px sans-serif";ctx.fillStyle="#16294d";ctx.textBaseline="middle";
    ctx.fillText(normalized,6,28,width-12);
    return (await encode(canvas,"image/png",1,5*1024*1024)).blob;
  }finally{dispose(canvas);}
}

function StrokePad({canvas}:{canvas:{current:HTMLCanvasElement|null}}) {
  const last=useRef<{x:number;y:number}|null>(null);
  function position(e:PointerEvent<HTMLCanvasElement>){
    const rect=e.currentTarget.getBoundingClientRect();
    return {x:(e.clientX-rect.left)*e.currentTarget.width/rect.width,y:(e.clientY-rect.top)*e.currentTarget.height/rect.height};
  }
  return <canvas ref={canvas} width={480} height={140} className="max-w-full touch-none rounded border bg-white"
    role="img" aria-label="Draw a signature here, or use typed text or upload below"
    onPointerDown={event=>{
      event.currentTarget.setPointerCapture(event.pointerId);
      last.current=position(event);
    }} onPointerMove={event=>{
      if(!last.current)return;
      const ctx=event.currentTarget.getContext("2d"), point=position(event);
      if(!ctx)return;
      ctx.strokeStyle="#16294d";ctx.lineCap="round";ctx.lineWidth=3;
      ctx.beginPath();ctx.moveTo(last.current.x,last.current.y);ctx.lineTo(point.x,point.y);ctx.stroke();
      last.current=point;
    }} onPointerUp={()=>{last.current=null;}} onPointerCancel={()=>{last.current=null;}}/>;
}

function SignatureOverlay({items,active,position,box,move}:{items:Visual[];active:number;position?:{x:number;y:number};box:PageGeometry;move:(x:number,y:number)=>void}) {
  const ref=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const canvas=ref.current;
    if(!canvas)return;
    let disposed=false;
    const ctx=canvas.getContext("2d");
    ctx?.clearRect(0,0,canvas.width,canvas.height);
    if(!ctx)return;
    async function paint(){
      for(const item of items){
        const bitmap=await createImageBitmap(item.image);
        try{
          if(disposed||!ctx||!canvas)return;
          const w=box.viewport.width*item.size/100,h=w*bitmap.height/bitmap.width;
          ctx.save();ctx.globalAlpha=item.opacity/100;
          ctx.translate(box.viewport.width*item.x/100,box.viewport.height*item.y/100);
          ctx.rotate(item.rotation*Math.PI/180);ctx.drawImage(bitmap,-w/2,-h/2,w,h);ctx.restore();
        }finally{bitmap.close();}
      }
    }
    void paint().catch(()=>{if(!disposed)ctx.clearRect(0,0,box.width,box.height);});
    return ()=>{disposed=true;};
  },[items,box]);
  function reposition(event:PointerEvent<HTMLCanvasElement>){
    if(active<0)return;
    const rect=event.currentTarget.getBoundingClientRect();
    move(Math.max(0,Math.min(100,(event.clientX-rect.left)/rect.width*100)),
      Math.max(0,Math.min(100,(event.clientY-rect.top)/rect.height*100)));
  }
  return <canvas ref={ref} width={box.width} height={box.height} role="group"
    aria-label="Placement surface. Use arrow keys to move the selected placement, or Shift and arrows for larger steps."
    tabIndex={active>=0?0:undefined}
    onKeyDown={event=>{
      if(!position||active<0)return;
      const step=event.shiftKey?5:1;
      const delta:Record<string,[number,number]>={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]};
      const direction=delta[event.key];if(!direction)return;
      event.preventDefault();
      move(Math.max(0,Math.min(100,position.x+direction[0])),Math.max(0,Math.min(100,position.y+direction[1])));
    }}
    className="absolute inset-0 h-full w-full touch-none"
    onPointerDown={event=>{event.currentTarget.setPointerCapture(event.pointerId);reposition(event);}}
    onPointerMove={event=>{if(event.currentTarget.hasPointerCapture(event.pointerId))reposition(event);}}/>;
}


export function PdfTools({mode}:{mode:Mode}){
  const [layoutMobile,setLayoutMobile]=useState(false);
  useEffect(()=>{
    const update=()=>setLayoutMobile(mobileLayout());
    update();window.addEventListener("resize",update);
    return ()=>window.removeEventListener("resize",update);
  },[]);
  const displayLimits=pdfLimits(layoutMobile);
  const [docs,setDocs]=useState<Document[]>([]);
  const [limits,setLimits]=useState<PdfLimits|null>(null);
  const [outputs,setOutputs]=useState<OutputFile[]>([]);
  const [download,setDownload]=useState<OutputFile>();
  const [ackNav,setAckNav]=useState(false),[removeNav,setRemoveNav]=useState(false);
  const [ackCred,setAckCred]=useState(false),[removeCred,setRemoveCred]=useState(false);
  const [choice,setChoice]=useState(0),[page,setPage]=useState(0);
  const [split,setSplit]=useState<"selection"|"interval"|"individual">("selection"),[interval,setInterval]=useState(2);
  const [dpi,setDpi]=useState(150),[format,setFormat]=useState<ImageFormat>("image/png"),[quality,setQuality]=useState(85);
  const [selected,setSelected]=useState<number[]>([]);
  const [filename,setFilename]=useState(mode==="merge"?"merged":"");
  const [typed,setTyped]=useState(""),[signatureKind,setSignatureKind]=useState("draw"),[upload,setUpload]=useState<File>();
  const [text,setText]=useState(""),[date,setDate]=useState(localDate);
  const [visuals,setVisuals]=useState<Visual[]>([]),[active,setActive]=useState(-1);
  const [box,setBox]=useState<PageGeometry>();
  const previewSize=box?{width:box.viewport.width/box.viewport.scale,height:box.viewport.height/box.viewport.scale}:{width:612,height:792};
  const previewZoom=usePreviewZoom(previewSize);
  const [partial,setPartial]=useState<string[]>([]),[pending,setPending]=useState<OutputFile>();
  const handles=useRef<PdfHandle[]>([]);
  const drawing=useRef<HTMLCanvasElement>(null);
  const dragged=useRef<number | null>(null);
  const job=useJob();
  const current=docs[choice];
  useEffect(()=>()=>{for(const handle of handles.current)void handle.close();},[]);

  function invalidate(){setOutputs([]);setDownload(undefined);setPartial([]);setPending(undefined);}
  function resetConsent(){setAckNav(false);setRemoveNav(false);setAckCred(false);setRemoveCred(false);}
  useEffect(()=>{
    if(mode!=="raster"||!current?.handle)return;
    let cancelled=false;
    void current.handle.pdf.getPage(page+1).then(pdfPage=>{
      if(cancelled)return;
      const viewport=pdfPage.getViewport({scale:1});
      setBox({viewport,width:viewport.width,height:viewport.height});
    }).catch(()=>{});
    return ()=>{cancelled=true;};
  },[mode,current?.handle,page]);

  function selectPage(next:number){setPage(next);setBox(undefined);}
  function load(files:File[]){
    const append=mode==="merge"&&docs.length>0;
    if(!append&&docs.length&&!window.confirm("Replace the current PDF and discard its work?"))return;
    void job.run(async(signal,report)=>{
      const caps=pdfLimits(mobileLayout());
      const all=append?[...docs.map(doc=>doc.file),...files]:files;
      checkFiles(all,mode==="merge"?caps.pages:1,caps.input,caps.total);
      const readOnly=mode==="raster";
      const {counts,navigation,credentials}=await pdfWork({kind:"inspect",files,limits:caps,readOnly,raster:readOnly,
        assessNavigation:!readOnly,assessCredentials:!readOnly},signal,report);
      if(counts.reduce((a,b)=>a+b,0)+(append?docs.reduce((a,b)=>a+b.pages,0):0)>caps.pages)throw Error("The combined PDF page count exceeds the limit.");
      const opened:PdfHandle[]=[];
      try{
        for(const file of files)opened.push(await openPdf(file,signal));
        signal.throwIfAborted();
        return {caps,loaded:files.map((file,i)=>({id:crypto.randomUUID(),file,pages:counts[i],navigation:navigation[i],
          credentials:credentials[i],selection:counts[i]===1?"1":"1-"+counts[i],handle:opened[i]})),opened};
      }catch(error){await Promise.all(opened.map(handle=>handle.close()));throw error;}
    },result=>{
      if(!append){for(const handle of handles.current)void handle.close();handles.current=[];}
      handles.current.push(...result.opened);
      const next=append?[...docs,...result.loaded]:result.loaded;
      setLimits(result.caps);setDocs(next);setChoice(0);selectPage(0);resetConsent();invalidate();
      if(!append){
        setVisuals([]);setActive(-1);
        setFilename(mode==="merge"?"merged":extensionParts(files[0].name)[0]+(mode==="split"?"-split":""));
        setSelected(Array.from({length:next[0].pages},(_,i)=>i));
      }
    });
  }
  function moveDoc(index:number,destination:number){
    if(destination<0||destination>=docs.length||index===destination)return;
    setDocs(previous=>{const next=[...previous];const [item]=next.splice(index,1);next.splice(destination,0,item);return next;});
    setChoice(0);selectPage(0);resetConsent();invalidate();
  }
  function clear(){
    job.reset();resetConsent();for(const handle of handles.current)void handle.close();
    handles.current=[];dragged.current=null;setDocs([]);setChoice(0);selectPage(0);setVisuals([]);setActive(-1);
    setTyped("");setText("");setDate(localDate());setUpload(undefined);setSignatureKind("draw");setLimits(null);
    setFilename(mode==="merge"?"merged":"");setSelected([]);invalidate();
    const canvas=drawing.current;canvas?.getContext("2d")?.clearRect(0,0,canvas.width,canvas.height);
  }
  function removeDoc(index:number){
    const doc=docs[index];if(doc.handle){void doc.handle.close();handles.current=handles.current.filter(handle=>handle!==doc.handle);}
    setDocs(before=>before.filter((_,i)=>i!==index));setChoice(0);selectPage(0);resetConsent();invalidate();
  }
  function modifyVisual(patch:Partial<Visual>){
    setVisuals(previous=>previous.map((item,i)=>i===active?{...item,...patch}:item));invalidate();
  }
  function addVisual(kind:"signature"|"text"|"date"){
    if(!current)return;
    void job.run(async()=>{
      if(visuals.length>=100)throw Error("Use up to 100 placements per document.");
      if(kind!=="signature"){
        const value=(kind==="text"?text:date).trim();
        if(!value)throw Error("Enter "+kind+" first.");
        return {image:await textImage(value),text:value};
      }
      let canvas=drawing.current,temporary=false;
      try{
        if(signatureKind==="upload"){
          if(!upload)throw Error("Select a signature image.");
          const {bitmap}=await decode(upload,{side:4096,pixels:4e6});
          try{
            canvas=document.createElement("canvas");temporary=true;
            const scale=Math.min(1,480/bitmap.width,200/bitmap.height);
            canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
            canvas.getContext("2d")?.drawImage(bitmap,0,0,canvas.width,canvas.height);
          }finally{bitmap.close();}
        }else if(signatureKind==="typed"){
          if(!typed.trim())throw Error("Enter a signature.");
          canvas=document.createElement("canvas");temporary=true;canvas.width=480;canvas.height=105;
          const ctx=canvas.getContext("2d");if(!ctx)throw Error("Canvas is unavailable.");
          ctx.font="italic 55px cursive";ctx.fillStyle="#16294d";ctx.textBaseline="middle";ctx.fillText(typed.normalize("NFC"),6,52,468);
        }
        if(!canvas)throw Error("Draw a signature.");
        const pixels=canvas.getContext("2d")?.getImageData(0,0,canvas.width,canvas.height).data;
        if(!pixels?.some((value,i)=>i%4===3&&value>0))throw Error("The signature is blank.");
        return {image:(await encode(canvas,"image/png",1,5*MiB)).blob,text:undefined};
      }finally{if(temporary&&canvas)dispose(canvas);}
    },result=>{
      setVisuals(before=>[...before,{kind,...result,page,x:50,y:65,size:28,rotation:0,opacity:100}]);
      setActive(visuals.length);invalidate();
    });
  }
  function editVisual(value:string){
    if(!value.trim()||!visuals[active])return;
    const index=active;
    void job.run(()=>textImage(value),image=>{
      setVisuals(before=>before.map((item,i)=>i===index?{...item,text:value,image}:item));invalidate();
    });
  }
  function changeSelection(index:number){
    const next=selected.includes(index)?selected.filter(n=>n!==index):[...selected,index].sort((a,b)=>a-b);
    setSelected(next);invalidate();
  }
  function runOutput(){
    if(!limits||!current||mode==="merge"&&docs.length<2)return;
    invalidate();
    void job.run(async(signal,report)=>{
      const base=extensionParts(current.file.name)[0];
      let files:OutputFile[]=[];const failed:string[]=[];
      if(mode==="signature"){
        if(!visuals.length||!current.handle)throw Error("Add a visual placement.");
        const images=Array.from(new Set(visuals.map(item=>item.image))),placements:Placement[]=[];
        for(const item of visuals){
          signal.throwIfAborted();
          const bitmap=await createImageBitmap(item.image);
          try{
            const pdfPage=await current.handle.pdf.getPage(item.page+1);
            const viewport=pdfPage.getViewport({scale:1}),w=viewport.width*item.size/100;
            placements.push({page:item.page,image:images.indexOf(item.image),opacity:item.opacity/100,
              ...placementTransform(viewport,viewport.width*item.x/100,viewport.height*item.y/100,w,w*bitmap.height/bitmap.width,item.rotation)});
          }finally{bitmap.close();}
        }
        const [file]=(await pdfWork({kind:"sign",files:[current.file],limits,images,placements,removeNavigation:removeNav,removeCredentials:removeCred},signal,report)).files;
        files=[{name:numbered(base,"-signed",".pdf"),file}];
      }else if(mode==="raster"){
        if(!current.handle||!selected.length)throw Error("Select at least one page.");
        const stem=basename(filename,"(png|jpg|jpeg|webp|zip)");
        const digits=Math.max(2,String(current.pages).length);
        let retained=0;
        for(const [i,index] of selected.entries()){
          signal.throwIfAborted();report("Rendering page "+(i+1)+" of "+selected.length);
          try{
            const output=await rasterPage(current.handle.pdf,index,dpi,format,quality/100,limits,signal);
            if(retained+output.blob.size>limits.output)throw Error("Retained output limit reached.");
            retained+=output.blob.size;
            files.push({name:numbered(stem,"-page-"+String(index+1).padStart(digits,"0"),"."+imageExtension(format)),file:output.blob});
          }catch(error){signal.throwIfAborted();failed.push("Page "+(index+1)+" — "+(error instanceof Error?error.message:"Rendering failed."));}
        }
        if(!files.length)throw Error("All selected pages failed. "+failed.join("; "));
      }else{
        const stem=basename(filename,"pdf");
        let groups:PageGroup[][];
        if(mode==="merge")groups=[docs.map((doc,document)=>({document,pages:pageChoices(doc.selection,doc.pages)}))];
        else if(split==="selection")groups=current.selection.split(",").map(range=>[{document:0,pages:pageChoices(range,current.pages)}]);
        else{
          const step=split==="individual"?1:interval;
          if(!Number.isInteger(step)||step<1||step>current.pages)throw Error("Enter a valid page interval.");
          groups=[];
          for(let i=0;i<current.pages;i+=step)groups.push([{document:0,pages:Array.from({length:Math.min(step,current.pages-i)},(_,j)=>i+j)}]);
        }
        const result=await pdfWork({kind:"copy",files:docs.map(doc=>doc.file),groups,limits,removeNavigation:removeNav,removeCredentials:removeCred},signal,report);
        files=result.files.map((file,i)=>({file,name:numbered(stem,mode==="merge"||result.files.length===1?"":"-"+String(i+1).padStart(2,"0"),".pdf")}));
      }
      const packed=files.length===1?files[0]:{name:numbered(basename(filename,mode==="raster"?"(png|jpg|jpeg|webp|zip)":"pdf"),"",".zip"),
        file:await storeZip(files,limits.output,signal,report)};
      return {files,failed,packed};
    },result=>{
      setOutputs(result.files);setPartial(result.failed);setDownload(result.packed);
      if(result.failed.length)setPending(result.packed);
      else {try{downloadFile(result.packed);}catch{job.setError("Automatic download failed. Use the recovery download below.");}}
    });
  }

  const activeVisual=visuals[active];
  const needsNav=mode!=="raster"&&docs.some(doc=>doc.navigation);
  const needsCred=mode!=="raster"&&docs.some(doc=>doc.credentials);
  let dimensions="";
  if(mode==="raster"&&box&&limits){
    try{
      const size=viewportSize({width:box.viewport.width*dpi/72/box.viewport.scale,height:box.viewport.height*dpi/72/box.viewport.scale},limits);
      dimensions=size.width+" × "+size.height+" pixels";
    }catch{dimensions="Selected DPI exceeds the pixel limit for this page.";}
  }
  const compatibility=(needsNav||needsCred)&&<WarningPanel>
        {needsNav&&<div className="grid gap-2">
          <p>This PDF contains links or bookmarks that cannot be reliably preserved. Continuing removes these navigation elements from the generated PDF.</p>
          <label className="check"><input type="checkbox" checked={ackNav} disabled={job.busy||removeNav} onChange={e=>setAckNav(e.target.checked)}/> I acknowledge navigation loss.</label>
          <button type="button" disabled={!ackNav||removeNav||job.busy} onClick={()=>{setRemoveNav(true);invalidate();}}>Remove navigation and continue</button>
          {removeNav&&<p role="status">Navigation removal enabled for this batch.</p>}
        </div>}
        {needsCred&&<div className="grid gap-2">
          <p>This PDF contains Content Credentials that cannot be preserved when generating a modified document. Continuing removes these credentials from the output. The original remains unchanged. Content authenticity has not been verified.</p>
          <label className="check"><input type="checkbox" checked={ackCred} disabled={job.busy||removeCred} onChange={e=>setAckCred(e.target.checked)}/> I acknowledge Content Credentials loss.</label>
          <button type="button" disabled={!ackCred||removeCred||job.busy} onClick={()=>{setRemoveCred(true);invalidate();}}>Remove credentials and continue</button>
          {removeCred&&<p role="status">Content Credentials removal enabled for this batch.</p>}
        </div>}
        <p>Page-only reconstruction can also lose document-level features, including metadata, page labels and other catalog information. Original files remain unchanged.</p>
      </WarningPanel>;
  const preview=current?.handle&&limits&&mode!=="raster"&&<div className="grid gap-3">
    {mode==="merge"&&<label>Export pages <input value={current.selection} disabled={job.busy}
      onChange={e=>{const selection=e.target.value;setDocs(before=>before.map((doc,i)=>i===choice?{...doc,selection}:doc));invalidate();}}/></label>}
    <div className="@container"><div className={"grid gap-2 "+(current.pages>1?"@[38rem]:grid-cols-[auto_minmax(0,1fr)]":"")}>
    <div className={"flex flex-wrap items-end justify-center gap-2 "+(current.pages>1?"@[38rem]:col-start-2":"")}>
      <button type="button" disabled={page===0} onClick={()=>selectPage(page-1)}>Previous page</button>
      <label>Page <input className="w-20" type="number" min={1} max={current.pages} value={page+1}
        onChange={event=>selectPage(Math.min(current.pages-1,Math.max(0,Number(event.target.value)-1)))}/></label>
      <button type="button" disabled={page===current.pages-1} onClick={()=>selectPage(page+1)}>Next page</button>
    </div>
    {current.pages>1&&<div className="flex flex-wrap gap-2 @[38rem]:col-start-1 @[38rem]:row-start-2 @[38rem]:flex-col">
      {Array.from({length:Math.min(4,current.pages)},(_,i)=>Math.min(Math.floor(page/4)*4,Math.max(0,current.pages-4))+i).map(index=>
        <button key={choice+":"+index} type="button" aria-label={"Preview page "+(index+1)} aria-pressed={index===page} onClick={()=>selectPage(index)}>
          <PdfCanvas handle={current.handle!} index={index} limits={limits} thumbnail/>{index+1}</button>)}
    </div>}
    {mode==="signature"?<div className="min-w-0 @[38rem]:col-start-2 @[38rem]:row-start-2">
      <PreviewWindow controls={previewZoom} label="Signature preview"><PreviewPage size={previewSize} zoom={previewZoom.zoom}>
        <div className="relative w-full bg-white [&_canvas]:h-auto [&_canvas]:w-full">
          <PdfCanvas key={choice+":"+page+":"+current.file.name} handle={current.handle} index={page} limits={limits} onGeometry={setBox}/>
          {box&&<SignatureOverlay box={box} items={visuals.filter(item=>item.page===page)}
            active={activeVisual?.page===page?active:-1} position={activeVisual?.page===page?activeVisual:undefined} move={(x,y)=>modifyVisual({x,y})}/>}
        </div>
      </PreviewPage></PreviewWindow>
    </div>:<div className={"relative mx-auto w-full min-w-0 overflow-hidden rounded border bg-white [&_canvas]:h-auto [&_canvas]:w-full "+(current.pages===1?"max-w-[48rem]":"@[38rem]:col-start-2 @[38rem]:row-start-2")}>
      <PdfCanvas key={choice+":"+page+":"+current.file.name} handle={current.handle} index={page} limits={limits} onGeometry={setBox}/>
    </div>}
    </div></div>
  </div>;

  return <>
    <div className="@container"><div className="grid items-start gap-4 @[52rem]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
    <Panel>

      <div className="grid gap-1 text-sm text-muted-foreground">
        <p>Limit for this layout · {displayLimits.input/MiB} MiB per PDF, {displayLimits.pages} pages. Decoded inspection budget · {pdfInspectionBudget/MiB} MiB per document.</p>
      </div>
      {(!current||mode==="merge")&&<Picker label={mode==="merge"?"PDF documents":"PDF document"} accept=".pdf,application/pdf" multiple={mode==="merge"} disabled={job.busy} onFiles={load} keepOpen/>}
      {!current&&job.busy&&<ClearButton description={"Clear selected PDFs, edits and results."} type="button" onClick={clear}>Clear</ClearButton>}
      {current&&<>
      {mode==="raster"&&docs.some(doc=>doc.credentials)&&<WarningPanel>
        <p>Content Credentials will not be carried into the generated images. Content authenticity has not been verified.</p>
      </WarningPanel>}
      {mode!=="signature"&&compatibility}
      {mode==="merge"&&!!docs.length&&<div className="grid gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p>{docs.length} files · {docs.reduce((sum,doc)=>sum+doc.pages,0)} pages</p>
          <button type="button" disabled={job.busy} onClick={()=>{setDocs(before=>[...before].sort((a,b)=>a.file.name.localeCompare(b.file.name)));setChoice(0);selectPage(0);resetConsent();invalidate();}}>Sort A–Z</button>
        </div>
        {docs.map((doc,index)=><div key={doc.id} className="grid min-w-0 grid-cols-[auto_auto_4rem_minmax(0,1fr)] items-center gap-2 rounded-xl bg-surface p-2 sm:grid-cols-[auto_auto_4rem_minmax(0,1fr)_auto]"
          onDragOver={e=>{if(dragged.current!==null)e.preventDefault();}}
          onDrop={e=>{if(dragged.current!==null){e.preventDefault();moveDoc(dragged.current,index);dragged.current=null;}}}>
          <span draggable={!job.busy} onDragStart={e=>{dragged.current=index;e.dataTransfer.setData("text/plain",String(index));}}
            onDragEnd={()=>{dragged.current=null;}} className="cursor-grab" title="Drag to reorder"><GripVertical size={18}/></span>
          <span>{index+1}</span>
          {limits&&doc.handle&&<LazyThumbnail handle={doc.handle} limits={limits}/>}
          <button type="button" className="min-w-0 flex-1 text-left" onClick={()=>{setChoice(index);selectPage(0);}}>
            <span className="block break-all font-semibold">{doc.file.name}</span>
            <small>{doc.pages} pages · {(doc.file.size/MiB).toFixed(2)} MiB</small>
          </button>
          <div className="col-span-full flex justify-end gap-1 sm:col-span-1">
            <button type="button" aria-label={"Move document "+(index+1)+" up"} disabled={!index||job.busy} onClick={()=>moveDoc(index,index-1)}><ArrowUp size={16}/></button>
            <button type="button" aria-label={"Move document "+(index+1)+" down"} disabled={index===docs.length-1||job.busy} onClick={()=>moveDoc(index,index+1)}><ArrowDown size={16}/></button>
            <button type="button" aria-label={"Remove document "+(index+1)} disabled={job.busy} onClick={()=>removeDoc(index)}><Trash2 size={16}/></button>
          </div>
        </div>)}
      </div>}
      {current&&mode!=="merge"&&<p className="break-all font-semibold">{current.file.name} · {current.pages} pages · {(current.file.size/MiB).toFixed(2)} MiB</p>}
      {(mode==="merge"||mode==="split"||mode==="raster")&&<label>File name
        <input value={filename} maxLength={240} disabled={job.busy} onChange={e=>{setFilename(e.target.value);invalidate();}}/>
        <small>{mode==="raster"?".zip or image extension":mode==="split"?".pdf or .zip":".pdf"}</small>
      </label>}
      {mode==="split"&&<>
        <Segmented separate label="Split method" options={["Pages and ranges","Fixed intervals","Every page"] as const}
          value={split==="selection"?"Pages and ranges":split==="interval"?"Fixed intervals":"Every page"}
          onChange={v=>{setSplit(v==="Pages and ranges"?"selection":v==="Fixed intervals"?"interval":"individual");invalidate();}}/>
        {split==="selection"&&current&&<label>Page groups (comma separated)<input value={current.selection} disabled={job.busy}
          onChange={e=>{setDocs(before=>before.map((doc,i)=>i===choice?{...doc,selection:e.target.value}:doc));invalidate();}}/></label>}
        {split==="interval"&&<label>Pages per output <input type="number" min={1} value={interval} disabled={job.busy}
          onChange={e=>{setInterval(Number(e.target.value));invalidate();}}/></label>}
      </>}
      {mode==="raster"&&<fieldset disabled={job.busy} className="grid gap-3">
        <Segmented label="Format" options={["PNG","JPG","WebP"] as const}
          value={format==="image/png"?"PNG":format==="image/jpeg"?"JPG":"WebP"}
          onChange={v=>{setFormat(v==="PNG"?"image/png":v==="JPG"?"image/jpeg":"image/webp");invalidate();}}/>
        {format!=="image/png"&&<label>Quality ({quality}%) <input type="range" min={5} max={95} value={quality} onChange={e=>{setQuality(Number(e.target.value));invalidate();}}/></label>}
        <div className="flex flex-wrap items-end gap-3">
          <Segmented label="Resolution" options={["Screen","Standard","Print"] as const}
            value={dpi===72?"Screen":dpi===150?"Standard":dpi===300?"Print":"" as "Standard"}
            onChange={v=>{setDpi(v==="Screen"?72:v==="Print"?300:150);invalidate();}}/>
          <label className="w-28 max-w-full">DPI <input type="number" min={72} max={300} value={dpi} onChange={e=>{setDpi(Number(e.target.value));invalidate();}}/></label>
        </div>
        <p>{selected.length} selected pages</p>
        {dimensions&&<small>Page {page+1} · {dimensions}</small>}
      </fieldset>}
      {mode==="signature"&&current&&<fieldset disabled={job.busy} className="grid gap-3">
        <Segmented label="Signature source" options={["draw","typed","upload"]}
          labels={{draw:"Draw",typed:"Type",upload:"Upload"}} value={signatureKind} onChange={setSignatureKind}/>
        {signatureKind==="draw"&&<StrokePad canvas={drawing}/>}
        {signatureKind==="typed"&&<label>Signature text <input maxLength={80} value={typed} onChange={e=>setTyped(e.target.value)}/></label>}
        {signatureKind==="upload"&&<>{upload&&<div className="actions"><span className="break-all">{upload.name}</span><button type="button" onClick={()=>setUpload(undefined)}>Remove signature image</button></div>}
          <Picker label="Signature image" accepted={!!upload} accept={imageFormats.join(",")} disabled={job.busy} onFiles={files=>{
            void job.run(async signal=>{
              if(files.length!==1)throw Error("Choose one signature image.");
              const {bitmap}=await decode(files[0],{side:4096,pixels:4e6});
              bitmap.close();signal.throwIfAborted();return files[0];
            },setUpload);
          }}/></>}
        <div className="flex flex-wrap gap-2">
          {signatureKind==="draw"&&<ClearButton description={"Clear the drawn signature. Keep the PDF."} type="button" onClick={()=>{
            const c=drawing.current;c?.getContext("2d")?.clearRect(0,0,c.width,c.height);}}>Clear Signature</ClearButton>}
          <button type="button" onClick={()=>addVisual("signature")}>Add Placement</button>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <label className="min-w-24 flex-1">Text <input maxLength={120} value={text} onChange={e=>setText(e.target.value)}/></label>
          <button type="button" disabled={!text.trim()} onClick={()=>addVisual("text")}>Add Text</button>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <label className="min-w-24 flex-1">Date <input maxLength={80} value={date} onChange={e=>setDate(e.target.value)}/></label>
          <button type="button" disabled={!date.trim()} onClick={()=>addVisual("date")}>Add Date</button>
        </div>
        {!!visuals.length&&<label>Placement <select value={active} onChange={e=>{
          const index=Number(e.target.value);setActive(index);selectPage(visuals[index].page);
        }}><option value={-1}>Select placement</option>{visuals.map((item,i)=><option key={i} value={i}>{item.kind} {i+1} on page {item.page+1}</option>)}</select></label>}
        {activeVisual&&<div className="grid gap-2">
          {activeVisual.kind!=="signature"&&<form key={active} className="flex flex-wrap items-end gap-2" onSubmit={e=>{
            e.preventDefault();const data=new FormData(e.currentTarget);editVisual(String(data.get("placementText")??""));
          }}><label className="min-w-24 flex-1">Edit placement text <input name="placementText" maxLength={120} defaultValue={activeVisual.text}/></label>
            <button type="submit">Save</button></form>}
          <label>Size (%) <input type="number" min={5} max={90} value={Math.round(activeVisual.size)}
            onChange={e=>modifyVisual({size:Math.max(5,Math.min(90,Number(e.target.value)))})}/></label>
          <div className="grid grid-cols-2 gap-2">
            {([["rotation","Rotation (degrees)",-180,180],["opacity","Opacity (%)",1,100]] as const).map(([key,label,min,max])=><label key={key}>{label}
              <input type="number" min={min} max={max} value={Math.round(activeVisual[key])}
                onChange={e=>modifyVisual({[key]:Math.max(min,Math.min(max,Number(e.target.value)))})}/></label>)}
          </div>
          <small>Move the selected placement on the preview with the pointer or arrow keys. Hold Shift for larger steps.</small>
          <button type="button" onClick={()=>{setVisuals(items=>items.filter((_,i)=>i!==active));setActive(-1);invalidate();}}>Remove placement</button>
        </div>}
      </fieldset>}
      <div className="actions"><button className="primary" type="button"
        disabled={!docs.length||mode==="merge"&&docs.length<2||job.busy||needsNav&&!removeNav||needsCred&&!removeCred||mode==="signature"&&!visuals.length||mode==="raster"&&!selected.length}
        onClick={runOutput}>{mode==="merge"?"Merge & Download":mode==="split"?"Split & Download":mode==="signature"?"Download signed PDF":"Convert & Download"}</button>
        <ClearButton description={"Clear selected PDFs, edits and results."} type="button" onClick={clear}>Clear</ClearButton></div>
      </>}
      <JobStatus job={job}/>
      {!!partial.length&&<WarningPanel><p>Conversion was incomplete. Failed pages are excluded.</p>
        <ul className="list-disc pl-5">{partial.map(message=><li key={message}>{message}</li>)}</ul>
        {pending&&<button type="button" onClick={()=>{downloadFile(pending);setPending(undefined);}}>Download partial results</button>}
      </WarningPanel>}
    </Panel>
    <div className="min-w-0">
    {mode==="raster"&&current?.handle&&limits?<Panel><h2 className="font-semibold">Select pages</h2>
      <div className="actions"><button type="button" disabled={job.busy} onClick={()=>{
        setSelected(selected.length===current.pages?[]:Array.from({length:current.pages},(_,i)=>i));invalidate();
      }}>{selected.length===current.pages?"Deselect all":"Select all"}</button></div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Array.from({length:current.pages},(_,index)=><button key={index} type="button" disabled={job.busy}
          aria-label={"Select page "+(index+1)} aria-pressed={selected.includes(index)}
          className={selected.includes(index)?"border-accent bg-selected":"border-control"} onClick={()=>changeSelection(index)}>
          <LazyThumbnail handle={current.handle!} limits={limits} index={index}/>
          <span>Page {index+1} {selected.includes(index)?"Selected":""}</span>
        </button>)}
      </div></Panel>:preview?<Panel>{preview}</Panel>:
      <EmptyState icon={FileText} title="No PDF loaded">{job.busy?"Loading PDF preview...":"Select a PDF to preview its pages."}</EmptyState>}
    {mode==="signature"&&compatibility}
    </div>
    </div>
    </div>
    {download&&!partial.length&&<Panel><h2 className="font-semibold">Download recovery</h2>
      <button type="button" onClick={()=>downloadFile(download)}>Download {download.name}</button>
      <small>The generated file is available here if the automatic download was blocked.</small>
    </Panel>}
    {outputs.length>0&&<span className="sr-only" role="status">{outputs.length} output files generated.</span>}
  </>;
}
