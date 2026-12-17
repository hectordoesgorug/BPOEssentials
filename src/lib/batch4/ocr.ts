import { decode, dispose, type PixelLimits } from "../batch3/images";
import { MiB } from "../batch3/files";

export const languages = {eng:"English",fil:"Filipino",spa:"Spanish",fra:"French",deu:"German",por:"Portuguese"} as const;
export type Language = keyof typeof languages;
export type Region = {x:number;y:number;width:number;height:number};
export const ocrPixels = (mobile:boolean):PixelLimits => ({side:8192,pixels:mobile?4e6:12e6});
export function validRegion(r:Region,width:number,height:number) {
  return Object.values(r).every(Number.isSafeInteger)&&r.x>=0&&r.y>=0&&r.width>0&&r.height>0&&r.x+r.width<=width&&r.y+r.height<=height;
}
export function paragraphs(text:string) {
  return text.split(/\n\s*\n/u).map(p=>p.replace(/\s*\n\s*/gu," ").trim()).filter(Boolean).join("\n\n");
}
export async function openOcrImage(file:File,mobile:boolean) {
  if(file.size>25*MiB)throw Error("Choose an image up to 25 MiB.");
  const result=await decode(file,ocrPixels(mobile));
  if(file.type&&file.type!==result.info.mime){result.bitmap.close();throw Error("Image type does not match its header.");}
  return result;
}

export async function recognizeImage(bitmap:ImageBitmap,region:Region,language:Language,gray:boolean,contrast:boolean,
  signal:AbortSignal,progress:(stage:string,amount:number)=>void) {
  if(!validRegion(region,bitmap.width,bitmap.height))throw Error("Choose a valid image region.");
  signal.throwIfAborted();
  const canvas=document.createElement("canvas");
  canvas.width=region.width;canvas.height=region.height;
  let worker:Worker|undefined,abort=()=>{};
  try {
    const ctx=canvas.getContext("2d");
    if(!ctx)throw Error("Canvas is unavailable.");
    ctx.fillStyle="white";ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.filter=[gray?"grayscale(1)":"",contrast?"contrast(1.3)":""].filter(Boolean).join(" ")||"none";
    ctx.drawImage(bitmap,region.x,region.y,region.width,region.height,0,0,region.width,region.height);
    const image=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error("Image encoding failed.")),"image/png"));
    signal.throwIfAborted();
    const bytes=new Uint8Array(await image.arrayBuffer());
    signal.throwIfAborted();
    // Own the native worker so cancellation also terminates initialization and failed model loads.
    worker=new Worker("/batch-4-ocr/worker.min.js");
    const active=worker;
    return await new Promise<{text:string;confidence:number}>((resolve,reject)=>{
      let sequence=0;
      const timer=window.setTimeout(()=>reject(Error("OCR timed out. Try a smaller image.")),180000);
      const finish=()=>window.clearTimeout(timer);
      abort=()=>{finish();active.terminate();reject(signal.reason);};
      signal.addEventListener("abort",abort,{once:true});
      const jobs=[
        {action:"load",payload:{options:{lstmOnly:true,corePath:new URL("/batch-4-ocr",location.href).href,logging:false}}},
        {action:"loadLanguage",payload:{langs:language,options:{langPath:new URL("/batch-4-ocr",location.href).href,cacheMethod:"none",gzip:true,lstmOnly:true}}},
        {action:"initialize",payload:{langs:language,oem:1,config:{}}},
        {action:"recognize",payload:{image:bytes,options:{},output:{text:true}}},
      ];
      const send=()=>{const job=jobs[sequence];active.postMessage({workerId:"local",jobId:String(sequence),...job});};
      active.onerror=()=>{finish();reject(Error("Could not load the OCR worker."));};
      active.onmessage=({data}:MessageEvent<{status:string;data:{status:string;progress:number;text:string;confidence:number}|string}>)=>{
        if(data.status==="progress"){
          if(typeof data.data==="object")progress(data.data.status,data.data.progress);
        }else if(data.status==="reject"){
          finish();reject(Error(typeof data.data==="string"?data.data:"OCR failed."));
        }else if(data.status==="resolve"){
          if(++sequence<jobs.length)send();
          else {finish();if(typeof data.data==="object")resolve({text:data.data.text,confidence:data.data.confidence});else reject(Error("Invalid OCR result."));}
        }
      };
      send();
    });
  } finally {
    signal.removeEventListener("abort",abort);
    worker?.terminate();
    dispose(canvas);
  }
}
