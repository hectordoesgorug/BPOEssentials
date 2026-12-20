import { test, expect, type Page, type TestInfo } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { PDFDocument } from "pdf-lib";
import { unzipSync } from "fflate";
import { inspect } from "../src/lib/batch3/image-format";
import { defaults } from "../src/lib/preferences";
import { record, ready } from "./storage";

const path = (name:string)=>"tests/fixtures/batch3/"+name;
const button = (page:Page,name:string)=>page.getByRole("button",{name,exact:true});
async function download(page:Page,name:string,info?:TestInfo) {
  const control=button(page,name);
  await expect(control).toBeEnabled();
  const [result]=await Promise.all([page.waitForEvent("download",{timeout:10_000}),control.click()]);
  const target=await result.path();
  const content=await readFile(target);
  if(info)await info.attach(result.suggestedFilename(),{path:target,contentType:"application/octet-stream"});
  return {name:result.suggestedFilename(),content};
}

async function generate(page:Page,action:string,name:string,info?:TestInfo){
  const [result]=await Promise.all([page.waitForEvent("download",{timeout:30000}),button(page,action).click()]);
  expect(result.suggestedFilename()).toBe(name);
  const target=await result.path(),content=await readFile(target);
  if(info)await info.attach(name,{path:target,contentType:"application/octet-stream"});
  return {name,content};
}

test("renamer exports collision-safe byte-identical ZIP only",async({page},info)=>{
  await page.goto("/tools/bulk-file-renamer");
  await page.getByLabel("Source files").setInputFiles([{name:"one.txt",mimeType:"text/plain",buffer:Buffer.from("first")},
    {name:"two.txt",mimeType:"text/plain",buffer:Buffer.from("second")}]);
  await page.getByLabel("New name pattern").fill("CON");
  await expect(button(page,"_CON.txt")).toHaveCount(0);
  const archive=await download(page,"Download ZIP",info);
  const entries=unzipSync(archive.content);
  expect(Object.keys(entries)).toEqual(["_CON.txt","_CON (2).txt"]);
  expect(Buffer.from(entries["_CON.txt"]).toString()).toBe("first");
  expect(Buffer.from(entries["_CON (2).txt"]).toString()).toBe("second");
});

test("image converter exercises all nine supported input and output pairs",async({page},info)=>{
  await page.goto("/tools/image-format-converter");
  await page.getByLabel("Images",{exact:true}).setInputFiles(["o6.jpg","alpha.png","alpha.webp","animated.png"].map(path));
  for(const format of ["image/jpeg","image/png","image/webp"]){
    await page.getByLabel("Output format").selectOption(format);
    await button(page,"Convert images").click();
    await expect(page.getByText(/animated\.png.*Animated/)).toBeVisible();
    const zip=await download(page,"Download ZIP",info);
    const images=Object.values(unzipSync(zip.content)).map(bytes=>inspect(bytes));
    expect(images).toHaveLength(3);
    expect(images.every(item=>item.mime===format)).toBe(true);
    expect(images[0]).toMatchObject({w:48,h:80,orientation:1});
    expect(images.every(image=>image.metadata.every(tag=>["ICC","iCCP","ICCP"].includes(tag)))).toBe(true);
  }
});

test("compression requires consent for an unmet target, resize and palettes export usable files",async({page},info)=>{
  await page.goto("/tools/image-compressor");
  await page.getByLabel("Images",{exact:true}).setInputFiles(path("alpha.webp"));
  await page.getByLabel("Target size in KiB (optional)").fill("0.01");
  await button(page,"Compress images").click();
  await expect(page.getByLabel(/Accept the smallest/)).toBeVisible();
  await expect(button(page,"alpha.webp")).toHaveCount(0);
  await page.getByLabel(/Accept the smallest/).check();
  const compressed=(await download(page,"alpha.webp",info)).content;
  expect(inspect(compressed)).toMatchObject({mime:"image/webp",w:80,h:48});
  const archive=await download(page,"Download ZIP",info);
  expect(Buffer.from(unzipSync(archive.content)["alpha.webp"]).equals(compressed)).toBe(true);
  await page.goto("/tools/image-resizer");
  await page.getByLabel("Images",{exact:true}).setInputFiles(path("alpha.png"));
  await page.getByLabel("Resize units").selectOption("percent");
  await button(page,"Resize images").click();
  expect(inspect((await download(page,"alpha.png")).content)).toMatchObject({w:40,h:24});
  await page.goto("/tools/image-color-analysis");
  await page.getByLabel("Image to analyze").setInputFiles(path("alpha.png"));
  const picker=page.getByRole("img",{name:/Image pixel picker/});
  await picker.focus();
  await picker.press("ArrowRight");
  await expect(page.getByText(/Pixel 2, 1/)).toBeVisible();
  const palette=await download(page,"Download JSON",info);
  expect(JSON.parse(palette.content.toString()).length).toBeGreaterThanOrEqual(2);
});

