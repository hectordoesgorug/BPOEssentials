"use client";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { MousePointer2, Type, Image, Highlighter, Eraser, Square, Slash, Pencil } from "lucide-react";
import { Panel } from "../workbench";
import { Picker, JobStatus, useJob } from "../batch3/shared";
import { EditorPreview } from "./pdf-editor-preview";
import { useToolReset } from "./use-tool-reset";
import { checkFiles, downloadFile, extensionParts, mobileLayout, numbered } from "@/lib/batch3/files";
import { decode, dispose, encode } from "@/lib/batch3/images";
import { openPdf, pageChoices, pdfWork, renderPage } from "@/lib/batch3/pdf-client";
import { pdfLimits } from "@/lib/batch3/pdf-limits";
import { commit, editorLimits, emptyEditor, exportEditor, overlayAt, redo, uid, undo, validateOverlayText,
  type EditorState, type History, type Overlay, type Point, type View } from "@/lib/batch4/pdf-editor";

const kinds=["Select","Text","Image","Highlight","Whiteout","Rectangle","Line","Freehand"] as const;
const icons=[MousePointer2,Type,Image,Highlighter,Eraser,Square,Slash,Pencil];
type Tool=typeof kinds[number];
const initial=():History=>({past:[],present:emptyEditor(),future:[]});
type Pending={file:File;pages:number;navigation:boolean;credentials:boolean};
type Drag={start:Point;object:Overlay;resize:boolean};

