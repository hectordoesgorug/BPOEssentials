import { expect, test, type Page } from "@playwright/test";
import { PDFArray, PDFDict, PDFDocument, PDFName, PDFRawStream, PDFString, decodePDFRawStream, degrees } from "pdf-lib";
import { readFile } from "node:fs/promises";

async function fixture(features=false){
  const doc=await PDFDocument.create(),ctx=doc.context;
  const first=doc.addPage([400,500]);first.drawText("Selectable first page");first.drawRectangle({x:30,y:30,width:60,height:40});
  const second=doc.addPage([400,500]);second.drawText("Second page");second.setCropBox(20,30,340,420);second.setRotation(degrees(90));
  first.node.set(PDFName.of("Annots"),ctx.obj([ctx.register(ctx.obj({Type:"Annot",Subtype:"Link",Rect:[0,0,10,10],Border:[0,0,0],
    A:{S:"URI",URI:PDFString.of("https://example.invalid")}}))]));
  if(features){
    doc.catalog.set(PDFName.of("Outlines"),ctx.register(ctx.obj({Type:"Outlines",Count:0})));
    const stream=ctx.register(ctx.stream(new Uint8Array([1,2,3]),{Type:"EmbeddedFile",Subtype:PDFName.of("application/c2pa")}));
    const spec=ctx.register(ctx.obj({Type:"Filespec",AFRelationship:"C2PA_Manifest",F:PDFString.of("Content Credentials"),
      UF:PDFString.of("Content Credentials"),Subtype:PDFString.of("application/c2pa"),EF:{F:stream}}));
    doc.catalog.set(PDFName.of("AF"),ctx.obj([spec]));
    doc.catalog.set(PDFName.of("Names"),ctx.obj({EmbeddedFiles:{Names:[PDFString.of("Content Credentials"),spec]}}));
  }
  return {name:"sample.pdf",mimeType:"application/pdf",buffer:Buffer.from(await doc.save())};
}
async function load(page:Page,features=false){
  const file=await fixture(features);
  await page.goto("/tools/pdf-compressor");
  await page.getByLabel("PDF document").setInputFiles(file);
  await expect(page.getByText(/2 pages/)).toBeVisible();
  return file;
}
async function output(page:Page){
  await page.getByRole("button",{name:"Compress PDF"}).click();
  const button=page.getByRole("button",{name:"Download compressed PDF"});
  await expect(button).toBeVisible({timeout:30000});
  const [download]=await Promise.all([page.waitForEvent("download"),button.click()]);
  expect(download.suggestedFilename()).toBe("sample-compressed.pdf");
  return readFile(await download.path());
}
function content(doc:PDFDocument,index:number){
  const stream=doc.getPage(index).node.lookup(PDFName.of("Contents"));
  const streams=stream instanceof PDFArray?Array.from({length:stream.size()},(_,i)=>stream.lookup(i)):[stream];
  return streams.map(item=>Buffer.from(decodePDFRawStream(item as PDFRawStream).decode()));
}

test("structural output preserves text streams, links, crop and rotation",async({page})=>{
  const file=await load(page);
  await expect(page.getByRole("radio",{name:"Raster Compression"})).toBeChecked();
  await page.getByRole("radio",{name:"Structural Optimization"}).check();
  const bytes=await output(page);
  const source=await PDFDocument.load(file.buffer),result=await PDFDocument.load(bytes);
  expect(result.getPageCount()).toBe(2);
  for(let i=0;i<2;i++){
    expect(result.getPage(i).getCropBox()).toEqual(source.getPage(i).getCropBox());
    expect(result.getPage(i).getRotation()).toEqual(source.getPage(i).getRotation());
    expect(content(result,i)).toEqual(content(source,i));
  }
  expect(result.getPage(0).node.has(PDFName.of("Annots"))).toBe(true);
  expect(file.buffer.length).toBeGreaterThan(0);
});

