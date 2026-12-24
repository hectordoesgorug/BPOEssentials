export type Contact = {email:string;phone:string;location:string;linkedin:string;website:string;additional:string};
export type Entry = {id:number; text:string; detail:string; employer?:string;location?:string;start?:string;end?:string;
  current?:boolean;degree?:string;field?:string;issuer?:string;awarded?:string};
export function emptyEntry(section:string,id:number):Entry {
  const base={id,text:"",detail:""};
  if(section==="Work experience")return {...base,employer:"",location:"",start:"",end:"",current:false};
  if(section==="Education")return {...base,degree:"",field:"",start:"",end:""};
  if(section==="Certifications and training")return {...base,issuer:"",awarded:""};
  return base;
}
export function dateLabel(value?:string){
  if(!value)return "";
  const [year,month]=value.split("-").map(Number);
  return year&&month?new Intl.DateTimeFormat("en",{month:"short",year:"numeric",timeZone:"UTC"}).format(new Date(Date.UTC(year,month-1,1))):"";
}
export function validMonth(value:string){return !value||/^\d{4}-(0[1-9]|1[0-2])$/.test(value)&&Number(value.slice(0,4))>=1000;}
export function contactText(c:Contact){return [c.email,c.phone,c.location,c.linkedin,c.website,c.additional].map(s=>s.trim()).filter(Boolean).join(" · ");}
export const sectionNames = ["Work experience","Education","Skills","Certifications and training","Languages","Projects and portfolio","Awards and achievements","Custom sections"] as const;
export const resumeSections = ["Professional summary", ...sectionNames] as const;
export const letterGroups = ["Sender","Recipient & date","Letter content","Greeting & sign-off"] as const;
export const templates = {
  resume:["Classic","Modern","Contemporary"],
  letter:["Standard Professional","Modern Professional","Minimalist"]
} as const;
export const margins = {Narrow:36,Normal:48,Wide:64} as const;
export const spacings = {Compact:.45,Normal:.65,Roomy:1} as const;
export type CareerDraft = {
  name:string; contact:Contact; summary:string; sections:Record<string,Entry[]>;
  recipient:string; company:string; position:string; date:string; salutation:string;
  opening:string; experience:string; motivation:string; closing:string; signoff:string;
  template:string; paper:"A4"|"US Letter"; size:number; accent:string;
  headingSize:number; lineSpacing:number; margin:keyof typeof margins; spacing:keyof typeof spacings;
  sectionOrder:string[]; hiddenSections:string[];
};
export function emptyCareer(letter=false):CareerDraft {
  return {name:"",contact:{email:"",phone:"",location:"",linkedin:"",website:"",additional:""},summary:"",sections:Object.fromEntries(sectionNames.map(s=>[s,[]])),
    recipient:"",company:"",position:"",date:"",salutation:"",opening:"",experience:"",motivation:"",closing:"",signoff:"",
    template:letter?"Standard Professional":"Classic",paper:"A4",size:11,accent:"#245a81",
    headingSize:13,lineSpacing:1.35,margin:"Normal",spacing:"Normal",sectionOrder:[...resumeSections],hiddenSections:[]};
}
export function resetCareerDesign(d:CareerDraft,letter:boolean):CareerDraft {
  const defaults=emptyCareer(letter);
  return {...d,template:defaults.template,paper:defaults.paper,size:defaults.size,accent:defaults.accent,
    headingSize:defaults.headingSize,lineSpacing:defaults.lineSpacing,margin:defaults.margin,spacing:defaults.spacing,
    sectionOrder:defaults.sectionOrder,hiddenSections:[]};
}
// Keep accent text legible on white paper, including custom colors.
export function readableAccent(value:string):string {
  if(!/^#[0-9a-f]{6}$/i.test(value))return "#245a81";
  let rgb=[1,3,5].map(i=>parseInt(value.slice(i,i+2),16));
  function luminance(){
    const [r,g,b]=rgb.map(n=>{const s=n/255;return s<=.04045?s/12.92:((s+.055)/1.055)**2.4;});
    return .2126*r+.7152*g+.0722*b;
  }
  while(1.05/(luminance()+.05)<4.5)rgb=rgb.map(n=>Math.floor(n*.95));
  return "#"+rgb.map(n=>n.toString(16).padStart(2,"0")).join("");
}
export type Block = {text:string; kind:"title"|"heading"|"entryTitle"|"body"|"muted"|"bullet"; section:string};
export function entryHasContent(e:Entry){return Object.entries(e).some(([k,v])=>k!=="id"&&typeof v==="string"&&!!v.trim());}
export function careerBlocks(d:CareerDraft,letter:boolean):Block[] {
  const out:Block[]=[];
  const add=(text:string,kind:Block["kind"],section:string)=>{if(text.trim())out.push({text:text.trim(),kind,section});};
  add(d.name,"title",letter?"Sender":"Personal details");add(contactText(d.contact),"muted",letter?"Sender":"Personal details");
  if(letter){
    add([d.recipient,d.company,d.position,d.date].filter(v=>v.trim()).join("\n"),"muted","Recipient & date");
    add(d.salutation,"body","Greeting & sign-off");
    for(const value of [d.opening,d.experience,d.motivation,d.closing])add(value,"body","Letter content");
    add(d.signoff,"body","Greeting & sign-off");
  }else for(const name of d.sectionOrder){
    if(d.hiddenSections.includes(name))continue;
    if(name==="Professional summary"){
      if(d.summary.trim()){add(name,"heading",name);add(d.summary,"body",name);}
    }else{
      const entries=(d.sections[name]??[]).filter(entryHasContent);
      if(!entries.length)continue;
      add(name,"heading",name);
      if(name==="Skills"){
        add(entries.map(e=>[e.text,e.detail].filter(v=>v.trim()).join(" — ")).join(" · "),"body",name);
      }else for(const e of entries){
        if(name==="Work experience"){
          add(e.text,"entryTitle",name);
          add([e.employer,e.location].filter(v=>v?.trim()).join(" · "),"muted",name);
          add([dateLabel(e.start),e.current?"Present":dateLabel(e.end)].filter(Boolean).join(" – "),"muted",name);
          for(const bullet of e.detail.split(/\r?\n/))add(bullet,"bullet",name);
        }else if(name==="Education"){
          add(e.degree||e.text,"entryTitle",name);
          if(e.degree)add(e.text,"muted",name);
          add(e.field??"","body",name);
          add([dateLabel(e.start),dateLabel(e.end)].filter(Boolean).join(" – "),"muted",name);
          add(e.detail,"body",name);
        }else if(name==="Certifications and training"){
          add(e.text,"entryTitle",name);add([e.issuer,dateLabel(e.awarded)].filter(v=>v?.trim()).join(" · "),"muted",name);
        }else add([e.text,e.detail].filter(v=>v.trim()).join("\n"),"body",name);
      }
    }
  }
  return out;
}
export const plainCareer=(d:CareerDraft,letter:boolean)=>careerBlocks(d,letter).map(b=>b.text).join("\n\n");
export function careerValidation(d:CareerDraft,letter:boolean) {
  if(plainCareer(d,letter).length>30000)return "Document exceeds the 30,000-character limit. Shorten the text before exporting.";
  if(!d.name.trim()||!contactText(d.contact))return "Enter your name and meaningful contact information.";
  if(d.contact.email.trim()&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.contact.email.trim()))return "Enter a valid email address or leave it blank.";
  for(const url of [d.contact.linkedin,d.contact.website])if(url.trim()){
    try{const parsed=new URL(url.trim());if(!["https:","http:"].includes(parsed.protocol)||!parsed.hostname)throw new Error();}
    catch{return "Enter a valid website URL including https:// or http://, or leave it blank.";}
  }
  if(!letter)for(const section of ["Work experience","Education"]){
    if(d.hiddenSections.includes(section))continue;
    for(const e of d.sections[section]){
      if(!validMonth(e.start??"")||!validMonth(e.end??"")||e.current&&!!e.end||e.start&&e.end&&e.end<e.start)
        return "Check the dates in "+section+". End dates must follow start dates.";
    }
  }
  if(!letter&&!d.hiddenSections.includes("Certifications and training")&&d.sections["Certifications and training"].some(e=>!validMonth(e.awarded??"")))return "Check certification dates.";
  if(letter && (!d.salutation.trim()||!d.opening.trim()||!d.closing.trim()))return "Enter a salutation, opening and closing paragraph.";
  if(!letter && !(d.summary.trim()&&!d.hiddenSections.includes("Professional summary")) &&
    !sectionNames.some(s=>!d.hiddenSections.includes(s)&&d.sections[s].some(entryHasContent)))
    return "Add a visible summary or at least one visible section.";
  return "";
}
export type Measure = (text:string,size:number,bold:boolean)=>number;
export type Line = {text:string;x:number;y:number;size:number;bold:boolean;accent:boolean;section:string;top:number;height:number;width:number};
export type Sheet = {width:number;height:number;lines:Line[];rules:{x:number;y:number;width:number}[]};
function blockSize(d:CareerDraft,kind:Block["kind"]) {
  return kind==="title"?d.headingSize+(d.template==="Minimalist"?3:d.template==="Classic"||d.template==="Standard Professional"?6:9):
    kind==="heading"?d.headingSize:kind==="entryTitle"?d.size+1:d.size;
}
function hasRule(d:CareerDraft){return ["Modern","Contemporary","Modern Professional"].includes(d.template);}
function paragraphSpacing(d:CareerDraft){
  const factor=d.template==="Minimalist"?.8:d.template==="Modern"||d.template==="Modern Professional"?1.15:1;
  return spacings[d.spacing]*factor;
}
function wrapText(text:string,size:number,bold:boolean,width:number,measure:Measure):string[]{
  const lines:string[]=[];
  for(const paragraph of text.split(/\r?\n/)){
    let line="";
    for(const word of paragraph.split(/\s+/).filter(Boolean)){
      const candidate=line?line+" "+word:word;
      if(measure(candidate,size,bold)<=width){line=candidate;continue;}
      if(line){lines.push(line);line="";}
      for(const char of Array.from(word)){
        if(line&&measure(line+char,size,bold)>width){lines.push(line);line="";}
        line+=char;
      }
    }
    lines.push(line);
  }
  return lines;
}
export function layoutCareer(d:CareerDraft,letter:boolean,measure:Measure):Sheet[] {
  const [width,height]=d.paper==="A4"?[595.28,841.89]:[612,792];
  const margin=margins[d.margin], gap=24, columns=!letter&&d.template==="Contemporary"?2:1;
  const colWidth=(width-2*margin-gap*(columns-1))/columns;
  const makePage=():Sheet=>({width,height,lines:[],rules:[]});
  const pages:Sheet[]=[makePage()];
  if(plainCareer(d,letter).length>30000)return pages;
  let page=pages[0], col=0,y=margin;
  function advance(){
    col++;
    if(col===columns){page=makePage();pages.push(page);col=0;}
    y=margin;
  }
  const blocks=careerBlocks(d,letter);
  for(let index=0;index<blocks.length;index++){
    const block=blocks[index], size=blockSize(d,block.kind);
    const bold=block.kind==="title"||block.kind==="heading"||block.kind==="entryTitle";
    const lineHeight=size*d.lineSpacing;
    const accent=block.kind==="title"||block.kind==="heading";
    const bullet=block.kind==="bullet", textWidth=colWidth-(bullet?14:0);
    const lines=wrapText(block.text,size,bold,textWidth,measure);
    const rule=block.kind==="title"&&hasRule(d);
    let following=0;
    if(bold)for(const next of blocks.slice(index+1)){
      const nextBold=next.kind==="title"||next.kind==="heading"||next.kind==="entryTitle";
      const nextSize=blockSize(d,next.kind);
      following+=(nextBold?wrapText(next.text,nextSize,true,colWidth,measure).length:1)*nextSize*d.lineSpacing;
      if(!nextBold)break;
      following+=d.size*paragraphSpacing(d)+(next.kind==="title"&&hasRule(d)?8:0);
    }
    const needed=lines.length*lineHeight+following+(rule?8:0)+d.size*paragraphSpacing(d);
    if(bold&&y>margin&&y+needed>height-margin)advance();
    for(const [lineIndex,text] of lines.entries()){
      if(y+lineHeight>height-margin)advance();
      const x=margin+col*(colWidth+gap)+(bullet?(lineIndex?14:3):0);
      page.lines.push({text:bullet&&!lineIndex?"• "+text:text,x,y:y+size,size,bold,accent,section:block.section,top:y,height:lineHeight,width:colWidth-(bullet?(lineIndex?14:3):0)});
      y+=lineHeight;
    }
    if(rule){
      if(y+8>height-margin)advance();
      page.rules.push({x:margin+col*(colWidth+gap),y:y+3,width:colWidth});
      y+=8;
    }
    y+=d.size*paragraphSpacing(d);
  }
  return pages;
}
export async function pdfFonts(){
  const {PDFDocument}=await import("pdf-lib");
  const doc=await PDFDocument.create();
  const regular=await doc.embedFont("Helvetica"),bold=await doc.embedFont("Helvetica-Bold");
  return {regular,bold};
}
export async function exportCareerPdf(d:CareerDraft,letter:boolean) {
  const error=careerValidation(d,letter);if(error)throw new Error(error);
  const {PDFDocument,rgb}=await import("pdf-lib");
  const {regular,bold}=await pdfFonts();
  const measure:Measure=(text,size,strong)=>(strong?bold:regular).widthOfTextAtSize(text,size);
  let pages:Sheet[];
  try{pages=layoutCareer(d,letter,measure);}catch{throw new Error("PDF cannot encode some characters with the standard font. Use DOCX to preserve your text.");}
  const pdf=await PDFDocument.create();
  const fonts=[await pdf.embedFont("Helvetica"),await pdf.embedFont("Helvetica-Bold")];
  const color=[1,3,5].map(i=>parseInt(readableAccent(d.accent).slice(i,i+2),16)/255) as [number,number,number];
  for(const sheet of pages){
    const page=pdf.addPage([sheet.width,sheet.height]);
    for(const line of sheet.lines){
      try{page.drawText(line.text,{x:line.x,y:sheet.height-line.y,size:line.size,font:fonts[Number(line.bold)],color:line.accent?rgb(...color):rgb(.1,.13,.17)});}
      catch{throw new Error("PDF cannot encode some characters with the standard font. Use DOCX to preserve your text.");}
    }
    for(const rule of sheet.rules)page.drawLine({start:{x:rule.x,y:sheet.height-rule.y},end:{x:rule.x+rule.width,y:sheet.height-rule.y},thickness:1,color:rgb(...color)});
  }
  return new Blob([new Uint8Array(await pdf.save())],{type:"application/pdf"});
}
export async function exportCareerDocx(d:CareerDraft,letter:boolean){
  const error=careerValidation(d,letter);if(error)throw new Error(error);
  const {Document,Paragraph,TextRun,Packer,BorderStyle,SectionType}=await import("docx");
  const [width,height]=d.paper==="A4"?[11906,16838]:[12240,15840];
  const margin=margins[d.margin]*20;
  const page={size:{width,height},margin:{top:margin,bottom:margin,left:margin,right:margin}};
  const blocks=careerBlocks(d,letter);
  const children=blocks.map(b=>new Paragraph({
    spacing:{after:Math.round(d.size*paragraphSpacing(d)*20),line:Math.round(d.lineSpacing*240)},
    keepNext:b.kind==="heading"||b.kind==="title"||b.kind==="entryTitle",
    ...(b.kind==="bullet"?{bullet:{level:0}}:{}),
    ...(b.kind==="title"&&hasRule(d)?{border:{bottom:{style:BorderStyle.SINGLE,size:6,color:readableAccent(d.accent).slice(1)}}}:{}),
    children:b.text.split(/\r?\n/).map((t,i)=>new TextRun({text:t,break:i?1:undefined,font:"Arial",
      bold:b.kind==="title"||b.kind==="heading"||b.kind==="entryTitle",size:blockSize(d,b.kind)*2,
      color:b.kind==="title"||b.kind==="heading"?readableAccent(d.accent).slice(1):"222831"}))
  }));
  const two=!letter&&d.template==="Contemporary";
  // Preserve the reading order while allowing the identity block to span the page.
  const identityCount=blocks.findIndex(b=>b.section!=="Personal details");
  const split=identityCount<0?children.length:identityCount;
  const sections=two&&split>0&&split<children.length?[
    {properties:{page},children:children.slice(0,split)},
    {properties:{type:SectionType.CONTINUOUS,page,column:{count:2,space:480}},children:children.slice(split)}
  ]:[{properties:{page,...(two?{column:{count:2,space:480}}:{})},children}];
  return Packer.toBlob(new Document({sections}));
}
