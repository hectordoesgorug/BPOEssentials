import { expect, test } from "vitest";
import { readFile } from "node:fs/promises";
import { PDFDocument, PDFName, PDFString, degrees } from "pdf-lib";
import { pdfLimits, processPdf } from "./pdf-core";
import { compressionPresets, sizeChange, validateRasterSettings, compressPdf } from "./pdf-compress";

const limits=pdfLimits(false);
const asBlob=async(doc:PDFDocument)=>new Blob([new Uint8Array(await doc.save())],{type:"application/pdf"});

test("preset values, custom bounds and size changes",()=>{
  expect(compressionPresets).toEqual({Light:{dpi:150,quality:85},Balanced:{dpi:110,quality:75},Strong:{dpi:72,quality:65}});
  expect(sizeChange(100,60)).toEqual({percent:40,direction:"smaller"});
  expect(sizeChange(100,100)).toEqual({percent:0,direction:"unchanged"});
  expect(sizeChange(100,125)).toEqual({percent:-25,direction:"larger"});
  expect(()=>sizeChange(0,1)).toThrow();
  for(const [dpi,quality] of [[71,75],[301,75],[100.5,75],[110,0],[110,101],[110,1.5]])
    expect(()=>validateRasterSettings({dpi,quality,grayscale:false})).toThrow();
  expect(()=>validateRasterSettings({dpi:300,quality:100,grayscale:true})).not.toThrow();
});

test("structural compression preserves page boxes, rotation and supported links",async()=>{
  const doc=await PDFDocument.create(),page=doc.addPage([400,500]),ctx=doc.context;
  page.drawText("Selectable text");page.drawRectangle({x:10,y:10,width:30,height:20});
  page.setCropBox(20,30,340,420);page.setRotation(degrees(90));
  page.node.set(PDFName.of("Annots"),ctx.obj([ctx.register(ctx.obj({Type:"Annot",Subtype:"Link",Rect:[0,0,10,10],
    Border:[0,0,0],A:{S:"URI",URI:PDFString.of("https://example.invalid")}}))]));
  const source=await asBlob(doc);
  const result=await processPdf({kind:"compress",files:[source],limits});
  const output=await PDFDocument.load(await result.files[0].arrayBuffer());
  expect(output.getPageCount()).toBe(1);
  expect(output.getPage(0).getCropBox()).toEqual(page.getCropBox());
  expect(output.getPage(0).getRotation().angle).toBe(90);
  expect(output.getPage(0).node.has(PDFName.of("Annots"))).toBe(true);
  expect(source.size).toBeGreaterThan(0);
});

test("compression rejects signed, active, malformed and unacknowledged navigation",async()=>{
  for(const kind of ["signature","script","navigation"]){
    const doc=await PDFDocument.create();doc.addPage();
    if(kind==="signature")doc.catalog.set(PDFName.of("Test"),doc.context.obj({Type:"Sig"}));
    if(kind==="script")doc.addJavaScript("test","void(0)");
    if(kind==="navigation")doc.catalog.set(PDFName.of("Outlines"),doc.context.obj({Type:"Outlines",Count:0}));
    const file=await asBlob(doc);
    await expect(processPdf({kind:"compress",files:[file],limits})).rejects.toThrow();
    if(kind==="navigation"){
      const result=await processPdf({kind:"compress",files:[file],limits,removeNavigation:true});
      expect((await PDFDocument.load(await result.files[0].arrayBuffer())).getPageCount()).toBe(1);
    }
  }
  await expect(processPdf({kind:"compress",files:[new Blob(["bad"])],limits})).rejects.toThrow(/header/);
});

test("aborted compression and invalid raster consent fail before opening a document",async()=>{
  const file=new File(["invalid"],"test.pdf"),controller=new AbortController();
  controller.abort();
  await expect(compressPdf(file,"Structural Optimization",{dpi:110,quality:75,grayscale:false},limits,
    {navigation:false,credentials:false,raster:false},controller.signal,()=>{})).rejects.toThrow();
  await expect(compressPdf(file,"Raster Compression",{dpi:110,quality:75,grayscale:false},limits,
    {navigation:false,credentials:false,raster:false},new AbortController().signal,()=>{})).rejects.toThrow(/Acknowledge raster/);
});


test("input, page and output bounds remain enforced",async()=>{
  const doc=await PDFDocument.create();doc.addPage();doc.addPage();
  const file=await asBlob(doc);
  await expect(processPdf({kind:"compress",files:[file],limits:{...limits,input:10}})).rejects.toThrow(/input limit/);
  await expect(processPdf({kind:"compress",files:[file],limits:{...limits,pages:1}})).rejects.toThrow(/page count/);
  await expect(processPdf({kind:"compress",files:[file],limits:{...limits,output:10}})).rejects.toThrow(/output exceeds/);
  await expect(processPdf({kind:"assemble",files:[new Blob(["bad"])],limits:{...limits,output:1},
    geometry:[{width:100,height:100}]})).rejects.toThrow(/output limit/);
});


test("encrypted and signed PDF fixtures remain rejected on the write path",async()=>{
  for(const [name,reason] of [["protected.pdf",/Encrypted/],["signed-marker.pdf",/signed/]] as const){
    const bytes=await readFile("tests/fixtures/batch3/"+name);
    const file=new Blob([new Uint8Array(bytes)]);
    await expect(processPdf({kind:"compress",files:[file],limits})).rejects.toThrow(reason);
  }
});