test("raster presets, custom grayscale, larger warning and original retention",async({page})=>{
  await load(page);
  await page.getByRole("radio",{name:"Raster Compression"}).check();
  const compress=page.getByRole("button",{name:"Compress PDF"});
  await expect(compress).toBeDisabled();
  for(const [preset,text] of [["Light","150 DPI · 85%"],["Balanced","110 DPI · 75%"],["Strong","72 DPI · 65%"]]){
    await page.getByRole("radio",{name:preset,exact:true}).check();
    await expect(page.getByText(text,{exact:false})).toBeVisible();
  }
  await page.getByRole("radio",{name:"Custom",exact:true}).check();
  await page.getByLabel("Resolution (DPI)").fill("110");
  await page.getByLabel("JPEG quality (%)").fill("75");
  await page.getByLabel("Grayscale").check();
  await page.getByRole("checkbox",{name:/acknowledge raster/}).check();
  const bytes=await output(page);
  const doc=await PDFDocument.load(bytes);
  expect(doc.getPageCount()).toBe(2);
  expect(doc.getPage(0).getSize()).toEqual({width:400,height:500});
  expect(doc.getPage(1).getSize()).toEqual({width:420,height:340});
  for(const index of [0,1]){
    const operators=Buffer.concat(content(doc,index)).toString("latin1");
    expect(operators).toContain(" Do");
    expect(operators).not.toMatch(/\bBT\b/);
  }
  const annotations=doc.getPage(0).node.lookup(PDFName.of("Annots"));
  expect(annotations instanceof PDFArray?annotations.size():0).toBe(0);
  const resources=doc.getPage(0).node.Resources() as PDFDict;
  const images=resources.lookup(PDFName.of("XObject")) as PDFDict;
  const jpeg=images.lookup(images.keys()[0]) as PDFRawStream;
  expect(jpeg.dict.lookup(PDFName.of("Filter"))?.toString()).toBe("/DCTDecode");
  const pixels=await page.evaluate(async data=>{
    const bitmap=await createImageBitmap(new Blob([new Uint8Array(data)],{type:"image/jpeg"}));
    const canvas=document.createElement("canvas");canvas.width=bitmap.width;canvas.height=bitmap.height;
    const ctx=canvas.getContext("2d")!;ctx.drawImage(bitmap,0,0);bitmap.close();
    const p=ctx.getImageData(0,0,canvas.width,canvas.height).data;
    for(let i=0;i<p.length;i+=4)if(Math.max(p[i],p[i+1],p[i+2])-Math.min(p[i],p[i+1],p[i+2])>3)return false;
    return true;
  },Array.from(jpeg.getContents()));
  expect(pixels).toBe(true);
  await expect(page.getByText(/The output is larger/)).toBeVisible();
  await expect(page.getByRole("button",{name:"Download original"})).toHaveCount(0);
});

test("navigation and credentials require separate acknowledgment and reset clears state",async({page})=>{
  await load(page,true);
  await page.getByRole("radio",{name:"Structural Optimization"}).check();
  const compress=page.getByRole("button",{name:"Compress PDF"});
  await expect(compress).toBeDisabled();
  await page.getByRole("checkbox",{name:/acknowledge navigation/}).check();
  await expect(compress).toBeDisabled();
  await page.getByRole("checkbox",{name:/acknowledge Content Credentials/}).check();
  await output(page);
  await page.getByRole("button",{name:"Reset",exact:true}).click();
  await page.getByRole("button",{name:"Confirm Reset"}).click();
  await expect(page.getByRole("button",{name:"Download compressed PDF"})).toHaveCount(0);
  await expect(compress).toHaveCount(0);
  await page.getByLabel("PDF document").setInputFiles(await fixture());
  await expect(page.getByRole("radio",{name:"Raster Compression"})).toBeChecked();
  await expect(page.getByRole("radio",{name:"Balanced"})).toBeChecked();
  await expect(page.getByLabel("Grayscale")).not.toBeChecked();
  await expect(compress).toBeDisabled();
  await page.getByRole("radio",{name:"Structural Optimization"}).check();
  await compress.click();
  await page.goto("/");
  await page.goto("/tools/pdf-compressor");
  await page.waitForTimeout(1700);
  await expect(page.getByRole("button",{name:"Download compressed PDF"})).toHaveCount(0);
  await expect(compress).toHaveCount(0);
});

test("invalid input is rejected and cancelled or reset jobs cannot publish stale results",async({page})=>{
  await page.addInitScript(()=>{
    const send=Worker.prototype.postMessage;
    Object.defineProperty(Worker.prototype,"postMessage",{value:function(this:Worker,message:unknown,...rest:unknown[]){
      const task=message as {kind?:string};
      if(task.kind==="compress")window.setTimeout(()=>{try{Reflect.apply(send,this,[message,...rest]);}catch{/* terminated */}},1500);
      else Reflect.apply(send,this,[message,...rest]);
    }});
  });
  await page.goto("/tools/pdf-compressor");
  await page.getByLabel("PDF document").setInputFiles({name:"bad.pdf",mimeType:"application/pdf",buffer:Buffer.from("bad")});
  await expect(page.getByText(/PDF header or end marker/)).toBeVisible();
  await page.getByLabel("PDF document").setInputFiles(await fixture());
  await page.getByRole("radio",{name:"Structural Optimization"}).check();
  const compress=page.getByRole("button",{name:"Compress PDF"});
  await compress.click();
  const progress=page.getByRole("progressbar",{name:"Compression progress"});
  await expect(progress).toBeVisible();
  await expect(progress).not.toHaveAttribute("value",/.*/);
  await page.getByRole("button",{name:"Cancel",exact:true}).click();
  await expect(page.getByText("Cancelled",{exact:true})).toBeVisible();
  await expect(progress).toHaveCount(0);
  await compress.click();
  await page.getByRole("button",{name:"Reset",exact:true}).click();
  await page.getByRole("button",{name:"Confirm Reset"}).click();
  await page.waitForTimeout(1700);
  await expect(page.getByRole("button",{name:"Download compressed PDF"})).toHaveCount(0);
  await expect(compress).toHaveCount(0);
  await page.getByLabel("PDF document").setInputFiles(await fixture());
  await page.getByRole("radio",{name:"Structural Optimization"}).check();
  await compress.click();
  await page.goto("/");
  await page.goto("/tools/pdf-compressor");
  await page.waitForTimeout(1700);
  await expect(page.getByRole("button",{name:"Download compressed PDF"})).toHaveCount(0);
  await expect(compress).toHaveCount(0);
});


