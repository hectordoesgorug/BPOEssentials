import { imageFormats, type ImageFormat } from "./files";
import { inspect } from "./image-format";
import { context, decode, dispose, draw, encode, surface, type PixelLimits } from "./images";

export const conversionFormats=[...imageFormats,"image/svg+xml","image/x-icon"] as const;
export type ConversionFormat=typeof conversionFormats[number];
export function conversionExtension(type:ConversionFormat){
  return type==="image/jpeg"?"jpg":type==="image/svg+xml"?"svg":type==="image/x-icon"?"ico":type.slice(6);
}
function base64(bytes:Uint8Array){
  let binary="";
  for(let offset=0;offset<bytes.length;offset+=8192)binary+=String.fromCharCode(...bytes.subarray(offset,offset+8192));
  return btoa(binary);
}
function icon(png:Blob){
  const header=new Uint8Array(22),view=new DataView(header.buffer);
  view.setUint16(2,1,true);view.setUint16(4,1,true);
  view.setUint16(10,1,true);view.setUint16(12,32,true);
  view.setUint32(14,png.size,true);view.setUint32(18,22,true);
  return new Blob([header,png],{type:"image/x-icon"});
}
export async function convertImage(file:Blob,type:ConversionFormat,limits:PixelLimits,outputLimit:number,signal?:AbortSignal){
  if(!conversionFormats.includes(type))throw Error("Unsupported conversion format.");
  const {bitmap}=await decode(file,limits);
  let canvas:ReturnType<typeof surface>|undefined;
  try{
    signal?.throwIfAborted();
    if(type==="image/x-icon"){
      canvas=surface(256,256,limits);
      const scale=Math.min(256/bitmap.width,256/bitmap.height);
      const w=bitmap.width*scale,h=bitmap.height*scale;
      context(canvas).drawImage(bitmap,(256-w)/2,(256-h)/2,w,h);
      const png=await encode(canvas,"image/png",.95,outputLimit-22);
      const blob=icon(png.blob);
      const header=new DataView(await blob.slice(0,22).arrayBuffer());
      if(header.getUint16(2,true)!==1||header.getUint16(4,true)!==1||
        header.getUint32(14,true)!==blob.size-22||header.getUint32(18,true)!==22)throw Error("Invalid ICO output.");
      const payload=inspect(new Uint8Array(await blob.slice(22).arrayBuffer()));
      if(payload.mime!=="image/png"||payload.w!==256||payload.h!==256)throw Error("Invalid ICO image.");
      signal?.throwIfAborted();return {blob,width:256,height:256,type,missed:false};
    }
    canvas=draw(bitmap,type==="image/svg+xml"?"image/png":type,"#ffffff",limits);
    const raster=await encode(canvas,type==="image/svg+xml"?"image/png":type as ImageFormat,.95,outputLimit);
    signal?.throwIfAborted();
    if(type!=="image/svg+xml")return {...raster,type,missed:false};
    const prefix='<svg xmlns="http://www.w3.org/2000/svg" width="'+raster.width+'" height="'+raster.height+'" viewBox="0 0 '+raster.width+" "+raster.height+'"><image width="'+raster.width+'" height="'+raster.height+'" href="data:image/png;base64,';
    const suffix='"/></svg>';
    if(prefix.length+suffix.length+4*Math.ceil(raster.blob.size/3)>outputLimit)throw Error("The SVG exceeds the output limit.");
    const data=base64(new Uint8Array(await raster.blob.arrayBuffer()));
    const blob=new Blob([prefix,data,suffix],{type:"image/svg+xml"});
    signal?.throwIfAborted();return {blob,width:raster.width,height:raster.height,type,missed:false};
  }finally{bitmap.close();if(canvas)dispose(canvas);}
}

// Read only the raster payload of artifacts produced by the controlled encoders above.
export async function conversionPreview(blob:Blob,type:ConversionFormat):Promise<Blob>{
  if(type==="image/x-icon"){
    const header=new DataView(await blob.slice(0,22).arrayBuffer());
    if(header.getUint16(2,true)!==1||header.getUint16(4,true)!==1||header.getUint32(18,true)!==22||
      header.getUint32(14,true)!==blob.size-22)throw Error("Invalid ICO preview.");
    return blob.slice(22,undefined,"image/png");
  }
  if(type==="image/svg+xml"){
    const text=await blob.text(),match=/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="\d+" height="\d+" viewBox="0 0 \d+ \d+"><image width="\d+" height="\d+" href="data:image\/png;base64,([A-Za-z0-9+/=]+)"\/><\/svg>$/.exec(text);
    if(!match)throw Error("Invalid SVG preview.");
    const bytes=Uint8Array.from(atob(match[1]),c=>c.charCodeAt(0));
    return new Blob([bytes],{type:"image/png"});
  }
  return blob;
}
