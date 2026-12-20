import { expect, test } from "@playwright/test";
import { PDFDocument, StandardFonts, degrees } from "pdf-lib";
import { unzipSync, strFromU8 } from "fflate";

async function samplePdf() {
  const doc=await PDFDocument.create(),font=await doc.embedFont(StandardFonts.Helvetica);
  const first=doc.addPage([595,842]);first.drawText("Quarterly support report",{x:40,y:760,size:20,font});
  const second=doc.addPage([600,400]);second.drawText("Landscape page",{x:50,y:330,size:18,font});
  second.setCropBox(20,20,560,360);second.setRotation(degrees(90));
  doc.addPage([400,600]);
  return Buffer.from(await doc.save());
}
async function uploadPdf(page:import("@playwright/test").Page) {
  await page.locator("input[type=file]").first().setInputFiles({name:"sample.pdf",mimeType:"application/pdf",buffer:await samplePdf()});
}

test("OCR loads one local model on demand and resets its editable output",async({page,context})=>{
  test.setTimeout(120000);
  const requests:string[]=[];context.on("request",r=>requests.push(r.url()));
  await page.goto("/tools/image-to-text");
  await expect(page.getByRole("heading",{name:"Image-to-Text"})).toBeVisible();
  const image=await page.evaluate(()=>{
    const c=document.createElement("canvas");c.width=900;c.height=200;
    const x=c.getContext("2d")!;x.fillStyle="white";x.fillRect(0,0,900,200);
    x.fillStyle="black";x.font="36px Arial";x.fillText("The meeting starts at nine tomorrow.",30,90);
    return c.toDataURL().split(",")[1];
  });
  await page.locator("input[type=file]").setInputFiles({name:"sample.png",mimeType:"image/png",buffer:Buffer.from(image,"base64")});
  await page.getByRole("radio",{name:"Rectangular Region"}).check();
  await page.getByLabel("width (px)").fill("0");
  await expect(page.getByRole("button",{name:"Retry"})).toBeDisabled();
  await page.getByLabel("width (px)").fill("900");
  await page.getByLabel("Grayscale").check();
  expect(requests.some(u=>u.includes(".traineddata.gz"))).toBe(false);
  await expect(page.getByLabel("Edit text")).toHaveValue(/meeting starts at nine/i,{timeout:90000});
  await page.getByLabel("Edit text").fill("Edited text");
  const download=page.waitForEvent("download");await page.getByRole("button",{name:"Download TXT"}).click();
  expect((await download).suggestedFilename()).toBe("recognized.txt");
  expect(requests.filter(u=>u.includes(".traineddata.gz")).every(u=>u.includes("/eng."))).toBe(true);
  expect(requests.every(u=>u.startsWith("http://127.0.0.1:3100")||u.startsWith("data:")||u.startsWith("blob:"))).toBe(true);
  await page.getByRole("button",{name:"Reset",exact:true}).click();
  await page.getByRole("button",{name:"Confirm Reset"}).click();
  await expect(page.getByLabel("Edit text")).toHaveValue("");
  await expect(page.getByText(/sample.png ·/)).toHaveCount(0);
});

test("OCR recognizes each approved language",async({page})=>{
  test.setTimeout(180000);
  const samples=[
    ["English","The meeting starts tomorrow."],["Filipino","Ang pulong ay bukas."],
    ["Spanish","La reunión empieza mañana."],["French","La réunion commence demain."],
    ["German","Die Besprechung beginnt morgen."],["Portuguese","A reunião começa amanhã."]
  ];
  await page.goto("/tools/image-to-text");
  page.on("dialog",d=>d.accept());
  for(const [index,[language,transcript]] of samples.entries()){
    if(index){
      await page.getByRole("button",{name:"Reset",exact:true}).click();
      await page.getByRole("button",{name:"Confirm Reset"}).click();
    }
    const image=await page.evaluate(text=>{
      const c=document.createElement("canvas");c.width=1000;c.height=200;
      const x=c.getContext("2d")!;x.fillStyle="white";x.fillRect(0,0,1000,200);
      x.fillStyle="black";x.font="36px Arial";x.fillText(text,30,90);return c.toDataURL().split(",")[1];
    },transcript);
    await page.getByLabel("Language").selectOption({label:language});
    await page.locator("input[type=file]").setInputFiles({name:"sample.png",mimeType:"image/png",buffer:Buffer.from(image,"base64")});
    await expect(page.getByLabel("Edit text")).toHaveValue(transcript,{timeout:60000});
  }
});

