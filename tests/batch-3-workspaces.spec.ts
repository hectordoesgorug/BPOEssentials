import { expect, test, type Page } from "@playwright/test";
import { PDFDocument } from "pdf-lib";
import { unzipSync } from "fflate";
import { readFile } from "node:fs/promises";
import { inspect } from "../src/lib/batch3/image-format";

const image="tests/fixtures/batch3/alpha.png";
async function pdf(name:string,pages=1){
  const doc=await PDFDocument.create();
  for(let i=0;i<pages;i++)doc.addPage([400+i*20,500]).drawText("Synthetic "+i);
  return {name,mimeType:"application/pdf",buffer:Buffer.from(await doc.save())};
}
async function download(page:Page){
  const [file]=await Promise.all([page.waitForEvent("download"),page.getByRole("button",{name:"Download",exact:true}).click()]);
  return {name:file.suggestedFilename(),bytes:await readFile(await file.path())};
}

test("merger requires two accepted documents and rechecks after removal",async({page})=>{
  await page.goto("/tools/pdf-merger");
  await page.getByLabel("PDF documents").setInputFiles(await pdf("first.pdf"));
  const merge=page.getByRole("button",{name:"Merge & Download"});
  await expect(merge).toBeDisabled();
  await page.getByLabel("PDF documents").setInputFiles(await pdf("second.pdf"));
  await expect(merge).toBeEnabled();
  await page.getByLabel("PDF documents").setInputFiles({name:"bad.pdf",mimeType:"application/pdf",buffer:Buffer.from("bad")});
  await expect(page.getByRole("alert").first()).toBeVisible();
  await expect(merge).toBeEnabled();
  await page.getByRole("button",{name:"Remove document 2"}).click();
  await expect(merge).toBeDisabled();
});

test("PDF batch appends, compares actual output and downloads independent collision-safe PDFs",async({page})=>{
  await page.goto("/tools/pdf-compressor");
  const picker=page.getByLabel("PDF documents");
  await picker.setInputFiles(await pdf("sample.pdf",2));
  await expect(page.getByText("sample.pdf",{exact:true})).toBeVisible();
  await picker.setInputFiles(await pdf("sample.pdf",1));
  await expect(page.getByText("sample.pdf",{exact:true})).toHaveCount(2);
  await page.getByRole("radio",{name:"Structural Optimization"}).check();
  await page.getByRole("button",{name:"Compress PDF"}).click();
  await expect(page.getByRole("button",{name:"Download",exact:true})).toBeEnabled({timeout:30000});
  const slider=page.getByRole("slider",{name:"Comparison position"});
  await expect(slider).toHaveValue("50");
  await slider.press("Home");await expect(slider).toHaveValue("0");
  await slider.press("End");await expect(slider).toHaveValue("100");
  const plane=await page.locator(".comparison-layer").first().locator("..").boundingBox();
  expect(plane).toBeTruthy();
  const x=plane!.x+plane!.width/4,y=plane!.y+plane!.height/2;
  if(await page.evaluate(()=>navigator.maxTouchPoints>0))await page.touchscreen.tap(x,y);
  else await page.mouse.click(x,y);
  await expect(slider).toHaveValue("25");
  await page.getByRole("button",{name:"Next document"}).click();
  await expect(slider).toHaveValue("50");
  const zip=await download(page),entries=unzipSync(zip.bytes);
  expect(zip.name).toBe("compressed-pdfs.zip");
  expect(Object.keys(entries)).toEqual(["sample-compressed.pdf","sample-compressed (2).pdf"]);
  expect((await PDFDocument.load(entries["sample-compressed.pdf"])).getPageCount()).toBe(2);
  expect((await PDFDocument.load(entries["sample-compressed (2).pdf"])).getPageCount()).toBe(1);
  await page.getByRole("button",{name:"Remove sample.pdf"}).first().click();
  await expect(page.getByRole("button",{name:"Compress PDF"})).toBeEnabled();
  await expect(slider).toHaveCount(0);
});

