import { test, expect } from "@playwright/test";
import { PDFDocument } from "pdf-lib";
import { styles, stylize } from "../src/lib/batch1/stylize";

test("Markdown download menu and pane scrolling adapt to available space",async({page})=>{
  await page.goto("/tools/markdown-editor");
  const source=page.getByLabel("Markdown source");
  await source.fill(Array.from({length:100},(_,i)=>"# Heading "+i+"\n\n"+("Text with **formatting**. ".repeat(i%4+2))).join("\n\n"));
  const preview=page.locator(".batch1-preview-pane");
  const button=page.getByRole("button",{name:"Download format"});
  await button.focus();await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("menuitem",{name:"TXT"})).toBeFocused();
  await page.keyboard.press("End");
  await expect(page.getByRole("menuitem",{name:"DOCX"})).toBeFocused();
  const menu=page.getByRole("menu",{name:"Download formats"}), bounds=await menu.boundingBox();
  const viewport=page.viewportSize()!;
  expect(bounds!.x).toBeGreaterThanOrEqual(0);expect(bounds!.x+bounds!.width).toBeLessThanOrEqual(viewport.width);
  await page.keyboard.press("Escape");await expect(button).toBeFocused();
  for(const format of ["TXT","MD"]){
    await button.click();const pending=page.waitForEvent("download");
    await page.getByRole("menuitem",{name:format}).click();
    expect((await pending).suggestedFilename()).toBe("document."+format.toLowerCase());
  }
  const sideBySide=await page.evaluate(()=>matchMedia("(min-width:64rem)").matches);
  const ratio=async(locator:typeof source)=>locator.evaluate(el=>el.scrollTop/(el.scrollHeight-el.clientHeight));
  await source.evaluate(el=>{el.scrollTop=(el.scrollHeight-el.clientHeight)*.6;});
  if(sideBySide){
    await expect.poll(async()=>Math.abs(await ratio(source)-await ratio(preview))).toBeLessThan(.025);
    await preview.evaluate(el=>{el.scrollTop=(el.scrollHeight-el.clientHeight)*.25;});
    await expect.poll(async()=>Math.abs(await ratio(source)-await ratio(preview))).toBeLessThan(.025);
  }else expect(await preview.evaluate(el=>el.scrollTop)).toBe(0);
});

test("styled options remain accessible and copy transformed text",async({page})=>{
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,"clipboard",{value:{writeText:async(v:string)=>{(window as Window & {copied?:string}).copied=v;}}});
  });
  await page.goto("/tools/stylized-text");
  const select=page.getByLabel("Text style");
  await expect(select).toHaveValue("");
  await expect(select.locator("option")).toHaveCount(29);
  for(const name of styles){
    await select.selectOption(name);
    await expect(select.getByRole("option",{name,exact:true})).toHaveText(stylize(name,name));
  }
  await page.getByLabel("Text",{exact:true}).fill("Hello");
  await select.selectOption("Bold");
  await page.getByRole("button",{name:"Copy",exact:true}).click();
  expect(await page.evaluate(()=>(window as Window & {copied?:string}).copied)).toBe("𝐇𝐞𝐥𝐥𝐨");
  await page.getByRole("button",{name:"Clear",exact:true}).click();
  await expect(page.getByLabel("Styled result")).toHaveValue("");
});