test("font catalog loads nearby faces and keeps custom text temporary",async({page})=>{
  const fontRequests=new Set<string>();
  page.on("request",request=>{if(/\.woff2$|\.ttf$/.test(request.url()))fontRequests.add(request.url());});
  await page.goto("/");
  expect(fontRequests.size).toBe(0);
  await page.goto("/tools/font-browser-preview");
  await page.getByRole("heading",{name:"Atkinson Hyperlegible",exact:true}).scrollIntoViewIfNeeded();
  await expect.poll(()=>fontRequests.size).toBeGreaterThan(0);
  expect(fontRequests.size).toBeLessThan(100);
  await page.getByLabel("Preview text").fill("SYNTHETIC PRIVATE FONT PREVIEW");
  await expect(page.getByText("SYNTHETIC PRIVATE FONT PREVIEW",{exact:true}).first()).toBeVisible();
  await page.getByLabel("Search fonts").fill("Merriweather");
  await expect(page.getByRole("heading",{name:"Merriweather",exact:true})).toBeVisible();
  await expect(page.getByText("SYNTHETIC PRIVATE FONT PREVIEW",{exact:true}).first()).toBeVisible();
  expect(await page.evaluate(()=>JSON.stringify(localStorage))).not.toContain("SYNTHETIC PRIVATE FONT PREVIEW");
  expect([...fontRequests].every(url=>url.startsWith(page.url().split("/tools/")[0]))).toBe(true);
});

test("PDF copy, split and signing preserve page geometry and reject protected documents",async({page},info)=>{
  await page.goto("/tools/pdf-merger");
  await page.getByLabel("PDF documents").setInputFiles(path("protected.pdf"));
  await expect(page.getByRole("alert").filter({hasText:"Encrypted"})).toBeVisible();
  await page.getByLabel("PDF documents").setInputFiles(["office-a.pdf","scan.pdf"].map(path));
  await expect(page.getByLabel("Export pages")).toBeVisible();
  await page.getByLabel("Export pages").first().fill("2, 1");
  const merged=await PDFDocument.load((await generate(page,"Merge & Download","merged.pdf",info)).content);
  expect(merged.getPageCount()).toBe(3);
  expect(merged.getPage(0).getRotation().angle).toBe(90);
  await page.goto("/tools/pdf-splitter");
  await page.getByLabel("PDF document").setInputFiles(path("office-a.pdf"));
  await page.getByLabel("Page groups (comma separated)").fill("2-3,4");
  const split=await generate(page,"Split & Download","office-a-split.zip",info);
  const parts=unzipSync(split.content);
  expect((await PDFDocument.load(parts["office-a-split-01.pdf"])).getPageCount()).toBe(2);
  await page.goto("/tools/pdf-signature-placement");
  await page.getByLabel("PDF document").setInputFiles(path("signed-marker.pdf"));
  await expect(page.getByRole("alert").filter({hasText:"Digitally signed"})).toBeVisible();
  await page.getByLabel("PDF document").setInputFiles(path("office-a.pdf"));
  await button(page,"Next page").click();
  await page.getByLabel("Signature source").selectOption("typed");
  await page.getByLabel("Signature text").fill("Synthetic Signature");
  await button(page,"Add Placement").click();
  await page.getByLabel("Rotation (degrees)").fill("27");
  await page.getByLabel("Opacity (%)").fill("65");
  const signed=await PDFDocument.load((await generate(page,"Download signed PDF","office-a-signed.pdf",info)).content);
  expect(signed.getPageCount()).toBe(4);
  expect(signed.getPage(1).getRotation().angle).toBe(90);
  expect(signed.getPage(1).getCropBox()).toEqual({x:34,y:26,width:632,height:448});
});

