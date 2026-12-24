import { parseMarkdown, inlineMarkdown } from "./markdown";

export async function exportDocx(source:string):Promise<Blob>{
  const {Document,Packer,Paragraph,TextRun,HeadingLevel,Table,TableRow,TableCell,WidthType,BorderStyle,ExternalHyperlink}=await import("docx");
  function runs(text:string){
    return inlineMarkdown(text).map(p=>p.kind==="link"&&p.url?new ExternalHyperlink({link:p.url,children:[new TextRun({text:p.text,style:"Hyperlink"})]}):new TextRun({text:p.kind==="image"?"[Image: "+p.text+"]":p.kind==="ref"?"["+p.text+"]":p.text,
      bold:p.kind==="bold"||p.kind==="bold-italic",italics:p.kind==="italic"||p.kind==="bold-italic",underline:p.kind==="underline"?{}:undefined,
      strike:p.kind==="strike",highlight:p.kind==="mark"?"yellow":undefined,
      superScript:p.kind==="sup"||p.kind==="ref",subScript:p.kind==="sub",font:p.kind==="code"?"Courier New":undefined}));
  }
  const children: (InstanceType<typeof Paragraph>|InstanceType<typeof Table>)[]=[];
  for(const b of parseMarkdown(source)){
    if(b.kind==="table"){
      children.push(new Table({rows:b.rows!.map(row=>new TableRow({children:row.map(c=>new TableCell({children:[new Paragraph({children:runs(c)})]}))})),width:{size:100,type:WidthType.PERCENTAGE}}));
    } else if(b.kind==="list"){
      b.items!.forEach((t,i)=>children.push(new Paragraph({children:runs((b.checked?.[i]===true?"☑ ":b.checked?.[i]===false?"☐ ":"")+t),
        ...(b.ordered?{numbering:{reference:"ordered",level:0}}:{bullet:{level:0}})})));
    } else if(b.kind==="rule")children.push(new Paragraph({border:{bottom:{style:BorderStyle.SINGLE,size:6,color:"999999"}}}));
    else if(b.kind==="definition"){children.push(new Paragraph({children:runs(b.text)}),new Paragraph({children:runs(b.items![0]),indent:{left:360}}));}
    else if(b.kind==="code")for(const line of b.text.split("\n"))children.push(new Paragraph({children:[new TextRun({text:line,font:"Courier New"})]}));
    else children.push(new Paragraph({children:runs((b.kind==="footnote"?"["+b.id+"] ":"")+b.text),
      heading:b.kind==="heading"?[HeadingLevel.HEADING_1,HeadingLevel.HEADING_2,HeadingLevel.HEADING_3,HeadingLevel.HEADING_4,HeadingLevel.HEADING_5,HeadingLevel.HEADING_6][b.level!-1]:undefined,
      indent:b.kind==="quote"?{left:360}:undefined}));
  }
  const doc=new Document({numbering:{config:[{reference:"ordered",levels:[{level:0,format:"decimal",text:"%1.",alignment:"start"}]}]},sections:[{children:children.length?children:[new Paragraph("")]}]});
  return Packer.toBlob(doc);
}

