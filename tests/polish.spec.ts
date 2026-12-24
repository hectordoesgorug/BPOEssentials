import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { unzipSync } from "fflate";
import { inspect } from "../src/lib/batch3/image-format";

async function navigate(page:Page,name:string){
  const link=page.getByRole("link",{name,exact:true});
  if(!await link.isVisible())await page.getByRole("button",{name:"Open navigation"}).click();
  await link.click();
}
test("template categories expand independently and search includes custom categories",async({page})=>{
  await page.goto("/tools/communication-templates");
  const email=page.getByRole("button",{name:/^Email ·/});
  const chat=page.getByRole("button",{name:/^Live Chat ·/});
  await expect(email).toHaveAttribute("aria-expanded","false");
  await expect(chat).toHaveAttribute("aria-expanded","false");
  await expect(page.getByText("Select a template to preview it.")).toBeVisible();
  await email.click();
  await chat.click();
  await expect(chat).toHaveAttribute("aria-expanded","true");
  await expect(email).toHaveAttribute("aria-expanded","true");
  await page.getByRole("button",{name:"New template",exact:true}).click();
  await page.getByLabel("Title",{exact:true}).fill("Custom dispatch");
  await page.getByLabel("Category",{exact:true}).fill("Dispatch");
  await page.getByLabel("Template body").fill("Hello {{name}}");
  await page.getByRole("button",{name:"Save template"}).click();
  await page.getByLabel("Search templates").fill("dispatch");
  await expect(page.getByRole("button",{name:"Dispatch · 1"})).toHaveAttribute("aria-expanded","true");
  await page.getByRole("button",{name:"Custom dispatch",exact:true}).click();
  await page.getByLabel("name",{exact:true}).fill("Sam");
  await expect(page.locator("output").last()).toHaveText("Hello Sam");
});

test("metric cards use independent rows and retain results",async({page},info)=>{
  await page.goto("/tools/performance-metrics-calculator");
  const cards=page.locator("main details");
  await expect(cards.first()).toBeVisible();
  const first=await cards.nth(0).boundingBox(),second=await cards.nth(1).boundingBox();
  if(info.project.name==="desktop"){
    expect(first?.y).toBe(second?.y);
    await cards.nth(0).locator("summary").click();
    const expanded=await cards.nth(0).boundingBox(),collapsed=await cards.nth(1).boundingBox();
    expect(expanded!.height).toBeGreaterThan(collapsed!.height);
  }else if(info.project.name==="mobile"){
    expect(second!.y).toBeGreaterThan(first!.y);
  }
});

test("clearing an invoice invalidates pending preview and keeps the hours session",async({page})=>{
  await page.goto("/tools/work-hours-calculator");
  await page.getByRole("button",{name:"Calculate",exact:true}).click();
  await navigate(page,"Invoice Generator");
  await page.getByLabel("Invoice number").fill("INV-TEST");
  await page.getByLabel("Issue date").fill("2026-12-16");
  await page.getByLabel("Due date").fill("2026-12-31");
  await page.locator("#issuer-name").fill("Issuer");
  await page.locator("#client-name").fill("Client");
  await page.getByRole("tab",{name:"Items"}).click();
  await page.getByLabel("Description").fill("Services");
  await expect(page.getByText("Preparing preview…")).toBeVisible();
  await page.getByRole("button",{name:"Reset",exact:true}).click();
  await page.getByRole("button",{name:"Confirm Reset"}).click();
  await expect(page.getByLabel("Invoice number")).toHaveValue("");
  await page.waitForTimeout(800);
  await expect(page.getByRole("button",{name:"Download invoice"})).toHaveCount(0);
  await page.getByRole("tab",{name:"Items"}).click();
  await expect(page.getByRole("button",{name:"Total hours"})).toBeVisible();
});

