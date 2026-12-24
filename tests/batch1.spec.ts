import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { unzipSync, strFromU8 } from "fflate";
import { PDFDocument } from "pdf-lib";

test("Markdown previews safely and exports real documents",async({page})=>{
  await page.goto("/tools/markdown-editor");
  const source=page.getByLabel("Markdown source");
  await source.fill("# Report\n\n**Hello** world\n\n- [x] Done\n\n| A | B |\n| --- | --- |\n| 1 | 2 |\n\n![alt](https://example.com/image)\n\n<script>alert(1)</script>");
  await expect(page.locator(".markdown-preview strong")).toHaveText("Hello");
  await expect(page.locator(".markdown-preview img, .markdown-preview script")).toHaveCount(0);
  await expect(page.locator(".markdown-preview table")).toBeVisible();
  for(const format of ["PDF","DOCX"]){
    await page.getByRole("button",{name:"Download format"}).click();
    const pending=page.waitForEvent("download");
    await page.getByRole("menuitem",{name:format,exact:true}).click();
    const file=await pending, bytes=await readFile((await file.path())!);
    if(format==="PDF")expect((await PDFDocument.load(bytes)).getPageCount()).toBeGreaterThan(0);
    else{
      const zip=unzipSync(bytes);
      expect(strFromU8(zip["word/document.xml"])).toContain("Hello");
      expect(strFromU8(zip["word/document.xml"])).toContain("w:tbl");
    }
  }
  await source.fill("Keep this");
  await page.getByLabel("Upload text").setInputFiles({name:"bad.md",mimeType:"text/plain",buffer:Buffer.from([0xff])});
  await expect(page.getByText(/Could not read UTF-8/)).toBeVisible();
  await expect(source).toHaveValue("Keep this");
  await page.getByRole("button",{name:"More formatting"}).click();
  await page.getByRole("button",{name:"Heading 3",exact:true}).click();
  await expect(source).toHaveValue(/### Heading/);
});

test("text tools generate and reset",async({page})=>{
  await page.goto("/tools/stylized-text");
  await page.getByLabel("Text",{exact:true}).fill("Hello 🙂");
  await expect(page.getByLabel("Styled result")).toHaveValue("");
  await page.getByLabel("Text style").selectOption("Bold");
  await expect(page.getByLabel("Styled result")).toHaveValue("𝐇𝐞𝐥𝐥𝐨 🙂");
  await page.goto("/tools/lorem-ipsum-generator");
  await expect(page.getByText(/^Lorem ipsum dolor sit amet/)).toBeVisible();
  await page.getByRole("radio",{name:"Words"}).check();
  await page.getByLabel("Count").fill("5");
  await expect(page.locator("pre")).toContainText("Lorem ipsum");
});

test("unit conversions and shift handoff update live",async({page})=>{
  await page.goto("/tools/unit-converter");
  await page.getByRole("button",{name:"Temperature",exact:true}).click();
  await page.getByLabel("Source value").fill("0");
  await expect(page.getByText("32",{exact:true}).first()).toBeVisible();
  await page.getByRole("button",{name:"Number Base"}).click();
  await page.getByLabel("Source value").fill("255");
  await expect(page.getByText("11111111",{exact:true})).toBeVisible();
  await page.goto("/tools/shift-handoff-generator");
  await page.getByRole("tab",{name:"Handover Information"}).click();
  await page.getByLabel("Completed Tasks").fill("Closed tickets");
  await expect(page.getByRole("article").getByText("Closed tickets",{exact:true})).toBeVisible();
  await expect(page.getByRole("heading",{name:"Pending Tasks"})).toHaveCount(0);
  await page.getByRole("button",{name:"Reset",exact:true}).click();
  await page.getByRole("button",{name:"Confirm Reset"}).click();
  await page.getByRole("tab",{name:"Handover Information"}).click();
  await expect(page.getByLabel("Completed Tasks")).toHaveValue("");
});

test("color modes preserve locked colors and validate hex",async({page})=>{
  await page.goto("/tools/color-picker");
  await page.getByLabel("Hex color").fill("#ff0000");
  await expect(page.getByText("rgb(255, 0, 0)")).toBeVisible();
  await page.getByLabel("Hex color").fill("invalid");
  await expect(page.getByText("Enter a valid hexadecimal color.")).toBeVisible();
  await page.getByRole("button",{name:"Palette generator"}).click();
  const lock=page.getByRole("button",{name:"Lock color 1"});
  const color=await lock.locator("..").innerText();
  await lock.click();
  await page.getByRole("button",{name:"Generate",exact:true}).click();
  await expect(page.getByRole("button",{name:"Unlock color 1"}).locator("..")).toHaveText(color);
});

test("invoice form precedes preview in reading order",async({page})=>{
  await page.goto("/tools/invoice-generator");
  const form=page.getByRole("tablist",{name:"Invoice editor"});
  const preview=page.getByRole("heading",{name:"Invoice preview"});
  await expect(form).toBeVisible();
  await expect(preview).toBeVisible();
  expect(await form.evaluate((el,heading)=>!!(el.compareDocumentPosition(heading!) & Node.DOCUMENT_POSITION_FOLLOWING),await preview.elementHandle())).toBe(true);
  const a=await form.boundingBox(), b=await preview.boundingBox();
  expect(a&&b&&(b.x>a.x||b.y>a.y)).toBeTruthy();
});

test("Notes retains source when previewing extended formatting",async({page})=>{
  await page.goto("/tools/notes");
  await page.getByRole("button",{name:"New note"}).click();
  const body=page.getByLabel("Note body");
  await body.fill("Important");
  await body.evaluate((el:HTMLTextAreaElement)=>el.setSelectionRange(0,9));
  await page.getByRole("button",{name:"More formatting"}).click();
  await page.getByRole("button",{name:"Highlight"}).click();
  await expect(body).toHaveValue("==Important==");
  await page.getByRole("button",{name:"Preview",exact:true}).click();
  await expect(page.getByLabel("Formatted note preview").locator("mark")).toHaveText("Important");
  await page.getByRole("button",{name:"Edit note"}).click();
  await expect(body).toHaveValue("==Important==");
});
