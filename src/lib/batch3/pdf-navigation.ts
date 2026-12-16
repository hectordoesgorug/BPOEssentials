import { PDFArray, PDFDict, PDFHexString, PDFName, PDFNumber, PDFString, type PDFDocument, type PDFObject } from "pdf-lib";

const key=PDFName.of;
const name=(o:PDFObject|undefined)=>o instanceof PDFName?o.decodeText():"";
const only=(d:PDFDict,keys:string[])=>d.keys().every(k=>keys.includes(k.decodeText()));
function safeUri(value:PDFObject|undefined){
  if(!(value instanceof PDFString||value instanceof PDFHexString))return false;
  const text=value.decodeText();
  if(text.length>2048||Array.from(text).some(c=>c.charCodeAt(0)<=32||c.charCodeAt(0)===127))return false;
  try{const url=new URL(text);return ["https:","http:"].includes(url.protocol)&&!!url.hostname&&!url.username&&!url.password;}catch{return false;}
}
export function removableLink(d:PDFDict){
  if(name(d.lookup(key("Subtype")))!=="Link"||!only(d,["Type","Subtype","Rect","Border","C","H","F","A","Dest"]))return false;
  const rect=d.lookup(key("Rect")),border=d.lookup(key("Border")),action=d.lookup(key("A"));
  if(!(rect instanceof PDFArray)||rect.size()!==4||rect.asArray().some((_,i)=>!(rect.lookup(i) instanceof PDFNumber))||
    !(border instanceof PDFArray)||border.size()!==3||border.asArray().some((_,i)=>!(border.lookup(i) instanceof PDFNumber))||
    (border.lookup(2) as PDFNumber).asNumber()!==0)return false;
  if(action instanceof PDFDict){
    if(d.has(key("Dest")))return false;
    const kind=name(action.lookup(key("S")));
    if(kind==="URI")return only(action,["Type","S","URI"])&&safeUri(action.lookup(key("URI")));
    if(kind==="GoTo")return only(action,["Type","S","D"])&&destination(action.lookup(key("D")));
    return false;
  }
  return !action&&destination(d.lookup(key("Dest")));
}
export function destination(value:PDFObject|undefined){
  return value instanceof PDFName||value instanceof PDFString||value instanceof PDFHexString||value instanceof PDFArray&&value.size()>=2;
}
// Only called after full source admission and a successful navigation assessment.
export function removeNavigation(doc:PDFDocument){
  for(const page of doc.getPages()){
    const annots=page.node.lookup(key("Annots"));
    if(!(annots instanceof PDFArray))continue;
    for(let i=annots.size()-1;i>=0;i--){
      const item=annots.lookup(i);
      if(item instanceof PDFDict&&removableLink(item))annots.remove(i);
    }
    if(!annots.size())page.node.delete(key("Annots"));
  }
  doc.catalog.delete(key("Outlines"));
  // The new catalog has no outline, destination or name-tree references.
  return doc;
}

export function safeNavigationAction(action:PDFObject|undefined){
  if(!(action instanceof PDFDict))return false;
  const kind=name(action.lookup(key("S")));
  return kind==="URI"?only(action,["Type","S","URI"])&&safeUri(action.lookup(key("URI"))):
    kind==="GoTo"&&only(action,["Type","S","D"])&&destination(action.lookup(key("D")));
}
export function removableOutlines(doc:PDFDocument,actions:Set<PDFObject>){
  const root=doc.catalog.lookup(key("Outlines"));
  if(!root)return true;
  if(!(root instanceof PDFDict)||!only(root,["Type","First","Last","Count"]))return false;
  const pending:PDFObject[]=[];
  const first=root.lookup(key("First"));if(first)pending.push(first);
  const seen=new Set<PDFObject>();
  while(pending.length){
    const item=pending.pop()!;
    if(seen.has(item)||!(item instanceof PDFDict)||!only(item,["Title","Parent","First","Last","Prev","Next","Count","Dest","A","C","F"]))return false;
    seen.add(item);
    const action=item.lookup(key("A")),dest=item.lookup(key("Dest"));
    if(action&&(!safeNavigationAction(action)||dest)||dest&&!destination(dest))return false;
    if(action)actions.add(action);
    for(const k of ["First","Next"]){const child=item.lookup(key(k));if(child)pending.push(child);}
  }
  return true;
}
