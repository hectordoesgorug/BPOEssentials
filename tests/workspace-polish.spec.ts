import { expect, test } from "@playwright/test";
import { PDFDocument, degrees } from "pdf-lib";

async function pdf() {
  const doc = await PDFDocument.create();
  doc.addPage([400, 500]).drawText("Synthetic first page");
  const second = doc.addPage([500, 400]);
  second.drawText("Synthetic rotated page");
  second.setCropBox(20, 30, 420, 330);
  second.setRotation(degrees(90));
  return { name: "sample.pdf", mimeType: "application/pdf", buffer: Buffer.from(await doc.save()) };
}

test("weekday changes preserve values and sequence through row edits", async ({ page }) => {
  await page.goto("/tools/work-hours-calculator");
  const days = page.getByLabel(/Day for shift/);
  await expect(days).toHaveCount(5);
  const rows = page.getByRole("group", { name: /^Shift \d+$/ });
  await rows.nth(2).getByLabel("Task/client (optional)").fill("Client");
  await days.nth(2).selectOption("Monday");
  expect(await days.evaluateAll(elements => elements.map(e => (e as HTMLSelectElement).value)))
    .toEqual(["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday"]);
  await rows.nth(2).getByLabel("Dates for shift 3").click();
  await rows.nth(2).getByLabel("Start date").fill("2026-01-05");
  await rows.nth(2).getByLabel("End date").fill("2026-01-05");
  await rows.nth(2).getByRole("button", { name: /Duplicate shift/ }).click();
  await expect(days.nth(3)).toHaveValue("Tuesday");
  await expect(rows.nth(3).getByLabel("Task/client (optional)")).toHaveValue("Client");
  await rows.nth(0).getByRole("button", { name: /Delete shift/ }).click();
  await expect(days.first()).toHaveValue("Sunday");
  await page.getByRole("button", { name: "Calculate", exact: true }).click();
  await expect(page.getByRole("alert").filter({hasText:"overlap"})).toBeVisible();
});

test("PDF routes start empty and reject corrupt replacements without losing the source", async ({ page }) => {
  for (const route of ["pdf-merger", "pdf-splitter", "pdf-compressor", "pdf-editor",
    "pdf-signature-placement", "pdf-to-word-converter", "pdf-to-image-converter"]) {
    await page.goto("/tools/" + route);
    await expect(page.getByText("Drop file here or click to add").or(page.getByText("Drop files here or click to add"))).toBeVisible();
    await expect(page.getByText("No PDF loaded")).toBeVisible();
  }
  await page.getByLabel("PDF document").setInputFiles(await pdf());
  await expect(page.getByRole("button", { name: "Deselect all" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Change", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Deselect all" }).click();
  await expect(page.getByRole("button", { name: "Convert & Download" })).toBeDisabled();
  await page.getByRole("button", { name: "Select all" }).click();
  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await expect(page.getByText("No PDF loaded")).toBeVisible();
  await page.getByLabel("PDF document").setInputFiles({ name: "bad.pdf", mimeType: "application/pdf", buffer: Buffer.from("bad") });
  await expect(page.getByRole("alert").first()).toBeVisible();
  await expect(page.getByText("No PDF loaded")).toBeVisible();
});

test("merger accepts another document and retains work after invalid selection", async ({ page }) => {
  await page.goto("/tools/pdf-merger");
  const picker = page.getByLabel("PDF documents");
  await picker.setInputFiles(await pdf());
  await expect(page.getByText(/1 files.*2 pages/)).toBeVisible();
  await picker.setInputFiles({ name: "bad.pdf", mimeType: "application/pdf", buffer: Buffer.from("bad") });
  await expect(page.getByRole("alert").first()).toBeVisible();
  await expect(page.getByText(/1 files.*2 pages/)).toBeVisible();
  await expect(picker).toBeEnabled();
  await picker.setInputFiles({ ...await pdf(), name: "second.pdf" });
  await expect(page.getByText(/2 files.*4 pages/)).toBeVisible();
});

test("keyboard testing uses device identity and keeps narrow desktops usable", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/tools/keyboard-tester");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.keyboard.press("KeyA");
  await expect(page.getByText("KeyA", { exact: true }).first()).toBeVisible();
  await page.addInitScript(() => Object.defineProperty(navigator, "userAgent", { value: "Android Mobile" }));
  await page.reload();
  await expect(page.getByRole("button", { name: "Start", exact: true })).toBeDisabled();
  await expect(page.getByText(/unavailable on detected mobile/)).toBeVisible();
});

test("a single-page signature preview is centered in its workspace", async ({ page }) => {
  await page.setViewportSize({ width: 1916, height: 1000 });
  await page.goto("/tools/pdf-signature-placement");
  const doc = await PDFDocument.create();
  doc.addPage([400, 500]);
  await page.getByLabel("PDF document", { exact: true }).setInputFiles({
    name: "single.pdf", mimeType: "application/pdf", buffer: Buffer.from(await doc.save()),
  });
  const preview = page.getByRole("img", { name: "Preview of page 1" });
  await expect(preview).toBeVisible();
  await expect.poll(() => preview.evaluate(canvas => {
    const frame = canvas.parentElement!;
    const workspace = frame.parentElement!.getBoundingClientRect();
    const bounds = frame.getBoundingClientRect();
    return Math.abs((bounds.left + bounds.right) - (workspace.left + workspace.right));
  })).toBeLessThan(2);
});
