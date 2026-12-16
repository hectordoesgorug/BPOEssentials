import { expect, test } from "@playwright/test";
import { PDFDocument, PDFName, PDFString, degrees } from "pdf-lib";
import { unzipSync } from "fflate";
import { readFile } from "node:fs/promises";

async function fixture(credentials=false){
  const doc=await PDFDocument.create(),ctx=doc.context;
  const first=doc.addPage([400,500]);first.drawText("First page");
  const second=doc.addPage([400,500]);second.drawText("Second page");second.setRotation(degrees(90));second.setCropBox(20,30,340,420);
  if(credentials){
    const stream=ctx.register(ctx.stream(new Uint8Array([1,2,3]),{Type:"EmbeddedFile",Subtype:PDFName.of("application/c2pa")}));
    const spec=ctx.register(ctx.obj({Type:"Filespec",AFRelationship:"C2PA_Manifest",F:PDFString.of("Content Credentials"),
      UF:PDFString.of("Content Credentials"),Subtype:PDFString.of("application/c2pa"),EF:{F:stream}}));
    doc.catalog.set(PDFName.of("AF"),ctx.obj([spec]));
    doc.catalog.set(PDFName.of("Names"),ctx.obj({EmbeddedFiles:{Names:[PDFString.of("Content Credentials"),spec]}}));
    doc.catalog.set(PDFName.of("Outlines"),ctx.register(ctx.obj({Type:"Outlines",Count:0})));
  }
  return {name:"sample.pdf",mimeType:"application/pdf",buffer:Buffer.from(await doc.save())};
}

test("credential and navigation consent reset on batch changes",async({page})=>{
  await page.goto("/tools/pdf-merger");
  await page.getByLabel("PDF documents").setInputFiles(await fixture(true));
  const nav=page.getByRole("checkbox",{name:/acknowledge navigation loss/});
  const cred=page.getByRole("checkbox",{name:/acknowledge Content Credentials loss/});
  await nav.check();await page.getByRole("button",{name:"Remove navigation and continue"}).click();
  await cred.check();await page.getByRole("button",{name:"Remove credentials and continue"}).click();
  await expect(page.getByRole("button",{name:"Merge and Download"})).toBeEnabled();
  await page.getByLabel("PDF documents").setInputFiles(await fixture());
  await expect(page.getByText("2 files · 4 pages")).toBeVisible();
  await expect(nav).not.toBeChecked();await expect(cred).not.toBeChecked();
  await expect(page.getByRole("button",{name:"Merge and Download"})).toBeDisabled();
  page.once("dialog",d=>d.accept());await page.getByRole("button",{name:"Clear",exact:true}).click();
  await expect(cred).toHaveCount(0);
});

test("converter selects original pages and names ZIP entries",async({page})=>{
  await page.goto("/tools/pdf-to-image-converter");
  await page.getByLabel("PDF document").setInputFiles(await fixture());
  await page.getByRole("radio",{name:"Screen"}).check();
  await page.getByLabel("File name").fill("custom.zip");
  const second=page.getByRole("button",{name:"Select page 2"});
  await second.click();await page.getByRole("button",{name:"Select page 1"}).click();
  await expect(page.getByRole("button",{name:"Convert and Download"})).toBeDisabled();
  await second.click();await page.getByRole("button",{name:"Select page 1"}).click();
  const [d]=await Promise.all([page.waitForEvent("download"),page.getByRole("button",{name:"Convert and Download"}).click()]);
  expect(d.suggestedFilename()).toBe("custom.zip");
  expect(Object.keys(unzipSync(await readFile(await d.path())))).toEqual(["custom-page-01.png","custom-page-02.png"]);
});

