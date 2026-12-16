import { test, expect, type Page } from "@playwright/test";
import { ready } from "./storage";
import path from "node:path";
import { readFile } from "node:fs/promises";
import { PDFDocument } from "pdf-lib";

async function navigate(page: Page, name: string) {
  const link = page.getByRole("link", { name, exact: true });
  if (!await link.isVisible()) await page.getByRole("button", { name: "Open navigation" }).click();
  await link.click();
}

test("note markers preview safely and survive reload", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", { value: { writeText: async (text: string) => {
      (window as Window & { copiedNote?: string }).copiedNote = text;
    } } });
  });
  await page.goto("/tools/notes");
  await ready(page);
  await page.getByRole("button", { name: "New note" }).click();
  const body = page.getByLabel("Note body");
  await body.fill("First\nSecond\n<img src=x> **bold** ++under++");
  await body.evaluate((el: HTMLTextAreaElement) => { el.focus(); el.setSelectionRange(0, 12); });
  await page.getByRole("button", { name: "Bulleted list" }).click();
  await expect(body).toHaveValue("- First\n- Second\n<img src=x> **bold** ++under++");
  await page.getByRole("button", { name: "Preview", exact: true }).click();
  const preview = page.getByLabel("Formatted note preview");
  await expect(preview.locator("strong")).toHaveText("bold");
  await expect(preview.locator("u")).toHaveText("under");
  await expect(preview.locator("img")).toHaveCount(0);
  await expect(preview).toContainText("<img src=x>");
  await page.getByRole("button", { name: "Edit note" }).click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Copy note" }).click();
  expect(await page.evaluate(() => (window as Window & { copiedNote?: string }).copiedNote)).toContain("**bold** ++under++");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download note as text" }).click();
  const stream = await (await download).createReadStream();
  let exported = "";
  for await (const chunk of stream) exported += chunk.toString();
  expect(exported).toContain("**bold** ++under++");
  await page.reload();
  await page.getByRole("button", { name: /Untitled/ }).click();
  await expect(page.getByLabel("Note body")).toHaveValue(/\*\*bold\*\*/);
});

test("metric cards retain independent inputs and results", async ({ page }) => {
  await page.goto("/tools/performance-metrics-calculator");
  const a = page.locator("details").filter({ hasText: "Customer Satisfaction (CSAT)" });
  const b = page.locator("details").filter({ hasText: "Conversion Rate" });
  await a.locator("summary").click();
  await a.getByLabel(/Satisfied responses/).fill("8");
  await a.getByLabel(/Valid responses/).fill("10");
  await a.getByRole("button", { name: "Calculate" }).click();
  await b.locator("summary").click();
  await b.getByLabel(/Successful conversions/).fill("2");
  await a.locator("summary").click();
  await a.locator("summary").click();
  await expect(a.locator("output")).toContainText("80.00");
  await expect(b.getByLabel(/Successful conversions/)).toHaveValue("2");
});

test("template subject and body share values and copy independently", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", { value: { writeText: async (text: string) => {
      (window as Window & { copied?: string }).copied = text;
    } } });
  });
  await page.goto("/tools/communication-templates");
  await ready(page);
  await page.getByRole("button", { name: "Duplicate" }).click();
  await page.getByLabel("Subject (optional)").fill("Update {{name}}");
  await page.getByLabel("Template body").fill("Hello {{name}}");
  await page.getByRole("button", { name: "Save template" }).click();
  await page.getByLabel("name", { exact: true }).fill("Taylor");
  await page.getByRole("button", { name: "Copy subject" }).click();
  expect(await page.evaluate(() => (window as Window & { copied?: string }).copied)).toBe("Update Taylor");
  await page.getByRole("button", { name: "Copy response" }).click();
  expect(await page.evaluate(() => (window as Window & { copied?: string }).copied)).toBe("Hello Taylor");
  await page.getByRole("button", { name: "Duplicate" }).click();
  await expect(page.getByLabel("Subject (optional)")).toHaveValue("Update {{name}}");
});

test("work hours import stays in the tab, requires currency resolution and invalidates on edits", async ({ page }) => {
  const marker = "SYNTHETIC_PRIVATE_SHIFT_719";
  const requests: string[] = [];
  page.on("request", request => requests.push(request.url(), request.postData() ?? ""));
  await page.goto("/tools/work-hours-calculator");
  await ready(page);
  await page.getByLabel("Task/client (optional)").first().fill(marker);
  await page.getByLabel("Hourly rate (optional)").fill("12");
  await page.getByLabel("Currency").selectOption("USD");
  await page.getByRole("button", { name: "Calculate", exact: true }).click();
  await expect(page.getByLabel("Calculation summary")).toContainText("35h 00m");
  await navigate(page, "Invoice Generator");
  await page.getByRole("tab", { name: "Items" }).click();
  await page.getByRole("button", { name: "One line per day" }).click();
  await page.getByLabel(/Use a new rate in/).check();
  await page.getByLabel(/Hourly rate in/).fill("15");
  await page.getByRole("button", { name: "Confirm import" }).click();
  await expect(page.getByLabel("Description")).toHaveCount(5);
  await expect(page.getByLabel("Description").first()).toHaveValue(new RegExp(marker));
  expect(JSON.stringify([requests, await page.context().storageState({ indexedDB: true })])).not.toContain(marker);
  await navigate(page, "Work Hours Calculator");
  await page.getByLabel("Task/client (optional)").first().fill("Changed");
  await navigate(page, "Invoice Generator");
  await page.getByRole("tab", { name: "Items" }).click();
  await expect(page.getByText(/Calculate valid work hours/)).toBeVisible();
  await page.reload();
  await page.getByRole("tab", { name: "Items" }).click();
  await expect(page.getByText(/Calculate valid work hours/)).toBeVisible();
  await page.goto("/settings");
  await ready(page);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export backup" }).click();
  const stream = await (await download).createReadStream();
  let backup = "";
  for await (const chunk of stream) backup += chunk.toString();
  expect(backup).not.toContain(marker);
});

test("merger orders documents and clears workspace", async ({ page }) => {
  await page.goto("/tools/pdf-merger");
  await page.getByLabel("PDF documents").setInputFiles(["office-a.pdf", "scan.pdf"].map(name => path.resolve("tests/fixtures/batch3", name)));
  await expect(page.getByText("Position 2")).toBeVisible();
  await page.getByRole("button", { name: "Move document 2 up" }).click();
  await expect(page.getByText("scan.pdf · 1 pages")).toBeVisible();
  await page.getByTitle("Drag to reorder").first().dragTo(page.getByText("office-a.pdf · 4 pages"));
  await expect(page.getByText("office-a.pdf · 4 pages")).toBeVisible();
  await page.getByRole("button", { name: "Merge PDFs" }).click();
  const output = page.getByRole("button", { name: "merged.pdf" });
  await expect(output).toBeVisible();
  const download = page.waitForEvent("download");
  await output.click();
  const stream = await (await download).createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(Buffer.from(chunk));
  const merged = await PDFDocument.load(Buffer.concat(chunks));
  const source = await PDFDocument.load(await readFile(path.resolve("tests/fixtures/batch3/office-a.pdf")));
  expect(merged.getPageCount()).toBe(5);
  expect(merged.getPage(0).getSize()).toEqual(source.getPage(0).getSize());
  await expect(page.getByRole("button", { name: "Move document 2 up" })).toBeEnabled();
  await page.getByRole("button", { name: "Remove document 2" }).click();
  await expect(page.getByText("Position 2")).toHaveCount(0);
  page.once("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await expect(page.getByText("Position 1")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Merge PDFs" })).toBeDisabled();
});
