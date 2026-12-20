import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { PDFDocument } from "pdf-lib";
import { ready } from "./storage";

test("notes render safe formatting consistently and preserve source on reload", async ({ page }) => {
  await page.goto("/tools/notes");
  await ready(page);
  await page.getByRole("button", { name: "New note" }).click();
  const source = "# Heading\n## Subheading\n**bold** *italic* ++underline++\n- bullet\n\n<script>alert(1)</script>";
  await page.getByLabel("Note title").fill("Formatting");
  await page.getByLabel("Note body").fill(source);
  await page.getByRole("button", { name: "Preview", exact: true }).click();
  const preview = page.getByLabel("Formatted note preview");
  await expect(preview.locator("strong")).toHaveText("bold");
  await expect(preview.locator("em")).toHaveText("italic");
  await expect(preview.locator("u")).toHaveText("underline");
  await expect(preview.locator("script")).toHaveCount(0);
  await page.getByRole("button", { name: "Save now" }).click();
  await ready(page);
  await page.reload();
  await ready(page);
  await page.getByRole("button", { name: /Formatting/ }).click();
  await expect(page.getByRole("heading", { name: "Heading", exact: true })).toBeVisible();
  await expect(page.locator("strong").filter({ hasText: "bold" })).toBeVisible();
  await expect(page.getByText("<script>alert(1)</script>", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Edit note", exact: true }).click();
  await expect(page.getByLabel("Note body")).toHaveValue(source);
});

test("QR options support keyboard selection and local PNG and SVG round trips", async ({ page }) => {
  await page.goto("/tools/qr-code-generator-scanner");
  await ready(page);
  const group = page.getByRole("group", { name: "Content type" });
  await expect(group.getByRole("button")).toHaveCount(9);
  await group.getByRole("button", { name: "SMS", exact: true }).press("Enter");
  await expect(group.getByRole("button", { name: "SMS", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: "Download PNG" })).toBeDisabled();
  await page.getByLabel("Phone number").fill("+1 (202) 555-0100");
  await page.getByLabel("Message (optional)").fill("Hello é & more");
  await expect(page.getByRole("img", { name: "QR preview" })).toBeVisible();
  const pngEvent = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download PNG" }).click();
  const png = await readFile(await (await pngEvent).path());
  const svgEvent = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download SVG" }).click();
  const svg = await readFile(await (await svgEvent).path(), "utf8");
  expect(svg).toContain("<svg");
  const raster = await page.evaluate(async content => {
    const image = new Image();
    image.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(content);
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width; canvas.height = image.height;
    canvas.getContext("2d")!.drawImage(image, 0, 0);
    return canvas.toDataURL("image/png").split(",")[1];
  }, svg);
  await page.getByRole("radio", { name: "Scan", exact: true }).check();
  for (const buffer of [png, Buffer.from(raster, "base64")]) {
    await page.getByLabel("QR image", { exact: true }).setInputFiles({ name: "sample.png", mimeType: "image/png", buffer });
    await expect(page.getByText("SMSTO:+12025550100:Hello é & more", { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Open HTTP/HTTPS link" })).toHaveCount(0);
    await page.getByRole("button", { name: "Cancel or clear" }).click();
  }
  await page.getByRole("radio", { name: "Generate", exact: true }).check();
  await group.getByRole("button", { name: "vCard", exact: true }).click();
  await expect(page.getByLabel("First name")).toBeVisible();
  await expect(page.getByLabel("Country")).toBeVisible();
  await page.getByLabel("First name").fill("Ana");
  await expect(page.getByRole("img", { name: "QR preview" })).toBeVisible();
  await page.getByLabel("First name").fill("");
  await expect(page.getByRole("img", { name: "QR preview" })).toHaveCount(0);
});

test("legacy collections survive startup, export, restore and confirmed clearing", async ({ page }) => {
  await page.goto("/settings");
  await ready(page);
  const id = "12345678-1234-4234-8234-123456789abc";
  await page.evaluate(async id => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("bpo-essentials");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(["preferences", "hashtagCollections"], "readwrite");
      const prefs = tx.objectStore("preferences");
      const request = prefs.get("state");
      request.onsuccess = () => {
        const entry = request.result;
        entry.state.theme = "dark";
        entry.state.favorites = ["caption-formatter", "notes", "hashtag-organizer", "world-clock"];
        entry.state.recents = entry.state.favorites.map((toolId: string) => ({ toolId, lastVisited: "2026-01-01T00:00:00Z" }));
        prefs.put(entry, "state");
        tx.objectStore("hashtagCollections").put({ id, revision: 1, createdAt: "2026-01-01T00:00:00Z",
          updatedAt: "2026-01-01T00:00:00Z", name: "Legacy", tags: ["#BPO"] });
      };
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
    });
    db.close();
  }, id);
  await page.reload();
  await ready(page);
  await expect(page.getByText(/Legacy hashtag collections remain/)).toHaveCount(0);
  await expect(page.getByText(/A retired copy from older versions stays until Clear All Data/)).toBeVisible();
  const exportEvent = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export backup" }).click();
  const contents = await readFile(await (await exportEvent).path());
  const data = JSON.parse(contents.toString());
  expect(data.state.favorites).toEqual(["notes", "world-clock"]);
  expect(data.state.theme).toBe("dark");
  expect(data.hashtagCollections[0]).toMatchObject({ id, name: "Legacy", tags: ["#BPO"] });
  await page.getByLabel("Backup file").setInputFiles({ name: "backup.json", mimeType: "application/json", buffer: contents });
  await page.getByRole("button", { name: "Replace local data" }).click();
  await ready(page);
  await page.getByRole("button", { name: "Clear All Data" }).click();
  await expect(page.getByRole("dialog")).toContainText("legacy hashtag collections");
  await page.getByRole("button", { name: "Cancel" }).click();
  await page.getByRole("button", { name: "Clear All Data" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Clear All Data" }).click();
  await ready(page);
  const next = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export backup" }).click();
  expect(JSON.parse((await readFile(await (await next).path())).toString()).hashtagCollections).toEqual([]);
});

test("licenses disclose complete notices and Settings actions align", async ({ page }) => {
  await page.setViewportSize({ width: 1916, height: 900 });
  await page.goto("/settings");
  await ready(page);
  const widths = await Promise.all(["Export backup", "Restore backup", "Clear Recently Used", "Clear All Data"]
    .map(name => page.getByRole("button", { name, exact: true }).evaluate(el => el.getBoundingClientRect().width)));
  expect(Math.max(...widths) - Math.min(...widths)).toBeLessThan(1);
  await page.goto("/licenses#third-party");
  const groups = page.locator("details");
  expect(await groups.count()).toBeGreaterThan(50);
  await expect(page.locator("details[open]")).toHaveCount(0);
  await groups.first().locator("summary").press("Enter");
  await expect(groups.first()).toHaveAttribute("open", "");
  await expect(page.getByRole("link", { name: "View complete notices file" })).toHaveAttribute("href", "/third-party-notices.txt");
  await page.setViewportSize({ width: 390, height: 800 });
  await groups.nth(1).locator("summary").press("Enter");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("capped workspaces and image controls reflow without page overflow", async ({ page }) => {
  for (const width of [390, 768, 1916, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of ["font-browser-preview", "bulk-file-renamer", "image-compressor"]) {
      await page.goto("/tools/" + route);
      await ready(page);
      const main = page.getByRole("main");
      const box = await main.boundingBox();
      expect(box).toBeTruthy();
      if (width >= 1916 && route !== "image-compressor") expect(box!.width).toBeLessThanOrEqual(1024);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      if (route === "image-compressor") {
        await page.getByLabel("Images", { exact: true }).setInputFiles("tests/fixtures/batch3/alpha.png");
        const target = await page.getByLabel("Target size in KiB (optional)").boundingBox();
        const background = await page.getByLabel("Background").boundingBox();
        expect(target && background).toBeTruthy();
        if (width >= 768) expect(Math.abs(target!.y - background!.y)).toBeLessThan(4);
        else expect(background!.y).toBeGreaterThan(target!.y);
      }
    }
  }
});

test("PDF source navigation centers and image analysis retains known colors", async ({ page }) => {
  await page.setViewportSize({ width: 1916, height: 900 });
  const doc = await PDFDocument.create();
  doc.addPage(); doc.addPage();
  await page.goto("/tools/pdf-to-word-converter");
  await page.getByLabel("PDF document").setInputFiles({ name: "sample.pdf", mimeType: "application/pdf", buffer: Buffer.from(await doc.save()) });
  const selector = page.getByLabel("Preview page");
  await expect(selector).toBeVisible();
  const row = selector.locator("..");
  const preview = page.getByRole("img", { name: "Original PDF page preview" });
  const [a, b] = await Promise.all([row.boundingBox(), preview.boundingBox()]);
  expect(a && b).toBeTruthy();
  expect(Math.abs(a!.x + a!.width / 2 - b!.x - b!.width / 2)).toBeLessThan(3);
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(selector).toHaveValue("2");
  await expect(page.getByRole("button", { name: "Next", exact: true })).toBeDisabled();
  const image = await page.evaluate(() => {
    const canvas = document.createElement("canvas"); canvas.width = 20; canvas.height = 10;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#ff0000"; ctx.fillRect(0, 0, 10, 10);
    ctx.fillStyle = "#0000ff"; ctx.fillRect(10, 0, 10, 10);
    return canvas.toDataURL().split(",")[1];
  });
  await page.goto("/tools/image-color-analysis");
  await page.getByLabel("Image to analyze").setInputFiles({ name: "colors.png", mimeType: "image/png", buffer: Buffer.from(image, "base64") });
  await expect(page.getByText(/#ff0000/i).first()).toBeVisible();
  await expect(page.getByText(/#0000ff/i).first()).toBeVisible();
});

test("physical keyboard testing remains unavailable on detected mobile devices", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "userAgent", { value: "Android Mobile" }));
  await page.goto("/tools/keyboard-tester");
  await expect(page.getByText("Physical keyboard testing is unavailable on detected mobile devices.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Start", exact: true })).toBeDisabled();
  await expect(page.getByText("Select Start to test keys.")).toHaveCount(0);
});
