import { expect, test } from "@playwright/test";
import { tools } from "../src/lib/tools";
import { PDFDocument, PDFName } from "pdf-lib";

test("Home, Favorites and Notes retain their content caps",async({page})=>{
  await page.setViewportSize({width:1920,height:900});await page.goto("/");
  const main=page.locator("main#content");
  await expect.poll(()=>main.evaluate(el=>el.getBoundingClientRect().width)).toBe(1440);
  await page.getByRole("button",{name:"Collapse sidebar"}).click();
  await expect.poll(()=>main.evaluate(el=>el.getBoundingClientRect().width)).toBe(1440);
  await page.getByRole("navigation",{name:"Main"}).getByRole("link",{name:"Favorites"}).click();
  await expect.poll(()=>main.evaluate(el=>el.getBoundingClientRect().width)).toBe(1024);
  await page.getByRole("button",{name:"Expand sidebar"}).click();
  await page.goto("/tools/notes");
  await expect.poll(()=>main.evaluate(el=>{
    const box=el.getBoundingClientRect(), sidebar=document.querySelector("#sidebar")!.getBoundingClientRect();
    const style=getComputedStyle(el);
    return {width:box.width,available:document.documentElement.clientWidth-sidebar.right,
      left:box.left===sidebar.right,right:box.right===document.documentElement.clientWidth,
      padding:[style.paddingLeft,style.paddingRight]};
  })).toEqual({width:1024,available:1680,left:false,right:false,padding:["56px","56px"]});
});

test("directory uses available content width for its columns",async({page})=>{
  await page.setViewportSize({width:1600,height:900});await page.goto("/");
  const grid=page.locator(".category-grid");
  const columns=()=>grid.evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(" ").length);
  await expect.poll(columns).toBe(3);
  await page.setViewportSize({width:1050,height:900});await expect.poll(columns).toBe(2);
  await page.setViewportSize({width:390,height:800});await expect.poll(columns).toBe(1);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);
});

test("categories expand independently and retain state while opening the current tool",async({page})=>{
  await page.setViewportSize({width:1280,height:900});await page.goto("/");
  const nav=page.getByRole("navigation",{name:"Main"});
  const text=nav.getByRole("button",{name:/Text Utilities/}),pdf=nav.getByRole("button",{name:/PDF Utilities/});
  await text.press("Enter");await pdf.press("Space");
  await expect(text).toHaveAttribute("aria-expanded","true");await expect(pdf).toHaveAttribute("aria-expanded","true");
  await text.press("Enter");
  await expect(nav.getByRole("link",{name:"Text Cleaner"})).toHaveCount(0);
  await nav.getByRole("link",{name:"Sign PDF"}).click();
  await expect(nav.getByRole("link",{name:"Sign PDF"})).toHaveAttribute("aria-current","page");
  await nav.getByRole("link",{name:"Home"}).click();
  await expect(pdf).toHaveAttribute("aria-expanded","true");
  await nav.getByRole("link",{name:"Favorites"}).click();
  await expect(pdf).toHaveAttribute("aria-expanded","true");
  await page.goto("/tools/notes");
  await expect(nav.getByRole("button",{name:/Productivity/})).toHaveAttribute("aria-expanded","true");
  await expect(nav.getByRole("link",{name:"Notes"})).toHaveAttribute("aria-current","page");
  while(await nav.locator('button[aria-expanded="false"]').count())await nav.locator('button[aria-expanded="false"]').first().click();
  const routes=await nav.locator('a[href^="/tools/"]').evaluateAll(links=>links.map(a=>a.getAttribute("href")).sort());
  expect(routes).toEqual(tools.filter(t=>t.available).map(t=>t.route).sort());
});