test("Word conversion marks missing text and produces both document modes",async({page})=>{
  test.setTimeout(120000);
  await page.goto("/tools/pdf-to-word-converter");await uploadPdf(page);
  const previous=await page.getByRole("button",{name:"Previous",exact:true}).boundingBox();
  const selector=await page.getByLabel("Preview page").boundingBox();
  const next=await page.getByRole("button",{name:"Next",exact:true}).boundingBox();
  expect(previous&&selector&&next).toBeTruthy();
  expect(Math.abs((previous!.y+previous!.height/2)-(selector!.y+selector!.height/2))).toBeLessThan(2);
  expect(Math.abs((next!.y+next!.height/2)-(selector!.y+selector!.height/2))).toBeLessThan(2);
  await expect(page.getByRole("heading",{name:"Feature loss warning"})).toBeVisible();
  await expect(page.getByRole("button",{name:"Generate DOCX"})).toHaveCount(0);
  await page.getByLabel("I acknowledge possible feature loss.").check();
  await expect(page.getByRole("alert").filter({hasText:"No extractable text"})).toContainText("3");
  await expect(page.getByLabel("Approximate Word document")).toContainText("Quarterly support report");
  await expect(page.getByRole("button",{name:"Download DOCX"})).toBeEnabled({timeout:90000});
  await page.getByRole("button",{name:"Edit",exact:true}).click();
  await expect(page.getByLabel("Edit converted text")).toHaveValue(/Quarterly support report/);
  await page.getByLabel("Edit converted text").fill("Updated report");
  await expect(page.getByRole("button",{name:"Download DOCX"})).toBeDisabled();
  await page.getByRole("button",{name:"View",exact:true}).click();
  await expect(page.getByLabel("Approximate Word document")).toContainText("Updated report");
  await expect(page.getByRole("button",{name:"Download DOCX"})).toBeVisible();
  const editedDownload=page.waitForEvent("download");await page.getByRole("button",{name:"Download DOCX"}).click();
  const editedStream=await (await editedDownload).createReadStream(),editedChunks:Buffer[]=[];
  for await(const chunk of editedStream)editedChunks.push(Buffer.from(chunk));
  expect(strFromU8(unzipSync(Buffer.concat(editedChunks))["word/document.xml"])).toContain("Updated report");
  await page.getByRole("radio",{name:"Preserve Appearance"}).check();
  await page.getByLabel("I acknowledge possible feature loss.").check();
  const button=page.getByRole("button",{name:"Download DOCX"});await expect(button).toBeVisible({timeout:90000});
  const download=page.waitForEvent("download");await button.click();
  const stream=await (await download).createReadStream();const chunks:Buffer[]=[];
  for await(const chunk of stream)chunks.push(Buffer.from(chunk));
  const zip=unzipSync(Buffer.concat(chunks)),xml=strFromU8(zip["word/document.xml"]);
  expect((xml.match(/<w:sectPr/g)??[]).length).toBe(3);
  expect(xml).toContain('w:w="7200"');
  await page.getByRole("button",{name:"Reset",exact:true}).click();await page.getByRole("button",{name:"Confirm Reset"}).click();
  await expect(button).toHaveCount(0);
});

test("OCR protects edits and formats existing text without another model load",async({page,context})=>{
  test.setTimeout(120000);
  const models:string[]=[];
  context.on("request",r=>{if(r.url().includes(".traineddata.gz"))models.push(r.url());});
  await page.goto("/tools/image-to-text");
  const image=await page.evaluate(()=>{
    const c=document.createElement("canvas");c.width=900;c.height=220;
    const x=c.getContext("2d")!;x.fillStyle="white";x.fillRect(0,0,900,220);
    x.fillStyle="black";x.font="36px Arial";x.fillText("The meeting starts tomorrow.",30,90);
    return c.toDataURL().split(",")[1];
  });
  await page.locator("input[type=file]").setInputFiles({name:"sample.png",mimeType:"image/png",buffer:Buffer.from(image,"base64")});
  await expect(page.getByLabel("Edit text")).toHaveValue(/meeting starts tomorrow/i,{timeout:90000});
  const count=models.length;
  await page.getByLabel("Reconstruct paragraphs").check();
  expect(models.length).toBe(count);
  await page.getByLabel("Edit text").fill("My corrections");
  const dialog=page.waitForEvent("dialog");
  const change=page.getByLabel("Grayscale").check();
  await (await dialog).dismiss();await change;
  await expect(page.getByLabel("Edit text")).toHaveValue("My corrections");
  await expect(page.getByText("Recognition paused. Retry when ready.")).toBeVisible();
  expect(models.length).toBe(count);
  page.once("dialog",d=>d.accept());
  await page.getByRole("button",{name:"Retry"}).click();
  await expect(page.getByLabel("Edit text")).toHaveValue(/meeting starts tomorrow/i,{timeout:90000});
});

