import { test, expect } from "@playwright/test";

test("text panes align when displayed side by side", async ({ page }) => {
  await page.goto("/tools/markdown-editor");
  const source=page.getByLabel("Markdown source"), preview=page.locator(".batch1-preview-pane");
  await expect(page.getByRole("heading",{name:"Text",exact:true})).toHaveCount(0);
  await source.fill("# Example\n\n"+"A line of text.\n\n".repeat(40));
  if(await page.evaluate(()=>matchMedia("(min-width: 64rem)").matches)){
    const a=await source.boundingBox(), b=await preview.boundingBox();
    expect(Math.abs(a!.y-b!.y)).toBeLessThanOrEqual(1);
    expect(Math.abs(a!.y+a!.height-b!.y-b!.height)).toBeLessThanOrEqual(1);
  }
  await page.goto("/tools/stylized-text");
  const input=page.getByLabel("Text",{exact:true}), result=page.getByLabel("Styled result");
  await page.getByLabel("Text style").selectOption("Bold");
  if(await page.evaluate(()=>matchMedia("(min-width: 48rem)").matches)){
    const a=await input.boundingBox(), b=await result.boundingBox();
    expect(Math.abs(a!.y-b!.y)).toBeLessThanOrEqual(1);
  }
});

test("form ribbons retain keyboard navigation and entered values", async ({ page }) => {
  await page.goto("/tools/shift-handoff-generator");
  await page.getByLabel("Prepared By").fill("Alex");
  const details=page.getByRole("tab",{name:"Shift Details"});
  await details.focus();await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab",{name:"Handover Information"})).toBeFocused();
  await page.getByLabel("Completed Tasks").fill("Closed tickets");
  await page.keyboard.press("Shift+Tab");await details.click();
  await expect(page.getByLabel("Prepared By")).toHaveValue("Alex");
  await expect(details).toHaveAttribute("aria-selected","true");
  await page.goto("/tools/invoice-generator");
  await page.getByLabel("Invoice number").fill("INV-123");
  const invoiceDetails=page.getByRole("tab",{name:"Details",exact:true});
  await invoiceDetails.focus();await page.keyboard.press("End");
  await expect(page.getByRole("tab",{name:"Payment & notes"})).toBeFocused();
  await page.keyboard.press("Home");
  await expect(page.getByLabel("Invoice number")).toHaveValue("INV-123");
});
