import { openPdf, renderPage, viewportSize } from "../batch3/pdf-client";
import { dispose, encode } from "../batch3/images";
import { MiB } from "../batch3/files";
import type { PdfLimits } from "../batch3/pdf-core";

export type TextBlock = {text:string;heading:boolean;page:number};
export const wordDpis = [96,150,200] as const;
export function blockText(blocks:TextBlock[],preservePages:boolean) {
  return blocks.map((b,i)=>(i?(preservePages&&b.page!==blocks[i-1].page?"\n\f\n":"\n"):"")+b.text).join("");
}
export function wordPageSize(width:number,height:number) {
  // Word limits a page to 22 inches. Leave room for the anchor paragraph.
  if(![width,height].every(n=>Number.isFinite(n)&&n>=36&&n<=1584))throw Error("This page size is unsupported by Word.");
  return {width:Math.round(width*20),height:Math.round(height*20)};
}
export async function extractWord(file:Blob,limits:PdfLimits,signal:AbortSignal,report:(s:string)=>void) {
  const handle=await openPdf(file,signal),blocks:TextBlock[]=[],missing:number[]=[];
  let total=0;
  try {
    for(let i=1;i<=handle.pdf.numPages;i++){
      signal.throwIfAborted();report("Extracting page "+i+" of "+handle.pdf.numPages);
      const page=await handle.pdf.getPage(i),content=await page.getTextContent();
      const items=content.items.filter(item=>"str" in item&&item.str.trim());
      if(!items.length){missing.push(i);blocks.push({text:"[Page "+i+" has no extractable text]",heading:false,page:i});continue;}
      const heights=items.map(item=>"height" in item?Math.abs(item.height):0).filter(Boolean).sort((a,b)=>a-b);
      const median=heights[Math.floor(heights.length/2)]||12;
      let current="",line="",lineY:number|undefined,lineX=0,lineEnd=0,lineHeight=median;
      let lastY:number|undefined,lastX=0,lastHeight=median,heading=false;
      const flush=()=>{if(current.trim())blocks.push({text:current.trim(),heading,page:i});current="";lastY=undefined;};
      const flushLine=()=>{
        if(!line.trim()||lineY===undefined)return;
        const large=lineHeight>median*1.25;
        if(lastY!==undefined&&(Math.abs(lineY-lastY)>Math.max(lineHeight,lastHeight)*1.6||
            Math.abs(lineX-lastX)>lineHeight*2||large!==heading))flush();
        if(!current)heading=large;
        current+=(current?" ":"")+line.trim();
        lastY=lineY;lastX=lineX;lastHeight=lineHeight;line="";lineY=undefined;
      };
      for(const item of items){
        if(!("str" in item))continue;
        const x=item.transform[4],y=item.transform[5],height=Math.abs(item.height)||median;
        if(lineY!==undefined&&Math.abs(y-lineY)>Math.max(height,lineHeight)*.5)flushLine();
        if(lineY===undefined){lineY=y;lineX=x;lineHeight=height;}
        const gap=x-lineEnd;
        line+=(line&&gap>height*.15?" ":"")+item.str.trim();lineEnd=x+item.width;
        total+=item.str.length;if(total>2_000_000)throw Error("Extracted text exceeds the working limit.");
        if(item.hasEOL)flushLine();
      }
      flushLine();flush();page.cleanup();
    }
    return {blocks,missing};
  }finally{await handle.close();}
}

export async function editableDocx(text:string,blocks:TextBlock[],preservePages:boolean,signal:AbortSignal) {
  const {Document,Paragraph,TextRun,HeadingLevel,Packer}=await import("docx");
  signal.throwIfAborted();
  const children:InstanceType<typeof Paragraph>[]=[];
  const original=blockText(blocks,preservePages);
  if(text===original){
    let previous=blocks[0]?.page;
    for(const block of blocks){
      const pageBreakBefore=preservePages&&previous!==block.page;
      children.push(new Paragraph({heading:block.heading?HeadingLevel.HEADING_2:undefined,pageBreakBefore,
        children:[new TextRun(block.text)]}));
      previous=block.page;
    }
  }else{
    for(const [i,part] of text.split("\f").entries())
      for(const [j,line] of part.replace(/^\n|\n$/gu,"").split("\n").entries())children.push(new Paragraph({text:line,pageBreakBefore:i>0&&j===0}));
  }
  const blob=await Packer.toBlob(new Document({sections:[{children}]}));
  signal.throwIfAborted();
  return blob;
}

export async function appearanceDocx(file:Blob,dpi:number,limits:PdfLimits,mobile:boolean,signal:AbortSignal,report:(s:string)=>void) {
  if(!(wordDpis as readonly number[]).includes(dpi))throw Error("Unsupported resolution.");
  const {Document,Paragraph,ImageRun,Packer,PageOrientation,HorizontalPositionRelativeFrom,VerticalPositionRelativeFrom,TextWrappingType}=await import("docx");
  signal.throwIfAborted();
  const handle=await openPdf(file,signal);
  const sections:ConstructorParameters<typeof Document>[0]["sections"] extends readonly (infer T)[] ? T[] : never[]=[];
  let bytes=0;
  try{
    for(let i=1;i<=handle.pdf.numPages;i++){
      signal.throwIfAborted();report("Rendering page "+i+" of "+handle.pdf.numPages);
      const page=await handle.pdf.getPage(i),base=page.getViewport({scale:1}),size=wordPageSize(base.width,base.height);
      const viewport=page.getViewport({scale:dpi/72}),canvas=document.createElement("canvas");
      try{
        viewportSize(viewport,limits);
        await renderPage(page,canvas,viewport,limits,signal,1);
        const image=await encode(canvas,"image/jpeg",.9,limits.output);
        bytes+=image.blob.size;if(bytes>(mobile?32:64)*MiB)throw Error("Rendered images exceed the cumulative limit.");
        const data=new Uint8Array(await image.blob.arrayBuffer());signal.throwIfAborted();
        sections.push({properties:{page:{size:{...size,orientation:base.width>base.height?PageOrientation.LANDSCAPE:PageOrientation.PORTRAIT},
          margin:{top:0,bottom:0,left:0,right:0,header:0,footer:0}}},
          children:[new Paragraph({spacing:{before:0,after:0},children:[new ImageRun({type:"jpg",data,
            transformation:{width:base.width*4/3,height:base.height*4/3},
            floating:{horizontalPosition:{relative:HorizontalPositionRelativeFrom.PAGE,offset:0},
              verticalPosition:{relative:VerticalPositionRelativeFrom.PAGE,offset:0},wrap:{type:TextWrappingType.NONE},behindDocument:true}})]})]});
      }finally{dispose(canvas);}
    }
    signal.throwIfAborted();report("Packing Word document");
    const blob=await Packer.toBlob(new Document({sections}));
    signal.throwIfAborted();
    if(blob.size>limits.output)throw Error("The Word document exceeds the output limit.");
    return blob;
  }finally{await handle.close();}
}
