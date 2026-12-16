import { expect, test } from "@playwright/test";
import { PDFDocument } from "pdf-lib";

test("clearing a pending PDF inspection cannot restore the old source",async({page})=>{
  await page.addInitScript(()=>{
    const send=Worker.prototype.postMessage;
    Object.defineProperty(Worker.prototype,"postMessage",{value:function(this:Worker,message:unknown,...rest:unknown[]){
      const task=message as {kind?:string};
      if(task?.kind==="inspect"){
        window.setTimeout(()=>{try{Reflect.apply(send,this,[message,...rest]);}catch{/* The cancelled worker may already be terminated. */}},1500);
      }else Reflect.apply(send,this,[message,...rest]);
    }});
  });
  const doc=await PDFDocument.create();doc.addPage().drawText("Old source");
  const old={name:"old.pdf",mimeType:"application/pdf",buffer:Buffer.from(await doc.save())};
  const next={...old,name:"new.pdf"};
  await page.goto("/tools/pdf-splitter");
  await page.getByLabel("PDF document").setInputFiles(old);
  await expect(page.getByRole("button",{name:"Cancel",exact:true})).toBeVisible();
  page.once("dialog",dialog=>dialog.accept());
  await page.getByRole("button",{name:"Clear",exact:true}).click();
  await page.getByLabel("PDF document").setInputFiles(next);
  await expect(page.getByText(/new.pdf ·/)).toBeVisible();
  await expect(page.getByText(/old.pdf ·/)).toHaveCount(0);
  await expect(page.getByRole("button",{name:"Split and Download"})).toBeEnabled();
});

test("page thumbnails support keyboard selection",async({page})=>{
  const doc=await PDFDocument.create();doc.addPage();doc.addPage();
  await page.goto("/tools/pdf-to-image-converter");
  await page.getByLabel("PDF document").setInputFiles({name:"pages.pdf",mimeType:"application/pdf",buffer:Buffer.from(await doc.save())});
  const first=page.getByRole("button",{name:"Select page 1"}),second=page.getByRole("button",{name:"Select page 2"});
  await first.focus();await page.keyboard.press("Space");
  await expect(first).toHaveAttribute("aria-pressed","false");
  await second.focus();await page.keyboard.press("Enter");
  await expect(page.getByRole("button",{name:"Convert and Download"})).toBeDisabled();
});