test("PDF raster export renders scan content and respects requested page dimensions",async({page},info)=>{
  await page.goto("/tools/pdf-to-image-converter");
  await page.getByLabel("PDF document").setInputFiles(path("scan.pdf"));
  await expect(page.getByText("1 selected pages")).toBeVisible();
  await expect(page.getByText("750 × 525 pixels")).toBeVisible();
  const raster=await generate(page,"Convert & Download","scan-page-01.png",info);
  expect(inspect(raster.content)).toMatchObject({mime:"image/png",w:750,h:525});
  const pixel=await page.evaluate(async data=>{
    const bitmap=await createImageBitmap(new Blob([new Uint8Array(data)],{type:"image/png"}));
    const canvas=document.createElement("canvas");
    canvas.width=bitmap.width; canvas.height=bitmap.height;
    const ctx=canvas.getContext("2d")!;
    ctx.drawImage(bitmap,0,0);
    bitmap.close();
    return [...ctx.getImageData(375,250,1,1).data];
  },[...raster.content]);
  expect(pixel[2]).toBeGreaterThan(pixel[0]+30);
  await page.getByRole("button",{name:"Clear",exact:true}).click();
  await page.getByLabel("PDF document").setInputFiles(path("scan-jpx.pdf"));
  await expect(page.getByText(/^scan-jpx.pdf ·/)).toBeVisible();
  await expect(page.getByText("1 selected pages")).toBeVisible();
  const jpx=await generate(page,"Convert & Download","scan-jpx-page-01.png",info);
  expect(inspect(jpx.content).mime).toBe("image/png");
  expect(jpx.content.length).toBeGreaterThan(1000);
  expect(jpx.content.equals(raster.content)).toBe(false);
});

test("invoice preview and export share a PDF with exact totals and reject unsupported glyphs",async({page},info)=>{
  const fontRequests:string[]=[];
  page.on("request",request=>{
    if(new URL(request.url()).pathname.startsWith("/batch-3-fonts/"))fontRequests.push(request.url());
  });
  await page.addInitScript(()=>{
    const read=Blob.prototype.arrayBuffer;
    Blob.prototype.arrayBuffer=async function(){
      const bytes=await read.call(this);
      if(this.type==="application/pdf"){
        (window as Window & {invoicePreviewBytes?:ArrayBuffer}).invoicePreviewBytes=bytes.slice(0);
      }
      return bytes;
    };
  });
  await page.goto("/tools/invoice-generator");
  await ready(page);
  await page.getByLabel("Invoice number").fill("Synthetic-100");
  await page.getByRole("group", { name: "Issuer details" }).getByLabel("Name", { exact: true }).fill("Équipe de São Paulo");
  await page.getByRole("group", { name: "Bill to" }).getByLabel("Contact name").fill("Niño · Straße");
  await page.getByLabel("Issue date").fill("2026-12-15");
  await page.getByLabel("Due date").fill("2027-01-15");
  await page.getByRole("tab", { name: "Items" }).click();
  await page.getByLabel("Description").fill("Re\u0301sume\u0301 · Báhay · Œuvre française · pingüino · Revisão");
  await page.getByLabel("Quantity").fill("2");
  await page.getByLabel("Unit price").fill("1.2575");
  await page.getByLabel("Tax percentage").fill("10");
  await expect(page.getByText("PHP 2.77",{exact:true})).toBeVisible();
  const canvas=page.getByRole("img",{name:"Invoice page preview"});
  await expect.poll(()=>canvas.evaluate((element:HTMLCanvasElement)=>
    element.width>0 && !!element.getContext("2d")?.getImageData(0,0,element.width,element.height).data
      .some((value,index)=>index%4!==3&&value<200))).toBe(true);
  const output=await download(page,"Download invoice",info);
  const previewBytes=await page.evaluate(()=>
    Array.from(new Uint8Array((window as Window & {invoicePreviewBytes?:ArrayBuffer}).invoicePreviewBytes!)));
  expect(output.content.equals(Buffer.from(previewBytes))).toBe(true);
  expect((await PDFDocument.load(output.content)).getPage(0).getSize()).toEqual({width:595.28,height:841.89});
  expect(fontRequests).toEqual([]);
  await page.getByLabel("Description").fill("Unsupported Ω 🧪");
  await expect(page.getByRole("alert").filter({hasText:"Unsupported characters: U+3A9 U+1F9EA"})).toBeVisible();
  await expect(button(page,"Download invoice")).toHaveCount(0);
});

