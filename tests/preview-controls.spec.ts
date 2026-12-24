import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { PDFDocument, degrees } from "pdf-lib";

async function mixedPdf(){
  const doc=await PDFDocument.create();
  doc.addPage([612,792]).drawText("Portrait",{x:50,y:700});
  const landscape=doc.addPage([792,612]);landscape.drawText("Landscape",{x:50,y:500});
  doc.addPage([400,600]).setRotation(degrees(90));
  return {name:"mixed.pdf",mimeType:"application/pdf",buffer:Buffer.from(await doc.save())};
}
const button=(page:Page,name:string)=>page.getByRole("button",{name,exact:true});
async function controls(page:Page){
  const bar=page.getByRole("group",{name:"Preview zoom"});
  await expect(bar).toBeVisible();
  await expect(bar.getByRole("button",{name:"Fit page"})).toHaveAttribute("aria-pressed","true");
  await bar.getByRole("button",{name:"Fit width"}).click();
  await expect(bar.getByRole("button",{name:"Fit width"})).toHaveAttribute("aria-pressed","true");
  const before=Number((await bar.locator("span").innerText()).replace("%",""));
  await bar.getByRole("button",{name:"Zoom in"}).click();
  await expect(bar.locator("span")).toHaveText(Math.min(200,before+10)+"%");
  await bar.getByRole("button",{name:"Zoom out"}).focus();await page.keyboard.press("Enter");
  await expect(bar.locator("span")).toHaveText(Math.max(10,Math.min(200,before+10)-10)+"%");
  await bar.getByRole("button",{name:"Fit page"}).click();
}
async function bytes(page:Page,name:string){
  const [download]=await Promise.all([page.waitForEvent("download"),button(page,name).click()]);
  return readFile(await download.path());
}

test("career previews grow on desktop and keep edit and preview controls",async({page})=>{
  for(const route of ["resume-builder","cover-letter-builder"]){
    await page.setViewportSize({width:1920,height:911});await page.goto("/tools/"+route);
    const canvas=page.locator('[aria-label="Document canvas"]'),editor=page.getByRole("tabpanel");
    await expect(canvas).toBeVisible();
    if(route==="resume-builder")
      await expect.poll(async()=>Math.abs((await canvas.boundingBox())!.height-(await editor.boundingBox())!.height)).toBeLessThan(2);
    else
      await expect.poll(async()=> (await canvas.boundingBox())!.height/(await editor.boundingBox())!.height).toBeGreaterThan(1.95);
    await controls(page);
    await page.setViewportSize({width:360,height:740});
    await button(page,"Preview").click();await expect(canvas).toBeVisible();
    await button(page,"Edit").click();await expect(editor).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  }
});

test("editor zoom preserves coordinates, page navigation and undo",async({page})=>{
  await page.goto("/tools/pdf-editor");
  await page.locator('input[type="file"]').first().setInputFiles(await mixedPdf());
  await button(page,"Add document").click();
  const svg=page.locator('svg[aria-label="Page overlay workspace"]');await expect(svg).toBeVisible();
  await controls(page);
  await page.getByRole("radio",{name:"Text",exact:true}).check();
  for(const mode of ["Fit width","Fit page"]){
    await button(page,mode).click();await svg.scrollIntoViewIfNeeded();
    const rect=await svg.boundingBox();expect(rect).toBeTruthy();
    await svg.click({position:{x:rect!.width*.35,y:rect!.height*.45}});
    await expect(page.getByLabel("x (PDF units)")).toBeVisible();
    const x=Number(await page.getByLabel("x (PDF units)").inputValue());
    const width=Number(await page.getByLabel("width (PDF units)").inputValue());
    expect(x+width/2).toBeCloseTo(612*.35,0);
  }
  await button(page,"Undo").click();await button(page,"Redo").click();
  await page.getByLabel("Current page").selectOption("1");
  await expect(svg).toBeVisible();await controls(page);
  await button(page,"Rotate page").click();await expect(svg).toBeVisible();
});

test("signature placement follows the displayed page at different zooms",async({page})=>{
  await page.goto("/tools/pdf-signature-placement");
  await page.getByLabel("PDF document").setInputFiles(await mixedPdf());
  await page.getByRole("group", { name: "Signature source" }).getByRole("radio", { name: "Type", exact: true }).check();
  await page.getByLabel("Signature text").fill("Sample signer");
  await button(page,"Add Placement").click();
  const surface=page.getByRole("group",{name:/Placement surface/});
  for(const mode of ["Fit width","Fit page"]){
    await button(page,mode).click();await surface.scrollIntoViewIfNeeded();
    const rect=await surface.boundingBox();expect(rect).toBeTruthy();
    await surface.click({position:{x:rect!.width*.3,y:rect!.height*.4}});
    await expect.poll(()=>surface.evaluate((canvas:HTMLCanvasElement)=>{
      const data=canvas.getContext("2d")!.getImageData(0,0,canvas.width,canvas.height).data;
      let minX=canvas.width,maxX=0,minY=canvas.height,maxY=0;
      for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++)if(data[(y*canvas.width+x)*4+3]){
        minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
      }
      return [((minX+maxX)/2)/canvas.width,((minY+maxY)/2)/canvas.height];
    })).toEqual([expect.closeTo(.3,1),expect.closeTo(.4,1)]);
    await expect(surface).toBeVisible();
  }
  await button(page,"Next page").click();await expect(page.getByLabel("Page",{exact:true})).toHaveValue("2");
  await controls(page);
});