test("invoice item fields align and logo stacks in a narrow workspace",async({page})=>{
  await page.setViewportSize({width:1920,height:1000});
  await page.goto("/tools/invoice-generator");
  await expect(page.getByText("Logo (optional)")).toBeVisible();
  const paper=await page.getByRole("combobox",{name:"Paper",exact:true}).boundingBox();
  const logo=await page.getByText("Logo (optional)").boundingBox();
  expect(logo!.x).toBeGreaterThan(paper!.x);
  await page.getByRole("tab",{name:"Items"}).click();
  const fields=await Promise.all([page.getByLabel("Description",{exact:true}).boundingBox(),
    page.getByLabel("Quantity",{exact:true}).boundingBox(),page.getByLabel("Unit price",{exact:true}).boundingBox()]);
  expect(Math.max(...fields.map(f=>f!.y))-Math.min(...fields.map(f=>f!.y))).toBeLessThan(2);
  await page.getByLabel("Description",{exact:true}).fill("First line\nSecond line");
  await page.setViewportSize({width:390,height:900});
  await page.getByRole("tab",{name:"Details"}).click();
  const narrowPaper=await page.getByRole("combobox",{name:"Paper",exact:true}).boundingBox();
  const narrowLogo=await page.getByText("Logo (optional)").boundingBox();
  expect(narrowLogo!.y).toBeGreaterThan(narrowPaper!.y);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);
});

test("PDF partial failure requires explicit successful download",async({page})=>{
  await page.addInitScript(()=>{
    const send=Worker.prototype.postMessage;
    Object.defineProperty(Worker.prototype,"postMessage",{value:function(this:Worker,message:{kind:string;files:File[]},...rest:unknown[]){
      if(message.kind==="compress"&&message.files[0].name==="fail.pdf")throw Error("Synthetic failure");
      Reflect.apply(send,this,[message,...rest]);
    }});
  });
  await page.goto("/tools/pdf-compressor");
  await page.getByLabel("PDF documents").setInputFiles([await pdf("ok.pdf"),await pdf("fail.pdf")]);
  await page.getByRole("radio",{name:"Structural Optimization"}).check();
  await page.getByRole("button",{name:"Compress PDF"}).click();
  await expect(page.getByText("Failed: Synthetic failure",{exact:true})).toBeVisible();
  const [file]=await Promise.all([page.waitForEvent("download"),page.getByRole("button",{name:"Download successful files"}).click()]);
  expect(file.suggestedFilename()).toBe("ok-compressed.pdf");
  expect((await PDFDocument.load(await readFile(await file.path()))).getPageCount()).toBe(1);
});

test("converter produces verified JPEG, PNG, WebP, embedded SVG and PNG ICO",async({page})=>{
  await page.goto("/tools/image-format-converter");
  await expect(page.getByRole("heading",{name:"Image Converter"})).toBeVisible();
  await page.getByLabel("Images",{exact:true}).setInputFiles(image);
  for(const [format,extension] of [["image/jpeg","jpg"],["image/png","png"],["image/webp","webp"],["image/svg+xml","svg"],["image/x-icon","ico"]]){
    await page.getByLabel("Output format").selectOption(format);
    await expect(page.getByLabel(/Target size|quality|Background/i)).toHaveCount(0);
    await page.getByRole("button",{name:"Convert",exact:true}).click();
    const result=await download(page);
    expect(result.name).toBe("alpha."+extension);
    if(extension==="svg"){
      const xml=result.bytes.toString();
      expect(xml).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="80" height="48"/);
      expect(xml).not.toMatch(/<script|https?:\/\/[^"]+.*href="https?:/);
      const payload=xml.match(/base64,([A-Za-z0-9+/=]+)/);
      expect(inspect(Buffer.from(payload![1],"base64"))).toMatchObject({mime:"image/png",w:80,h:48});
    }else if(extension==="ico"){
      expect(result.bytes.readUInt16LE(2)).toBe(1);expect(result.bytes.readUInt16LE(4)).toBe(1);
      expect(result.bytes[6]).toBe(0);expect(result.bytes[7]).toBe(0);
      expect(result.bytes.readUInt32LE(18)).toBe(22);
      expect(result.bytes.readUInt32LE(14)).toBe(result.bytes.length-22);
      expect(inspect(result.bytes.subarray(22))).toMatchObject({mime:"image/png",w:256,h:256});
      const alpha=await page.evaluate(async bytes=>{
        const bitmap=await createImageBitmap(new Blob([new Uint8Array(bytes)],{type:"image/png"}));
        const c=document.createElement("canvas");c.width=256;c.height=256;
        const ctx=c.getContext("2d")!;ctx.drawImage(bitmap,0,0);bitmap.close();
        return ctx.getImageData(0,0,1,1).data[3];
      },Array.from(result.bytes.subarray(22)));
      expect(alpha).toBe(0);
    }else expect(inspect(result.bytes)).toMatchObject({mime:format,w:80,h:48,orientation:1});
    await expect(page.getByRole("img",{name:"Converted image"})).toBeVisible();
  }
});