test("compact categories open the sidebar and mobile categories close the drawer on selection",async({page})=>{
  await page.setViewportSize({width:1280,height:900});await page.goto("/");
  await page.getByRole("button",{name:"Collapse sidebar"}).click();
  await page.getByRole("navigation",{name:"Main"}).getByRole("button",{name:"PDF Utilities"}).click();
  await expect(page.getByRole("button",{name:"Collapse sidebar"})).toBeVisible();
  await expect(page.getByRole("navigation",{name:"Main"}).getByRole("button",{name:/PDF Utilities/})).toHaveAttribute("aria-expanded","true");
  await page.setViewportSize({width:390,height:800});
  await page.getByRole("button",{name:"Open navigation"}).click();
  const dialog=page.getByRole("dialog",{name:"Navigation"});
  await dialog.getByRole("button",{name:/PDF Utilities/}).click();
  await dialog.getByRole("button",{name:/PDF Utilities/}).click();
  await dialog.getByRole("link",{name:"Sign PDF"}).click();
  await expect(dialog).toBeHidden();await expect(page).toHaveURL(/pdf-signature-placement/);
});

test("notes preview follows selection and preserves drafts",async({page})=>{
  await page.goto("/tools/notes");
  await expect(page.getByRole("heading",{name:"No notes yet"})).toBeVisible();
  await page.getByRole("button",{name:"New note"}).click();
  await page.getByLabel("Note title").fill("Example");
  await expect(page.getByRole("heading",{name:"No notes yet"})).toHaveCount(0);
  await expect(page.getByRole("button",{name:"Save now"})).toHaveCount(0);
  await expect(page.getByRole("button",{name:"Back to notes"})).toBeEnabled();
  await page.getByRole("button",{name:"Back to notes"}).click();
  await expect(page.getByRole("heading",{name:"No note selected"})).toBeVisible();
  await page.getByRole("button",{name:/Example/}).click();
  const remove = page.getByRole("button",{name:"Delete note"});
  await remove.click();
  await page.keyboard.press("Escape");
  await expect(remove).toBeVisible();
  await remove.click();
  await page.getByRole("button",{name:"Confirm Delete"}).click();
  await expect(page.getByRole("heading",{name:"No notes yet"})).toBeVisible();
});

test("signing preview is present before loading and after clearing",async({page})=>{
  await page.goto("/tools/pdf-signature-placement");
  await expect(page.getByRole("heading",{name:"No PDF loaded"})).toBeVisible();
  await page.getByLabel("PDF document").setInputFiles("tests/fixtures/batch3/office-a.pdf");
  await expect(page.getByRole("heading",{name:"No PDF loaded"})).toHaveCount(0);
  page.once("dialog",d=>d.accept());
  await page.getByRole("button",{name:"Clear",exact:true}).click();
  await expect(page.getByRole("heading",{name:"No PDF loaded"})).toBeVisible();
  await expect(page.getByLabel(/Placement surface/)).toHaveCount(0);
});

test("unavailable note storage has its own state",async({page})=>{
  await page.addInitScript(()=>{IDBFactory.prototype.open=()=>{throw Error("Storage blocked");};});
  await page.goto("/tools/notes");
  await expect(page.getByRole("status").filter({hasText:"Storage unavailable."})).toBeVisible();
  await expect(page.getByRole("heading",{name:"No notes yet"})).toHaveCount(0);
  await expect(page.getByRole("button",{name:"New note"})).toBeDisabled();
});

test("signing warnings follow the preview and gate download",async({page})=>{
  await page.goto("/tools/pdf-signature-placement");
  const doc=await PDFDocument.create();doc.addPage();const ctx=doc.context;
  doc.catalog.set(PDFName.of("Outlines"),ctx.register(ctx.obj({Type:"Outlines",Count:0})));
  await page.getByLabel("PDF document").setInputFiles({name:"warning.pdf",mimeType:"application/pdf",buffer:Buffer.from(await doc.save())});
  await expect(page.getByRole("button",{name:"Add Placement"})).toBeEnabled();
  const warning=page.getByRole("region",{name:"PDF compatibility warning"});
  await expect(warning).toBeVisible();
  const preview=page.getByLabel("Preview of page 1");
  await expect(preview).toBeVisible();
  expect(await preview.evaluate((el,other)=>Boolean(el.compareDocumentPosition(other)&Node.DOCUMENT_POSITION_FOLLOWING),await warning.elementHandle())).toBe(true);
  await expect(page.getByRole("button",{name:"Download signed PDF"})).toBeDisabled();
  await expect(page.getByLabel(/Horizontal position|Vertical position/)).toHaveCount(0);
});