test("scale and converter copy exact values without moving controls",async({page})=>{
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,"clipboard",{value:{writeText:async(v:string)=>{(window as Window & {copied?:string}).copied=v;}}});
  });
  await page.goto("/tools/color-picker");
  await page.getByRole("button",{name:"Scale",exact:true}).click();
  const swatch=page.getByRole("button",{name:/Copy scale step 500 /});
  const name=await swatch.getAttribute("aria-label");
  await swatch.focus();
  await expect(swatch.locator("..").locator(".batch1-scale-tooltip")).toBeVisible();
  await expect(swatch.locator("..").locator(".batch1-scale-tooltip")).toHaveText(name!.split(" ").at(-1)!);
  await swatch.click();
  expect(await page.evaluate(()=>(window as Window & {copied?:string}).copied)).toBe(name?.split(" ").at(-1));
  await page.getByRole("button",{name:"Palette generator"}).click();
  await page.getByRole("button",{name:"Lock color 1"}).click();
  await page.getByRole("button",{name:"Copy color 1"}).click();
  await expect(page.getByRole("button",{name:"Unlock color 1"})).toHaveAttribute("aria-pressed","true");
  await page.goto("/tools/unit-converter");
  await page.getByLabel("From",{exact:true}).selectOption("km");
  await page.getByLabel("To",{exact:true}).selectOption("m");
  await page.getByLabel("Source value").fill("1234");
  const copy=page.getByRole("button",{name:"Copy converted result"});
  await copy.scrollIntoViewIfNeeded();const before=await copy.boundingBox();
  await copy.click();expect(await page.evaluate(()=>(window as Window & {copied?:string}).copied)).toBe("1234000");
  expect(await copy.boundingBox()).toEqual(before);
  await page.getByRole("button",{name:"Swap units"}).click();
  await expect(page.getByLabel("Source value")).toHaveValue("1234000");
});

test("handoff retains both pages and prints only the current report",async({page,browserName})=>{
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,"clipboard",{value:{writeText:async(v:string)=>{
      const state=window as Window & {copied?:string;clipboardBlocked?:boolean};
      if(state.clipboardBlocked)throw Error("Blocked");state.copied=v;
    }}});
    window.print=()=>{(window as Window & {printed?:boolean}).printed=true;};
  });
  await page.goto("/tools/shift-handoff-generator");
  await expect(page.getByRole("button",{name:"Print"})).toBeDisabled();
  await page.getByLabel("Prepared By").fill("Alex");
  await page.getByRole("button",{name:"Email Format"}).click();
  expect(await page.evaluate(()=>(window as Window & {copied?:string}).copied)).toBe(
    "Dear team,\n\nPlease find below the shift handover note.\n\nShift Details\nPrepared By: Alex\n\nKind regards,\nAlex");
  await page.getByRole("tab",{name:"Handover Information"}).click();
  await page.getByLabel("Responsible Person").fill("Sam");
  const long=Array.from({length:110},(_,i)=>"Follow-up "+i+" with details.").join("\n");
  await page.getByLabel("Completed Tasks").fill(long);
  await page.getByRole("button",{name:"Email Format"}).click();
  const email=await page.evaluate(()=>(window as Window & {copied?:string}).copied);
  expect(email).toContain("Dear Sam,\n\nPlease find below the shift handover note.");
  expect(email).toContain("Prepared By: Alex");
  expect(email).toContain("Kind regards,\nAlex");
  expect(email).not.toContain("Pending Tasks:");
  await page.evaluate(()=>{(window as Window & {clipboardBlocked?:boolean}).clipboardBlocked=true;});
  await page.getByRole("button",{name:"Copy",exact:true}).click();
  await expect(page.getByText("Copy blocked. Check clipboard permissions and try again.")).toBeVisible();
  await page.getByRole("tab",{name:"Shift Details"}).click();
  await expect(page.getByLabel("Prepared By")).toHaveValue("Alex");
  await page.getByRole("button",{name:"Print"}).click();
  expect(await page.evaluate(()=>(window as Window & {printed?:boolean}).printed)).toBe(true);
  await page.emulateMedia({media:"print"});
  await expect(page.locator(".handoff-print")).toBeVisible();
  await expect(page.locator("footer")).toBeHidden();
  await expect(page.locator(".handoff-print footer")).toHaveCount(0);
  await expect(page.getByRole("banner")).toBeHidden();
  if(browserName==="chromium"){
    const pdf=await PDFDocument.load(await page.pdf({preferCSSPageSize:true}));
    expect(pdf.getPageCount()).toBeGreaterThan(1);
  }
  await page.evaluate(()=>window.dispatchEvent(new Event("afterprint")));
  await page.emulateMedia({media:"screen"});
  await expect(page.getByLabel("Prepared By")).toHaveValue("Alex");
});