export function PdfEditor() {
  const job=useJob(),[mobile,setMobile]=useState(false);
  useEffect(()=>{const update=()=>setMobile(mobileLayout());update();window.addEventListener("resize",update);return ()=>window.removeEventListener("resize",update);},[]);
  const limits=useMemo(()=>editorLimits(mobile),[mobile]),pdfCaps=useMemo(()=>pdfLimits(mobile),[mobile]);
  const [history,setHistory]=useState<History>(initial),[index,setIndex]=useState(0);
  const [tool,setTool]=useState<Tool>("Select"),[selected,setSelected]=useState<string>();
  const [pending,setPending]=useState<Pending>(),[ack,setAck]=useState(false);
  const [selection,setSelection]=useState("");
  const [image,setImage]=useState<{blob:Blob;width:number;height:number;sourceBytes:number}>(),[view,setView]=useState<View>();
  const [draft,setDraft]=useState<Overlay>(),[result,setResult]=useState<Blob>();
  const drag=useRef<Drag|null>(null),path=useRef<Point[]|null>(null);
  const [documents]=useState(()=>new WeakMap<Blob,{name:string;pages:number}>());
  const state=history.present,page=state.pages[index],objects=page?state.objects[page.id]??[]:[];
  const object=objects.find(o=>o.id===selected);
  function reset(){
    job.reset();setHistory(initial());setIndex(0);setTool("Select");setSelected(undefined);
    setPending(undefined);setAck(false);setSelection("");setImage(undefined);setView(undefined);setDraft(undefined);setResult(undefined);
    drag.current=null;path.current=null;
  }
  useToolReset("pdf-editor",reset);
  function apply(next:EditorState){
    try{setHistory(commit(history,next,limits));setResult(undefined);job.setError("");return true;}
    catch(e){job.setError(e instanceof Error?e.message:"Invalid edit.");return false;}
  }
  function replace(o:Overlay){
    if(!page)return;
    apply({...state,objects:{...state.objects,[page.id]:objects.map(x=>x.id===o.id?o:x)}});
  }
  function selectPage(n:number){setIndex(Math.max(0,Math.min(state.pages.length-1,n)));setSelected(undefined);setDraft(undefined);drag.current=null;path.current=null;}
  function step(direction:"undo"|"redo"){
    const next=direction==="undo"?undo(history):redo(history);
    setHistory(next);setIndex(i=>Math.max(0,Math.min(i,next.present.pages.length-1)));setSelected(undefined);setDraft(undefined);setResult(undefined);
  }
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      if(!(e.ctrlKey||e.metaKey)||e.altKey||/^(INPUT|TEXTAREA|SELECT)$/.test((e.target as Element)?.tagName??""))return;
      if(e.key.toLowerCase()==="z"||e.key.toLowerCase()==="y"){
        e.preventDefault();step(e.key.toLowerCase()==="y"||e.shiftKey?"redo":"undo");
      }
    };
    window.addEventListener("keydown",key);return ()=>window.removeEventListener("keydown",key);
  });
  function load(files:File[]){
    void job.run(async(signal,report)=>{
      checkFiles(files,1,pdfCaps.input,pdfCaps.total);
      const {counts,navigation,credentials}=await pdfWork({kind:"inspect",files,limits:pdfCaps,readOnly:false,
        assessNavigation:true,assessCredentials:true},signal,report);
      return {file:files[0],pages:counts[0],navigation:navigation[0],credentials:credentials[0]};
    },p=>{setPending(p);setAck(false);setSelection("1-"+p.pages);});
  }
  function addDocument(){
    if(!pending)return;
    const {file,pages,navigation,credentials}=pending;
    let selectedPages:number[];
    try{selectedPages=pageChoices(selection,pages);}catch(e){job.setError(e instanceof Error?e.message:"Invalid page selection.");return;}
    const sources=new Set(state.pages.flatMap(p=>p.source?[p.source]:[]));
    if([...sources].reduce((n,b)=>n+b.size,0)+file.size>limits.sources||state.pages.length+selectedPages.length>limits.pages){
      job.setError("The combined source size or page count exceeds the limit.");return;
    }
    void job.run(async(signal,report)=>{
      if(!navigation&&!credentials)return file;
      const converted=await pdfWork({kind:"copy",files:[file],limits:pdfCaps,
        groups:[[{document:0,pages:Array.from({length:pages},(_,i)=>i)}]],removeNavigation:navigation,removeCredentials:credentials},signal,report);
      return converted.files[0];
    },source=>{
      documents.set(source,{name:file.name,pages});
      const added=selectedPages.map(i=>({id:uid(),source,index:i,width:612,height:792,rotation:0}));
      if(apply({...state,pages:[...state.pages,...added]})){setIndex(state.pages.length);setSelected(undefined);setPending(undefined);}
    });
  }
  function addBlank(){
    const blank={id:uid(),index:0,width:612,height:792,rotation:0},next=[...state.pages];
    next.splice(page?index+1:0,0,blank);
    if(apply({...state,pages:next})){setIndex(page?index+1:0);setSelected(undefined);}
  }
  function pageAction(action:"left"|"right"|"rotate"|"delete"){
    if(!page)return;
    const next=[...state.pages];let n=index;
    if(action==="rotate")next[index]={...page,rotation:(page.rotation+90)%360};
    else if(action==="delete"){
      if(next.length===1)return;
      next.splice(index,1);n=Math.min(index,next.length-1);
    }else{
      n=index+(action==="left"?-1:1);if(n<0||n>=next.length)return;
      [next[index],next[n]]=[next[n],next[index]];
    }
    const remaining={...state.objects};
    if(action==="delete")delete remaining[page.id];
    if(apply({...state,pages:next,objects:remaining})){setIndex(n);setSelected(undefined);}
  }
  function add(o:Overlay){
    if(!page)return;
    if(apply({...state,objects:{...state.objects,[page.id]:[...objects,o]}})){setSelected(o.id);setTool("Select");}
  }
  function remove(){
    if(!page||!object)return;
    if(apply({...state,objects:{...state.objects,[page.id]:objects.filter(o=>o.id!==object.id)}}))setSelected(undefined);
  }
  function down(p:Point,id:string|undefined,resize:boolean){
    if(!view||!page||job.busy)return;
    if(tool==="Select"){
      const found=objects.find(o=>o.id===id);setSelected(found?.id);
      if(found)drag.current={start:p,object:found,resize};
    }else if(tool==="Freehand"){path.current=[p];}
    else{
      if(tool==="Image"&&!image){job.setError("Choose an overlay image first.");return;}
      let w=Math.min(130,view.width*.4),h=Math.min(tool==="Text"?34:75,view.height*.25);
      if(tool==="Image"&&image){const scale=Math.min(w/image.width,h/image.height);w=image.width*scale;h=image.height*scale;}
      const o=overlayAt(view,Math.max(0,Math.min(view.width-w,p.x-w/2)),Math.max(0,Math.min(view.height-h,p.y-h/2)),w,h,tool);
      if(tool==="Image"){o.image=image?.blob;o.imageSourceBytes=image?.sourceBytes;}
      add(o);
    }
  }
  function moved(p:Point):Overlay|undefined{
    if(!view||!drag.current)return;
    const {start,object:o,resize}=drag.current;
    if(!resize){
      const a=view.convertToPdfPoint(start.x,start.y),b=view.convertToPdfPoint(p.x,p.y);
      return {...o,x:o.x+b[0]-a[0],y:o.y+b[1]-a[1]};
    }
    const a=o.rotation*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const pdf=view.convertToPdfPoint(p.x,p.y);
    const dx=pdf[0]-o.x,dy=pdf[1]-o.y,w=Math.max(5,dx*c+dy*s),h=Math.max(5,-dx*s+dy*c);
    return {...o,width:w,height:h,x:o.x+s*(h-o.height),y:o.y+c*(o.height-h)};
  }
  function stroke(points:Point[]):Overlay|undefined{
    if(!view||points.length<2)return;
    const xs=points.map(p=>p.x),ys=points.map(p=>p.y),x=Math.min(...xs),y=Math.min(...ys);
    const w=Math.max(1,Math.max(...xs)-x),h=Math.max(1,Math.max(...ys)-y);
    const o=overlayAt(view,x,y,w,h,"Freehand");
    o.points=points.map(p=>({x:(p.x-x)/w,y:(p.y-y)/h}));return o;
  }
  function move(p:Point){
    if(path.current){if(path.current.length<1000){path.current.push(p);setDraft(stroke(path.current));}}
    else if(drag.current)setDraft(moved(p));
  }
  function up(p:Point){
    if(path.current){const o=stroke(path.current);path.current=null;setDraft(undefined);if(o)add(o);return;}
    if(drag.current){const o=moved(p);drag.current=null;setDraft(undefined);if(o&&Math.hypot(p.x,p.y)>0)replace(o);}
  }
  function loadImage(files:File[]){
    void job.run(async signal=>{
      if(files.length!==1)throw Error("Choose one overlay image.");
      const {bitmap}=await decode(files[0],{side:8192,pixels:16e6});
      const canvas=document.createElement("canvas");
      try{
        signal.throwIfAborted();canvas.width=bitmap.width;canvas.height=bitmap.height;
        const ctx=canvas.getContext("2d");if(!ctx)throw Error("Canvas unavailable.");
        ctx.drawImage(bitmap,0,0);
        return {blob:(await encode(canvas,"image/png",1,limits.output)).blob,width:bitmap.width,height:bitmap.height,sourceBytes:files[0].size};
      }finally{bitmap.close();dispose(canvas);}
    },value=>{setImage(value);setTool("Image");});
  }
  function configure(e:FormEvent<HTMLFormElement>){
    e.preventDefault();if(!object)return;
    const data=new FormData(e.currentTarget);
    const next={...object,x:Number(data.get("x")),y:Number(data.get("y")),width:Number(data.get("width")),height:Number(data.get("height")),
      color:String(data.get("color")??object.color),text:String(data.get("text")??object.text??""),bold:data.get("bold")==="on"};
    if(next.kind==="Text"){
      void job.run(async()=>{
        const {PDFDocument,StandardFonts}=await import("pdf-lib"),doc=await PDFDocument.create();
        const font=await doc.embedFont(next.bold?StandardFonts.HelveticaBold:StandardFonts.Helvetica);
        const text=validateOverlayText(next.text,font);
        return {...next,text,textWidth:font.widthOfTextAtSize(text,1)};
      },replace);
    }else replace(next);
  }
  function exportPdf(){
    void job.run(async(signal,report)=>{
      const blob=await exportEditor(state,limits,signal,report);
      const check=await pdfWork({kind:"inspect",files:[blob],limits:{...pdfCaps,input:pdfCaps.output},readOnly:false},signal,report);
      if(check.counts[0]!==state.pages.length)throw Error("Exported page count does not match.");
      const handle=await openPdf(blob,signal);
      try{
        for(const n of new Set([1,handle.pdf.numPages])){
          const p=await handle.pdf.getPage(n),v=p.getViewport({scale:1}),c=document.createElement("canvas");
          try{await renderPage(p,c,p.getViewport({scale:Math.min(1,400/Math.max(v.width,v.height))}),pdfCaps,signal,1);}
          finally{dispose(c);}
        }
      }finally{await handle.close();}
      signal.throwIfAborted();return blob;
    },setResult);
  }
  const display=draft?(objects.some(o=>o.id===draft.id)?objects.map(o=>o.id===draft.id?draft:o):[...objects,draft]):objects;
  return <div className="grid min-w-0 items-start gap-4 md:grid-cols-[minmax(15rem,30%)_minmax(0,1fr)]">
    <Panel>
      <Picker label="PDF document to add" accept=".pdf,application/pdf" disabled={job.busy} onFiles={load}/>
      {page?.source&&documents.get(page.source)&&<p className="break-words text-sm">
        {documents.get(page.source)!.name} · {documents.get(page.source)!.pages} source pages
      </p>}
      {pending&&<section className="grid gap-2 rounded-xl border border-control p-3">
        <p className="break-all">{pending.file.name} · {pending.pages} pages</p>
        <label>Pages to add<input value={selection} onChange={e=>setSelection(e.target.value)} placeholder="1, 3-5"/></label>
        {(pending.navigation||pending.credentials)&&<>
          <p className="text-error">Unsupported navigation or Content Credentials will be removed from the working copy.</p>
          <label className="check"><input type="checkbox" checked={ack} onChange={e=>setAck(e.target.checked)}/> I acknowledge feature loss.</label>
        </>}
        <button disabled={job.busy||((pending.navigation||pending.credentials)&&!ack)} onClick={addDocument}>Add document</button>
        <button disabled={job.busy} onClick={()=>setPending(undefined)}>Dismiss</button>
      </section>}
      <p className="text-sm text-muted-foreground">Whiteout conceals content visually. Underlying content may remain recoverable.</p>
      <div className="actions">
        <button disabled={job.busy||!history.past.length} onClick={()=>step("undo")}>Undo</button>
        <button disabled={job.busy||!history.future.length} onClick={()=>step("redo")}>Redo</button>
      </div>
      {page&&<>
        <fieldset disabled={job.busy}>
          <legend className="mb-2 text-sm font-medium">Editing tool</legend>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))] gap-1">
            {kinds.map((kind,i)=>{const Icon=icons[i];return <label key={kind} className="relative">
              <input type="radio" name="editing-tool" checked={tool===kind} onChange={()=>{setTool(kind);setSelected(undefined);}}
                className="peer absolute inset-0 z-10 h-full min-h-0 w-full cursor-pointer opacity-0"/>
              <span className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl border p-1 text-xs peer-focus-visible:outline-2 ${tool===kind?"border-accent bg-selected text-accent":"border-control text-muted-foreground hover:bg-hover"}`}>
                <Icon size={18} aria-hidden="true"/>{kind}
              </span>
            </label>;})}
          </div>
        </fieldset>
        {tool==="Image"&&<Picker label="Overlay image" accept="image/jpeg,image/png,image/webp" disabled={job.busy} onFiles={loadImage}/>}
        {tool!=="Select"&&tool!=="Freehand"&&<div className="actions">
          <button disabled={job.busy||!view||(tool==="Image"&&!image)} onClick={()=>{if(view)down({x:view.width/2,y:view.height/2},undefined,false);}}>Add at page center</button>
        </div>}
        <p className="text-sm text-muted-foreground">{tool==="Select"?"Select or drag an overlay. Use the controls below for keyboard adjustments.":
          tool==="Freehand"?"Draw with a pointer. Use Line or Rectangle for keyboard-accessible alternatives.":"Select a position on the preview to add the overlay."}</p>
        <label>Overlay object<select value={selected??""} disabled={job.busy} onChange={e=>setSelected(e.target.value||undefined)}>
          <option value="">Select an object</option>
          {objects.map((o,i)=><option key={o.id} value={o.id}>{i+1} · {o.kind}</option>)}
        </select></label>
        {object&&<form key={object.id+":"+object.x+":"+object.y+":"+object.width+":"+object.height+":"+object.text+":"+object.bold+":"+object.color}
          className="grid gap-3 rounded-xl border border-control p-3" onSubmit={configure}>
          <h2>Object settings</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {(["x","y","width","height"] as const).map(k=><label key={k}>{k} (PDF units)<input name={k} type="number" step="any"
              min={k==="width"||k==="height"?1:undefined} required defaultValue={Number(object[k].toFixed(2))}/></label>)}
          </div>
          {object.kind!=="Whiteout"&&<label>Color<input name="color" type="color" defaultValue={object.color}/></label>}
          {object.kind==="Text"&&<>
            <label>Text<input name="text" defaultValue={object.text} maxLength={1000}/></label>
            <label className="check"><input name="bold" type="checkbox" defaultChecked={object.bold}/> Helvetica Bold</label>
          </>}
          <div className="actions"><button disabled={job.busy} type="submit">Apply object settings</button>
            <button disabled={job.busy} type="button" onClick={remove}>Delete object</button></div>
        </form>}
      </>}
      <div className="actions"><button className="primary" disabled={!page||job.busy||!!pending} onClick={exportPdf}>Export PDF</button></div>
      <JobStatus job={job}/>
      {result&&<div className="actions"><button className="primary" onClick={()=>downloadFile({
        name:numbered(extensionParts("edited.pdf")[0],"",".pdf"),file:result})}>Download edited PDF</button></div>}
      {page&&!view&&<span className="sr-only">Loading page preview</span>}
    </Panel>
    <Panel>
      <h2 className="text-lg font-semibold">PDF workspace</h2>
      {page?<>
        <label>Current page<select value={index} disabled={job.busy} onChange={e=>selectPage(Number(e.target.value))}>
          {state.pages.map((p,i)=><option key={p.id} value={i}>Page {i+1}</option>)}
        </select></label>
        <div className="actions">
          <button disabled={job.busy||index===0} onClick={()=>selectPage(index-1)}>Previous</button>
          <button disabled={job.busy||index===state.pages.length-1} onClick={()=>selectPage(index+1)}>Next</button>
          <button disabled={job.busy||index===0} onClick={()=>pageAction("left")}>Move page up</button>
          <button disabled={job.busy||index===state.pages.length-1} onClick={()=>pageAction("right")}>Move page down</button>
          <button disabled={job.busy} onClick={()=>pageAction("rotate")}>Rotate page</button>
          <button disabled={job.busy||state.pages.length===1} onClick={()=>pageAction("delete")}>Delete page</button>
          <button disabled={job.busy} onClick={addBlank}>Insert blank page</button>
        </div>
        <div className="flex min-w-0 justify-center"><EditorPreview page={page} limits={pdfCaps} objects={display} selected={selected} onView={setView} onDown={down} onMove={move} onUp={up}/></div>
      </>:<><p className="text-sm text-muted-foreground">Add a PDF or insert a blank page to start editing.</p>
        <button disabled={job.busy} onClick={addBlank}>Insert blank page</button></>}
    </Panel>
  </div>;
}
