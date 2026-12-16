import { expect, test } from "vitest";
import { decodePDFRawStream, PDFArray, PDFDict, PDFDocument, PDFName, PDFNumber, PDFRawStream, PDFStream, PDFString, degrees, type PDFObject } from "pdf-lib";
import { pdfLimits, processPdf } from "./pdf-core";

const key=PDFName.of;
const blob=(bytes:Uint8Array)=>new Blob([new Uint8Array(bytes)],{type:"application/pdf"});
const limits=pdfLimits(false);

// Assessment only. Restrict this experiment to the synthetic navigation shapes below.
// Compare the independent experiment with the consented production reconstruction.
async function reconstruct(source:Blob){
  await processPdf({kind:"inspect",files:[source],limits,readOnly:true});
  const doc=await PDFDocument.load(await source.arrayBuffer(),{updateMetadata:false,throwOnInvalidObject:true});
  const pending:PDFObject[]=doc.context.enumerateIndirectObjects().map(([,object])=>object);
  const seen=new Set<PDFObject>();
  while(pending.length){
    const object=pending.pop()!;
    if(seen.has(object))continue;
    seen.add(object);
    if(object instanceof PDFDict&&(object.has(key("ByteRange"))||object.has(key("DocMDP"))||
      object.lookup(key("Type"))?.toString()==="/Sig"||object.lookup(key("FT"))?.toString()==="/Sig"))
      throw Error("Signed documents cannot be modified.");
    if(object instanceof PDFDict)for(const [,value] of object.entries())pending.push(value);
    if(object instanceof PDFArray)pending.push(...object.asArray());
    if(object instanceof PDFStream)pending.push(object.dict);
  }
  for(const page of doc.getPages()){
    const annots=page.node.lookup(key("Annots"));
    if(!(annots instanceof PDFArray))continue;
    for(let i=annots.size()-1;i>=0;i--){
      const annot=annots.lookup(i);
      if(!(annot instanceof PDFDict)||annot.lookup(key("Subtype"))?.toString()!=="/Link")continue;
      const allowed=new Set(["/Type","/Subtype","/Rect","/Border","/A","/Dest"]);
      if(annot.keys().some(name=>!allowed.has(name.toString())))throw Error("Unsupported link properties.");
      const border=annot.lookup(key("Border")), action=annot.lookup(key("A"));
      if(annot.has(key("AP"))||!(border instanceof PDFArray)||border.size()!==3||
        !(border.lookup(2) instanceof PDFNumber)||border.lookup(2)?.toString()!=="0")throw Error("Visible link appearance is outside this experiment.");
      if(action instanceof PDFDict){
        const kind=action.lookup(key("S"))?.toString();
        if(kind!=="/URI"&&kind!=="/GoTo"||annot.has(key("Dest"))||
          action.keys().some(name=>!["/S",kind==="/URI"?"/URI":"/D"].includes(name.toString())))throw Error("Unsupported link action.");
        if(kind==="/URI"){
          const uri=action.lookup(key("URI"));
          if(!(uri instanceof PDFString)||!["https:","http:"].includes(new URL(uri.decodeText()).protocol))throw Error("Unsupported URI.");
        }
      }else if(action||!annot.has(key("Dest")))throw Error("Unsupported link destination.");
      annots.remove(i);
    }
    if(!annots.size())page.node.delete(key("Annots"));
  }
  doc.catalog.delete(key("Outlines"));
  const result=await PDFDocument.create({updateMetadata:false});
  for(const page of await result.copyPages(doc,doc.getPageIndices()))result.addPage(page);
  return blob(await result.save({updateFieldAppearances:false}));
}

async function fixture(){
  const doc=await PDFDocument.create(),ctx=doc.context;
  const first=doc.addPage([400,500]),second=doc.addPage([500,400]);
  first.drawText("Selectable navigation sample",{x:30,y:400});
  first.drawRectangle({x:20,y:20,width:50,height:30});
  first.setCropBox(10,15,360,460);first.setRotation(degrees(90));
  second.drawText("Destination");
  first.node.set(key("Annots"),ctx.obj([
    ctx.register(ctx.obj({Type:"Annot",Subtype:"Link",Rect:[0,0,10,10],Border:[0,0,0],A:{S:"URI",URI:PDFString.of("https://example.invalid")}})),
    ctx.register(ctx.obj({Type:"Annot",Subtype:"Link",Rect:[10,0,20,10],Border:[0,0,0],Dest:[second.ref,"Fit"]}))
  ]));
  const outline=ctx.register(ctx.obj({Type:"Outlines",Count:1}));
  const entry=ctx.register(ctx.obj({Title:PDFString.of("Destination"),Parent:outline,Dest:[second.ref,"Fit"]}));
  const outlineDict=ctx.lookup(outline) as PDFDict;
  outlineDict.set(key("First"),entry);outlineDict.set(key("Last"),entry);
  doc.catalog.set(key("Outlines"),outline);
  return {doc,first,ctx,source:blob(await doc.save())};
}

function contents(doc:PDFDocument,page:number){
  const value=doc.getPage(page).node.lookup(key("Contents"));
  const streams=value instanceof PDFArray?value.asArray().map((_,i)=>value.lookup(i)):[value];
  return streams.map(stream=>{
    if(!(stream instanceof PDFRawStream))throw Error("Expected a raw content stream.");
    return Array.from(decodePDFRawStream(stream).decode());
  });
}

