import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { defaults } from "../src/lib/preferences";
import { ready } from "./storage";

async function stored(page: Page) {
  return page.evaluate(() => new Promise<{ token: string; value: { fields: { invoiceNumber: string }; logo?: { blob: Blob; name: string } } | null }>((resolve, reject) => {
    const request = indexedDB.open("bpo-essentials", 5);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result, tx = db.transaction("invoiceDraft"), get = tx.objectStore("invoiceDraft").get("current");
      tx.oncomplete = () => { db.close(); resolve(get.result); };
      tx.onabort = () => reject(tx.error);
    };
  }));
}

test("v4 upgrade preserves existing data and adds a separate invoice store", async ({ page }) => {
  await page.goto("/mark.svg");
  await page.evaluate(state => new Promise<void>((resolve, reject) => {
    const request = indexedDB.open("bpo-essentials", 4);
    request.onupgradeneeded = () => {
      const db = request.result;
      db.createObjectStore("preferences").put({ state, revision: 7, generation: 2 }, "state");
      for (const name of ["notes", "templates", "checklists", "hashtagCollections"]) db.createObjectStore(name, { keyPath: "id" });
      const now = new Date().toISOString();
      request.transaction!.objectStore("notes").put({ id: "11111111-1111-4111-8111-111111111111",
        title: "Existing", body: "Preserved", pinned: false, accent: "neutral", createdAt: now, updatedAt: now, revision: 6 });
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => { request.result.close(); resolve(); };
  }), defaults());
  await page.goto("/tools/notes");
  await ready(page);
  await page.getByRole("button", { name: /Existing/ }).click();
  await expect(page.locator("div.whitespace-pre-wrap")).toHaveText("Preserved");
  expect(await stored(page)).toBeUndefined();
});

test("stale invoice edits cannot overwrite a newer draft", async ({ page, context }) => {
  const other = await context.newPage();
  await other.addInitScript(() => Object.defineProperty(window, "BroadcastChannel", { value: undefined }));
  await page.goto("/tools/invoice-generator");
  await ready(page);
  await other.goto("/tools/invoice-generator");
  await ready(other);
  await expect(other.getByLabel("Invoice number")).toHaveValue("");
  await page.getByLabel("Invoice number").fill("NEWER");
  await expect.poll(async () => (await stored(page))?.value?.fields.invoiceNumber).toBe("NEWER");
  await other.getByLabel("Invoice number").fill("STALE");
  await expect(other.getByText(/Draft not saved/)).toBeVisible();
  await expect(other.getByLabel("Invoice number")).toHaveValue("STALE");
  expect((await stored(page))?.value?.fields.invoiceNumber).toBe("NEWER");
  await other.close();
});

test("failed invoice writes retain the editor and leave stored data intact", async ({ page }) => {
  await page.goto("/tools/invoice-generator");
  await ready(page);
  await page.getByLabel("Invoice number").fill("SAVED");
  await expect.poll(async () => (await stored(page))?.value?.fields.invoiceNumber).toBe("SAVED");
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function(...args) {
      if (this.name === "invoiceDraft") throw new DOMException("Quota", "QuotaExceededError");
      return put.apply(this, args);
    };
  });
  await page.getByLabel("Invoice number").fill("UNSAVED");
  await expect(page.getByText(/Draft not saved/)).toBeVisible();
  await expect(page.getByLabel("Invoice number")).toHaveValue("UNSAVED");
  expect((await stored(page))?.value?.fields.invoiceNumber).toBe("SAVED");
});

test("sample, partial edits, logo, navigation, backup and confirmed reset", async ({ page }) => {
  await page.goto("/tools/invoice-generator");
  await ready(page);
  await page.getByRole("button", { name: "Load Sample" }).click();
  await expect(page.getByLabel("Invoice number")).toHaveValue("INV-001");
  await expect(page.getByRole("img", { name: "Invoice page preview" })).toBeVisible();
  await expect.poll(async () => (await stored(page))?.value?.fields.invoiceNumber).toBe("INV-001");
  const logo = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 8; canvas.height = 8;
    canvas.getContext("2d")!.fillRect(0, 0, 8, 8);
    return canvas.toDataURL("image/png").split(",")[1];
  });
  await page.getByLabel("Optional logo").setInputFiles({
    name: "logo.png", mimeType: "image/png",
    buffer: Buffer.from(logo, "base64"),
  });
  await expect.poll(async () => (await stored(page))?.value?.logo?.name).toBe("logo.png");
  page.once("dialog", dialog => dialog.dismiss());
  await page.getByRole("button", { name: "Load Sample" }).click();
  await expect(page.getByText("logo.png")).toBeVisible();
  await page.getByLabel("Invoice number").fill("PARTIAL");
  await expect.poll(async () => (await stored(page))?.value?.fields.invoiceNumber).toBe("PARTIAL");
  await page.getByRole("link", { name: "BPO Essentials home" }).click();
  await page.goto("/tools/invoice-generator");
  await expect(page.getByLabel("Invoice number")).toHaveValue("PARTIAL");
  await page.reload();
  await expect(page.getByText("logo.png")).toBeVisible();
  await page.goto("/settings");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export backup" }).click();
  const backup = await readFile(await (await download).path(), "utf8");
  expect(backup).not.toContain("PARTIAL");
  expect(backup).not.toContain("logo.png");
  await page.getByRole("button", { name: "Clear All Data" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Clear All Data" }).click();
  await expect.poll(async () => (await stored(page))?.value).toBeNull();
  await page.goto("/tools/invoice-generator");
  await expect(page.getByLabel("Invoice number")).toHaveValue("");
});
