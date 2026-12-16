import type { PDFFont, PDFPage } from "pdf-lib";
import {invoiceTotals,moneyOrCode,type InvoiceAmounts} from "./invoice-calculation";

export type InvoiceDraft = InvoiceAmounts & {
  paper: "A4" | "Letter";
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  issuer: string;
  client: string;
  payment: string;
  note: string;
  accent: string;
};
type InvoiceResources = {
  pdfLib: typeof import("pdf-lib");
  logoBytes?: Uint8Array;
};

function accentColor(value: string): [number, number, number] {
  const clean = /^#[0-9a-f]{6}$/i.test(value) ? value : "#12595e";
  return [1,3,5].map(offset => parseInt(clean.slice(offset,offset+2),16)/255) as [number, number, number];
}
const papers={A4:[595.28,841.89],Letter:[612,792]};
const characterSets=new WeakMap<PDFFont,Set<number>>();
const normalized=(value:string)=>String(value).normalize("NFC");
export function missingGlyphs(text:string,font:PDFFont){
  let supported=characterSets.get(font);
  if(!supported){
    supported=new Set(font.getCharacterSet());
    characterSets.set(font,supported);
  }
  const missing=new Set<string>();
  for(const char of normalized(text)){
    if(!supported.has(char.codePointAt(0)!))missing.add(char);
  }
  return [...missing];
}
function assertText(text:string,font:PDFFont){
  text=normalized(text).replace(/[\r\n\t]+/g," ");
  const missing=missingGlyphs(text,font);
  if(missing.length)throw Error("Unsupported characters: "+missing.map(c=>"U+"+c.codePointAt(0)!.toString(16).toUpperCase()).join(" "));
  return text;
}
function lines(value:string,font:PDFFont,size:number,width:number){
  const words=assertText(value,font).trim().split(/\s+/);
  const result=[];
  let current="";
  const measure=(text:string)=>font.widthOfTextAtSize(text,size);
  for(const word of words){
    const candidate=current?current+" "+word:word;
    if(measure(candidate)<=width){current=candidate;continue;}
    if(current){result.push(current);current="";}
    for(const char of word){
      if(current&&measure(current+char)>width){result.push(current);current="";}
      if(measure(char)>width)throw Error("A glyph exceeds the text column");
      current+=char;
    }
  }
  if(current)result.push(current);
  return result;
}

