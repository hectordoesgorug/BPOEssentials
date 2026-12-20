import { expect, test, type Page } from "@playwright/test";

async function database(page: Page, seed = false) {
  return page.evaluate(async seed => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("bpo-essentials", 5);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const names = ["preferences", "notes", "checklists", "templates", "hashtagCollections"];
    if (seed) {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(names, "readwrite");
        const now = new Date().toISOString();
        const meta = () => ({ id: crypto.randomUUID(), createdAt: now, updatedAt: now, revision: 1 });
        tx.objectStore("notes").put({ ...meta(), title: "Private note", body: "Body", pinned: false, accent: "neutral" });
        tx.objectStore("checklists").put({ ...meta(), name: "Checklist", tasks: [], oneOffTasks: [
          { id: crypto.randomUUID(), text: "Task", completed: false }
        ], accent: "neutral", dailyEnabled: false, resetTime: "04:00", lastReset: null });
        tx.objectStore("templates").put({ ...meta(), title: "Custom", category: "Email", body: "Hello" });
        tx.objectStore("hashtagCollections").put({ ...meta(), name: "Tags", tags: ["#test"] });
        const get = tx.objectStore("preferences").get("state");
        get.onsuccess = () => {
          const entry = get.result;
          entry.revision++;
          entry.state.theme = "dark";
          entry.state.favorites = ["notes"];
          entry.state.worldClock.format = "24h";
          tx.objectStore("preferences").put(entry, "state");
        };
        tx.oncomplete = () => resolve();
        tx.onabort = () => reject(tx.error);
      });
    }
    const result = await new Promise<Record<string, unknown>>((resolve, reject) => {
      const tx = db.transaction(names, "readonly"), result: Record<string, unknown> = {};
      for (const name of names) {
        const request = name === "preferences" ? tx.objectStore(name).get("state") : tx.objectStore(name).getAll();
        request.onsuccess = () => { result[name] = request.result; };
      }
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => reject(tx.error);
    });
    db.close();
    return result;
  }, seed);
}

test("confirmed resets clear only the current store and synchronize tabs", async ({ page, context }) => {
  await page.goto("/tools/notes");
  await expect(page.locator('[data-storage="ready"]')).toBeAttached();
  await database(page, true);
  await page.reload();
  await expect(page.getByRole("button", { name: /Private note/ })).toBeVisible();
  const other = await context.newPage();
  await other.goto("/tools/notes");
  await expect(other.getByRole("button", { name: /Private note/ })).toBeVisible();
  await other.getByRole("button", { name: /Private note/ }).click();
  await other.getByRole("button", { name: "Edit note" }).click();
  await other.getByLabel("Note title").fill("Pending edit");
  const reset = page.locator("[data-tool-reset]");
  await reset.click();
  expect(await database(page)).toMatchObject({ notes: [{ title: "Private note" }] });
  await expect(reset).toHaveText("Confirm Reset");
  await reset.click();
  await expect(reset).toHaveText("Reset");
  await expect(other.getByText("No notes yet")).toBeVisible();
  await other.waitForTimeout(650);
  const state = await database(page);
  expect(state.notes).toEqual([]);
  expect(state.checklists).toHaveLength(1);
  expect(state.templates).toHaveLength(1);
  expect(state.hashtagCollections).toHaveLength(1);
  expect(state.preferences).toMatchObject({ state: { theme: "dark", favorites: ["notes"], worldClock: { format: "24h" } } });
});

test("reset disarms on Escape, expiry and navigation and resets page-owned inputs", async ({ page }) => {
  await page.goto("/tools/case-converter");
  await page.getByPlaceholder("Type or paste text here…").fill("Hello");
  const reset = page.locator("[data-tool-reset]");
  await reset.click();
  await page.keyboard.press("Escape");
  await expect(reset).toHaveText("Reset");
  await reset.click();
  await expect(reset).toHaveText("Reset", { timeout: 6500 });
  await expect(page.getByPlaceholder("Type or paste text here…")).toHaveValue("Hello");
  await reset.click();
  await reset.click();
  await expect(page.getByPlaceholder("Type or paste text here…")).toHaveValue("");
  await reset.click();
  await page.goto("/tools/text-cleaner");
  await expect(page.locator("[data-tool-reset]")).toHaveText("Reset");
});

test("storage failure leaves saved records and the workspace intact", async ({ page }) => {
  await page.goto("/tools/notes");
  await expect(page.locator('[data-storage="ready"]')).toBeAttached();
  await database(page, true);
  await page.reload();
  await expect(page.getByRole("button", { name: /Private note/ })).toBeVisible();
  await page.evaluate(() => {
    const clear = IDBObjectStore.prototype.clear;
    IDBObjectStore.prototype.clear = function () {
      if (this.name === "notes") throw new DOMException("Test storage failure", "QuotaExceededError");
      return clear.call(this);
    };
  });
  await page.locator("[data-tool-reset]").click();
  await page.getByRole("button", { name: "Confirm Reset" }).click();
  await expect(page.getByText(/Reset failed/).last()).toBeVisible();
  expect(await database(page)).toMatchObject({ notes: [{ title: "Private note" }] });
});

for (const [route, store] of [
  ["daily-checklist", "checklists"], ["communication-templates", "templates"], ["hashtag-organizer", "hashtagCollections"],
] as const) {
  test("reset clears " + store + " and preserves other stores", async ({ page }) => {
    await page.goto("/tools/" + route);
    await expect(page.locator('[data-storage="ready"]')).toBeAttached();
    await database(page, true);
    await page.reload();
    await expect(page.locator('[data-storage="ready"]')).toBeAttached();
    await page.locator("[data-tool-reset]").click();
    await page.getByRole("button", { name: "Confirm Reset" }).click();
    await expect(page.locator("[data-tool-reset]")).toHaveText("Reset");
    const state = await database(page);
    expect(state[store]).toEqual([]);
    for (const name of ["notes", "checklists", "templates", "hashtagCollections"]) {
      if (name !== store) expect(state[name]).toHaveLength(1);
    }
  });
}

