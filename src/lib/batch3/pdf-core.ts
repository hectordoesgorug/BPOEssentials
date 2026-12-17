import { PDFArray, PDFDict, PDFDocument, PDFName, PDFStream, PDFString, PDFHexString, degrees, type PDFObject } from "pdf-lib";
import { checkFiles, MiB } from "./files";
import { credentialObjects } from "./pdf-credentials";
import { removableLink, removableOutlines, removeNavigation } from "./pdf-navigation";

import { pdfLimits, pdfInspectionBudget } from "./pdf-limits";
export { pdfLimits } from "./pdf-limits";
export type PdfLimits = ReturnType<typeof pdfLimits>;
export type PageGroup = {document:number;pages:number[]};
export type Placement = {page:number;x:number;y:number;width:number;height:number;rotation:number;opacity:number;image:number};
export type PdfTask = { files:Blob[]; limits:PdfLimits } & (
  {kind:"compress"; removeNavigation?:boolean; removeCredentials?:boolean} | {kind:"assemble"; geometry:{width:number;height:number}[]} |
  {kind:"inspect"; readOnly:boolean; raster?:boolean; assessNavigation?:boolean; assessCredentials?:boolean} | {kind:"copy"; groups:PageGroup[][]; removeNavigation?:boolean; removeCredentials?:boolean} | {kind:"sign"; placements:Placement[]; images:Blob[]; removeNavigation?:boolean; removeCredentials?:boolean}
);

const name = PDFName.of;
const caption = (value: PDFObject | undefined) => value instanceof PDFName ? value.decodeText() : "";
const decoder = new TextDecoder("latin1");
const forbiddenActions = new Set(["JavaScript","Launch","GoToR","GoToE","SubmitForm","ImportData","Rendition","RichMediaExecute","SetOCGState","Named","ResetForm","Movie","Sound","Hide"]);
const forbiddenAnnotations = new Set(["RichMedia","Screen","Movie","Sound","3D","FileAttachment"]);
const sourceImagePixels = 16e6;

function staticWebLink(annotation:PDFObject|undefined) {
  if(!(annotation instanceof PDFDict)||caption(annotation.lookup(name("Subtype")))!=="Link")return;
  const allowed=new Set(["Type","Subtype","Rect","Border","C","H","F","A"]);
  if(annotation.keys().some(key=>!allowed.has(key.decodeText())))return;
  const rect=annotation.lookup(name("Rect")),action=annotation.lookup(name("A"));
  if(!(rect instanceof PDFArray)||rect.size()!==4||!(action instanceof PDFDict)||
    action.keys().some(key=>!["S","URI"].includes(key.decodeText()))||caption(action.lookup(name("S")))!=="URI")return;
  const uri=action.lookup(name("URI"));
  if(!(uri instanceof PDFString||uri instanceof PDFHexString))return;
  const text=uri.decodeText();
  if(text.length>2048||Array.from(text).some(char=>char.charCodeAt(0)<=32||char.charCodeAt(0)===127))return;
  try{
    const url=new URL(text);
    if(!["https:","http:"].includes(url.protocol)||!url.hostname||url.username||url.password)return;
  }catch{return;}
  return action;
}

function hasInlineImage(data: string) {
  // Scan tokens outside comments, literal strings, names and hex strings.
  let index = 0;
  const delimiter = /[\s\0()[\]<>/%]/;
  while (index < data.length) {
    const char = data[index++];
    if (char === "%") { while (index<data.length && !/[\r\n]/.test(data[index])) index++; }
    else if (char === "(") {
      let depth = 1;
      while (index<data.length && depth) {
        const token = data[index++];
        if (token === "\\") index++;
        if (token === "(") depth++;
        if (token === ")") depth--;
      }
    } else if (char === "<" && data[index] === "<") index++;
    else if (char === "<") { while (index<data.length && data[index++]!==">") { /* Skip hex string. */ } }
    else if (char === "/") { while (index<data.length && !delimiter.test(data[index])) index++; }
    else if (!delimiter.test(char)) {
      const start = index-1;
      while (index<data.length && !delimiter.test(data[index])) index++;
      if (data.slice(start,index)==="BI") return true;
    }
  }
  return false;
}

