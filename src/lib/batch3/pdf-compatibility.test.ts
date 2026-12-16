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

test("credential removal requires explicit write consent and preserves page content",async()=>{
  const {doc}=await credentials();
  const page=doc.getPage(0),ctx=doc.context;
  page.node.set(key("Annots"),ctx.obj([ctx.register(ctx.obj({Type:"Annot",Subtype:"Link",Rect:[0,0,10,10],Border:[0,0,0],Dest:[page.ref,"Fit"]}))]));
  const file=await asBlob(doc),original=new Uint8Array(await file.arrayBuffer());
  await expect(processPdf({kind:"inspect",files:[file],limits,readOnly:false,assessNavigation:true,assessCredentials:true}))
    .resolves.toMatchObject({navigation:[true],credentials:[true]});
  for(const flags of [{},{removeNavigation:true},{removeCredentials:true}]){
    await expect(processPdf({kind:"copy",files:[file],limits,...flags,groups:[[{document:0,pages:[0]}]]})).rejects.toThrow();
  }
  const result=await processPdf({kind:"copy",files:[file],limits,removeNavigation:true,removeCredentials:true,groups:[[{document:0,pages:[0]}]]});
  const reopened=await PDFDocument.load(await result.files[0].arrayBuffer());
  expect(reopened.getPageCount()).toBe(1);
  for(const label of ["AF","Names","Outlines"])expect(reopened.catalog.has(key(label))).toBe(false);
  expect(reopened.getPage(0).node.has(key("Annots"))).toBe(false);
  await expect(processPdf({kind:"inspect",files:result.files,limits,readOnly:false})).resolves.toMatchObject({counts:[1]});
  expect(new Uint8Array(await file.arrayBuffer())).toEqual(original);
  const signed=await processPdf({kind:"sign",files:[file],limits,removeNavigation:true,removeCredentials:true,images:[],placements:[]});
  await expect(processPdf({kind:"inspect",files:signed.files,limits,readOnly:false})).resolves.toMatchObject({credentials:[false]});
});

test("write consent never permits disguised attachments, scripts, signatures or excessive pages",async()=>{
  for(const variant of ["attachment","disguise","script","signature","annotation","limit"]){
    const {doc,ctx,spec}=await credentials();
    if(variant==="attachment")await doc.attach(new Uint8Array([9]),"ordinary.txt");
    if(variant==="disguise")(ctx.lookup(spec) as PDFDict).set(key("AFRelationship"),key("Data"));
    if(variant==="script")doc.catalog.set(key("OpenAction"),ctx.obj({S:"JavaScript",JS:PDFString.of("test")}));
    if(variant==="signature")doc.catalog.set(key("Test"),ctx.obj({Type:"Sig",ByteRange:[0,1,2,3]}));
    if(variant==="annotation")doc.getPage(0).node.set(key("Annots"),ctx.obj([ctx.register(ctx.obj({Type:"Annot",Subtype:"Text",Rect:[0,0,10,10]}))]));
    if(variant==="limit")doc.addPage();
    await expect(processPdf({kind:"copy",files:[await asBlob(doc)],limits:variant==="limit"?{...limits,pages:1}:limits,
      removeNavigation:true,removeCredentials:true,groups:[[{document:0,pages:[0]}]]})).rejects.toThrow();
  }
});
