import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { ready } from "./storage";

test("renamer uses the shared picker and protects replacement", async ({ page }) => {
  await page.goto("/tools/bulk-file-renamer");
  await expect(page.getByText("Drop files here or click to add")).toBeVisible();
  const file = { name: "first.txt", mimeType: "text/plain", buffer: Buffer.from("first") };
  await page.getByLabel("Source files").setInputFiles(file);
  await expect(page.getByText("first.txt", { exact: true }).first()).toBeVisible();
  await page.getByLabel("New name pattern").fill("{n}");
  page.once("dialog", dialog => void dialog.dismiss());
  await page.getByLabel("Source files").setInputFiles({ ...file, name: "second.txt" });
  await expect(page.getByText("first.txt", { exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await expect(page.getByLabel("New name pattern")).toHaveValue("{n}");
  await expect(page.getByText("Drop files here or click to add")).toBeVisible();
  await page.getByLabel("Source files").setInputFiles(file);
  await expect(page.getByText("first.txt", { exact: true }).first()).toBeVisible();
});

test("renamer accepts keyboard selection and drops while preserving files on invalid input", async ({ page }) => {
  await page.goto("/tools/bulk-file-renamer");
  const input = page.getByLabel("Source files");
  await input.focus();
  const choosing = page.waitForEvent("filechooser");
  await input.press("Enter");
  await (await choosing).setFiles({ name: "first.txt", mimeType: "text/plain", buffer: Buffer.from("first") });
  await expect(page.getByText("first.txt", { exact: true }).first()).toBeVisible();
  await input.setInputFiles([]);
  await expect(page.getByText("first.txt", { exact: true }).first()).toBeVisible();
  const transfer = await page.evaluateHandle(() => {
    const data = new DataTransfer();
    data.items.add(new File(["second"], "second.txt", { type: "text/plain" }));
    return data;
  });
  page.once("dialog", dialog => void dialog.accept());
  await page.getByText("Replace files", { exact: true }).dispatchEvent("drop", { dataTransfer: transfer });
  await expect(page.getByText("second.txt", { exact: true }).first()).toBeVisible();
  await transfer.dispose();
  await input.setInputFiles(Array.from({ length: 101 }, (_, i) => ({
    name: i + ".txt", mimeType: "text/plain", buffer: Buffer.from("x")
  })));
  await expect(page.getByRole("main").getByRole("alert")).toContainText(/100/);
  await expect(page.getByText("second.txt", { exact: true }).first()).toBeVisible();
});

test("cancel discards only template edits without a native dialog", async ({ page }) => {
  await page.goto("/tools/communication-templates");
  await ready(page);
  const dialogs: string[] = [];
  page.on("dialog", dialog => { dialogs.push(dialog.message()); void dialog.dismiss(); });
  await page.getByRole("button", { name: "New template" }).click();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await page.getByRole("button", { name: "New template" }).click();
  await page.getByLabel("Title", { exact: true }).fill("Saved example");
  await page.getByLabel("Category", { exact: true }).fill("Examples");
  await page.getByLabel("Template body").fill("Original body");
  await page.getByRole("button", { name: "Save template" }).click();
  await expect(page.getByRole("button", { name: "Edit", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await page.getByLabel("Template body").fill("Discarded body");
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(page.getByText("Original body", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await expect(page.getByLabel("Template body")).toHaveValue("Original body");
  expect(dialogs).toEqual([]);
});

test("keyboard capture is hidden until start and captures the first key", async ({ page }) => {
  await page.goto("/tools/keyboard-tester");
  const area = page.getByRole("group", { name: "Keyboard test area" });
  await expect(area).toHaveCount(0);
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(area).toBeFocused();
  await page.keyboard.press("a");
  await expect(page.getByText("KeyA", { exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "Reset" }).focus();
  await expect(area).toHaveCount(0);
});

test("Settings actions share half the wide panel and fill narrow space", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 900 });
  await page.goto("/settings");
  await ready(page);
  const first = page.getByRole("button", { name: "Export backup" });
  const second = page.getByRole("button", { name: "Clear All Data" });
  const panel = page.getByRole("region", { name: "Local data" });
  const [a, b, p] = await Promise.all([first.boundingBox(), second.boundingBox(), panel.boundingBox()]);
  expect(a!.width).toBeCloseTo(b!.width, 0);
  expect(a!.x).toBeCloseTo(p!.x + 29, 0);
  expect(b!.x + b!.width).toBeLessThan(p!.x + p!.width * 0.55);
  await page.setViewportSize({ width: 390, height: 844 });
  const [n, q] = await Promise.all([first.boundingBox(), panel.boundingBox()]);
  expect(n!.width).toBeGreaterThan(q!.width * 0.7);
  await second.click();
  await expect(page.getByRole("dialog")).toContainText("legacy hashtag collections");
  await page.getByRole("button", { name: "Cancel" }).click();
});

test("Work Hours imports rounded values into the invoice and PDF", async ({ page }) => {
  await page.goto("/tools/work-hours-calculator");
  await ready(page);
  await page.getByLabel("Hourly rate (optional)").fill("5");
  await page.getByLabel("Currency").selectOption("USD");
  await page.getByRole("button", { name: "Calculate", exact: true }).click();
  const invoice = page.getByRole("link", { name: "Invoice Generator", exact: true });
  if (!await invoice.isVisible()) await page.getByRole("button", { name: "Open navigation" }).click();
  await invoice.click();
  await page.getByRole("button", { name: "Load Sample" }).click();
  await page.getByRole("tab", { name: "Items" }).click();
  await page.getByRole("button", { name: "One line per day" }).click();
  await page.getByLabel("Existing items").selectOption("replace");
  await expect(page.getByText(/7[.]00 h × 5[.]00/)).toHaveCount(5);
  await expect(page.getByText("Imported subtotal USD 175.00")).toBeVisible();
  await page.getByRole("button", { name: "Confirm import" }).click();
  await expect(page.getByLabel("Quantity").first()).toHaveValue("7.00");
  await expect(page.getByLabel("Unit price").first()).toHaveValue("5.00");
  const download = page.waitForEvent("download", { timeout: 30000 });
  await page.getByRole("button", { name: "Download invoice" }).click();
  const pdf = await readFile(await (await download).path());
  const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const loading = getDocument({ data: new Uint8Array(pdf), useSystemFonts: false });
  const document = await loading.promise;
  try {
    const content = await (await document.getPage(1)).getTextContent();
    const text = content.items.map(item => "str" in item ? item.str : "").join(" ");
    expect(text).toContain("35.00");
  } finally { await loading.destroy(); }
  await page.getByLabel("Unit price").first().fill("5.1234");
  await expect(page.getByLabel("Unit price").first()).toHaveValue("5.1234");
});

for (const type of ["URL", "SMS", "Event"] as const) {
  test("QR " + type + " exports decode to standard content", async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(window, "BarcodeDetector", { value: undefined, configurable: true }));
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", { configurable: true, value: {
        writeText: async (value: string) => { document.documentElement.dataset.copied = value; },
      } });
    });
    await page.goto("/tools/qr-code-generator-scanner");
    await page.getByRole("button", { name: type, exact: true }).click();
    let expected: string | RegExp;
    if (type === "URL") {
      await page.getByLabel("Website URL").fill("https://example.com/");
      expected = "https://example.com/";
    } else if (type === "SMS") {
      await page.getByLabel("Phone number").fill("+12025550100");
      await page.getByLabel("Message (optional)").fill("Hello é");
      expected = "SMSTO:+12025550100:Hello é";
    } else {
      await page.getByLabel("Event name").fill("Demo meeting");
      await page.getByLabel("Location (optional)").fill("Room 1");
      await page.getByLabel("Start date and time").fill("2026-12-21T10:00");
      await page.getByLabel("End date and time").fill("2026-12-21T11:00");
      expected = "BEGIN:VEVENT\nSUMMARY:Demo meeting\nLOCATION:Room 1\nDTSTART:20261221T100000\nDTEND:20261221T110000\nEND:VEVENT\n";
    }
    await expect(page.getByRole("img", { name: "QR preview" })).toBeVisible();
    await page.getByRole("button", { name: "Copy content" }).click();
    await expect.poll(() => page.evaluate(() => document.documentElement.dataset.copied)).toBe(expected);
    const png = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download PNG" }).click();
    const bytes = await readFile(await (await png).path());
    const svgDownload = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download SVG" }).click();
    const svg = await readFile(await (await svgDownload).path(), "utf8");
    const raster = await page.evaluate(async content => {
      const image = new Image();
      image.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(content);
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width; canvas.height = image.height;
      canvas.getContext("2d")!.drawImage(image, 0, 0);
      return canvas.toDataURL("image/png").split(",")[1];
    }, svg);
    await page.getByRole("radio", { name: "Scan" }).check();
    for (const buffer of [bytes, Buffer.from(raster, "base64")]) {
      await page.getByLabel("QR image", { exact: true }).setInputFiles({ name: "qr.png", mimeType: "image/png", buffer });
      await expect(page.getByRole("heading", { name: "Decoded content" })).toBeVisible();
      await expect.poll(() => page.locator("pre").textContent()).toBe(expected);
      if (type !== "URL") await expect(page.getByRole("link", { name: "Open HTTP/HTTPS link" })).toHaveCount(0);
      await page.getByRole("button", { name: "Cancel or clear" }).click();
    }
  });
}