test("raster compression rejects visible link borders rather than dropping them",async({page})=>{
  const doc=await PDFDocument.create(),p=doc.addPage([400,500]),ctx=doc.context;
  p.drawText("Visible link");
  p.node.set(PDFName.of("Annots"),ctx.obj([ctx.register(ctx.obj({Type:"Annot",Subtype:"Link",Rect:[10,10,100,40],
    Border:[0,0,2],C:[1,0,0],A:{S:"URI",URI:PDFString.of("https://example.invalid")}}))]));
  await page.goto("/tools/pdf-compressor");
  await page.getByLabel("PDF document").setInputFiles({name:"border.pdf",mimeType:"application/pdf",buffer:Buffer.from(await doc.save())});
  await expect(page.getByText(/1 page/)).toBeVisible();
  await page.getByRole("checkbox",{name:/acknowledge raster/}).check();
  await page.getByRole("button",{name:"Compress PDF"}).click();
  await expect(page.getByText(/visible link border/)).toBeVisible();
  await expect(page.getByRole("button",{name:"Download compressed PDF"})).toHaveCount(0);
});


test("raster progress counts completed pages and remains indeterminate during assembly",async({page})=>{
  await page.addInitScript(()=>{
    const encode=HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob=function(callback,type,quality){
      encode.call(this,blob=>window.setTimeout(()=>callback(blob),600),type,quality);
    };
    const send=Worker.prototype.postMessage;
    Object.defineProperty(Worker.prototype,"postMessage",{value:function(this:Worker,message:unknown,...rest:unknown[]){
      const task=message as {kind?:string};
      if(task.kind==="assemble")window.setTimeout(()=>{try{Reflect.apply(send,this,[message,...rest]);}catch{/* terminated */}},1200);
      else Reflect.apply(send,this,[message,...rest]);
    }});
  });
  await load(page);
  await page.getByRole("checkbox",{name:/acknowledge raster/}).check();
  await page.getByRole("button",{name:"Compress PDF"}).click();
  const progress=page.getByRole("progressbar",{name:"Compression progress"});
  await expect(progress).toBeVisible();
  await expect(progress).toHaveAttribute("value","0");
  await expect(progress).toHaveAttribute("max","2");
  await expect(progress).toHaveAttribute("value","1");
  await expect(page.getByText("Assembling PDF",{exact:true})).toBeVisible();
  await expect(progress).not.toHaveAttribute("value",/.*/);
  await page.getByRole("button",{name:"Cancel",exact:true}).click();
  await expect(page.getByText("Cancelled",{exact:true})).toBeVisible();
  await expect(progress).toHaveCount(0);
  await expect(page.getByRole("button",{name:"Download compressed PDF"})).toHaveCount(0);
});

test("mode changes require fresh loss acknowledgments",async({page})=>{
  await load(page,true);
  const compress=page.getByRole("button",{name:"Compress PDF"});
  await page.getByRole("checkbox",{name:/acknowledge raster/}).check();
  await page.getByRole("checkbox",{name:/acknowledge navigation/}).check();
  await page.getByRole("checkbox",{name:/acknowledge Content Credentials/}).check();
  await expect(compress).toBeEnabled();
  await page.getByRole("radio",{name:"Structural Optimization"}).check();
  await expect(compress).toBeDisabled();
  await page.getByRole("radio",{name:"Raster Compression"}).check();
  for(const name of [/acknowledge raster/,/acknowledge navigation/,/acknowledge Content Credentials/])
    await expect(page.getByRole("checkbox",{name})).not.toBeChecked();
  await expect(compress).toBeDisabled();
});


test("result comparison distinguishes smaller and unchanged structural output",async({page})=>{
  for(const compressed of [false,true]){
    const doc=await PDFDocument.create({updateMetadata:false});
    const first=doc.addPage();
    for(let i=0;i<20;i++)first.drawText("Synthetic repeated text "+i,{x:20,y:700-i*20});
    let bytes=await doc.save({useObjectStreams:compressed,updateFieldAppearances:false});
    if(compressed){
      const loaded=await PDFDocument.load(bytes,{updateMetadata:false});
      bytes=await loaded.save({useObjectStreams:true,updateFieldAppearances:false});
    }
    await page.goto("/tools/pdf-compressor");
    await page.getByLabel("PDF document").setInputFiles({name:"sample.pdf",mimeType:"application/pdf",buffer:Buffer.from(bytes)});
    await page.getByRole("radio",{name:"Structural Optimization"}).check();
    await page.getByRole("button",{name:"Compress PDF"}).click();
    await expect(page.getByRole("button",{name:"Download compressed PDF"})).toBeVisible();
    if(compressed)await expect(page.getByText("Unchanged",{exact:true})).toBeVisible();
    else await expect(page.getByText(/% smaller/)).toBeVisible();
    await expect(page.getByText("Before",{exact:true})).toBeVisible();
    await expect(page.getByText("After",{exact:true})).toBeVisible();
  }
});
