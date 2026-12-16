"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { pdfLimits, pdfInspectionBudget } from "@/lib/batch3/pdf-limits";
import { Panel } from "../workbench";
import { usePreferences } from "../preferences";
import { batchSettings, withBatchSettings } from "@/lib/preferences";
import { checkFiles, extensionParts, imageExtension, imageFormats, mobileLayout, type ImageFormat, type OutputFile } from "@/lib/batch3/files";
import { decode, dispose, encode } from "@/lib/batch3/images";
import { openPdf, pageChoices, pdfWork, placementTransform, rasterPage, renderPage, viewportSize, type PdfHandle } from "@/lib/batch3/pdf-client";
import type { PageGroup, PdfLimits, Placement } from "@/lib/batch3/pdf-core";
import type { PageViewport } from "pdfjs-dist";
import { Downloads, JobStatus, Picker, useJob } from "./shared";

type Document = { id:string; file:File; pages:number; selection:string; navigation:boolean; credentials:boolean; handle?:PdfHandle };
type Mode = "merge"|"split"|"signature"|"raster";
type Visual = { page:number; x:number; y:number; size:number; rotation:number; opacity:number; image:Blob };
type PageGeometry = { viewport:PageViewport;width:number;height:number };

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
    void handle.pdf.getPage(index+1).then(async page=>{
      const base=page.getViewport({scale:1});
      const side=thumbnail?100:620;
      const viewport=page.getViewport({scale:Math.min(1,side/Math.max(base.width,base.height))});
      const geometry={viewport,...viewportSize(viewport,limits)};
      await renderPage(page,canvas,viewport,limits,controller.signal);
      onGeometry?.(geometry);
    }).catch(failure=>{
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

function LazyThumbnail({ handle, limits }: { handle: PdfHandle; limits: PdfLimits }) {
  const host = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!host.current) return;
    if (!("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(entries => {
      setVisible(entries[0].isIntersecting);
    });
    observer.observe(host.current);
    return () => observer.disconnect();
  }, []);
  return <div ref={host} className="min-h-24 min-w-16">
    {visible && <PdfCanvas handle={handle} index={0} limits={limits} thumbnail/>}
  </div>;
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

function SignatureOverlay({items,active,box,move}:{items:Visual[];active:number;box:PageGeometry;move:(x:number,y:number)=>void}) {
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
  return <canvas ref={ref} width={box.width} height={box.height} aria-label="Signature placement overlay"
    className="absolute inset-0 h-full w-full touch-none"
    onPointerDown={event=>{event.currentTarget.setPointerCapture(event.pointerId);reposition(event);}}
    onPointerMove={event=>{if(event.currentTarget.hasPointerCapture(event.pointerId))reposition(event);}}/>;
}

