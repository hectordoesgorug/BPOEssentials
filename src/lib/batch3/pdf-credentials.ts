import { PDFArray, PDFDict, PDFHexString, PDFName, PDFNumber, PDFStream, PDFString } from "pdf-lib";
import type { PDFDocument, PDFObject } from "pdf-lib";

const key=PDFName.of;
const name=(o:PDFObject|undefined)=>o instanceof PDFName?o.decodeText():"";
const string=(o:PDFObject|undefined)=>o instanceof PDFString||o instanceof PDFHexString?o.decodeText():undefined;
const only=(dict:PDFDict,keys:string[])=>dict.keys().every(k=>keys.includes(k.decodeText()));

// Recognize only a single catalog-associated manifest with an identical name-tree entry.
// The stream contents are never decoded or inspected.
export function credentialObjects(doc:PDFDocument):Map<PDFObject,string> {
  const found=new Map<PDFObject,string>();
  const af=doc.catalog.lookup(key("AF")),names=doc.catalog.lookup(key("Names"));
  if(!(af instanceof PDFArray)||af.size()!==1||!(names instanceof PDFDict)||!only(names,["EmbeddedFiles"]))return found;
  const tree=names.lookup(key("EmbeddedFiles"));
  if(!(tree instanceof PDFDict)||!only(tree,["Names"]))return found;
  const entries=tree.lookup(key("Names")),spec=af.lookup(0);
  if(!(entries instanceof PDFArray)||entries.size()!==2||string(entries.lookup(0))!=="Content Credentials"||
    entries.lookup(1)!==spec||!(spec instanceof PDFDict)||!only(spec,["Type","AFRelationship","F","UF","Desc","Subtype","EF"])||
    name(spec.lookup(key("Type")))!=="Filespec"||name(spec.lookup(key("AFRelationship")))!=="C2PA_Manifest"||
    string(spec.lookup(key("F")))!=="Content Credentials"||string(spec.lookup(key("UF")))!=="Content Credentials"||
    string(spec.lookup(key("Subtype")))!=="application/c2pa")return found;
  const description=spec.lookup(key("Desc"));
  if(description&&(!(description instanceof PDFString||description instanceof PDFHexString)||description.decodeText().length>256))return found;
  const ef=spec.lookup(key("EF"));
  if(!(ef instanceof PDFDict)||!only(ef,["F"])||!ef.has(key("F")))return found;
  const stream=ef.lookup(key("F"));
  if(!(stream instanceof PDFStream)||!only(stream.dict,["Type","Subtype","Length"])||
    name(stream.dict.lookup(key("Type")))!=="EmbeddedFile"||name(stream.dict.lookup(key("Subtype")))!=="application/c2pa")return found;
  const length=stream.dict.lookup(key("Length"));
  if(!(length instanceof PDFNumber)||length.asNumber()<1||length.asNumber()>1024*1024||
    stream.getContentsSize()!==length.asNumber())return found;
  // A manifest referenced from page resources or another structure is not inert metadata.
  const objects=doc.context.enumerateIndirectObjects();
  if(objects.length>50_000)return found;
  const pending:PDFObject[]=objects.map(([,object])=>object),seen=new Set<PDFObject>();
  while(pending.length){
    const object=pending.pop()!;
    if(seen.has(object))continue;
    seen.add(object);
    const values=object instanceof PDFDict?object.entries().map(([k,v])=>[k.decodeText(),v] as const):
      object instanceof PDFArray?object.asArray().map((v,i)=>[String(i),v] as const):[];
    if(object instanceof PDFStream)pending.push(object.dict);
    for(const [label,value] of values){
      const resolved=doc.context.lookup(value);
      if(resolved===spec&&!(object===af&&label==="0"||object===entries&&label==="1"))return found;
      if(resolved===stream&&!(object===ef&&label==="F"))return found;
      if(resolved)pending.push(resolved);
    }
  }
  found.set(doc.catalog,"AF");found.set(names,"EmbeddedFiles");found.set(spec,"EF");found.set(stream.dict,"EmbeddedFile");
  return found;
}
