import type { PDFPageProxy } from "pdfjs-dist";
import { encode, dispose } from "./images";
import { openPdf, pdfWork, renderPage, viewportSize } from "./pdf-client";
import type { PdfLimits } from "./pdf-core";

export const compressionPresets = {
  Light: { dpi:150, quality:85 },
  Balanced: { dpi:110, quality:75 },
  Strong: { dpi:72, quality:65 },
} as const;
export type RasterSettings = { dpi:number; quality:number; grayscale:boolean };
export type CompressionMode = "Structural Optimization" | "Raster Compression";
export type CompressionProgress = { stage:string; completed?:number; total?:number };

export function validateRasterSettings(settings:RasterSettings) {
  if(!Number.isInteger(settings.dpi)||settings.dpi<72||settings.dpi>300)throw Error("Enter a whole number from 72 to 300 DPI.");
  if(!Number.isInteger(settings.quality)||settings.quality<1||settings.quality>100)throw Error("Enter a JPEG quality from 1 to 100%.");
}

export function sizeChange(original:number, output:number) {
  if(!Number.isFinite(original)||original<=0||!Number.isFinite(output)||output<0)throw Error("Invalid file sizes.");
  return { percent:(original-output)/original*100, direction:output<original?"smaller":output>original?"larger":"unchanged" } as const;
}

type Geometry = { width:number;height:number;view:number[];rotation:number;unit:number };
function geometry(page:PDFPageProxy):Geometry {
  const {width,height}=page.getViewport({scale:1});
  if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)throw Error("Invalid PDF page dimensions.");
  return {width,height,view:page.view,rotation:page.rotate,unit:page.userUnit};
}
const close=(a:number,b:number)=>Math.abs(a-b)<0.01;

export async function compressPdf(file:File, mode:CompressionMode, settings:RasterSettings, limits:PdfLimits,
  consent:{navigation:boolean;credentials:boolean;raster:boolean}, signal:AbortSignal, report:(text:string)=>void,
  onProgress?:(progress:CompressionProgress)=>void) {
  const stage=(progress:CompressionProgress)=>{
    signal.throwIfAborted();
    report(progress.stage);
    onProgress?.(progress);
  };
  signal.throwIfAborted();
  if(mode==="Raster Compression"){
    validateRasterSettings(settings);
    stage({stage:"Checking document"});
    if(!consent.raster)throw Error("Acknowledge raster feature loss before continuing.");
    const inspection=await pdfWork({kind:"inspect",files:[file],limits,readOnly:false,assessNavigation:true,assessCredentials:true},signal,report);
    if(inspection.navigation[0]&&!consent.navigation||inspection.credentials[0]&&!consent.credentials)
      throw Error("Acknowledge the document's navigation and Content Credentials loss before continuing.");
  }
  const source=await openPdf(file,signal);
  const pages:Geometry[]=[];
  let output:Blob;
  try {
    if(mode==="Structural Optimization"){
      stage({stage:"Rewriting PDF structures"});
      const result=await pdfWork({kind:"compress",files:[file],limits,
        removeNavigation:consent.navigation,removeCredentials:consent.credentials},signal,report);
      output=result.files[0];
      for(let index=1;index<=source.pdf.numPages;index++){
        signal.throwIfAborted();
        pages.push(geometry(await source.pdf.getPage(index)));
      }
    }else{
      const images:Blob[]=[];
      let bytes=0;
      for(let index=1;index<=source.pdf.numPages;index++){
        stage({stage:"Rendering pages",completed:index-1,total:source.pdf.numPages});
        const page=await source.pdf.getPage(index);
        // PDF.js displays link borders in its HTML annotation layer, outside the canvas.
        const annotations=await page.getAnnotations({intent:"display"});
        if(annotations.some(annotation=>annotation.subtype==="Link"&&annotation.borderStyle?.width>0&&annotation.borderColor))
          throw Error("A visible link border cannot be rendered safely. Use Structural Optimization.");
        pages.push(geometry(page));
        const viewport=page.getViewport({scale:settings.dpi/72});
        viewportSize(viewport,limits);
        const canvas=document.createElement("canvas");
        try{
          await renderPage(page,canvas,viewport,limits,signal,1);
          if(settings.grayscale){
            const context=canvas.getContext("2d");
            if(!context)throw Error("Canvas is unavailable.");
            const data=context.getImageData(0,0,canvas.width,canvas.height);
            for(let i=0;i<data.data.length;i+=4){
              const gray=Math.round(0.2126*data.data[i]+0.7152*data.data[i+1]+0.0722*data.data[i+2]);
              data.data[i]=data.data[i+1]=data.data[i+2]=gray;
            }
            context.putImageData(data,0,0);
          }
          const {blob}=await encode(canvas,"image/jpeg",settings.quality/100,limits.output-bytes);
          signal.throwIfAborted();
          bytes+=blob.size;
          if(bytes>limits.output)throw Error("Raster pages exceed the output limit.");
          images.push(blob);
        }finally{dispose(canvas);}
      }
      stage({stage:"Assembling PDF"});
      const result=await pdfWork({kind:"assemble",files:images,limits,
        geometry:pages.map(({width,height})=>({width,height}))},signal,report);
      output=result.files[0];
    }
  }finally{await source.close();}
  signal.throwIfAborted();
  if(!output||output.size>limits.output)throw Error("The exported PDF exceeds the output limit.");
  stage({stage:"Validating output"});
  const checked=await openPdf(output,signal);
  try{
    if(checked.pdf.numPages!==pages.length)throw Error("The exported PDF has an unexpected page count.");
    for(const [index,expected] of pages.entries()){
      signal.throwIfAborted();
      const page=await checked.pdf.getPage(index+1);
      const actual=geometry(page);
      if(!close(actual.width,expected.width)||!close(actual.height,expected.height)||
        mode==="Structural Optimization"&&(actual.rotation!==expected.rotation||!close(actual.unit,expected.unit)||
          actual.view.length!==expected.view.length||actual.view.some((value,i)=>!close(value,expected.view[i])))){
        throw Error("The exported PDF has unexpected page geometry.");
      }
      const viewport=page.getViewport({scale:Math.min(1,256/Math.max(actual.width,actual.height))});
      const canvas=document.createElement("canvas");
      try{await renderPage(page,canvas,viewport,limits,signal,1);}
      finally{dispose(canvas);}
    }
  }finally{await checked.close();}
  signal.throwIfAborted();
  return output;
}