test("Word conversion waits for acknowledgment and can retry after cancellation",async({page,context})=>{
  test.setTimeout(120000);
  await page.goto("/tools/pdf-to-word-converter");await uploadPdf(page);
  await expect(page.getByRole("img",{name:"Original PDF page preview"})).toBeVisible({timeout:60000});
  await page.getByRole("radio",{name:"Preserve Appearance"}).check();
  await expect(page.getByRole("button",{name:"Download DOCX"})).toHaveCount(0);
  let release=()=>{};
  const gate=new Promise<void>(resolve=>{release=resolve;});
  await context.route("**/batch-3-pdf/pdf.worker.min.mjs",async route=>{await gate;await route.continue().catch(()=>{});});
  try{
    const request=context.waitForEvent("request",{predicate:r=>r.url().includes("pdf.worker.min.mjs")});
    await page.getByLabel("I acknowledge possible feature loss.").check();await request;
    await page.getByRole("button",{name:"Cancel",exact:true}).click();
    await expect(page.getByRole("button",{name:"Retry conversion"})).toBeVisible();
    release();await context.unrouteAll({behavior:"wait"});
    await page.getByRole("button",{name:"Retry conversion"}).click();
    await expect(page.getByRole("button",{name:"Download DOCX"})).toBeVisible({timeout:90000});
    await expect(page.getByRole("img",{name:"Word appearance page preview"})).toBeVisible();
    await page.getByRole("button",{name:"Next",exact:true}).click();
    await expect(page.getByLabel("Preview page")).toHaveValue("2");
    await expect(page.getByRole("img",{name:"Word appearance page preview"})).toBeVisible();
  }finally{release();}
});

test("Editor preserves page identity through edits and exports a validated PDF",async({page})=>{
  test.setTimeout(120000);
  await page.goto("/tools/pdf-editor");await uploadPdf(page);
  await page.getByRole("button",{name:"Add document"}).click();
  await expect(page.locator("svg[aria-label='Page overlay workspace']")).toBeVisible();
  await page.getByRole("radio",{name:"Text",exact:true}).check();
  await page.getByRole("button",{name:"Add at page center"}).click();
  await page.getByRole("textbox",{name:"Text",exact:true}).fill("Review note");
  await page.getByRole("button",{name:"Apply",exact:true}).click();
  await page.getByRole("button",{name:"Rotate page"}).click();
  await page.getByRole("button",{name:"Move page down"}).click();
  await page.getByRole("button",{name:"Delete page"}).click();
  await page.getByRole("button",{name:"Undo"}).click();
  await expect(page.getByLabel("Overlay object").locator("option")).toHaveCount(2);
  await page.getByRole("button",{name:"Insert blank page"}).click();
  await expect(page.getByLabel("Current page").locator("option")).toHaveCount(4);
  await page.getByRole("button",{name:"Export PDF"}).click();
  const button=page.getByRole("button",{name:"Download PDF",exact:true});await expect(button).toBeVisible({timeout:90000});
  const download=page.waitForEvent("download");await button.click();
  const stream=await (await download).createReadStream(),chunks:Buffer[]=[];
  for await(const chunk of stream)chunks.push(Buffer.from(chunk));
  const result=await PDFDocument.load(Buffer.concat(chunks));
  expect(result.getPageCount()).toBe(4);
  expect(result.getPage(1).getRotation().angle).toBe(90);
  await page.getByRole("button",{name:"Previous",exact:true}).click();
  await expect(button).toBeVisible();
  await page.getByRole("button",{name:"Rotate page"}).click();
  await expect(button).toHaveCount(0);
  await expect(page.getByRole("button",{name:"Export PDF"})).toBeEnabled();
  await page.getByRole("button",{name:"Undo"}).click();
  await expect(page.getByRole("button",{name:"Export PDF"})).toBeEnabled();
  await page.getByRole("button",{name:"Reset",exact:true}).click();await page.getByRole("button",{name:"Confirm Reset"}).click();
  await expect(button).toHaveCount(0);
});

test("Editor rejects signed PDFs for modification",async({page})=>{
  await page.goto("/tools/pdf-editor");
  await page.locator("input[type=file]").first().setInputFiles("tests/fixtures/batch3/signed-marker.pdf");
  await expect(page.getByRole("alert").filter({hasText:/signed PDFs cannot be modified/i})).toBeVisible();
});