test("compressor converts transparent pixels to JPEG background and requires consent for missed PNG targets",async({page})=>{
  await page.goto("/tools/image-compressor");
  const png=await page.evaluate(()=>{
    const canvas=document.createElement("canvas");canvas.width=64;canvas.height=64;
    return canvas.toDataURL("image/png").split(",")[1];
  });
  await page.getByLabel("Images",{exact:true}).setInputFiles({name:"transparent.png",mimeType:"image/png",buffer:Buffer.from(png,"base64")});
  await page.getByLabel("Output format").selectOption("image/jpeg");
  await page.getByLabel("Background").fill("#ff0000");
  await page.getByRole("button",{name:"Compress",exact:true}).click();
  const downloadPromise=page.waitForEvent("download");
  await page.getByRole("button",{name:"Download",exact:true}).click();
  const bytes=await readFile(await (await downloadPromise).path());
  const pixel=await page.evaluate(async data=>{
    const bitmap=await createImageBitmap(new Blob([Uint8Array.from(atob(data),char=>char.charCodeAt(0))],{type:"image/jpeg"}));
    const canvas=document.createElement("canvas");canvas.width=bitmap.width;canvas.height=bitmap.height;
    const ctx=canvas.getContext("2d")!;ctx.drawImage(bitmap,0,0);bitmap.close();
    return [...ctx.getImageData(0,0,1,1).data];
  },bytes.toString("base64"));
  expect(pixel[0]).toBeGreaterThan(240);
  expect(pixel[1]).toBeLessThan(15);
  await page.getByLabel("Output format").selectOption("image/png");
  await page.getByLabel("Target size in KiB (optional)").fill("0.01");
  await page.getByRole("button",{name:"Compress",exact:true}).click();
  await expect(page.getByText("Target missed")).toBeVisible();
  await expect(page.getByRole("button",{name:"Download",exact:true})).toBeDisabled();
  await page.getByLabel(/Accept the smallest/).check();
  await expect(page.getByRole("button",{name:"Download",exact:true})).toBeEnabled();
});

test("segmented selectors support arrow keys and retain their values",async({page})=>{
  await page.goto("/tools/url-encoder-decoder");
  const encode=page.getByRole("radio",{name:"Encode"});
  await encode.focus();await encode.press("ArrowRight");
  await expect(page.getByRole("radio",{name:"Decode"})).toBeChecked();
  await page.getByRole("radio",{name:"Component"}).focus();
  await page.getByRole("radio",{name:"Component"}).press("ArrowRight");
  await expect(page.getByRole("radio",{name:"Complete URI"})).toBeChecked();
  await page.goto("/tools/invoice-generator");
  await page.getByRole("tab",{name:"Details"}).focus();
  await page.getByRole("tab",{name:"Details"}).press("ArrowRight");
  await expect(page.getByRole("tab",{name:"Items"})).toBeFocused();
});

test("compressor preserves original formats and dimensions for a reachable target",async({page})=>{
  await page.goto("/tools/image-compressor");
  await page.getByLabel("Images",{exact:true}).setInputFiles(["alpha.png","o6.jpg","alpha.webp"].map(name=>"tests/fixtures/batch3/"+name));
  await expect(page.getByLabel("Output format")).toHaveValue("image/webp");
  await page.getByLabel("Output format").selectOption("");
  await page.getByLabel("Target size in KiB (optional)").fill("500");
  await page.getByRole("button",{name:"Compress",exact:true}).click();
  await expect(page.getByText("Target achieved").filter({visible:true})).toHaveCount(3);
  const download=page.waitForEvent("download");
  await page.getByRole("button",{name:"Download",exact:true}).click();
  const entries=unzipSync(await readFile(await (await download).path()));
  expect(inspect(entries["alpha.png"])).toMatchObject({mime:"image/png",w:80,h:48});
  expect(inspect(entries["o6.jpg"])).toMatchObject({mime:"image/jpeg"});
  expect(inspect(entries["alpha.webp"])).toMatchObject({mime:"image/webp",w:80,h:48});
  const bytes=Buffer.from(entries["alpha.png"]).toString("base64");
  const alpha=await page.evaluate(async data=>{
    const bitmap=await createImageBitmap(new Blob([Uint8Array.from(atob(data),char=>char.charCodeAt(0))],{type:"image/png"}));
    const canvas=document.createElement("canvas");canvas.width=bitmap.width;canvas.height=bitmap.height;
    const ctx=canvas.getContext("2d")!;ctx.drawImage(bitmap,0,0);bitmap.close();
    return ctx.getImageData(0,0,canvas.width,canvas.height).data.filter((_,index)=>index%4===3).some(value=>value<255);
  },bytes);
  expect(alpha).toBe(true);
});
