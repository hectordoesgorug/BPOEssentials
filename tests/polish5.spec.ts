import { expect, test } from "@playwright/test";
import { PDFDocument, PDFName, PDFString } from "pdf-lib";
import { unzipSync } from "fflate";
import { readFile } from "node:fs/promises";

async function sample(credentials=false){
  const doc=await PDFDocument.create(),page=doc.addPage([300,400]),ctx=doc.context;
  page.drawText("Synthetic selectable page");doc.addPage([300,400]).drawText("Second page");
  page.node.set(PDFName.of("Annots"),ctx.obj([ctx.register(ctx.obj({Type:"Annot",Subtype:"Link",
    Rect:[0,0,10,10],Border:[0,0,0],Dest:[page.ref,"Fit"]}))]));
  doc.catalog.set(PDFName.of("Outlines"),ctx.register(ctx.obj({Type:"Outlines",Count:0})));
  if(credentials){
    const stream=ctx.register(ctx.stream(new Uint8Array([1,2,3]),{Type:"EmbeddedFile",Subtype:PDFName.of("application/c2pa")}));
    const spec=ctx.register(ctx.obj({Type:"Filespec",AFRelationship:"C2PA_Manifest",F:PDFString.of("Content Credentials"),
      UF:PDFString.of("Content Credentials"),Subtype:PDFString.of("application/c2pa"),EF:{F:stream}}));
    doc.catalog.set(PDFName.of("AF"),ctx.obj([spec]));
    doc.catalog.set(PDFName.of("Names"),ctx.obj({EmbeddedFiles:{Names:[PDFString.of("Content Credentials"),spec]}}));
  }
  return {name:"sample.pdf",mimeType:"application/pdf",buffer:Buffer.from(await doc.save())};
}

test("remove one duplicate source and recalculate ZIP numbering",async({page})=>{
  await page.goto("/tools/bulk-file-renamer");
  await page.getByLabel("Source files").setInputFiles(["first","second","third"].map(value=>({
    name:"same.txt",mimeType:"text/plain",buffer:Buffer.from(value)
  })));
  await page.getByLabel("New name pattern").fill("{n}");
  await page.getByRole("button",{name:"Remove same.txt from batch"}).nth(1).click();
  await expect(page.getByText("2 files ·")).toBeVisible();
  const download=page.waitForEvent("download");
  await page.getByRole("button",{name:"Download ZIP"}).click();
  const entries=unzipSync(await readFile(await (await download).path()));
  expect(Object.keys(entries)).toEqual(["01.txt","02.txt"]);
  expect(Buffer.from(entries["01.txt"]).toString()).toBe("first");
  expect(Buffer.from(entries["02.txt"]).toString()).toBe("third");
});

test("navigation removal requires acknowledgement and preserves output",async({page})=>{
  await page.goto("/tools/pdf-splitter");
  await page.getByLabel("PDF document").setInputFiles(await sample());
  const proceed=page.getByRole("button",{name:"Remove navigation and continue"});
  await expect(proceed).toBeDisabled();
  await expect(page.getByRole("button",{name:"Split PDF"})).toBeDisabled();
  await page.getByRole("checkbox",{name:/I understand and acknowledge/}).check();
  await proceed.click();
  await page.getByRole("button",{name:"Split PDF"}).click();
  await expect(page.getByRole("button",{name:"sample-1.pdf"})).toBeEnabled();
});

test("raster credentials notice, navigation alignment and clear",async({page})=>{
  await page.goto("/tools/pdf-to-image-converter");
  await page.getByLabel("PDF document").setInputFiles(await sample(true));
  await expect(page.getByText(/This document contains Content Credentials metadata/)).toBeVisible();
  const prev=await page.getByRole("button",{name:"Previous page"}).boundingBox();
  const next=await page.getByRole("button",{name:"Next page"}).boundingBox();
  const input=await page.getByLabel("Page",{exact:true}).boundingBox();
  expect(Math.abs(prev!.y+prev!.height-input!.y-input!.height)).toBeLessThanOrEqual(2);
  expect(Math.abs(next!.y+next!.height-input!.y-input!.height)).toBeLessThanOrEqual(2);
  await page.getByRole("button",{name:"Next page"}).click();
  await expect(page.getByLabel("Page",{exact:true})).toHaveValue("2");
  page.once("dialog",dialog=>dialog.accept());
  await page.getByRole("button",{name:"Clear",exact:true}).click();
  await expect(page.getByLabel("Page",{exact:true})).toHaveCount(0);
  await expect(page.getByText(/Content Credentials metadata/)).toHaveCount(0);
  await expect(page.locator("main").getByRole("alert")).toHaveCount(0);
});

test("files remain removable when rename rules produce a collision",async({page})=>{
  await page.goto("/tools/bulk-file-renamer");
  await page.getByLabel("Source files").setInputFiles(["a.txt","b.txt"].map(name=>({name,mimeType:"text/plain",buffer:Buffer.from(name)})));
  await page.getByLabel("New name pattern").fill("same");
  await page.getByLabel(/Add \(2\), \(3\)/).uncheck();
  await expect(page.locator("main").getByRole("alert")).toContainText(/Conflicting/);
  await page.getByRole("button",{name:"Remove a.txt from batch"}).click();
  await expect(page.getByText("same.txt",{exact:true})).toBeVisible();
});

test("visual signature placement works after acknowledged navigation removal",async({page})=>{
  await page.goto("/tools/pdf-signature-placement");
  await page.getByLabel("PDF document").setInputFiles(await sample());
  await page.getByRole("checkbox",{name:/I understand and acknowledge/}).check();
  await page.getByRole("button",{name:"Remove navigation and continue"}).click();
  await page.getByLabel("Signature source").selectOption("typed");
  await page.getByLabel("Signature text").fill("Sample signer");
  await page.getByRole("button",{name:"Add signature placement"}).click();
  await expect(page.getByRole("combobox",{name:/Placement/})).toBeVisible();
  await page.getByRole("button",{name:"Export signed copy"}).click();
  await expect(page.getByRole("button",{name:"sample-signed.pdf"})).toBeEnabled();
});

