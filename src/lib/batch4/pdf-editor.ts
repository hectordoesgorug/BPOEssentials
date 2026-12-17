import { MiB } from "../batch3/files";
import { missingGlyphs } from "../batch3/invoice-layout";
import type { PDFDocument, PDFFont } from "pdf-lib";

export const editorLimits=(mobile:boolean)=>mobile
  ?{objects:500,perPage:100,images:20,imageBytes:20*MiB,paths:100,points:20000,history:25,pages:150,sources:25*MiB,output:50*MiB}
  :{objects:1000,perPage:200,images:40,imageBytes:40*MiB,paths:200,points:50000,history:50,pages:300,sources:50*MiB,output:100*MiB};
export type EditorLimits=ReturnType<typeof editorLimits>;
export type Kind="Text"|"Image"|"Highlight"|"Whiteout"|"Rectangle"|"Line"|"Freehand";
export type Point={x:number;y:number};
export type Overlay={id:string;kind:Kind;x:number;y:number;width:number;height:number;rotation:number;
  color:string;text?:string;textWidth?:number;bold?:boolean;image?:Blob;imageSourceBytes?:number;points?:Point[]};
export type EditorPage={id:string;source?:Blob;index:number;width:number;height:number;rotation:number};
export type EditorState={pages:EditorPage[];objects:Record<string,Overlay[]>};
export type History={past:EditorState[];present:EditorState;future:EditorState[]};
export const emptyEditor=():EditorState=>({pages:[],objects:{}});
export const uid=()=>crypto.randomUUID();
export function validateEditor(state:EditorState,limits:EditorLimits) {
  if(!state.pages.length||state.pages.length>limits.pages)throw Error("The page count exceeds the limit.");
  const sources=new Set(state.pages.flatMap(p=>p.source?[p.source]:[]));
  if([...sources].reduce((n,b)=>n+b.size,0)>limits.sources)throw Error("Cumulative PDF sources exceed the limit.");
  const all=state.pages.flatMap(p=>state.objects[p.id]??[]);
  if(all.length>limits.objects||state.pages.some(p=>(state.objects[p.id]?.length??0)>limits.perPage))throw Error("Overlay count exceeds the limit.");
  const images=all.filter(o=>o.kind==="Image"),imageFiles=new Set(images.flatMap(o=>o.image?[o.image]:[]));
  const imageSources=new Map(images.flatMap(o=>o.image?[[o.image,o.imageSourceBytes??o.image.size] as const]:[]));
  if(images.length>limits.images||[...imageSources.values()].reduce((n,b)=>n+b,0)>limits.imageBytes||
    [...imageFiles].reduce((n,b)=>n+b.size,0)>limits.output)throw Error("Overlay images exceed the limit.");
  const paths=all.filter(o=>o.kind==="Freehand"),points=paths.reduce((n,o)=>n+(o.points?.length??0),0);
  if(paths.length>limits.paths||points>limits.points||paths.some(o=>(o.points?.length??0)>1000))throw Error("Freehand drawing exceeds the limit.");
  for(const o of all)if(![o.x,o.y,o.width,o.height,o.rotation].every(Number.isFinite)||o.width<=0||o.height<=0)throw Error("Invalid overlay geometry.");
}
export function commit(history:History,next:EditorState,limits:EditorLimits):History {
  validateEditor(next,limits);
  let past=[...history.past,history.present].slice(-limits.history);
  // Drop oldest history when retained source or image data would exceed the same byte budgets.
  const retained=(states:EditorState[])=>{
    const sources=new Set<Blob>(),images=new Set<Blob>();
    for(const s of states){for(const p of s.pages)if(p.source)sources.add(p.source);
      for(const list of Object.values(s.objects))for(const o of list)if(o.image)images.add(o.image);}
    return [...sources].reduce((n,b)=>n+b.size,0)<=limits.sources&&[...images].reduce((n,b)=>n+b.size,0)<=limits.output;
  };
  while(past.length&&!retained([...past,next]))past=past.slice(1);
  return {past,present:next,future:[]};
}
export function undo(h:History):History {
  if(!h.past.length)return h;
  return {past:h.past.slice(0,-1),present:h.past[h.past.length-1],future:[h.present,...h.future]};
}
export function redo(h:History):History {
  if(!h.future.length)return h;
  return {past:[...h.past,h.present],present:h.future[0],future:h.future.slice(1)};
}
export type View = {width:number;height:number;convertToPdfPoint:(x:number,y:number)=>number[];convertToViewportPoint:(x:number,y:number)=>number[]};
export function blankView(w:number,h:number,rotation:number):View {
  const r=((rotation%360)+360)%360,scale=Math.min(1,700/Math.max(w,h));
  const toView=(x:number,y:number)=>r===90?[y*scale,x*scale]:r===180?[(w-x)*scale,y*scale]:r===270?[(h-y)*scale,(w-x)*scale]:[x*scale,(h-y)*scale];
  const toPdf=(x:number,y:number)=>{x/=scale;y/=scale;return r===90?[y,x]:r===180?[w-x,y]:r===270?[w-y,h-x]:[x,h-y];};
  return {width:(r%180?h:w)*scale,height:(r%180?w:h)*scale,convertToViewportPoint:toView,convertToPdfPoint:toPdf};
}
export function overlayMatrix(o:Overlay,v:View) {
  const a=o.rotation*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  const top=v.convertToViewportPoint(o.x-s*o.height,o.y+c*o.height);
  const right=v.convertToViewportPoint(o.x+c*o.width-s*o.height,o.y+s*o.width+c*o.height);
  const bottom=v.convertToViewportPoint(o.x,o.y);
  return [(right[0]-top[0])/o.width,(right[1]-top[1])/o.width,
    (bottom[0]-top[0])/o.height,(bottom[1]-top[1])/o.height,top[0],top[1]];
}
export function overlayAt(v:View,x:number,y:number,width:number,height:number,kind:Kind):Overlay {
  const [left,bottom]=v.convertToPdfPoint(x,y+height),[right,ry]=v.convertToPdfPoint(x+width,y+height);
  const [top,ty]=v.convertToPdfPoint(x,y);
  return {id:uid(),kind,x:left,y:bottom,width:Math.hypot(right-left,ry-bottom),height:Math.hypot(top-left,ty-bottom),
    rotation:Math.atan2(ry-bottom,right-left)*180/Math.PI,color:kind==="Highlight"?"#ffe066":"#176b9a",
    ...(kind==="Text"?{text:"Text"}:{})};
}
export function validateOverlayText(text:string,font:PDFFont) {
  const normalized=text.normalize("NFC");
  const missing=missingGlyphs(normalized,font);
  if(missing.length)throw Error("Unsupported characters: "+missing.map(c=>"U+"+c.codePointAt(0)!.toString(16).toUpperCase()).join(", "));
  return normalized.replace(/[\r\n\t]+/gu," ");
}

