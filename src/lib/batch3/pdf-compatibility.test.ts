import { test, expect } from "vitest";
import { PDFDocument, degrees, PDFName, PDFString, PDFArray, PDFDict } from "pdf-lib";
import { pdfLimits, processPdf } from "./pdf-core";

const key=PDFName.of,limits=pdfLimits(false);
const asBlob=async(doc:PDFDocument)=>new Blob([new Uint8Array(await doc.save())],{type:"application/pdf"});
async function credentials(){
  const doc=await PDFDocument.create();doc.addPage().drawText("Synthetic page");
  const ctx=doc.context;
  const stream=ctx.register(ctx.stream(new Uint8Array([1,2,3]),{Type:"EmbeddedFile",Subtype:key("application/c2pa")}));
  const spec=ctx.register(ctx.obj({Type:"Filespec",AFRelationship:"C2PA_Manifest",F:PDFString.of("Content Credentials"),
    UF:PDFString.of("Content Credentials"),Subtype:PDFString.of("application/c2pa"),EF:{F:stream}}));
  doc.catalog.set(key("AF"),ctx.obj([spec]));
  doc.catalog.set(key("Names"),ctx.obj({EmbeddedFiles:{Names:[PDFString.of("Content Credentials"),spec]}}));
  return {doc,ctx,spec};
}
test("C2PA exception is restricted to raster inspection",async()=>{
  const {doc}=await credentials(),file=await asBlob(doc);
  await expect(processPdf({kind:"inspect",files:[file],limits,readOnly:true,raster:true})).resolves.toMatchObject({counts:[1],credentials:[true]});
  for(const readOnly of [true,false])await expect(processPdf({kind:"inspect",files:[file],limits,readOnly})).rejects.toThrow(/Embedded/);
  await expect(processPdf({kind:"copy",files:[file],limits,removeNavigation:true,groups:[[{document:0,pages:[0]}]]})).rejects.toThrow(/Embedded/);
});
test("misleading or additional attachments remain rejected",async()=>{
  for(const variant of ["relationship","name","tree","stream","extra","annotation","resource","catalog"]){
    const {doc,ctx,spec}=await credentials();
    const specDict=ctx.lookup(spec) as PDFDict;
    if(variant==="relationship")specDict.set(key("AFRelationship"),key("Data"));
    if(variant==="name")specDict.set(key("F"),PDFString.of("Other"));
    if(variant==="tree"){
      const names=doc.catalog.lookup(key("Names")) as PDFDict;
      const tree=names.lookup(key("EmbeddedFiles")) as PDFDict;
      (tree.lookup(key("Names")) as PDFArray).set(1,ctx.register(ctx.obj({Type:"Filespec"})));
    }
    if(variant==="stream"){
      const ef=specDict.lookup(key("EF")) as PDFDict;
      const stream=ctx.lookup(ef.get(key("F"))) as import("pdf-lib").PDFStream;
      stream.dict.set(key("Subtype"),key("application/octet-stream"));
    }
    if(variant==="extra")await doc.attach(new Uint8Array([4]),"other.txt");
    if(variant==="resource"){
      const ef=specDict.lookup(key("EF")) as PDFDict;
      doc.getPage(0).node.set(key("TestResource"),ef.get(key("F"))!);
    }
    if(variant==="catalog")doc.catalog.set(key("EF"),ctx.obj({F:spec}));
    if(variant==="annotation")doc.getPage(0).node.set(key("Annots"),ctx.obj([ctx.register(ctx.obj({Type:"Annot",Subtype:"FileAttachment",FS:spec}))]));
    await expect(processPdf({kind:"inspect",files:[await asBlob(doc)],limits,readOnly:true,raster:true})).rejects.toThrow();
  }
});
test("navigation removal requires opt-in and preserves page content while rejecting visible annotations",async()=>{
  const doc=await PDFDocument.create(),page=doc.addPage([300,400]),ctx=doc.context;
  page.drawText("Selectable text");page.setRotation(degrees(90));
  page.node.set(key("Annots"),ctx.obj([ctx.register(ctx.obj({Type:"Annot",Subtype:"Link",Rect:[0,0,10,10],Border:[0,0,0],Dest:[page.ref,"Fit"]}))]));
  doc.catalog.set(key("Outlines"),ctx.register(ctx.obj({Type:"Outlines",Count:0})));
  const file=await asBlob(doc),before=new Uint8Array(await file.arrayBuffer());
  await expect(processPdf({kind:"inspect",files:[file],limits,readOnly:false})).rejects.toThrow(/cannot be preserved/);
  await expect(processPdf({kind:"inspect",files:[file],limits,readOnly:false,assessNavigation:true})).resolves.toMatchObject({navigation:[true]});
  const output=await processPdf({kind:"copy",files:[file],limits,removeNavigation:true,groups:[[{document:0,pages:[0]}]]});
  const reopened=await PDFDocument.load(await output.files[0].arrayBuffer());
  expect(reopened.getPage(0).getRotation().angle).toBe(90);
  expect(reopened.getPage(0).node.has(key("Annots"))).toBe(false);
  expect(reopened.catalog.has(key("Outlines"))).toBe(false);
  expect(new Uint8Array(await file.arrayBuffer())).toEqual(before);
  page.node.set(key("Annots"),ctx.obj([ctx.register(ctx.obj({Type:"Annot",Subtype:"Text",Rect:[0,0,10,10]}))]));
  await expect(processPdf({kind:"copy",files:[await asBlob(doc)],limits,removeNavigation:true,groups:[[{document:0,pages:[0]}]]})).rejects.toThrow(/cannot be preserved/);
});