test("PDF to Word zoom keeps navigation and generated content",async({page})=>{
  test.setTimeout(90000);
  await page.goto("/tools/pdf-to-word-converter");
  await page.locator('input[type="file"]').first().setInputFiles(await mixedPdf());
  await page.getByLabel("I acknowledge possible feature loss.").check();
  await expect(button(page,"Download DOCX")).toBeEnabled({timeout:60000});
  const original=await bytes(page,"Download DOCX");
  await expect(page.getByRole("img",{name:"Original PDF page preview"})).toBeVisible();
  await controls(page);await button(page,"Next").click();
  await expect(page.getByLabel("Preview page")).toHaveValue("2");
  await expect(page.getByRole("img",{name:"Original PDF page preview"})).toBeVisible();
  await controls(page);
  expect(await bytes(page,"Download DOCX")).toEqual(original);
});

test("invoice zoom leaves totals and downloaded PDF unchanged",async({page})=>{
  await page.goto("/tools/invoice-generator");
  await expect(page.getByRole("tab",{name:"Details"})).toBeVisible();
  await page.getByLabel("Invoice number").fill("PREVIEW-1");
  await page.getByRole("group",{name:"Issuer details"}).getByLabel("Name",{exact:true}).fill("Example");
  await page.getByRole("group",{name:"Bill to"}).getByLabel("Contact name").fill("Client");
  await page.getByLabel("Issue date").fill("2026-12-15");await page.getByLabel("Due date").fill("2027-01-15");
  await page.getByRole("tab",{name:"Items"}).click();
  await page.getByLabel("Description").fill("Support");await page.getByLabel("Quantity").fill("2");
  await page.getByLabel("Unit price").fill("1.2575");await page.getByLabel("Tax percentage").fill("10");
  await expect(button(page,"Download invoice")).toBeEnabled({timeout:60000});
  await expect(button(page,"Download invoice")).toHaveAttribute("title","Download invoice");
  const header=page.getByRole("heading",{name:"Invoice preview"}).locator("..");
  const headerBox=await header.boundingBox(),downloadBox=await button(page,"Download invoice").boundingBox();
  expect(Math.abs(headerBox!.x+headerBox!.width-downloadBox!.x-downloadBox!.width)).toBeLessThan(2);
  const original=await bytes(page,"Download invoice");
  await controls(page);
  await expect(page.getByText("PHP 2.77",{exact:true})).toBeVisible();
  expect(await bytes(page,"Download invoice")).toEqual(original);
  const nav=button(page,"Next page").locator(".."),navBox=await nav.boundingBox();
  const prev=await button(page,"Previous page").boundingBox(),next=await button(page,"Next page").boundingBox();
  if(Math.abs(prev!.y-next!.y)<2)
    expect(Math.abs((prev!.x+next!.x+next!.width)/2-(navBox!.x+navBox!.width/2))).toBeLessThan(2);
});

test("résumé editor matches the preview and draft buttons retain their workflow",async({page})=>{
  for(const theme of ["Light","Dark"]){
    await page.goto("/settings");await button(page,theme).last().click();
    await page.setViewportSize({width:1920,height:911});await page.goto("/tools/resume-builder");
    const editor=page.getByRole("tabpanel"),preview=page.locator('[aria-label="Document canvas"]');
    await expect.poll(async()=>Math.abs((await editor.boundingBox())!.height-(await preview.boundingBox())!.height)).toBeLessThan(2);
    for(const name of ["Save Draft","Load Draft"]){
      const control=button(page,name);
      const layout=await control.evaluate(el=>{
        const icon=el.querySelector("svg")!.getBoundingClientRect(),range=document.createRange();
        range.selectNodeContents(el.lastChild!);const text=range.getBoundingClientRect();
        return {beside:text.left>=icon.right-1,aligned:Math.abs((text.top+text.bottom-icon.top-icon.bottom)/2)<3};
      });
      expect(layout).toEqual({beside:true,aligned:true});
    }
    await page.getByRole("button",{name:/^Personal details/}).click();
    await page.getByLabel("Name",{exact:true}).fill("Saved Example");
    const download=page.waitForEvent("download");await button(page,"Save Draft").click();
    const file=await readFile(await (await download).path());
    await page.getByLabel("Name",{exact:true}).fill("Changed Example");
    await page.locator('input[type="file"]').setInputFiles({name:"resume-draft.json",mimeType:"application/json",buffer:file});
    await button(page,"Replace draft").click();await page.getByRole("button",{name:/^Personal details/}).click();
    await expect(page.getByLabel("Name",{exact:true})).toHaveValue("Saved Example");
    await page.setViewportSize({width:360,height:740});
    await button(page,"Preview").click();await expect(preview).toBeVisible();
    await button(page,"Edit").click();await expect(editor).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  }
});