export async function exportEditor(state:EditorState,limits:EditorLimits,signal:AbortSignal,report:(s:string)=>void) {
  validateEditor(state,limits);
  const {PDFDocument,StandardFonts,degrees,rgb}=await import("pdf-lib");
  signal.throwIfAborted();
  const out=await PDFDocument.create({updateMetadata:false}),docs=new Map<Blob,PDFDocument>();
  const copies=new Map<string,ReturnType<PDFDocument["getPage"]>>();
  for(const source of new Set(state.pages.flatMap(p=>p.source?[p.source]:[]))){
    signal.throwIfAborted();
    const doc=await PDFDocument.load(await source.arrayBuffer(),{updateMetadata:false,throwOnInvalidObject:true});docs.set(source,doc);
    const pages=state.pages.filter(p=>p.source===source);
    const copied=await out.copyPages(doc,pages.map(p=>p.index));
    pages.forEach((p,i)=>copies.set(p.id,copied[i]));
  }
  const regular=await out.embedFont(StandardFonts.Helvetica),bold=await out.embedFont(StandardFonts.HelveticaBold);
  const images=new Map<Blob,Awaited<ReturnType<PDFDocument["embedPng"]>>>();
  const geometry:{crop:number[];rotation:number}[]=[];
  for(const [index,p] of state.pages.entries()){
    signal.throwIfAborted();report("Writing page "+(index+1)+" of "+state.pages.length);
    const page=p.source?out.addPage(copies.get(p.id)!):out.addPage([p.width,p.height]);
    const original=p.source?docs.get(p.source)!.getPage(p.index).getRotation().angle:0;
    page.setRotation(degrees(((original+p.rotation)%360+360)%360));
    const box=page.getCropBox();
    geometry.push({crop:[box.x,box.y,box.width,box.height],rotation:page.getRotation().angle});
    for(const o of state.objects[p.id]??[]){
      const a=o.rotation*Math.PI/180,c=Math.cos(a),s=Math.sin(a),color=rgb(
        parseInt(o.color.slice(1,3),16)/255,parseInt(o.color.slice(3,5),16)/255,parseInt(o.color.slice(5,7),16)/255);
      const point=(u:number,v:number)=>({x:o.x+c*u*o.width-s*(1-v)*o.height,y:o.y+s*u*o.width+c*(1-v)*o.height});
      if(o.kind==="Text"){
        const font=o.bold?bold:regular,text=validateOverlayText(o.text??"",font);
        const size=Math.min(o.height*.75,o.width/Math.max(.01,font.widthOfTextAtSize(text,1)));
        if(text)page.drawText(text,{...point(0,.85),size,font,color,rotate:degrees(o.rotation)});
      }else if(o.kind==="Image"&&o.image){
        let image=images.get(o.image);
        if(!image){image=await out.embedPng(await o.image.arrayBuffer());images.set(o.image,image);}
        page.drawImage(image,{x:o.x,y:o.y,width:o.width,height:o.height,rotate:degrees(o.rotation)});
      }else if(o.kind==="Freehand"){
        const pts=o.points??[];
        for(let i=1;i<pts.length;i++)page.drawLine({start:point(pts[i-1].x,pts[i-1].y),end:point(pts[i].x,pts[i].y),thickness:1,color});
      }else if(o.kind==="Line"){
        page.drawLine({start:point(0,1),end:point(1,0),thickness:1,color});
      }else{
        page.drawRectangle({x:o.x,y:o.y,width:o.width,height:o.height,rotate:degrees(o.rotation),
          color:o.kind==="Whiteout"?rgb(1,1,1):color,opacity:o.kind==="Highlight"?.35:1});
      }
    }
  }
  signal.throwIfAborted();
  const bytes=await out.save({updateFieldAppearances:false});
  if(bytes.length>limits.output)throw Error("The exported PDF exceeds the output limit.");
  const reopened=await PDFDocument.load(bytes,{updateMetadata:false,throwOnInvalidObject:true});
  if(reopened.getPageCount()!==geometry.length)throw Error("Exported page count changed.");
  for(const [i,page] of reopened.getPages().entries()){
    const b=page.getCropBox(),actual=[b.x,b.y,b.width,b.height],expected=geometry[i];
    if(page.getRotation().angle!==expected.rotation||actual.some((n,j)=>Math.abs(n-expected.crop[j])>.001))
      throw Error("Exported page geometry changed.");
  }
  signal.throwIfAborted();
  return new Blob([new Uint8Array(bytes)],{type:"application/pdf"});
}
