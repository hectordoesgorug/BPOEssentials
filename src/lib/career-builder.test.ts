import { expect, test } from "vitest";
import { unzipSync, strFromU8 } from "fflate";
import { careerBlocks, careerValidation, emptyCareer, exportCareerDocx, exportCareerPdf, layoutCareer,
  plainCareer, readableAccent, resetCareerDesign, resumeSections, templates } from "./career-documents";

function sample(letter=false){
  const d=emptyCareer(letter);
  d.name="Alex Rivera";d.contact.email="alex@example.test";d.summary="Summary marker";
  d.sections["Work experience"]=[{id:1,text:"First role marker",detail:"First detail"},{id:2,text:"Second role marker",detail:"Second detail"}];
  d.sections.Education=[{id:1,text:"Education marker",detail:""}];
  d.recipient="Recipient marker";d.salutation="Dear team,";d.opening="Opening marker";
  d.experience="Experience marker";d.motivation="Motivation marker";d.closing="Closing marker";d.signoff="Regards";
  return d;
}
test("design reset preserves content and entry order while restoring layout",()=>{
  const d=sample();d.template="Contemporary";d.size=14;d.headingSize=20;d.paper="US Letter";
  d.margin="Wide";d.spacing="Roomy";d.lineSpacing=1.8;d.accent="#123456";
  d.sectionOrder.reverse();d.hiddenSections=["Education"];d.sections["Work experience"].reverse();
  const reset=resetCareerDesign(d,false);
  expect(reset).toMatchObject({template:"Classic",size:11,headingSize:13,paper:"A4",margin:"Normal",spacing:"Normal",lineSpacing:1.35,accent:"#245a81"});
  expect(reset.sectionOrder).toEqual(resumeSections);expect(reset.hiddenSections).toEqual([]);
  expect(reset.sections["Work experience"].map(e=>e.text)).toEqual(["Second role marker","First role marker"]);
  expect(reset.name).toBe(d.name);
});
test("hidden sections do not export or satisfy validation",()=>{
  const d=sample();d.hiddenSections=[...resumeSections];
  expect(careerValidation(d,false)).toMatch(/visible/);
  expect(plainCareer(d,false)).not.toContain("Summary marker");
  d.hiddenSections=d.hiddenSections.filter(s=>s!=="Education");
  expect(careerValidation(d,false)).toBe("");
  expect(careerBlocks(d,false).map(b=>b.section)).toContain("Education");
  expect(readableAccent("#ffffff")).not.toBe("#ffffff");
});
test("all templates preserve logical PDF extraction and editable DOCX order",async()=>{
  const {getDocument}=await import("pdfjs-dist/legacy/build/pdf.mjs");
  for(const [letter,variants] of [[false,templates.resume],[true,templates.letter]] as const)for(const template of variants){
    const d=sample(letter);d.template=template;d.paper="US Letter";d.margin="Wide";d.spacing="Roomy";
    if(!letter){d.sectionOrder=["Education",...resumeSections.filter(s=>s!=="Education")];d.hiddenSections=["Professional summary"];}
    const pdf=await exportCareerPdf(d,letter);
    const task=getDocument({data:new Uint8Array(await pdf.arrayBuffer()),useSystemFonts:true});
    let extracted="";
    try{
      const doc=await task.promise;
      for(let i=1;i<=doc.numPages;i++){
        const content=await (await doc.getPage(i)).getTextContent();
        extracted+=content.items.flatMap(v=>"str" in v?[v.str]:[]).join(" ")+" ";
      }
    }finally{await task.destroy();}
    const markers=letter?["Alex Rivera","Recipient marker","Dear team,","Opening marker","Experience marker","Motivation marker","Closing marker","Regards"]:
      ["Alex Rivera","Education marker","First role marker","Second role marker"];
    let last=-1;
    for(const marker of markers){const index=extracted.indexOf(marker);expect(index,template+" "+marker).toBeGreaterThan(last);last=index;}
    if(!letter)expect(extracted).not.toContain("Summary marker");
    const docx=await exportCareerDocx(d,letter),files=unzipSync(new Uint8Array(await docx.arrayBuffer()));
    const xml=strFromU8(files["word/document.xml"]);
    last=-1;
    for(const marker of markers){const index=xml.indexOf(marker);expect(index,template+" "+marker).toBeGreaterThan(last);last=index;}
    if(!letter)expect(xml).not.toContain("Summary marker");
    if(template==="Contemporary")expect(xml).toMatch(/w:num="2"/);
    expect(xml).toContain("w:top=\"1280\"");
  }
},30000);
test("long text wraps within columns and pages without changing typography",()=>{
  const d=sample();d.template="Contemporary";d.size=14;d.headingSize=22;d.lineSpacing=1.8;
  d.summary="X".repeat(6000)+"\n"+"Long paragraph ".repeat(300);
  const measure=(t:string,s:number)=>t.length*s*.55;
  const sheets=layoutCareer(d,false,measure);
  expect(sheets.length).toBeGreaterThan(1);
  for(const sheet of sheets)for(const line of sheet.lines){
    expect(line.y).toBeLessThanOrEqual(sheet.height-48);
    expect(measure(line.text,line.size)).toBeLessThanOrEqual(line.width+.01);
  }
  expect(sheets.flatMap(p=>p.lines).filter(l=>l.section==="Professional summary"&&!l.bold).every(l=>l.size===14)).toBe(true);
});
test("section headings stay with following text at page and column boundaries",()=>{
  for(const template of templates.resume)for(let n=20;n<100;n++){
    const d=sample();d.template=template;d.summary="word ".repeat(n*12);
    const pages=layoutCareer(d,false,(t,s)=>t.length*s*.55);
    const page=pages.find(p=>p.lines.some(l=>l.text==="Work experience"));
    expect(page).toBeDefined();
    const index=page!.lines.findIndex(l=>l.text==="Work experience");
    expect(page!.lines[index+1]?.x).toBe(page!.lines[index].x);
  }
});
