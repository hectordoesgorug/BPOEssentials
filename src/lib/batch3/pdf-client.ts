import type { PDFDocumentProxy, PDFPageProxy, PageViewport } from "pdfjs-dist";
import type { PdfLimits, PdfTask, processPdf } from "./pdf-core";
import { dispose, encode } from "./images";
import type { ImageFormat } from "./files";

type PdfResult = Awaited<ReturnType<typeof processPdf>>;
export async function pdfWork(task:PdfTask,signal:AbortSignal,report?:(message:string)=>void):Promise<PdfResult> {
  signal.throwIfAborted();
  if(typeof Worker!=="function")return (await import("./pdf-core")).processPdf(task,signal,report);
  const worker=new Worker(new URL("./pdf-worker.ts",import.meta.url),{type:"module"});
  return new Promise((resolve,reject)=>{
    const finish=()=>{worker.terminate();signal.removeEventListener("abort",abort);};
    const abort=()=>{finish();reject(signal.reason);};
    signal.addEventListener("abort",abort,{once:true});
    worker.onmessage=({data}:MessageEvent<{result?:PdfResult;error?:string;status?:string}>)=>{
      if(data.status){report?.(data.status);return;}
      finish();
      if(data.result)resolve(data.result);else reject(Error(data.error??"PDF processing failed."));
    };
    worker.onerror=()=>{
      finish();
      void import("./pdf-core").then(module=>module.processPdf(task,signal,report)).then(resolve,reject);
    };
    try{worker.postMessage(task);}catch(error){finish();reject(error);}
  });
}

export async function openPdf(file:Blob, signal:AbortSignal) {
  const pdfjs=await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc="/batch-3-pdf/pdf.worker.min.mjs";
  signal.throwIfAborted();
  const bytes=new Uint8Array(await file.arrayBuffer());
  signal.throwIfAborted();
  const task=pdfjs.getDocument({
    data:bytes,useWasm:false,stopAtErrors:true,enableXfa:false,useSystemFonts:true,
    wasmUrl:"/batch-3-pdf/decoder/", standardFontDataUrl:"/batch-3-pdf/standard_fonts/",
    cMapUrl:"/batch-3-pdf/cmaps/",cMapPacked:true,iccUrl:"/batch-3-pdf/iccs/",
    useWorkerFetch:true,maxImageSize:16e6,canvasMaxAreaInBytes:64_000_000
  });
  const cancel=()=>{void task.destroy().catch(()=>{});};
  signal.addEventListener("abort",cancel,{once:true});
  try {
    const pdf=await task.promise;
    return { pdf,close:()=>{signal.removeEventListener("abort",cancel);return task.destroy().catch(()=>{});} };
  } catch(error) {
    signal.removeEventListener("abort",cancel);await task.destroy().catch(()=>{});
    signal.throwIfAborted();
    const kind=error instanceof Error?error.name:"";
    if(kind==="PasswordException")throw Error("PDF preview requires a password. Encrypted PDFs are unsupported.",{cause:error});
    throw Error("PDF preview parsing failed. The document may use an unsupported structure.",{cause:error});
  }
}
export type PdfHandle = Awaited<ReturnType<typeof openPdf>>;

export function pageChoices(text:string, count:number) {
  const result:number[]=[];
  for (const part of text.split(",")) {
    const match=/^\s*(\d+)(?:\s*-\s*(\d+))?\s*$/.exec(part);
    if(!match)throw Error("Use comma-separated page numbers or ranges such as 1, 3-5.");
    const from=Number(match[1]),to=Number(match[2]??match[1]);
    if(from<1||to<from||to>count)throw Error("A page range is outside the document.");
    for(let n=from;n<=to;n++)result.push(n-1);
    if(result.length>count)throw Error("Remove duplicate page selections.");
  }
  if(new Set(result).size!==result.length)throw Error("Remove duplicate page selections.");
  return result;
}

export function viewportSize(viewport:Pick<PageViewport,"width"|"height">,limits:PdfLimits) {
  const width=Math.ceil(viewport.width-1e-8),height=Math.ceil(viewport.height-1e-8);
  if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||width>limits.side||height>limits.side||width*height>limits.pixels){
    throw Error("The page exceeds the output pixel limit. Lower the DPI.");
  }
  return {width,height};
}

export async function renderPage(page:PDFPageProxy,canvas:HTMLCanvasElement,viewport:PageViewport,limits:PdfLimits,signal:AbortSignal,annotationMode:0|1=0) {
  signal.throwIfAborted();
  const {width,height}=viewportSize(viewport,limits);
  canvas.width=width;canvas.height=height;
  const render=page.render({canvas,viewport,background:"white",annotationMode});
  const abort=()=>render.cancel();
  signal.addEventListener("abort",abort,{once:true});
  try {
    await render.promise;
    signal.throwIfAborted();
    // PDF.js 6.5 can resolve an image dependency with null and continue drawing.
    for (const objects of [page.objs,page.commonObjs]) {
      for (const [id,value] of objects) {
        if (/(?:^|_)img_/.test(id) && value == null) throw Error("A PDF image could not be rendered.");
      }
    }
  }
  finally {signal.removeEventListener("abort",abort);page.cleanup();}
}

export async function rasterPage(pdf:PDFDocumentProxy,index:number,dpi:number,type:ImageFormat,quality:number,limits:PdfLimits,signal:AbortSignal) {
  if(!Number.isInteger(dpi)||dpi<72||dpi>300)throw Error("Enter DPI from 72 to 300.");
  const page=await pdf.getPage(index+1);
  const canvas=document.createElement("canvas");
  try {
    await renderPage(page,canvas,page.getViewport({scale:dpi/72}),limits,signal);
    return await encode(canvas,type,quality,limits.output);
  } finally {dispose(canvas);}
}

export function placementTransform(viewport:PageViewport,x:number,y:number,w:number,h:number,angle:number) {
  const rad=angle*Math.PI/180,c=Math.cos(rad),s=Math.sin(rad);
  const point=(a:number,b:number)=>viewport.convertToPdfPoint(x+a*c-b*s,y+a*s+b*c);
  const [left,bottom]=point(-w/2,h/2);
  const [rightX,rightY]=point(w/2,h/2);
  const [topX,topY]=point(-w/2,-h/2);
  return {x:left,y:bottom,width:Math.hypot(rightX-left,rightY-bottom),height:Math.hypot(topX-left,topY-bottom),
    rotation:Math.atan2(rightY-bottom,rightX-left)*180/Math.PI};
}