function ascii85(input: Uint8Array, limit: number) {
  const output = new Uint8Array(Math.min(limit, input.length * 4));
  let end = 0, value = 0, digits = 0, terminated = false;
  const emit = (word: number, count: number) => {
    if (word > 0xffffffff || count > output.length - end) throw Error("Invalid or oversized ASCII85 PDF content.");
    for (let i = 0; i < count; i++) output[end++] = word >>> (24 - i * 8);
  };
  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    if (char === 0 || char === 9 || char === 10 || char === 12 || char === 13 || char === 32) continue;
    if (!terminated && char === 126 && input[i + 1] === 62) { terminated = true; i++; continue; }
    if (!terminated && char === 122 && digits === 0) { emit(0, 4); continue; }
    if (terminated || char < 33 || char > 117) throw Error("Invalid ASCII85 PDF content.");
    value = value * 85 + char - 33;
    if (++digits === 5) { emit(value, 4); digits = 0; value = 0; }
  }
  if (!terminated || digits === 1) throw Error("Invalid ASCII85 PDF content.");
  if (digits) {
    for (let i = digits; i < 5; i++) value = value * 85 + 84;
    emit(value, digits - 1);
  }
  return output.slice(0, end);
}

async function inspectContent(stream: PDFStream, budget: number) {
  const filter = stream.dict.lookup(name("Filter"));
  const filters = filter instanceof PDFArray ? filter.asArray().map((_,i) => caption(filter.lookup(i))) : filter ? [caption(filter)] : [];
  const ascii = filters[0] === "ASCII85Decode";
  const remaining = ascii ? filters.slice(1) : filters;
  const flate = remaining.length === 1 && remaining[0] === "FlateDecode";
  if (remaining.length && !flate || stream.dict.has(name("DecodeParms"))) throw Error("A page content stream uses an unsupported encoding.");
  const contents = stream.getContents();
  const source = new Blob([ascii ? ascii85(contents,32*MiB) : new Uint8Array(contents)]).stream();
  const reader = (flate ? source.pipeThrough(new DecompressionStream("deflate")) : source).getReader();
  const chunks: string[] = [];
  const decoded = new TextDecoder("latin1");
  let total = 0;
  try {
    while (true) {
      const {value,done} = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total>budget) throw Error("Decoded PDF page content exceeds the inspection limit.");
      chunks.push(decoded.decode(value,{stream:true}));
    }
  } finally { await reader.cancel(); }
  if (hasInlineImage(chunks.join("")+decoded.decode())) throw Error("This PDF contains an inline image outside supported rendering limits.");
  return total;
}