test("OCR cancellation stops initialization and preserves the source",async({page,context})=>{
  test.setTimeout(90000);
  let release=()=>{};
  const gate=new Promise<void>(resolve=>{release=resolve;});
  await context.route("**/eng.traineddata.gz",async route=>{await gate;await route.abort().catch(()=>{});});
  try{
    await page.goto("/tools/image-to-text");
    const data=await page.evaluate(()=>{
      const c=document.createElement("canvas");c.width=500;c.height=100;return c.toDataURL().split(",")[1];
    });
    await page.locator("input[type=file]").setInputFiles({name:"sample.png",mimeType:"image/png",buffer:Buffer.from(data,"base64")});
    const request=context.waitForEvent("request",{predicate:r=>r.url().includes("eng.traineddata.gz")});
    await request;
    await page.getByRole("button",{name:"Cancel",exact:true}).click();
    await expect(page.getByText("Cancelled",{exact:true})).toBeVisible();
    await expect(page.getByText(/sample.png ·/)).toBeVisible();
    await expect(page.getByLabel("Edit text")).toHaveValue("");
  }finally{release();}
});

test("Editor imports selected pages and supports visual tools",async({page})=>{
  test.setTimeout(120000);
  await page.goto("/tools/pdf-editor");await uploadPdf(page);
  await page.getByLabel("Pages to add").fill("3, 1");
  await page.getByRole("button",{name:"Add document"}).click();
  await expect(page.getByLabel("Current page").locator("option")).toHaveCount(2);
  await page.locator('svg[aria-label="Page overlay workspace"]').waitFor();
  for(const kind of ["Highlight","Whiteout","Rectangle","Line"]){
    await page.getByRole("radio",{name:kind,exact:true}).check();
    await page.getByRole("button",{name:"Add at page center"}).click();
  }
  await page.getByRole("radio",{name:"Freehand",exact:true}).check();
  await page.locator('svg[aria-label="Page overlay workspace"]').scrollIntoViewIfNeeded();
  const box=await page.locator('svg[aria-label="Page overlay workspace"]').boundingBox();expect(box).toBeTruthy();
  await page.mouse.move(box!.x+box!.width*.2,box!.y+box!.height*.2);
  await page.mouse.down();await page.mouse.move(box!.x+box!.width*.4,box!.y+box!.height*.4,{steps:10});await page.mouse.up();
  await expect(page.getByLabel("Overlay object").locator("option")).toHaveCount(6);
  await page.getByRole("button",{name:"Delete object"}).click();
  await page.getByRole("button",{name:"Undo"}).click();
  await expect(page.getByLabel("Overlay object").locator("option")).toHaveCount(6);
});

test("templates start collapsed and reset preserves the approved reset scope",async({page})=>{
  await page.goto("/tools/communication-templates");
  const categories=page.getByRole("button",{name:/ · \d+$/});
  await expect(categories).toHaveCount(5);
  for(const category of await categories.all())await expect(category).toHaveAttribute("aria-expanded","false");
  await expect(page.getByText("Select a template to preview it.")).toBeVisible();
  await page.getByRole("button",{name:/^Email ·/}).click();
  await expect(page.getByText("Select a template to preview it.")).toBeVisible();
  await page.getByRole("button",{name:"Follow-up",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Follow-up"})).toBeVisible();
  await page.getByRole("button",{name:"Reset",exact:true}).click();
  await page.getByRole("button",{name:"Confirm Reset"}).click();
  await expect(page.getByText("Select a template to preview it.")).toBeVisible();
  await expect(page.getByRole("button",{name:/^Email ·/})).toHaveAttribute("aria-expanded","false");
});

test("editor page controls expose names and focus tooltips",async({page})=>{
  await page.goto("/tools/pdf-editor");
  await page.getByRole("button",{name:"Insert blank page"}).click();
  await expect(page.getByRole("button",{name:"Delete page"})).toBeDisabled();
  await expect(page.getByRole("button",{name:"Previous"})).toBeDisabled();
  const rotate=page.getByRole("button",{name:"Rotate page"});
  await rotate.focus();
  await expect(page.getByRole("tooltip",{name:"Rotate page"})).toBeVisible();
  await rotate.click();
  await page.getByRole("button",{name:"Insert blank page"}).click();
  await expect(page.getByRole("button",{name:"Delete page"})).toBeEnabled();
});

test("reset discards pending Word preparation after an edit",async({page})=>{
  await page.goto("/tools/pdf-to-word-converter");await uploadPdf(page);
  await page.getByLabel("I acknowledge possible feature loss.").check();
  await expect(page.getByRole("button",{name:"Download DOCX"})).toBeEnabled({timeout:90000});
  await page.getByRole("button",{name:"Edit",exact:true}).click();
  await page.getByLabel("Edit converted text").fill("Unsaved revision");
  await expect(page.getByRole("button",{name:"Download DOCX"})).toBeDisabled();
  await page.getByRole("button",{name:"Reset",exact:true}).click();
  await page.getByRole("button",{name:"Confirm Reset"}).click();
  await page.waitForTimeout(700);
  await expect(page.getByRole("button",{name:"Download DOCX"})).toHaveCount(0);
  await expect(page.getByText("No PDF loaded")).toBeVisible();
});
