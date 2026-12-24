import { expect, test } from "vitest";
import { unzipSync, strFromU8 } from "fflate";
import { boards, software, courses, articles, books, safeResourceUrl, boardGroups, softwareGroups, courseGroups, readingGroups } from "./career-resources";
import { glossary } from "./career-glossary";
import { interviewGroups } from "./career-interviews";
import { interviewGuidance } from "./career-interview-guidance";
import { careerBlocks, careerValidation, emptyCareer, exportCareerDocx, exportCareerPdf, layoutCareer, plainCareer } from "./career-documents";

test("reference data has unique identifiers and safe official links",()=>{
  for(const group of [boards,software,courses,articles,books]){
    expect(new Set(group.map(r=>r.id)).size).toBe(group.length);
    for(const r of group){
      expect(r.title.trim()).toBeTruthy();expect(r.description.trim()).toBeTruthy();
      expect(new URL(r.url).protocol).toBe("https:");
      expect(r.verifiedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  }
  expect(new Set(glossary.map(r=>r.id)).size).toBe(glossary.length);
  expect(glossary.length).toBeGreaterThanOrEqual(150);
  expect(Object.values(interviewGroups).flat()).toHaveLength(50);
  for(const [category,questions] of Object.entries(interviewGroups)){
    expect(interviewGuidance[category]).toHaveLength(questions.length);
    for(const guidance of interviewGuidance[category])expect(guidance.every(part=>part.trim().length>0)).toBe(true);
  }
  expect(boards.filter(b=>b.category==="Philippine employment")).toHaveLength(5);
  expect(software).toHaveLength(33);
  expect(courses.filter(c=>c.kind==="Individual course")).toHaveLength(24);
  expect(courses.filter(c=>c.kind&&c.kind!=="Individual course")).toHaveLength(6);
  expect(courses.some(c=>c.learning==="Subscription" && c.certificate==="Subscription-required certification")).toBe(true);
  for(const [rows,groups] of [[boards,boardGroups],[software,softwareGroups],[courses,courseGroups],[articles,readingGroups],[books,readingGroups]] as const){
    expect(rows.every(row=>(groups as readonly string[]).includes(row.category) && safeResourceUrl(row.url))).toBe(true);
  }
  expect(safeResourceUrl("https://user:password@example.test/")).toBe(false);
  expect(safeResourceUrl("javascript:alert(1)")).toBe(false);
});

test("empty documents and optional sections",()=>{
  const d=emptyCareer();
  expect(careerValidation(d,false)).toBeTruthy();
  d.name="Example Person";d.contact.email="example@example.test";d.summary="Synthetic summary";
  expect(careerValidation(d,false)).toBe("");
  expect(careerBlocks(d,false).map(b=>b.text)).not.toContain("Education");
  expect(plainCareer(d,false)).toContain("Synthetic summary");
});

test("long content wraps onto subsequent pages in every template",()=>{
  for(const template of ["Classic","Modern","Contemporary","Standard Professional","Modern Professional","Minimalist"]){
    const letter=template.includes("Professional")||template==="Minimalist";
    const d=emptyCareer(letter);d.template=template;d.name="Example Person";d.contact.email="example@example.test";
    d.summary="Synthetic work summary. ".repeat(300);d.opening=d.summary;d.closing="Thank you.";d.salutation="Dear team,";
    const pages=layoutCareer(d,letter,(t,s)=>t.length*s*.5);
    expect(pages.length).toBeGreaterThan(1);
    for(const page of pages)for(const line of page.lines){expect(line.y).toBeLessThan(page.height);expect(line.x).toBeLessThan(page.width);}
  }
});

test("PDF rejects unsupported characters and DOCX retains Unicode",async()=>{
  const d=emptyCareer();d.name="山田 Example";d.contact.email="example@example.test";d.summary="Synthetic summary";
  await expect(exportCareerPdf(d,false)).rejects.toThrow(/cannot encode/);
  const blob=await exportCareerDocx(d,false);
  const files=unzipSync(new Uint8Array(await blob.arrayBuffer()));
  const xml=strFromU8(files["word/document.xml"]);
  expect(xml).toContain("山田 Example");expect(xml).toContain("Synthetic summary");
});

test("PDF produces multiple text pages and exports enforce limits",async()=>{
  const d=emptyCareer(true);d.name="Example Person";d.contact.email="example@example.test";d.salutation="Dear team,";
  d.opening="Synthetic letter paragraph. ".repeat(300);d.closing="Thank you.";
  const blob=await exportCareerPdf(d,true);
  const {PDFDocument}=await import("pdf-lib");
  const pdf=await PDFDocument.load(await blob.arrayBuffer());
  expect(pdf.getPageCount()).toBeGreaterThan(1);
  const {getDocument}=await import("pdfjs-dist/legacy/build/pdf.mjs");
  const task=getDocument({data:new Uint8Array(await blob.arrayBuffer()),useSystemFonts:true});
  try{
    const doc=await task.promise, page=await doc.getPage(1), content=await page.getTextContent();
    expect(content.items.flatMap(item=>"str" in item?[item.str]:[]).join(" ")).toContain("Example Person");
  }finally{await task.destroy();}
  d.opening="x".repeat(30001);
  await expect(exportCareerPdf(d,true)).rejects.toThrow(/limit/);
});