async function admit(file:Blob, readOnly:boolean, limits:PdfLimits, signal?:AbortSignal, options:{raster?:boolean;assessNavigation?:boolean;assessCredentials?:boolean}={}) {
  const data = new Uint8Array(await file.arrayBuffer());
  signal?.throwIfAborted();
  if (!/^%PDF-[12]\.\d/.test(decoder.decode(data.subarray(0,16))) ||
      !/%%EOF[\s\0]*$/.test(decoder.decode(data.subarray(-1024)))) throw Error("The PDF header or end marker is missing.");
  let doc:PDFDocument;
  try { doc=await PDFDocument.load(data,{updateMetadata:false,throwOnInvalidObject:true}); }
  catch(error) { throw Error(/encrypt/i.test(String(error))?"Encrypted PDFs are unsupported.":"PDF structural parsing failed. The file may be malformed or use an unsupported structure.",{cause:error}); }
  const pages=doc.getPages();
  if (!pages.length || pages.length>limits.pages) throw Error("The PDF page count exceeds the limit.");
  const credentials=(readOnly&&options.raster||options.assessCredentials)?credentialObjects(doc):new Map<PDFObject,string>();
  const objects=doc.context.enumerateIndirectObjects();
  if(objects.length>50_000) throw Error("The PDF has too many objects to inspect.");
  const pending:PDFObject[]=objects.map(([,object])=>object);
  const seen=new Set<PDFObject>(), content=new Set<PDFStream>();
  const allowedLinks=new Set<PDFDict>(),allowedActions=new Set<PDFDict>(),navigationActions=new Set<PDFObject>();
  for(const page of pages) {
    const annotations=page.node.lookup(name("Annots"));
    if(annotations instanceof PDFArray)for(let i=0;i<annotations.size();i++){
      const annotation=annotations.lookup(i),action=staticWebLink(annotation);
      if(action&&annotation instanceof PDFDict){allowedLinks.add(annotation);allowedActions.add(action);}
      if(annotation instanceof PDFDict&&removableLink(annotation)){
        const navAction=annotation.lookup(name("A"));if(navAction)navigationActions.add(navAction);
      }
    }
    const streams=page.node.lookup(name("Contents"));
    if(streams instanceof PDFStream)content.add(streams);
    else if(streams instanceof PDFArray) for(let i=0;i<streams.size();i++){
      const stream=streams.lookup(i);
      if(!(stream instanceof PDFStream))throw Error("Invalid PDF page content.");
      content.add(stream);
    }
    else if(streams)throw Error("Invalid PDF page content.");
  }
  let signed=false, links=allowedLinks.size>0, annotationsPresent=false, unsupportedNavigation=false, navigationSafe=removableOutlines(doc,navigationActions);
  const navigation = new Set<string>();
  while(pending.length) {
    const object=pending.pop()!;
    if(seen.has(object))continue;
    seen.add(object);
    if(object instanceof PDFStream){
      pending.push(object.dict);
      if(caption(object.dict.lookup(name("Subtype")))==="Form")content.add(object);
    } else if(object instanceof PDFArray){
      for(const item of object.asArray())pending.push(item);
    } else if(object instanceof PDFDict){
      const type=caption(object.lookup(name("Type"))), subtype=caption(object.lookup(name("Subtype")));
      const action=caption(object.lookup(name("S"))), field=caption(object.lookup(name("FT")));
      if(subtype==="Link")links=true;
      if(type==="Sig"||field==="Sig"||object.has(name("ByteRange"))||object.has(name("DocMDP")))signed=true;
      if(field&&field!=="Sig"||subtype==="Widget"&&field!=="Sig")throw Error("Interactive PDF forms are unsupported.");
      if((type==="EmbeddedFile"&&credentials.get(object)!=="EmbeddedFile"||object.has(name("EF"))&&credentials.get(object)!=="EF")||subtype==="FileAttachment"||object.has(name("FS")))throw Error("Embedded PDF files are unsupported.");
      if(forbiddenAnnotations.has(subtype))throw Error("Rich media and other active PDF annotations are unsupported.");
      if(forbiddenActions.has(action))throw Error("Executable or unsupported PDF action detected.");
      if((action==="URI"||action==="GoTo")&&!navigationActions.has(object)&&!allowedActions.has(object))navigationSafe=false;
      if(action==="URI"&&!allowedActions.has(object)||subtype==="Link"&&!allowedLinks.has(object)||action==="GoTo"){unsupportedNavigation=true;navigation.add("links");}
      if(subtype==="Image"){
        const width=object.lookup(name("Width")),height=object.lookup(name("Height"));
        const w=width?.toString(),h=height?.toString();
        if(!w||!h||!Number.isSafeInteger(+w)||!Number.isSafeInteger(+h)||+w<1||+h<1||+w * +h>sourceImagePixels) {
          throw Error("A PDF image exceeds the source pixel limit or has invalid dimensions.");
        }
      }
      for(const [key,value] of object.entries()){
        const label=key.decodeText();
        if(["JS","JavaScript","AA","OpenAction","RichMediaContent"].includes(label)) throw Error("PDF scripts and automatic actions are unsupported.");
        if(["EmbeddedFiles","AF"].includes(label)&&credentials.get(object)!==label) throw Error("Embedded PDF files are unsupported.");
        if(label==="XFA") throw Error("Interactive PDF forms are unsupported.");
        if(label==="Outlines") { unsupportedNavigation=true; navigation.add("bookmarks"); }
        if(label==="Annots"){
          const annotations=doc.context.lookup(value);
          if(annotations instanceof PDFArray&&annotations.size()>0)annotationsPresent=true;
          if(!(annotations instanceof PDFArray)||Array.from({length:annotations.size()},(_,i)=>annotations.lookup(i)).some(item=>!(item instanceof PDFDict)||!removableLink(item)))navigationSafe=false;
          if(!(annotations instanceof PDFArray)||Array.from({length:annotations.size()},(_,i)=>annotations.lookup(i)).some(item=>!(item instanceof PDFDict)||!allowedLinks.has(item))){
            unsupportedNavigation=true;navigation.add("annotations");
          }
        }
        pending.push(value);
      }
    }
  }
  if(!readOnly && credentials.size && !options.assessCredentials)throw Error("Embedded PDF files are unsupported.");
  if(!readOnly && signed)throw Error("Digitally signed PDFs cannot be modified.");
  if(!readOnly && unsupportedNavigation && (!options.assessNavigation||!navigationSafe))throw Error("PDF "+[...navigation].join(", ")+" cannot be preserved reliably in this write operation. Use a document without these features.");
  let budget=pdfInspectionBudget;
  for(const stream of content){
    signal?.throwIfAborted();
    budget-=await inspectContent(stream,budget);
  }
  return {doc,navigation:unsupportedNavigation,credentials:credentials.size>0,
    features:{links,annotations:annotationsPresent,signatures:signed,credentials:credentials.size>0,forms:false}};
}