test("actual app handles blocked migration, protects v2 records and restores legacy and current backups",async({page,context})=>{
  const old=await context.newPage();
  await old.goto("/mark.svg");
  const saved=Object.fromEntries(Object.entries({...defaults(),schemaVersion:2,theme:"dark",favorites:["notes"],
    recents:[{toolId:"notes",lastVisited:"2026-12-15T00:00:00.000Z"}]}).filter(([key])=>key!=="clockSchedules"));
  await old.evaluate(state=>new Promise<void>((resolve,reject)=>{
    const request=indexedDB.open("bpo-essentials",2);
    request.onupgradeneeded=()=>{
      const db=request.result;
      db.createObjectStore("preferences").put({state,revision:5,generation:3},"state");
      for(const name of ["notes","templates","checklists"])db.createObjectStore(name,{keyPath:"id"});
      const now="2026-12-15T00:00:00.000Z", meta={createdAt:now,updatedAt:now,revision:4};
      request.transaction!.objectStore("notes").put({...meta,id:"00000000-0000-0000-0000-000000000001",title:"Synthetic",body:"Migration fixture",pinned:false});
      request.transaction!.objectStore("templates").put({...meta,id:"00000000-0000-0000-0000-000000000002",title:"Synthetic",category:"Testing",body:"Hello {{name}}"});
      request.transaction!.objectStore("checklists").put({...meta,id:"00000000-0000-0000-0000-000000000003",name:"Synthetic",tasks:[],dailyEnabled:false,resetTime:"08:00",lastReset:null});
    };
    request.onsuccess=()=>{
      window.addEventListener("pagehide",()=>request.result.close(),{once:true});
      resolve();
    };
    request.onerror=()=>reject(request.error);
  }),saved);
  expect(await record(old)).toMatchObject({revision:5,state:{schemaVersion:2}});
  await page.goto("/settings");
  await expect(page.getByText(/Database opening is blocked/)).toBeVisible();
  await old.close();
  await page.reload();
  await ready(page);
  expect(await record(page)).toMatchObject({revision:6,generation:4,state:{schemaVersion:4,theme:"dark",favorites:["notes"]}});
  const exported=JSON.parse((await download(page,"Export backup")).content.toString());
  expect(exported.backupVersion).toBe(4);
  expect(exported.state.recents).toEqual(saved.recents);
  expect(exported.notes[0].body).toBe("Migration fixture");
  expect(exported.templates[0].body).toBe("Hello {{name}}");
  expect(exported.checklists[0].name).toBe("Synthetic");
  expect(await page.evaluate(()=>new Promise(resolve=>{
    const request=indexedDB.open("bpo-essentials",2);
    request.onerror=()=>resolve(request.error?.name);
  }))).toBe("VersionError");
  const oldState = Object.fromEntries(Object.entries(exported.state).filter(([key]) => key !== "clockSchedules"));
  const legacyNotes=exported.notes.map((note: Record<string, unknown>) => Object.fromEntries(Object.entries(note).filter(([key]) => key !== "accent")));
  const legacyLists=exported.checklists.map((list: Record<string, unknown>) => Object.fromEntries(Object.entries(list).filter(([key]) => key !== "accent" && key !== "oneOffTasks")));
  const v2={format:exported.format,exportedAt:exported.exportedAt,templates:exported.templates,notes:legacyNotes,checklists:legacyLists,
    backupVersion:2,state:{...oldState,schemaVersion:2,theme:"light"}};
  await page.locator('input[type="file"]').setInputFiles({name:"legacy-v2.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(v2))});
  await page.getByRole("dialog").getByRole("button",{name:"Replace local data"}).click();
  await ready(page);
  expect(await record(page)).toMatchObject({state:{schemaVersion:4,theme:"light"}});
  await button(page,"Clear All Data").click();
  await page.getByRole("dialog").getByRole("button",{name:"Clear All Data",exact:false}).click();
  await expect(page.getByText("Local data cleared.",{exact:true})).toBeVisible();
  await page.locator('input[type="file"]').setInputFiles({name:"current-v4.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(exported))});
  await page.getByRole("dialog").getByRole("button",{name:"Replace local data"}).click();
  await expect(page.getByText("Backup restored.",{exact:true})).toBeVisible();
  expect(await record(page)).toMatchObject({state:{schemaVersion:4,theme:"dark"}});
});
