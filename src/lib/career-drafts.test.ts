import { expect, test } from "vitest";
import { emptyCareer, emptyEntry, careerBlocks, careerValidation, resumeSections, validMonth, exportCareerPdf, exportCareerDocx } from "./career-documents";
import { unzipSync, strFromU8 } from "fflate";
import { draftFileLimit, parseCareerDraft, serializeCareerDraft } from "./career-drafts";

function resume(){
  const d=emptyCareer();
  d.name="山田 Alex";d.contact={email:"alex@example.test",phone:"+63 900 123 4567",location:"Manila",
    linkedin:"https://linkedin.com/in/example",website:"https://example.test",additional:"Available remotely"};
  d.summary="Synthetic summary";
  d.sections["Work experience"]=[{...emptyEntry("Work experience",1),text:"Support lead",employer:"Example Co",
    location:"Manila",start:"2020-02",current:true,detail:"Resolved requests\nCoordinated handoffs"}];
  d.sections.Education=[{...emptyEntry("Education",2),text:"Example College",degree:"Diploma",field:"Operations",start:"2018-01",end:"2019-12",detail:"Honors"}];
  d.sections["Certifications and training"]=[{...emptyEntry("Certifications and training",3),text:"Service credential",issuer:"Example Institute",awarded:"2022-06"}];
  d.sections.Skills=[{...emptyEntry("Skills",4),text:"Communication",detail:"Written support"}];
  d.sectionOrder=[...resumeSections].reverse();d.hiddenSections=["Education"];
  d.template="Contemporary";d.paper="US Letter";d.margin="Wide";d.spacing="Roomy";d.size=14;d.headingSize=20;d.lineSpacing=1.8;d.accent="#123456";
  return d;
}
test("résumé and letter drafts round trip all fields, including hidden and Unicode content",()=>{
  const d=resume();
  expect(parseCareerDraft(serializeCareerDraft(d,false),false)).toEqual(d);
  const l=emptyCareer(true);l.name="李 Example";l.contact.phone="+1 555 123 4567";l.recipient="Hiring team";
  l.company="Example";l.position="Analyst";l.date="December 2026";l.salutation="Dear team,";
  l.opening="Opening";l.experience="Experience";l.motivation="Motivation";l.closing="Closing";l.signoff="Regards";
  l.template="Minimalist";l.paper="US Letter";
  expect(parseCareerDraft(serializeCareerDraft(l,true),true)).toEqual(l);
  const encoded=serializeCareerDraft(l,true);
  expect(encoded).not.toContain("sectionOrder");expect(encoded).not.toContain("zoom");
});
test("incomplete drafts remain portable without finished-document validation",()=>{
  for(const letter of [true,false]){
    const d=emptyCareer(letter);expect(careerValidation(d,letter)).toBeTruthy();
    expect(parseCareerDraft(serializeCareerDraft(d,letter),letter)).toEqual(d);
  }
});
test("structured rendering omits empty fields, respects current dates and hidden sections",()=>{
  const d=resume();const blocks=careerBlocks(d,false);
  expect(blocks.filter(b=>b.kind==="bullet").map(b=>b.text)).toEqual(["Resolved requests","Coordinated handoffs"]);
  expect(blocks.map(b=>b.text).join("|")).toContain("Feb 2020 – Present");
  expect(blocks.map(b=>b.text).join("|")).not.toContain("Example College");
  d.sections["Work experience"][0].end="2021-01";
  expect(careerValidation(d,false)).toMatch(/dates/);
  d.sections["Work experience"][0].current=false;d.sections["Work experience"][0].end="2019-01";
  expect(careerValidation(d,false)).toMatch(/dates/);
  expect(validMonth("2024-13")).toBe(false);
  const empty=emptyCareer();empty.name="Alex";expect(careerValidation(empty,false)).toMatch(/contact/);
  empty.contact.phone="(+63) 123";empty.summary="Summary";expect(careerValidation(empty,false)).toBe("");
});
test("untrusted drafts reject malformed, wrong-tool, unsupported and invalid values",()=>{
  const encoded=serializeCareerDraft(resume(),false);
  const change=(fn:(v:ReturnType<typeof JSON.parse>)=>void)=>{
    const value=JSON.parse(encoded);fn(value);return JSON.stringify(value);
  };
  expect(()=>parseCareerDraft("{",false)).toThrow(/JSON/);
  expect(()=>parseCareerDraft("x".repeat(draftFileLimit+1),false)).toThrow(/4 MiB/);
  expect(()=>parseCareerDraft(encoded,true)).toThrow(/different builder/);
  for(const bad of [
    change(v=>v.version=2),change(v=>v.format="other"),change(v=>v.document.extra="unsafe"),
    change(v=>v.document.contact.email=42),change(v=>v.document.size=99),change(v=>v.document.template="Unknown"),
    change(v=>v.document.sectionOrder[0]=v.document.sectionOrder[1]),
    change(v=>v.document.hiddenSections=["Unknown"]),change(v=>v.document.sections.Education[0].id=1),
    change(v=>v.document.sections["Work experience"][0].end="2019-01"),
    change(v=>v.document.sections.Education[0].start="2025-13"),
    change(v=>v.document.sections.Skills[0].detail="x".repeat(4001)),
    change(v=>v.document.sections.Skills=Array(13).fill(v.document.sections.Skills[0])),
    change(v=>v.document.accent="#ffffff")
  ])expect(()=>parseCareerDraft(bad,false)).toThrow();
});

test("structured exports preserve dates and native achievement bullets",async()=>{
  const d=resume();d.name="Alex Example";d.sectionOrder=[...resumeSections];d.hiddenSections=[];
  const pdf=await exportCareerPdf(d,false);
  const {getDocument}=await import("pdfjs-dist/legacy/build/pdf.mjs");
  const task=getDocument({data:new Uint8Array(await pdf.arrayBuffer()),useSystemFonts:true});
  try{
    const doc=await task.promise;
    const text:string[]=[];
    for(let i=1;i<=doc.numPages;i++){
      const content=await (await doc.getPage(i)).getTextContent();
      text.push(...content.items.flatMap(item=>"str" in item?[item.str]:[]));
    }
    expect(text.join(" ")).toContain("• Resolved requests");
    expect(text.join(" ")).toContain("Feb 2020 – Present");
    expect(text.join(" ")).toContain("Example College");
  }finally{await task.destroy();}
  const docx=await exportCareerDocx(d,false);
  const xml=strFromU8(unzipSync(new Uint8Array(await docx.arrayBuffer()))["word/document.xml"]);
  expect(xml.match(/<w:numPr>/g)).toHaveLength(2);
  expect(xml).toContain("Resolved requests");expect(xml).toContain("Feb 2020 – Present");
});