export async function processPdf(task:PdfTask,signal?:AbortSignal,report?:(text:string)=>void) {
  const {files,limits}=task;
  if(task.kind==="assemble"){
    if(!files.length||files.length>limits.pages||files.length!==task.geometry.length||
      files.reduce((sum,file)=>sum+file.size,0)>limits.output)throw Error("Raster pages exceed the output limit.");
    const doc=await PDFDocument.create({updateMetadata:false});
    for(const [index,file] of files.entries()){
      signal?.throwIfAborted();
      const {width,height}=task.geometry[index];
      if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)throw Error("Invalid page dimensions.");
      report?.("Assembling page "+(index+1)+" of "+files.length);
      const image=await doc.embedJpg(await file.arrayBuffer());
      const page=doc.addPage([width,height]);
      page.drawImage(image,{x:0,y:0,width,height});
    }
    signal?.throwIfAborted();
    const blob=new Blob([new Uint8Array(await doc.save({useObjectStreams:true,updateFieldAppearances:false}))],{type:"application/pdf"});
    if(blob.size>limits.output)throw Error("The exported PDF exceeds the output limit.");
    const reopened=await admit(blob,false,{...limits,input:limits.output},signal);
    if(reopened.doc.getPageCount()!==files.length)throw Error("The exported PDF has an unexpected page count.");
    return {counts:[files.length],files:[blob],navigation:[false],credentials:[false]};
  }
  checkFiles(files,limits.pages,limits.input,limits.total);
  const docs:PDFDocument[]=[],navigation:boolean[]=[],credentials:boolean[]=[],features:Awaited<ReturnType<typeof admit>>["features"][]=[];
  let pages=0;
  for(const [index,file] of files.entries()){
    signal?.throwIfAborted();
    report?.("Checking document "+(index+1)+" of "+files.length);
    const admitted=await admit(file,task.kind==="inspect"&&task.readOnly,limits,signal,task.kind==="inspect"?task:{assessNavigation:!!task.removeNavigation,assessCredentials:!!task.removeCredentials});
    let {doc}=admitted;
    navigation.push(admitted.navigation);credentials.push(admitted.credentials);
    features.push(admitted.features);
    if(task.kind!=="inspect"&&(task.removeNavigation&&admitted.navigation||task.removeCredentials&&admitted.credentials)){
      if(task.removeNavigation&&admitted.navigation)removeNavigation(doc);
      const rebuilt=await PDFDocument.create({updateMetadata:false});
      for(const page of await rebuilt.copyPages(doc,doc.getPageIndices()))rebuilt.addPage(page);
      const bytes=await rebuilt.save({updateFieldAppearances:false});
      if(bytes.length>limits.output)throw Error("The reconstructed PDF exceeds the output limit.");
      doc=(await admit(new Blob([new Uint8Array(bytes)]),false,{...limits,input:limits.output},signal)).doc;
    }
    pages+=doc.getPageCount();
    if(pages>limits.pages)throw Error("The combined PDF page count exceeds the limit.");
    docs.push(doc);
  }
  if(task.kind==="inspect")return { counts:docs.map(doc=>doc.getPageCount()), files:[], navigation, credentials, features };
  const output:Blob[]=[];
  let bytes=0;
  async function finish(doc:PDFDocument) {
    signal?.throwIfAborted();
    const blob=new Blob([new Uint8Array(await doc.save({useObjectStreams:true,updateFieldAppearances:false}))],{type:"application/pdf"});
    bytes+=blob.size;
    if(bytes>limits.output)throw Error("The accumulated PDF output exceeds the limit.");
    const reopened=(await admit(blob,false,{ ...limits,input:limits.output },signal)).doc;
    if(reopened.getPageCount()!==doc.getPageCount())throw Error("The exported PDF has an unexpected page count.");
    output.push(blob);
  }
  if(task.kind==="compress"){
    if(docs.length!==1)throw Error("Choose one PDF.");
    await finish(docs[0]);
  } else if(task.kind==="sign"){
    const [doc]=docs;
    const assets=[];
    for(const source of task.images) assets.push(await doc.embedPng(await source.arrayBuffer()));
    for(const place of task.placements){
      const {page,rotation,image,...settings}=place;
      doc.getPage(page).drawImage(assets[image],{...settings,rotate:degrees(rotation)});
    }
    await finish(doc);
  } else {
    for(const [index,group] of task.groups.entries()){
      signal?.throwIfAborted();
      report?.("Writing PDF "+(index+1)+" of "+task.groups.length);
      const result=await PDFDocument.create({updateMetadata:false});
      for(const {document,pages:selection} of group) {
        for(const copy of await result.copyPages(docs[document],selection)) result.addPage(copy);
      }
      if(!result.getPageCount()||result.getPageCount()>limits.pages)throw Error("Select a supported number of output pages.");
      await finish(result);
    }
  }
  return { counts:docs.map(doc=>doc.getPageCount()),files:output,navigation,credentials };
}
