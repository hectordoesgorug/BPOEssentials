import { emptyCareer, emptyEntry, margins, spacings, templates, sectionNames, resumeSections, validMonth, readableAccent,
  type CareerDraft, type Entry } from "./career-documents";

export const draftFileLimit=4*1024*1024;
const format="bpo-career-draft", version=1;
type RecordValue=Record<string,unknown>;
function record(value:unknown,keys:readonly string[]):RecordValue {
  if(!value||typeof value!=="object"||Array.isArray(value))throw new Error("Invalid draft structure.");
  const obj=value as RecordValue;
  if(Object.keys(obj).some(k=>!keys.includes(k)))throw new Error("Draft contains unsupported fields.");
  return obj;
}
function string(value:unknown,max:number):string {
  if(typeof value!=="string"||value.length>max)throw new Error("A draft field is invalid or exceeds its limit.");
  return value;
}
function choice<T extends string>(value:unknown,options:readonly T[]):T {
  if(typeof value!=="string"||!options.includes(value as T))throw new Error("Invalid draft setting.");
  return value as T;
}
function number(value:unknown,min:number,max:number,step:number):number {
  if(typeof value!=="number"||!Number.isFinite(value)||value<min||value>max||Math.abs((value-min)/step-Math.round((value-min)/step))>1e-6)
    throw new Error("Invalid typography setting.");
  return value;
}
function list(value:unknown,limit:number):unknown[]{
  if(!Array.isArray(value)||value.length>limit)throw new Error("Invalid draft collection or entry limit.");
  return value;
}
function names(value:unknown,complete:boolean):string[]{
  const result=list(value,resumeSections.length).map(v=>choice(v,resumeSections));
  if(new Set(result).size!==result.length||complete&&result.length!==resumeSections.length)
    throw new Error("Invalid section order or visibility.");
  return result;
}
const common=["name","contact","template","paper","size","headingSize","lineSpacing","accent","margin","spacing"] as const;
const letterKeys=["recipient","company","position","date","salutation","opening","experience","motivation","closing","signoff"] as const;
const contactKeys=["email","phone","location","linkedin","website","additional"] as const;
function parseEntry(value:unknown,section:string,ids:Set<number>):Entry {
  const keys=Object.keys(emptyEntry(section,1));
  const obj=record(value,keys);
  if(typeof obj.id!=="number"||!Number.isSafeInteger(obj.id)||obj.id<1||ids.has(obj.id))throw new Error("Entry identifiers must be unique positive integers.");
  ids.add(obj.id);
  const e=emptyEntry(section,obj.id);
  e.text=string(obj.text,400);e.detail=string(obj.detail,4000);
  for(const k of ["employer","location","start","end","degree","field","issuer","awarded"] as const){
    if(keys.includes(k))e[k]=string(obj[k],400);
  }
  if(keys.includes("current")){
    if(typeof obj.current!=="boolean")throw new Error("Invalid current-position setting.");
    e.current=obj.current;
  }
  if(!validMonth(e.start??"")||!validMonth(e.end??"")||!validMonth(e.awarded??"")||
    e.current&&!!e.end||e.start&&e.end&&e.end<e.start)throw new Error("Invalid entry dates or date range.");
  return e;
}
function validate(value:unknown,letter:boolean):CareerDraft {
  const envelope=record(value,["format","version","type","document"]);
  if(envelope.format!==format||envelope.version!==version)throw new Error("Unsupported draft format or version.");
  if(envelope.type!==(letter?"cover-letter":"resume"))throw new Error("This draft belongs to a different builder.");
  const doc=record(envelope.document,[...common,...(letter?letterKeys:["summary","sections","sectionOrder","hiddenSections"])]);
  const d=emptyCareer(letter);
  d.name=string(doc.name,400);
  const contact=record(doc.contact,contactKeys);
  for(const key of contactKeys)d.contact[key]=string(contact[key],400);
  d.template=choice(doc.template,letter?templates.letter:templates.resume);
  d.paper=choice(doc.paper,["A4","US Letter"]);
  d.size=number(doc.size,9,14,1);d.headingSize=number(doc.headingSize,12,22,1);
  d.lineSpacing=number(doc.lineSpacing,1.1,1.8,.05);
  d.margin=choice(doc.margin,Object.keys(margins) as (keyof typeof margins)[]);
  d.spacing=choice(doc.spacing,Object.keys(spacings) as (keyof typeof spacings)[]);
  const accent=string(doc.accent,7);
  if(!/^#[\da-f]{6}$/i.test(accent)||readableAccent(accent)!==accent.toLowerCase())throw new Error("Invalid accent color.");
  d.accent=accent.toLowerCase();
  if(letter){
    for(const key of letterKeys)d[key]=string(doc[key],["opening","experience","motivation","closing"].includes(key)?4000:400);
  }else{
    d.summary=string(doc.summary,4000);
    d.sectionOrder=names(doc.sectionOrder,true);d.hiddenSections=names(doc.hiddenSections,false);
    const sections=record(doc.sections,sectionNames),ids=new Set<number>();
    for(const section of sectionNames)d.sections[section]=list(sections[section],12).map(e=>parseEntry(e,section,ids));
  }
  const strings=[d.name,...Object.values(d.contact),...(letter?letterKeys.map(k=>d[k]):[d.summary,
    ...Object.values(d.sections).flatMap(es=>es.flatMap(e=>Object.values(e).filter((v):v is string=>typeof v==="string")))])];
  if(strings.join("").length>30000)throw new Error("Draft exceeds the 30,000-character limit.");
  return d;
}
export function serializeCareerDraft(d:CareerDraft,letter:boolean):string {
  const document:RecordValue={};
  for(const key of common)document[key]=d[key];
  if(letter)for(const key of letterKeys)document[key]=d[key];
  else{
    document.summary=d.summary;document.sections=d.sections;document.sectionOrder=d.sectionOrder;document.hiddenSections=d.hiddenSections;
  }
  const envelope={format,version,type:letter?"cover-letter":"resume",document};
  validate(envelope,letter);
  return JSON.stringify(envelope,null,2);
}
export function parseCareerDraft(text:string,letter:boolean):CareerDraft {
  if(new TextEncoder().encode(text).byteLength>draftFileLimit)throw new Error("Draft file exceeds 4 MiB.");
  let value:unknown;
  try{value=JSON.parse(text);}catch{throw new Error("The selected file is not valid JSON.");}
  return validate(value,letter);
}
export function hasCareerChanges(d:CareerDraft,letter:boolean):boolean {
  return JSON.stringify(d)!==JSON.stringify(emptyCareer(letter));
}