export function PdfTools({mode}:{mode:Mode}) {
  const [layoutMobile,setLayoutMobile]=useState(false);
  useEffect(()=>{
    const update=()=>setLayoutMobile(mobileLayout());
    update();window.addEventListener("resize",update);
    return ()=>window.removeEventListener("resize",update);
  },[]);
  const displayLimits=pdfLimits(layoutMobile);
  const prefs=usePreferences();
  const [docs,setDocs]=useState<Document[]>([]);
  const [limits,setLimits]=useState<PdfLimits|null>(null);
  const [outputs,setOutputs]=useState<OutputFile[]>([]);
  const [acknowledged,setAcknowledged]=useState(false),[removeNav,setRemoveNav]=useState(false);
  const [choice,setChoice]=useState(0),[page,setPage]=useState(0);
  const [split,setSplit]=useState<"selection"|"interval"|"individual">("selection"),[interval,setInterval]=useState(2);
  const [dpi,setDpi]=useState<number>(),[format,setFormat]=useState<ImageFormat>("image/png"),[quality,setQuality]=useState(85);
  const [typed,setTyped]=useState(""),[signatureKind,setSignatureKind]=useState("draw"),[upload,setUpload]=useState<File>();
  const [visuals,setVisuals]=useState<Visual[]>([]),[active,setActive]=useState(-1);
  const [box,setBox]=useState<PageGeometry>();
  const [partial,setPartial]=useState<string[]>([]);
  const handles=useRef<PdfHandle[]>([]);
  const drawing=useRef<HTMLCanvasElement>(null);
  const dragged=useRef<number | null>(null);
  const job=useJob();
  const current=docs[choice], effectiveDpi=dpi??batchSettings(prefs.state).pdfDpi;
  useEffect(()=>()=>{for(const handle of handles.current)void handle.close();},[]);

  function selectPage(next:number){setPage(next);setBox(undefined);}
  function load(files:File[]){
    void job.run(async(signal,report)=>{
      const caps=(await import("@/lib/batch3/pdf-core")).pdfLimits(mobileLayout());
      checkFiles(files,mode==="merge"?caps.pages:1,caps.input,caps.total);
      if(docs.length&&!window.confirm("Replace the current PDFs and discard their work?"))return undefined;
      const readOnly=mode==="raster";
      const {counts,navigation,credentials}=await pdfWork({kind:"inspect",files,limits:caps,readOnly,raster:readOnly,assessNavigation:!readOnly},signal,report);
      const opened:PdfHandle[]=[];
      try{
        for(const file of files)opened.push(await openPdf(file,signal));
        signal.throwIfAborted();
        return {caps,loaded:files.map((file,i)=>({id:crypto.randomUUID(),file,pages:counts[i],navigation:navigation[i],credentials:credentials[i],selection:counts[i]===1?"1":"1-"+counts[i],handle:opened[i]})),opened};
      }catch(error){await Promise.all(opened.map(handle=>handle.close()));throw error;}
    },result=>{
      if(!result)return;
      for(const handle of handles.current)void handle.close();
      handles.current=result.opened;
      setAcknowledged(false);setRemoveNav(false);setLimits(result.caps);setDocs(result.loaded);setOutputs([]);setChoice(0);selectPage(0);setVisuals([]);setActive(-1);setPartial([]);
    });
  }
  function moveDoc(index:number, destination=index-1){
    if(destination<0||destination>=docs.length||index===destination)return;
    setDocs(previous=>{
      const next=[...previous];const [item]=next.splice(index,1);next.splice(destination,0,item);return next;
    });
    setChoice(0);selectPage(0);setOutputs([]);
  }
  function clear() {
    if ((docs.length || outputs.length || visuals.length || typed || upload || job.busy) &&
      !window.confirm("Clear this workspace and discard its current work?")) return;
    job.reset();setAcknowledged(false);setRemoveNav(false);
    for (const handle of handles.current) void handle.close();
    handles.current=[];dragged.current=null;
    setDocs([]);setOutputs([]);setChoice(0);selectPage(0);setVisuals([]);setActive(-1);
    setTyped("");setUpload(undefined);setSignatureKind("draw");setPartial([]);setLimits(null);job.setError("");
    const canvas=drawing.current;canvas?.getContext("2d")?.clearRect(0,0,canvas.width,canvas.height);
  }
  function removeDoc(index:number) {
    const doc=docs[index];
    if(doc.handle){void doc.handle.close();handles.current=handles.current.filter(handle=>handle!==doc.handle);}
    setAcknowledged(false);setRemoveNav(false);setDocs(before=>before.filter((_,i)=>i!==index));setChoice(0);selectPage(0);setOutputs([]);
  }
  function modifyVisual(patch:Partial<Visual>){
    setVisuals(previous=>previous.map((item,i)=>i===active?{...item,...patch}:item));setOutputs([]);
  }
  function addVisual(){
    if(!limits||!current)return;
    void job.run(async()=>{
      if(visuals.length>=100)throw Error("Use up to 100 placements per document.");
      let canvas=drawing.current, temporary=false;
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
          const ctx=canvas.getContext("2d");
          if(!ctx)throw Error("Canvas is unavailable.");
          ctx.font="italic 55px cursive";ctx.fillStyle="#16294d";ctx.textBaseline="middle";
          ctx.fillText(typed.normalize("NFC"),6,52,468);
        }
        if(!canvas)throw Error("Draw a signature.");
        const pixels=canvas.getContext("2d")?.getImageData(0,0,canvas.width,canvas.height).data;
        if(!pixels?.some((value,i)=>i%4===3&&value>0))throw Error("The signature is blank.");
        return (await encode(canvas,"image/png",1,5*1024*1024)).blob;
      }finally{if(temporary&&canvas)dispose(canvas);}
    },image=>{
      setVisuals([...visuals,{page,x:50,y:65,size:28,rotation:0,opacity:100,image}]);setActive(visuals.length);setOutputs([]);
    });
  }
  function runOutput(){
    if(!limits||!current)return;
    void job.run(async(signal,report)=>{
      const base=extensionParts(current.file.name)[0];
      if(mode==="signature"){
        if(!visuals.length||!current.handle)throw Error("Add a visual signature placement.");
        const images=Array.from(new Set(visuals.map(item=>item.image)));
        const placements:Placement[]=[];
        for(const item of visuals){
          signal.throwIfAborted();
          const bitmap=await createImageBitmap(item.image);
          try{
            const pdfPage=await current.handle.pdf.getPage(item.page+1);
            const viewport=pdfPage.getViewport({scale:1}), w=viewport.width*item.size/100;
            placements.push({page:item.page,image:images.indexOf(item.image),opacity:item.opacity/100,
              ...placementTransform(viewport,viewport.width*item.x/100,viewport.height*item.y/100,w,w*bitmap.height/bitmap.width,item.rotation)});
          }finally{bitmap.close();}
        }
        const [blob]=(await pdfWork({kind:"sign",files:[current.file],limits,images,placements,removeNavigation:removeNav},signal,report)).files;
        return {files:[{name:base+"-signed.pdf",file:blob}],failed:[]};
      }
      if(mode==="raster"){
        if(!current.handle)throw Error("Open a PDF first.");
        const pages=pageChoices(current.selection,current.pages);
        const result:OutputFile[]=[], failed:string[]=[];
        let retained=0;
        for(const [i,index] of pages.entries()){
          signal.throwIfAborted();report("Rendering page "+(i+1)+" of "+pages.length);
          try{
            const output=await rasterPage(current.handle.pdf,index,effectiveDpi,format,quality/100,limits,signal);
            if(retained+output.blob.size>limits.output)throw Error("Retained output limit reached.");
            retained+=output.blob.size;result.push({name:"page-"+String(index+1).padStart(3,"0")+"."+imageExtension(format),file:output.blob});
          }catch(error){signal.throwIfAborted();failed.push("Page "+(index+1)+" — "+(error instanceof Error?error.message:"Rendering failed."));}
        }
        return {files:result,failed};
      }
      let groups:PageGroup[][];
      if(mode==="merge")groups=[docs.map((doc,document)=>({document,pages:pageChoices(doc.selection,doc.pages)}))];
      else if(split==="selection")groups=current.selection.split(",").map(range=>[{document:0,pages:pageChoices(range,current.pages)}]);
      else{
        const step=split==="individual"?1:interval;
        if(!Number.isInteger(step)||step<1||step>current.pages)throw Error("Enter a valid page interval.");
        groups=[];
        for(let i=0;i<current.pages;i+=step)groups.push([{document:0,pages:Array.from({length:Math.min(step,current.pages-i)},(_,j)=>i+j)}]);
      }
      const result=await pdfWork({kind:"copy",files:docs.map(doc=>doc.file),groups,limits,removeNavigation:removeNav},signal,report);
      return {files:result.files.map((file,i)=>({file,name:mode==="merge"?"merged.pdf":base+"-"+(i+1)+".pdf"})),failed:[]};
    },result=>{setOutputs(result.files);setPartial(result.failed);});
  }
  let rasterDimensions="";
  if(mode==="raster"&&box&&limits){
    try{const size=viewportSize({width:box.viewport.width*effectiveDpi/72/box.viewport.scale,
      height:box.viewport.height*effectiveDpi/72/box.viewport.scale},limits);
      rasterDimensions=size.width+" × "+size.height+" pixels";
    }catch{rasterDimensions="Selected DPI exceeds the pixel limit for this page.";}
  }
  const activeVisual=visuals[active];
  return <>
    <Panel>
      {mode==="signature"&&<p>Place a visual signature on a copy of the PDF.</p>}
      {mode==="raster"&&<div className="grid gap-1 text-sm text-muted-foreground">
        <p>Limit for this layout · {displayLimits.input/1048576} MiB per PDF, {displayLimits.total/1048576} MiB combined, {displayLimits.pages} pages. Decoded inspection budget · {pdfInspectionBudget/1048576} MiB per document.</p>
        <p>Decoded content can exceed the budget even in a small PDF. Embedded files and other unsupported features can prevent conversion. Images render page content without annotations or interactive actions.</p>
      </div>}
      <Picker label={mode==="merge"?"PDF documents":"PDF document"} accept=".pdf,application/pdf" multiple={mode==="merge"}
        disabled={job.busy} onFiles={load}/>
      <div className="actions"><button type="button" className="border border-control" onClick={clear}>Clear</button></div>
      {mode==="raster"&&docs.some(doc=>doc.credentials)&&<p role="status">This document contains Content Credentials metadata. PDF pages can be rendered, but the original embedded credentials will not be carried into the generated images. Authenticity is not verified.</p>}
      {mode!=="raster"&&docs.some(doc=>doc.navigation)&&<div className="grid gap-3 rounded border p-3">
        <p>This PDF contains links or bookmarks that cannot be reliably preserved. Continuing will remove these navigation elements from the generated PDF. Some document-level features may also be lost. The original file will remain unchanged.</p>
        <label className="check"><input type="checkbox" checked={acknowledged} disabled={job.busy||removeNav} onChange={e=>setAcknowledged(e.target.checked)}/> I understand and acknowledge the loss of navigation and possible document-level features.</label>
        <button type="button" disabled={!acknowledged||removeNav||job.busy} onClick={()=>{setRemoveNav(true);setOutputs([]);}}>Remove navigation and continue</button>
        {removeNav&&<p role="status">Navigation removal enabled for this batch.</p>}
      </div>}
      {docs.map((doc,index)=><div key={doc.id} className="grid min-w-0 gap-2 rounded border p-3"
        onDragOver={e=>{if(mode==="merge"&&dragged.current!==null)e.preventDefault();}}
        onDrop={e=>{if(dragged.current!==null){e.preventDefault();moveDoc(dragged.current,index);dragged.current=null;}}}>
        {mode==="merge"&&limits&&doc.handle&&<div className="flex items-center gap-3">
          <LazyThumbnail handle={doc.handle} limits={limits}/>
          <span draggable={!job.busy} onDragStart={e=>{dragged.current=index;e.dataTransfer.setData("text/plain",String(index));}} onDragEnd={()=>{dragged.current=null;}}
            className="cursor-grab" title="Drag to reorder" aria-label="Drag to reorder">⠿</span>
          <span>Position {index+1}</span>
        </div>}
        <p className="break-all font-semibold">{doc.file.name} · {doc.pages} pages</p>
        {mode==="merge"&&<div className="actions">
          <button type="button" disabled={index===0||job.busy} aria-label={"Move document "+(index+1)+" up"} onClick={()=>moveDoc(index)}>Move up</button>
          <button type="button" disabled={index===docs.length-1||job.busy} aria-label={"Move document "+(index+1)+" down"} onClick={()=>moveDoc(index,index+1)}>Move down</button>
          <button type="button" disabled={job.busy} aria-label={"Remove document "+(index+1)} onClick={()=>removeDoc(index)}>Remove</button>
          <button type="button" disabled={job.busy} onClick={()=>{setChoice(index);selectPage(0);}}>Preview document {index+1}</button>
        </div>}
        {(mode==="merge"||mode==="raster"||mode==="split"&&split==="selection")&&<label className="grid gap-1">
          {mode==="split"?"Page groups (comma separated)":"Export pages"}<input disabled={job.busy} value={doc.selection} onChange={event=>{
            const selection=event.target.value;setDocs(before=>before.map((item,i)=>i===index?{...item,selection}:item));setOutputs([]);
          }}/></label>}
      </div>)}
      {mode==="split"&&<label className="grid gap-1">Split method<select value={split} disabled={job.busy} onChange={event=>{setSplit(event.target.value as typeof split);setOutputs([]);}}>
        <option value="selection">Pages and ranges</option><option value="interval">Fixed intervals</option><option value="individual">Every page</option></select></label>}
      {mode==="split"&&split==="interval"&&<label>Pages per output <input type="number" min={1} value={interval} disabled={job.busy}
        onChange={event=>{setInterval(Number(event.target.value));setOutputs([]);}}/></label>}
      {current?.handle&&limits&&<div className="grid gap-3">
        <div className="flex flex-nowrap items-end gap-1 sm:gap-2">
          <button type="button" className="shrink-0 whitespace-nowrap px-2 text-sm sm:px-3" disabled={page===0} onClick={()=>selectPage(page-1)}>Previous page</button>
          <label className="grid min-w-0 gap-1">Page <input className="w-16 sm:w-24" type="number" min={1} max={current.pages} value={page+1} onChange={event=>selectPage(Math.min(current.pages-1,Math.max(0,Number(event.target.value)-1)))}/></label>
          <button type="button" className="shrink-0 whitespace-nowrap px-2 text-sm sm:px-3" disabled={page===current.pages-1} onClick={()=>selectPage(page+1)}>Next page</button>
        </div>
        <div className="flex flex-wrap gap-2">
          {Array.from({length:Math.min(4,current.pages)},(_,i)=>Math.min(Math.floor(page/4)*4,Math.max(0,current.pages-4))+i).map(index=><button
            key={choice+":"+index} type="button" aria-label={"Preview page "+(index+1)} aria-pressed={index===page} onClick={()=>selectPage(index)}>
            <PdfCanvas handle={current.handle!} index={index} limits={limits} thumbnail/>{index+1}</button>)}
        </div>
        <div className="relative w-fit max-w-full overflow-hidden rounded border bg-white">
          <PdfCanvas key={choice+":"+page+":"+current.file.name} handle={current.handle} index={page} limits={limits} onGeometry={setBox}/>
          {mode==="signature"&&box&&<SignatureOverlay box={box} items={visuals.filter(item=>item.page===page)} active={activeVisual?.page===page?active:-1}
            move={(x,y)=>modifyVisual({x,y})}/>}
        </div>
      </div>}
      {mode==="raster"&&<fieldset disabled={job.busy} className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1">Resolution preset<select value={[72,150,300].includes(effectiveDpi)?effectiveDpi:"custom"} onChange={event=>{
          if(event.target.value!=="custom"){setDpi(Number(event.target.value));setOutputs([]);}
        }}><option>72</option><option>150</option><option>300</option><option value="custom">Custom DPI</option></select></label>
        <label>DPI <input type="number" min={72} max={300} value={effectiveDpi} onChange={event=>{setDpi(Number(event.target.value));setOutputs([]);}}
          onBlur={()=>{if(effectiveDpi>=72&&effectiveDpi<=300)void prefs.save({action:"settings",change:state=>withBatchSettings(state,{pdfDpi:effectiveDpi})});}}/></label>
        <label className="grid gap-1">Output format<select value={format} onChange={event=>{setFormat(event.target.value as ImageFormat);setOutputs([]);}}>
          {imageFormats.map(value=><option key={value} value={value}>{value==="image/jpeg"?"JPEG":value.slice(6).toUpperCase()}</option>)}</select></label>
        {format!=="image/png"&&<label>Quality ({quality}%) <input type="range" min={5} max={95} value={quality} onChange={event=>{setQuality(Number(event.target.value));setOutputs([]);}}/></label>}
        {rasterDimensions&&<output>{rasterDimensions}</output>}
      </fieldset>}
      {mode==="signature"&&current&&<fieldset disabled={job.busy} className="grid gap-3">
        <label>Signature source <select value={signatureKind} onChange={event=>setSignatureKind(event.target.value)}>
          <option value="draw">Draw</option><option value="typed">Type</option><option value="upload">Upload</option></select></label>
        {signatureKind==="draw"&&<><StrokePad canvas={drawing}/><div className="actions"><button type="button" onClick={()=>{
          const c=drawing.current;c?.getContext("2d")?.clearRect(0,0,c.width,c.height);}}>Clear drawing</button></div></>}
        {signatureKind==="typed"&&<label>Signature text <input maxLength={80} value={typed} onChange={event=>setTyped(event.target.value)}/></label>}
        {signatureKind==="upload"&&<Picker label="Signature image" accept={imageFormats.join(",")} onFiles={files=>{if(files.length===1)setUpload(files[0]);}}/>}
        <div className="actions"><button type="button" onClick={addVisual}>Add signature placement</button></div>
        {visuals.length>0&&<label>Placement <select value={active} onChange={event=>{
          const index=Number(event.target.value);setActive(index);selectPage(visuals[index].page);
        }}>{visuals.map((item,i)=><option key={i} value={i}>Signature {i+1} on page {item.page+1}</option>)}</select></label>}
        {activeVisual&&<div className="grid gap-2 sm:grid-cols-2">
          {([["x","Horizontal position (%)",0,100],["y","Vertical position (%)",0,100],["size","Width (%)",5,90],
            ["rotation","Rotation (degrees)",-180,180],["opacity","Opacity (%)",1,100]] as const).map(([key,label,min,max])=><label key={key}>{label}
            <input type="number" min={min} max={max} value={Math.round(activeVisual[key])}
              onChange={event=>modifyVisual({[key]:Math.max(min,Math.min(max,Number(event.target.value)))})}/></label>)}
          <button type="button" onClick={()=>{setVisuals(items=>items.filter((_,i)=>i!==active));setActive(-1);setOutputs([]);}}>Remove placement</button>
        </div>}
      </fieldset>}
      <div className="actions"><button className="primary" type="button" disabled={!docs.length||job.busy||mode!=="raster"&&docs.some(doc=>doc.navigation)&&!removeNav} onClick={runOutput}>
        {mode==="merge"?"Merge PDFs":mode==="split"?"Split PDF":mode==="signature"?"Export signed copy":"Render selected pages"}</button></div>
      <JobStatus job={job}/>
      {!!partial.length&&<ul role="alert" className="text-error">{partial.map(message=><li key={message}>{message}</li>)}</ul>}
    </Panel>
    <Downloads job={job} entries={outputs} limit={limits?.output??0}/>
  </>;
}