async function rendered(source:Blob){
  const {getDocument,AnnotationMode}=await import("pdfjs-dist/legacy/build/pdf.mjs");
  const {createCanvas}=await import("@napi-rs/canvas");
  const task=getDocument({data:new Uint8Array(await source.arrayBuffer()),useSystemFonts:true});
  try{
    const doc=await task.promise,result=[];
    for(let i=1;i<=doc.numPages;i++){
      const page=await doc.getPage(i),viewport=page.getViewport({scale:1});
      const canvas=createCanvas(Math.ceil(viewport.width),Math.ceil(viewport.height));
      await page.render({canvas:canvas as unknown as HTMLCanvasElement,viewport,annotationMode:AnnotationMode.ENABLE}).promise;
      const text=await page.getTextContent();
      result.push({pixels:canvas.toBuffer("image/png"),text:text.items.flatMap(item=>"str" in item?[item.str]:[])});
    }
    return result;
  }finally{await task.destroy();}
}

test("reconstruction removes simple navigation and preserves page operators and geometry",async()=>{
  const {source}=await fixture();
  await expect(processPdf({kind:"inspect",files:[source],limits,readOnly:false})).rejects.toThrow(/cannot be preserved/);
  const output=await reconstruct(source);
  await expect(processPdf({kind:"inspect",files:[output],limits,readOnly:false})).resolves.toMatchObject({counts:[2]});
  const before=await PDFDocument.load(await source.arrayBuffer()),after=await PDFDocument.load(await output.arrayBuffer());
  const originalRender=await rendered(source),outputRender=await rendered(output);
  expect(originalRender[0].text).toContain("Selectable navigation sample");
  expect(outputRender).toEqual(originalRender);
  const production=await processPdf({kind:"copy",files:[source],limits,removeNavigation:true,groups:[[{document:0,pages:[0,1]}]]});
  expect(await rendered(production.files[0])).toEqual(originalRender);
  const signed=await processPdf({kind:"sign",files:[source],limits,removeNavigation:true,images:[],placements:[]});
  expect(await rendered(signed.files[0])).toEqual(originalRender);
  for(let i=0;i<2;i++){
    expect(contents(after,i)).toEqual(contents(before,i));
    expect(after.getPage(i).getCropBox()).toEqual(before.getPage(i).getCropBox());
    expect(after.getPage(i).getRotation()).toEqual(before.getPage(i).getRotation());
  }
  expect(after.getPage(0).node.has(key("Annots"))).toBe(false);
  expect(after.catalog.has(key("Outlines"))).toBe(false);
  expect(after.context.enumerateIndirectObjects().some(([,o])=>o instanceof PDFDict&&o.has(key("A")))).toBe(false);
});

test("reconstruction retains unrelated annotations and still rejects prohibited content",async()=>{
  const {doc,first,ctx}=await fixture();
  const annots=first.node.lookup(key("Annots")) as PDFArray;
  annots.push(ctx.register(ctx.obj({Type:"Annot",Subtype:"Text",Rect:[20,20,30,30],Contents:PDFString.of("Visible note")})));
  const output=await reconstruct(blob(await doc.save()));
  const reopened=await PDFDocument.load(await output.arrayBuffer());
  expect((reopened.getPage(0).node.lookup(key("Annots")) as PDFArray).size()).toBe(1);
  await expect(processPdf({kind:"inspect",files:[output],limits,readOnly:false})).rejects.toThrow(/annotations/);
  for(const kind of ["script","attachment","signature","form"]){
    const unsafe=await PDFDocument.create(),page=unsafe.addPage(),c=unsafe.context;
    if(kind==="script")unsafe.addJavaScript("test","void(0)");
    if(kind==="attachment")await unsafe.attach(new Uint8Array([1]),"test.bin");
    if(kind==="signature")page.node.set(key("Test"),c.obj({Type:"Sig",ByteRange:[0,1,2,3]}));
    if(kind==="form")page.node.set(key("Annots"),c.obj([c.register(c.obj({Type:"Annot",Subtype:"Widget",FT:"Tx"}))]));
    await expect(reconstruct(blob(await unsafe.save()))).rejects.toThrow();
  }
});

test("navigation assessment rejects visible or unsafe link variants",async()=>{
  for(const variant of ["appearance","border","scheme","action"]){
    const {doc,first,ctx}=await fixture();
    const annots=first.node.lookup(key("Annots")) as PDFArray;
    const link=annots.lookup(0) as PDFDict;
    if(variant==="appearance")link.set(key("AP"),ctx.obj({}));
    if(variant==="border")link.set(key("Border"),ctx.obj([0,0,1]));
    const action=link.lookup(key("A")) as PDFDict;
    if(variant==="scheme")action.set(key("URI"),PDFString.of("javascript:void(0)"));
    if(variant==="action")action.set(key("Next"),ctx.obj({S:"JavaScript",JS:PDFString.of("void(0)")}));
    await expect(reconstruct(blob(await doc.save()))).rejects.toThrow();
  }
});