test("text and date placements can be edited on a rotated cropped page",async({page})=>{
  await page.goto("/tools/pdf-signature-placement");
  await page.getByLabel("PDF document").setInputFiles(await fixture());
  await page.getByRole("button",{name:"Next page"}).click();
  await page.getByLabel("Text",{exact:true}).fill("Approved");
  await page.getByRole("button",{name:"Add Text"}).click();
  await page.getByLabel("Edit placement text").fill("Reviewed");
  await page.getByRole("button",{name:"Save"}).click();
  const surface=page.getByLabel(/Placement surface/);
  await surface.focus();
  for(let i=0;i<8;i++)await surface.press("Shift+ArrowUp");
  await page.getByRole("button",{name:"Add Date"}).click();
  await surface.focus();
  for(let i=0;i<3;i++)await surface.press("Shift+ArrowLeft");
  const [d]=await Promise.all([page.waitForEvent("download"),page.getByRole("button",{name:"Download signed PDF"}).click()]);
  const bytes=await readFile(await d.path());
  const doc=await PDFDocument.load(bytes);
  expect(doc.getPage(1).getRotation().angle).toBe(90);
  expect(doc.getPage(1).getCropBox()).toEqual({x:20,y:30,width:340,height:420});
  expect(doc.getPage(1).node.Resources()?.has(PDFName.of("XObject"))).toBe(true);
  await page.goto("/tools/pdf-to-image-converter");
  await page.getByLabel("PDF document").setInputFiles({name:"signed.pdf",mimeType:"application/pdf",buffer:bytes});
  await page.getByRole("radio",{name:"Screen"}).check();
  await page.getByRole("button",{name:"Select page 1"}).click();
  const [image]=await Promise.all([page.waitForEvent("download"),page.getByRole("button",{name:"Convert and Download"}).click()]);
  const png=await readFile(await image.path());
  const centers=await page.evaluate(async data=>{
    const bitmap=await createImageBitmap(new Blob([new Uint8Array(data)],{type:"image/png"}));
    const canvas=document.createElement("canvas");canvas.width=bitmap.width;canvas.height=bitmap.height;
    const ctx=canvas.getContext("2d")!;ctx.drawImage(bitmap,0,0);bitmap.close();
    const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
    const groups=[{x:0,y:0,n:0},{x:0,y:0,n:0}];
    for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){
      const i=(y*canvas.width+x)*4;
      if(pixels[i]<65&&pixels[i+1]>25&&pixels[i+1]<80&&pixels[i+2]>50&&pixels[i+2]<130){
        const group=groups[y<canvas.height/2?0:1];group.x+=x;group.y+=y;group.n++;
      }
    }
    return groups.map(g=>({x:g.x/g.n/canvas.width,y:g.y/g.n/canvas.height,n:g.n}));
  },[...png]);
  expect(centers[0].n).toBeGreaterThan(20);expect(centers[0].y).toBeCloseTo(0.25,1);
  expect(centers[1].n).toBeGreaterThan(20);expect(centers[1].x).toBeCloseTo(0.35,1);expect(centers[1].y).toBeCloseTo(0.65,1);
});

test("partial raster failures require explicit recovery",async({page})=>{
  await page.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.toBlob;let fail=true;
    HTMLCanvasElement.prototype.toBlob=function(callback,type,quality){
      if(fail){fail=false;callback(null);return;}
      return original.call(this,callback,type,quality);
    };
  });
  await page.goto("/tools/pdf-to-image-converter");
  await page.getByLabel("PDF document").setInputFiles(await fixture());
  await page.getByRole("radio",{name:"Screen"}).check();
  let downloads=0;page.on("download",()=>downloads++);
  await page.getByRole("button",{name:"Convert and Download"}).click();
  await expect(page.getByText("Conversion was incomplete. Failed pages are excluded.")).toBeVisible();
  expect(downloads).toBe(0);
  const [d]=await Promise.all([page.waitForEvent("download"),page.getByRole("button",{name:"Download partial results"}).click()]);
  expect(d.suggestedFilename()).toBe("sample-page-02.png");
});

test("blocked automatic download retains a recovery action",async({page})=>{
  await page.addInitScript(()=>{
    const click=HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click=function(){if(this.download)return;return click.call(this);};
  });
  await page.goto("/tools/pdf-splitter");
  await page.getByLabel("PDF document").setInputFiles(await fixture());
  await page.getByLabel("File name").fill("custom.pdf.pdf");
  await page.getByRole("button",{name:"Split and Download"}).click();
  await expect(page.getByRole("button",{name:"Download custom.pdf"})).toBeVisible();
});
