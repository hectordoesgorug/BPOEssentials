import { extensionParts, MiB, numbered, portableName } from "./files";

export const renameTokens=["name","n","date","today","original","ext"] as const;
export const renamePatterns={
  "Name + number":"{name}-{n}", "Number only":"{n}", "Date + name":"{date}-{name}",
  "Client photos":"{name}_{n}", Invoices:"INV-{n}",
};
export type RenameOptions={
  pattern:string;find:string;replacement:string;matchCase:boolean;
  casing:"keep"|"lower"|"upper"|"capitalize";spaces:"keep"|"hyphen"|"underscore"|"remove";
  start:string;step:string;digits:string;order:"input"|"name"|"date"|"size";reverse:boolean;
  dateFormat:"iso"|"compact"|"us";extension:"keep"|"lower"|"upper";suffix:boolean;
};
export const defaultRename:RenameOptions={
  pattern:"{name}",find:"",replacement:"",matchCase:false,casing:"keep",spaces:"keep",
  start:"1",step:"1",digits:"2",order:"name",reverse:false,dateFormat:"iso",extension:"lower",suffix:true,
};
export function renameLimits(mobile:boolean){
  const bytes=(mobile?60:125)*MiB;
  return {count:100,input:bytes,zip:bytes};
}
export function checkRenameFiles(files:File[],mobile:boolean){
  const cap=renameLimits(mobile), total=files.reduce((sum,file)=>sum+file.size,0);
  if(!files.length||files.length>cap.count)throw Error("Select 1–"+cap.count+" files. Selected: "+files.length+".");
  if(total>cap.input)throw Error("Selected "+(total/MiB).toFixed(2)+" MiB; combined input limit is "+cap.input/MiB+" MiB.");
}
function whole(raw:string,max:number,min=0){
  if(!/^\d+$/.test(raw)||!Number.isSafeInteger(Number(raw))||Number(raw)<min||Number(raw)>max)
    throw Error("Enter a whole number from "+min+" to "+max+".");
  return Number(raw);
}
function localDate(ms:number,format:RenameOptions["dateFormat"]){
  const date=new Date(ms);
  if(!Number.isFinite(date.getTime()))throw Error("A file modification date is invalid.");
  const y=String(date.getFullYear()).padStart(4,"0"),m=String(date.getMonth()+1).padStart(2,"0"),d=String(date.getDate()).padStart(2,"0");
  return format==="compact"?y+m+d:format==="us"?m+"-"+d+"-"+y:y+"-"+m+"-"+d;
}
export function renamePatternFiles(files:File[],options:RenameOptions,now:number){
  const {pattern}=options;
  if(!pattern.trim()||pattern.length>240)throw Error("Enter a pattern of 1–240 characters.");
  const unknown=pattern.replace(/\{(name|n|date|today|original|ext)\}/g,"");
  if(/[{}]/.test(unknown))throw Error("Use only the listed placeholder tokens.");
  const start=whole(options.start,999999999),step=whole(options.step,999999999),digits=whole(options.digits,12,1);
  const ordered=files.map((file,index)=>({file,index}));
  const compare=(a:string,b:string)=>a<b?-1:a>b?1:0;
  if(options.order!=="input")ordered.sort((a,b)=>{
    const n=options.order==="date"?a.file.lastModified-b.file.lastModified:
      options.order==="size"?a.file.size-b.file.size:compare(a.file.name.normalize("NFC").toUpperCase(),b.file.name.normalize("NFC").toUpperCase());
    return n||a.index-b.index;
  });
  if(options.reverse)ordered.reverse();
  const used=new Set<string>();
  return ordered.map(({file,index:sourceIndex},index)=>{
    const [original,rawExt]=extensionParts(file.name);
    const ext=options.extension==="lower"?rawExt.toLowerCase():options.extension==="upper"?rawExt.toUpperCase():rawExt;
    let name=original;
    if(options.find){
      if(options.matchCase)name=name.replaceAll(options.find,()=>options.replacement);
      else {
        const escaped=Array.from(options.find,char=>"\\^$.*+?()[]{}|".includes(char)?"\\"+char:char).join("");
        name=name.replace(new RegExp(escaped,"gi"),()=>options.replacement);
      }
    }
    if(options.casing==="lower")name=name.toLowerCase();
    if(options.casing==="upper")name=name.toUpperCase();
    if(options.casing==="capitalize")name=name.toLowerCase().replace(/\p{L}[\p{L}\p{M}]*/gu,word=>word[0].toUpperCase()+word.slice(1));
    if(options.spaces!=="keep")name=name.replace(/\s+/gu,options.spaces==="hyphen"?"-":options.spaces==="underscore"?"_":"");
    const values:Record<typeof renameTokens[number],string>={
      name,n:String(start+index*step).padStart(digits,"0"),date:localDate(file.lastModified,options.dateFormat),
      today:localDate(now,options.dateFormat),original,ext:ext.slice(1),
    };
    let proposed=pattern.replace(/\{(name|n|date|today|original|ext)\}/g,(_,token:typeof renameTokens[number])=>values[token]);
    if(!pattern.includes("{ext}")&&ext&&!proposed.toLowerCase().endsWith(ext.toLowerCase()))proposed+=ext;
    const [safeStem,safeExt]=extensionParts(portableName(proposed));
    const safe=numbered(safeStem,"",safeExt);
    const warnings:string[]=[];
    if(safe!==proposed)warnings.push("Filename sanitized or shortened");
    let final=safe, count=2;
    if(used.has(final.toUpperCase())){
      if(!options.suffix)throw Error("Conflicting output filename: "+final+". Enable collision suffixes or change the pattern.");
      const [stem,extension]=extensionParts(safe);
      while(used.has(final.toUpperCase()))final=numbered(stem," ("+(count++)+")",extension);
      warnings.push("Collision suffix added");
    }
    used.add(final.toUpperCase());
    return {name:final,file,sourceIndex,sequence:index+1,warnings};
  });
}