// Canvas uses the browser's Unicode fonts. PDF pages contain rendered images.
export async function exportPdf(source:string, plain=false):Promise<Blob>{
  const {PDFDocument}=await import("pdf-lib");
  const pdf=await PDFDocument.create(), canvas=document.createElement("canvas");
  const ctx=canvas.getContext("2d");
  if(!ctx)throw Error("Canvas is unavailable.");
  const width=1200,height=1696,margin=80;canvas.width=width;canvas.height=height;
  let y=margin,pages=0;
  const start=()=>{ctx.fillStyle="#fff";ctx.fillRect(0,0,width,height);y=margin;};
  const flush=async()=>{
    if(++pages>40)throw Error("PDF exceeds the 40-page limit. Export a shorter document.");
    const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error("Could not render PDF.")),"image/png"));
    const img=await pdf.embedPng(await blob.arrayBuffer());const page=pdf.addPage([595,842]);page.drawImage(img,{x:0,y:0,width:595,height:842});start();
  };
  start();
  async function line(text:string,size:number,bold=false,italic=false,mono=false){
    ctx!.font=(italic?"italic ":"")+(bold?"bold ":"")+size+"px "+(mono?"monospace":"Arial, sans-serif");
    const segments=text.split("\n");
    for(const segment of segments){
      let buf="";
      for(const ch of Array.from(segment)){
        if(buf&&ctx!.measureText(buf+ch).width>width-margin*2){await draw(buf,size);buf="";}
        buf+=ch;
      }
      await draw(buf,size);
    }
  }
  async function draw(t:string,size:number){
    if(y+size*1.5>height-margin)await flush();
    ctx!.fillStyle="#111";ctx!.fillText(t,margin,y+size);y+=size*1.5;
  }
  async function inline(text:string,size:number,bold=false){
    let x=margin;
    const lineHeight=size*1.5;
    async function advance(){
      x=margin;y+=lineHeight;
      if(y+lineHeight>height-margin)await flush();
    }
    for(const part of inlineMarkdown(text)){
      const small=part.kind==="sup"||part.kind==="sub"||part.kind==="ref";
      const fontSize=small?size*.72:size;
      const font=(part.kind==="italic"||part.kind==="bold-italic"?"italic ":"")+
        (bold||part.kind==="bold"||part.kind==="bold-italic"?"bold ":"")+fontSize+"px "+(part.kind==="code"?"monospace":"Arial, sans-serif");
      const value=part.kind==="image"?"[Image: "+part.text+"]":part.kind==="ref"?"["+part.text+"]":part.text;
      let buffer="";
      function paint(){
        if(!buffer)return;
        ctx!.font=font;
        const w=ctx!.measureText(buffer).width;
        const baseline=y+size-(part.kind==="sup"||part.kind==="ref"?size*.3:0)+(part.kind==="sub"?size*.2:0);
        if(part.kind==="mark"){ctx!.fillStyle="#ffff80";ctx!.fillRect(x,baseline-fontSize,w,fontSize*1.2);}
        ctx!.fillStyle="#111";ctx!.fillText(buffer,x,baseline);
        if(part.kind==="underline"||part.kind==="link"||part.kind==="strike"){
          ctx!.fillRect(x,baseline+(part.kind==="strike"?-fontSize*.35:2),w,Math.max(1,fontSize/18));
        }
        x+=w;buffer="";
      }
      const segments=new Intl.Segmenter(undefined,{granularity:"grapheme"}).segment(value);
      for(const {segment} of segments){
        if(segment==="\n"){paint();await advance();continue;}
        ctx!.font=font;
        if(x+ctx!.measureText(buffer+segment).width>width-margin&&(buffer||x>margin)){
          paint();await advance();
        }
        buffer+=segment;
      }
      paint();
    }
    await advance();
  }
  if(plain) await line(source, 26);
  else for(const b of parseMarkdown(source)){
    if(b.kind==="heading")await inline(b.text,Math.max(25,46-(b.level!-1)*4),true);
    else if(b.kind==="code")await line(b.text,23,false,false,true);
    else if(b.kind==="list"){for(const [i,t] of b.items!.entries())await inline((b.ordered?i+1+". ":b.checked?.[i]===true?"☑ ":b.checked?.[i]===false?"☐ ":"• ")+t,26);}
    else if(b.kind==="table"){for(const row of b.rows!)await inline(row.join("  |  "),24);}
    else if(b.kind==="rule")await line("────────────────────",22);
    else {await inline((b.kind==="footnote"?"["+b.id+"] ":"")+b.text,26);if(b.kind==="definition")await inline("  "+b.items![0],26);}
    y+=14;
  }
  await flush();canvas.width=0;canvas.height=0;
  return new Blob([new Uint8Array(await pdf.save())],{type:"application/pdf"});
}
