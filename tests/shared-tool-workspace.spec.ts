import { expect, test, type Page } from "@playwright/test";
import { PDFDocument } from "pdf-lib";

async function layout(page: Page) {
  return page.evaluate(() => {
    const main = document.querySelector("main")!;
    const sidebar = document.querySelector("#sidebar")!;
    const box = main.getBoundingClientRect();
    const side = sidebar.getBoundingClientRect();
    const style = getComputedStyle(main);
    return {
      width: box.width, left: box.left, right: box.right,
      sidebar: side.width, viewport: innerWidth,
      padding: parseFloat(style.paddingLeft),
      overflow: document.documentElement.scrollWidth > innerWidth,
    };
  });
}

test("tool workspace follows available space beside the sidebar", async ({ page }) => {
  await page.goto("/tools/word-character-counter");
  await expect(page.getByRole("heading", { name: "Word and Character Counter" })).toBeVisible();

  for (const width of [390, 768, 1280, 1519, 1521, 1916]) {
    await page.setViewportSize({ width, height: 900 });
    const size = await layout(page);
    expect(size.overflow).toBe(false);
    const workspace = size.viewport - size.sidebar;
    expect(size.width).toBeCloseTo(workspace >= 1280 ? workspace : Math.min(workspace, 1024), 0);
    if (workspace >= 1280) {
      expect(size.padding).toBe(32);
      expect(size.left).toBeCloseTo(size.sidebar, 0);
      expect(size.right).toBeCloseTo(size.viewport, 0);
    } else {
      expect(size.padding).toBeCloseTo(Math.min(width * 0.05, width < 640 ? 20 : 56), 0);
    }
  }

  await page.getByRole("button", { name: "Collapse sidebar" }).click();
  for (const width of [1351, 1353, 1916]) {
    await page.setViewportSize({ width, height: 900 });
    const size = await layout(page);
    const workspace = size.viewport - size.sidebar;
    expect(size.overflow).toBe(false);
    expect(size.width).toBeCloseTo(workspace >= 1280 ? workspace : 1024, 0);
    expect(size.padding).toBe(workspace >= 1280 ? 32 : 56);
  }

  const editor = await page.getByLabel("Original text").boundingBox();
  const stats = await page.getByLabel("Live statistics").boundingBox();
  const limits = await page.getByRole("region", { name: "Platform Limits" }).boundingBox();
  expect(stats!.y).toBeGreaterThan(editor!.y);
  expect(limits!.x).toBeGreaterThan(editor!.x + editor!.width);
  await expect(page.getByLabel("Live statistics").locator("dd")).toHaveCount(8);
  await page.goto("/settings");
  const settings = await layout(page);
  expect(settings.width).toBe(1024);
  expect(settings.padding).toBe(56);
});

test("representative tools keep controls and content within the page", async ({ page }) => {
  for (const route of ["/tools/text-cleaner", "/tools/case-converter", "/tools/holiday-calendar", "/tools/pdf-to-image-converter"]) {
    await page.goto(route);
    await expect(page.locator("main h1")).toBeVisible();
    if (route === "/tools/holiday-calendar") await expect(page.locator("main table")).toBeVisible();
    for (const width of [390, 768, 1280, 1916]) {
      await page.setViewportSize({ width, height: 900 });
      expect((await layout(page)).overflow, route + " at " + width).toBe(false);
    }
  }
  await page.setViewportSize({ width: 958, height: 500 });
  await page.goto("/tools/word-character-counter");
  expect((await layout(page)).overflow).toBe(false);
  // A 958 CSS px viewport models a 1916 px window at 200% browser zoom.
});

test("compact and expanded tool routes follow the shared width rule", async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1920, height: 900 });
  for (const route of [
    "world-clock", "time-zone-converter", "meeting-planner", "date-working-days-calculator",
    "holiday-calendar", "focus-break-timer", "daily-checklist", "notes",
    "keyboard-shortcut-directory", "communication-templates", "phonetic-alphabet",
    "device-information", "keyboard-tester", "password-generator",
  ]) {
    await page.goto("/tools/" + route);
    await expect(page.locator("main h1")).toBeVisible();
    const size = await layout(page);
    expect(size.width, route).toBe(1024);
    expect(size.overflow, route).toBe(false);
  }
  for (const route of ["word-character-counter", "invoice-generator", "json-formatter-validator",
    "base64-encoder-decoder", "url-encoder-decoder"]) {
    await page.goto("/tools/" + route);
    const size = await layout(page);
    expect(size.width, route).toBe(size.viewport - size.sidebar);
    expect(size.padding, route).toBe(32);
  }
});
test("PDF preview stays within the workspace at narrow and wide sizes", async ({ page }) => {
  const document = await PDFDocument.create();
  document.addPage([400, 500]).drawText("Layout preview");
  await page.goto("/tools/pdf-merger");
  await page.getByLabel("PDF documents").setInputFiles({
    name: "preview.pdf", mimeType: "application/pdf",
    buffer: Buffer.from(await document.save()),
  });
  const preview = page.getByRole("img", { name: "Preview of page 1" });
  await expect(preview).toBeVisible();
  for (const width of [390, 768, 1280, 1916]) {
    await page.setViewportSize({ width, height: 900 });
    const size = await layout(page);
    const bounds = await preview.boundingBox();
    expect(size.overflow).toBe(false);
    expect(bounds).not.toBeNull();
    expect(bounds!.x).toBeGreaterThanOrEqual(size.left);
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(size.right + 1);
  }
});