test("image append preserves prior work and resize comparison uses actual dimensions",async({page})=>{
  await page.goto("/tools/image-resizer");
  const picker=page.getByLabel("Images",{exact:true});
  await picker.setInputFiles(image);
  await page.getByRole("button",{name:"Resize",exact:true}).waitFor();
  await picker.setInputFiles({name:"bad.png",mimeType:"image/png",buffer:Buffer.from("bad")});
  await expect(page.getByText(/bad.png.*Malformed/)).toBeVisible();
  await picker.setInputFiles("tests/fixtures/batch3/alpha.webp");
  await page.getByRole("radio",{name:"Percentage"}).check();
  await page.getByRole("button",{name:"Resize",exact:true}).click();
  await expect(page.getByRole("button",{name:"Download",exact:true})).toBeEnabled();
  await expect(page.getByRole("slider",{name:"Comparison position"})).toBeVisible();
  const zip=unzipSync((await download(page)).bytes);
  expect(Object.keys(zip)).toHaveLength(2);
  expect(inspect(zip["alpha.png"])).toMatchObject({w:40,h:24});
  await page.getByRole("button",{name:"Next image"}).click();
  await expect(page.getByText(/2 of 2/)).toBeVisible();
  await page.getByRole("button",{name:"Remove alpha.webp"}).click();
  await expect(page.getByRole("button",{name:"Resize",exact:true})).toBeEnabled();
  await expect(page.getByRole("slider",{name:"Comparison position"})).toHaveCount(0);
});

test("converter composites transparent JPEG over white and preserves PNG alpha",async({page})=>{
  await page.goto("/tools/image-format-converter");
  const data=await page.evaluate(()=>{
    const canvas=document.createElement("canvas");canvas.width=80;canvas.height=48;
    return canvas.toDataURL("image/png").split(",")[1];
  });
  await page.getByLabel("Images",{exact:true}).setInputFiles({name:"transparent.png",mimeType:"image/png",buffer:Buffer.from(data,"base64")});
  for(const [format,expected] of [["image/jpeg",[255,255,255,255]],["image/png",[0,0,0,0]]] as const){
    await page.getByLabel("Output format").selectOption(format);
    await page.getByRole("button",{name:"Convert",exact:true}).click();
    const {bytes}=await download(page);
    const pixel=await page.evaluate(async({data,format})=>{
      const bitmap=await createImageBitmap(new Blob([new Uint8Array(data)],{type:format}));
      const canvas=document.createElement("canvas");canvas.width=bitmap.width;canvas.height=bitmap.height;
      const ctx=canvas.getContext("2d")!;ctx.drawImage(bitmap,0,0);bitmap.close();
      return [...ctx.getImageData(0,0,1,1).data];
    },{data:Array.from(bytes),format});
    expect(pixel).toEqual(expected);
  }
});
