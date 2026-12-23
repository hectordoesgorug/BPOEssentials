export type Entry = {id:number; text:string; detail:string};
export type CareerDraft = {
  name:string; contact:string; summary:string; sections:Record<string,Entry[]>;
  recipient:string; company:string; position:string; date:string; salutation:string;
  opening:string; experience:string; motivation:string; closing:string; signoff:string;
  template:string; paper:"A4"|"US Letter"; size:number; accent:string;
};
export const sectionNames = ["Work experience","Education","Skills","Certifications and training","Languages","Projects and portfolio","Awards and achievements","Custom sections"] as const;
export function emptyCareer(letter=false):CareerDraft {
  return {name:"",contact:"",summary:"",sections:Object.fromEntries(sectionNames.map(s=>[s,[]])),
    recipient:"",company:"",position:"",date:"",salutation:"",opening:"",experience:"",motivation:"",closing:"",signoff:"",
    template:letter?"Standard Professional":"Classic",paper:"A4",size:11,accent:"#245a81"};
}
export type Block = {text:string; kind:"title"|"heading"|"body"|"muted"};
export function careerBlocks(d:CareerDraft,letter:boolean):Block[] {
  const out:Block[]=[];
  const add=(text:string,kind:Block["kind"]="body")=>{if(text.trim())out.push({text:text.trim(),kind});};
  add(d.name,"title");add(d.contact,"muted");
  if(letter){
    add([d.recipient,d.company,d.position,d.date].filter(v=>v.trim()).join("\n"),"muted");
    add(d.salutation);add(d.opening);add(d.experience);add(d.motivation);add(d.closing);add(d.signoff);
  }else{
    if(d.summary.trim()){add("Professional summary","heading");add(d.summary);}
    for(const name of sectionNames){
      const entries=d.sections[name].filter(e=>e.text.trim()||e.detail.trim());
      if(!entries.length)continue;
      add(name,"heading");
      for(const e of entries)add([e.text,e.detail].filter(v=>v.trim()).join("\n"));
    }
  }
  return out;
}
export const plainCareer=(d:CareerDraft,letter:boolean)=>careerBlocks(d,letter).map(b=>b.text).join("\n\n");
export function careerValidation(d:CareerDraft,letter:boolean) {
  if(plainCareer(d,letter).length>30000)return "Document exceeds the 30,000-character limit. Shorten the text before exporting.";
  if(!d.name.trim()||!d.contact.trim())return "Enter your name and contact information.";
  if(letter && (!d.salutation.trim()||!d.opening.trim()||!d.closing.trim()))return "Enter a salutation, opening and closing paragraph.";
  if(!letter && !d.summary.trim() && !Object.values(d.sections).some(es=>es.some(e=>e.text.trim()||e.detail.trim())))return "Add a summary or at least one section.";
  return "";
}
export type Measure = (text:string,size:number,bold:boolean)=>number;
export type Line = {text:string;x:number;y:number;size:number;bold:boolean;accent:boolean};
export type Sheet = {width:number;height:number;lines:Line[]};
function blockSize(d:CareerDraft,kind:Block["kind"]) {
  return d.size+(kind==="title"?(d.template==="Minimalist"?3:8):kind==="heading"?2:0);
}
export function layoutCareer(d:CareerDraft,letter:boolean,measure:Measure):Sheet[] {
  const [width,height]=d.paper==="A4"?[595.28,841.89]:[612,792];
  const margin=48, gap=24, columns=!letter&&d.template==="Contemporary"?2:1;
  const colWidth=(width-2*margin-gap*(columns-1))/columns;
  const pages:Sheet[]=[{width,height,lines:[]}];
  if(plainCareer(d,letter).length>30000)return pages;
  let page=pages[0], col=0,y=margin;
  function advance(){
    col++;
    if(col===columns){page={width,height,lines:[]};pages.push(page);col=0;}
    y=margin;
  }
  for(const block of careerBlocks(d,letter)){
    const size=blockSize(d,block.kind);
    const bold=block.kind==="title"||block.kind==="heading";
    const lineHeight=size*1.35;
    const accent=(block.kind==="heading"||block.kind==="title") && d.template!=="Classic" && d.template!=="Minimalist" && d.template!=="Standard Professional";
    const lines:string[]=[];
    for(const paragraph of block.text.split(/\r?\n/)){
      let line="";
      for(const word of paragraph.split(/\s+/).filter(Boolean)){
        const candidate=line?line+" "+word:word;
        if(measure(candidate,size,bold)<=colWidth){line=candidate;continue;}
        if(line){lines.push(line);line="";}
        for(const char of Array.from(word)){
          if(line && measure(line+char,size,bold)>colWidth){lines.push(line);line="";}
          line+=char;
        }
      }
      lines.push(line);
    }
    if(bold && y+lineHeight*2>height-margin)advance();
    for(const text of lines){
      if(y+lineHeight>height-margin)advance();
      page.lines.push({text,x:margin+col*(colWidth+gap),y:y+size,size,bold,accent});
      y+=lineHeight;
    }
    y+=size*.65;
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
  const color=[1,3,5].map(i=>parseInt(d.accent.slice(i,i+2),16)/255) as [number,number,number];
  for(const sheet of pages){
    const page=pdf.addPage([sheet.width,sheet.height]);
    for(const line of sheet.lines){
      try{page.drawText(line.text,{x:line.x,y:sheet.height-line.y,size:line.size,font:fonts[Number(line.bold)],color:line.accent?rgb(...color):rgb(.1,.13,.17)});}
      catch{throw new Error("PDF cannot encode some characters with the standard font. Use DOCX to preserve your text.");}
    }
  }
  return new Blob([new Uint8Array(await pdf.save())],{type:"application/pdf"});
}
export async function exportCareerDocx(d:CareerDraft,letter:boolean){
  const error=careerValidation(d,letter);if(error)throw new Error(error);
  const {Document,Paragraph,TextRun,Packer}=await import("docx");
  const [width,height]=d.paper==="A4"?[11906,16838]:[12240,15840];
  const children=careerBlocks(d,letter).map(b=>new Paragraph({
    spacing:{after:Math.round(d.size*13)},keepNext:b.kind==="heading"||b.kind==="title",
    children:b.text.split(/\r?\n/).flatMap((t,i)=>[new TextRun({text:t,break:i?1:undefined,font:"Arial",
      bold:b.kind==="title"||b.kind==="heading",size:blockSize(d,b.kind)*2,
      color:(b.kind==="heading"||b.kind==="title")&&d.template!=="Classic"&&d.template!=="Minimalist"&&d.template!=="Standard Professional"?d.accent.slice(1):"222831"})])
  }));
  return Packer.toBlob(new Document({sections:[{properties:{page:{size:{width,height},margin:{top:960,bottom:960,left:960,right:960}},
    ...(!letter&&d.template==="Contemporary"?{column:{count:2,space:480}}:{})},children}]}));
}