export async function createInvoice(draft:InvoiceDraft,{pdfLib,logoBytes}:InvoiceResources){
  if(!Object.hasOwn(papers,draft.paper))throw Error("Unsupported paper size");
  const [w,h]=papers[draft.paper];
  const totals=invoiceTotals(draft);
  const {subtotal,tax,total,discount,taxable,minor,currency}=totals;
  const {PDFDocument,StandardFonts,rgb}=pdfLib;
  const doc=await PDFDocument.create({updateMetadata:false});
  const regular=await doc.embedFont(StandardFonts.Helvetica);
  const bold=await doc.embedFont(StandardFonts.HelveticaBold);
  doc.setTitle(assertText(draft.invoiceNumber || "Invoice",regular));
  const logo=logoBytes ? await doc.embedPng(logoBytes) : undefined;
  const ink=rgb(.09,.14,.19), muted=rgb(.27,.34,.40), accent=rgb(...accentColor(draft.accent)), light=rgb(.916,.955,.951), line=rgb(.82,.87,.89);
  const margin=44,right=w-margin,cost=right-102,qty=right-190,descWidth=qty-margin-72;
  const rowSize=9,lineHeight=13;
  const pageReports:{rowIds:string[];summary:boolean}[]=[];
  let page!: PDFPage;
  let y=0;
  function text(value:string,x:number,baseline:number,size=10,font=regular,color=ink){
    const clean=assertText(value,font);
    const width=font.widthOfTextAtSize(clean,size);
    if(x<margin-.02||x+width>right+.02||baseline<25||baseline+size>h-20)throw Error("Text exceeds invoice bounds: "+clean);
    page.drawText(clean,{x,y:baseline,size,font,color});
  }
  function align(value:string,at:number,baseline:number,size=10,font=regular,color=ink){
    const clean=assertText(value,font);
    text(clean,at-font.widthOfTextAtSize(clean,size),baseline,size,font,color);
  }
  function rule(baseline:number){
    page.drawLine({start:{x:margin,y:baseline},end:{x:right,y:baseline},color:line,thickness:.65});
  }
  function header(first=false){
    page=doc.addPage([w,h]);
    pageReports.push({rowIds:[],summary:false});
    if(first){
      if(logo)page.drawImage(logo,{x:margin,y:h-94,width:48,height:48});
      text("Invoice",margin+(logo?64:0),h-69,28,bold,accent);
      text(draft.invoiceNumber,margin+(logo?64:0),h-87,10,regular,muted);
      align("Issued "+draft.issueDate,right,h-65,10);
      align("Due "+draft.dueDate,right,h-84,10);
      rule(h-108);
      text("Issuer",margin,h-129,10,bold,accent);
      text("Bill to",w/2+8,h-129,10,bold,accent);
      const issuer=draft.issuer.split(/\r?\n/).flatMap(s=>lines(s,regular,10,w/2-margin-20));
      const client=draft.client.split(/\r?\n/).flatMap(s=>lines(s,regular,10,w/2-margin-16));
      const count=Math.max(issuer.length,client.length,1);
      for(let offset=0;offset<count;offset+=24){
        if(offset){
          page=doc.addPage([w,h]);
          pageReports.push({rowIds:[],summary:false});
          text("Contact details continued",margin,h-56,17,bold,accent);
          text("Issuer",margin,h-82,10,bold,accent);
          text("Bill to",w/2+8,h-82,10,bold,accent);
        }
        const top=offset?h-100:h-147;
        issuer.slice(offset,offset+24).forEach((s,i)=>text(s,margin,top-i*14,10));
        client.slice(offset,offset+24).forEach((s,i)=>text(s,w/2+8,top-i*14,10));
        y=top-26-14*(Math.min(24,count-offset)-1);
      }
    }else{
      text("Invoice "+draft.invoiceNumber,margin,h-56,17,bold,accent);
      align(currency,right,h-56,11,bold,accent);
      y=h-76;
    }
    page.drawRectangle({x:margin,y:y-22,width:right-margin,height:22,color:light});
    text("Description",margin+7,y-15,9,bold,accent);
    align("Quantity",qty,y-15,9,bold,accent);
    align("Unit price",cost,y-15,9,bold,accent);
    align("Amount "+currency,right-6,y-15,9,bold,accent);
    y-=36;
  }
  header(true);
  const notes=lines(draft.note,regular,9,right-margin);
  const payment=lines(draft.payment,regular,9,right-margin);
  const summaryHeight=123+(notes.length+payment.length)*12;
  const descriptions=draft.items.map(item=>lines(item.description,regular,rowSize,descWidth));
  const rowHeight=(entry: string[])=>entry.length*lineHeight+6;
  const tailStart=Math.max(0,draft.items.length-8);
  const tailHeight=descriptions.slice(tailStart).reduce((size,entry)=>size+rowHeight(entry),summaryHeight);
  let maxLinesPerRow=0;
  draft.items.forEach((item,i)=>{
    if(i===tailStart&&i>0&&tailHeight<h-175&&y-tailHeight<65)header();
    const description=descriptions[i];
    const height=rowHeight(description);
    if(height>h-160)throw Error("A description is too tall for a page");
    if(y-height<65)header();
    const amounts=[item.quantity,item.unitPrice,moneyOrCode(totals.lines[i],minor)];
    const columns=[qty,cost,right-6];
    for(const [index,amount] of amounts.entries()){
      const max=index===0?65:index===1?83:93;
      if(regular.widthOfTextAtSize(amount,rowSize)>max)throw Error("A numeric value exceeds the column");
    }
    description.forEach((s,j)=>text(s,margin+7,y-j*lineHeight,rowSize));
    amounts.forEach((value,i)=>align(value,columns[i],y,rowSize));
    const row=pageReports.at(-1)!;
    row.rowIds.push("L"+String(i+1).padStart(3,"0"));
    maxLinesPerRow=Math.max(maxLinesPerRow,description.length);
    y-=height;
    rule(y+10);
  });
  if(y-summaryHeight<55)header();
  pageReports.at(-1)!.summary=true;
  y-=9;
  for(const [label,num] of [["Subtotal",subtotal],["Discount",discount],["Taxable",taxable],["Tax",tax],["Total due",total]] as const){
    const last=label==="Total due";
    if(last)page.drawRectangle({x:cost-85,y:y-7,width:right-cost+85,height:24,color:light});
    text(label,cost-75,y,last?11:10,last?bold:regular,last?accent:ink);
    align(moneyOrCode(num,minor,currency),right-6,y,last?11:10,last?bold:regular,last?accent:ink);
    y-=20;
  }
  y-=9;
  for(const message of [...payment,...notes]){
    text(message,margin,y,9,regular,muted);
    y-=12;
  }
  doc.getPages().forEach((p,i)=>{
    page=p;
    rule(49);
    text(draft.invoiceNumber || "Invoice",margin,33,8,regular,muted);
    align("Page "+(i+1)+" of "+doc.getPageCount(),right,33,8,regular,muted);
  });
  const bytes=await doc.save({useObjectStreams:true});
  return {bytes,totals,paper:[w,h],pages:pageReports,maxLinesPerRow,
    missing:(text:string)=>missingGlyphs(text,regular)};
}
