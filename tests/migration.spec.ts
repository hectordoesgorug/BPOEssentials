import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { defaults, storageKey } from "../src/lib/preferences";
import { legacyData, abortWrite, committedTheme, hold, read, ready, record, seedLegacy } from "./storage";

const saved = {
  ...defaults(), theme: "dark", favorites: ["world-clock"],
  recents: [
    { toolId: "text-cleaner", lastVisited: "2026-12-14T14:01:00Z" },
    { toolId: "world-clock", lastVisited: "2099-01-01T00:00:00.000Z" },
  ],
  worldClock: { cityIds: [], format: "24h" },
};
const raw = legacyData(saved);
const button = (page: Page, name: string) => page.locator("main").getByRole("button", { name, exact: true });
const legacy = (page: Page) => page.evaluate(key => localStorage.getItem(key), storageKey);

test("v3 IndexedDB upgrade preserves saved rows and applies v4 defaults", async ({ page }) => {
  await page.goto("/mark.svg");
  const prior = { ...defaults(), schemaVersion: 3 } as Record<string, unknown>;
  delete prior.clockSchedules;
  await page.evaluate(state => new Promise<void>((resolve, reject) => {
    const request = indexedDB.open("bpo-essentials", 3);
    request.onupgradeneeded = () => {
      const db = request.result;
      const preferences = db.createObjectStore("preferences");
      const templates = db.createObjectStore("templates", { keyPath: "id" });
      const checklists = db.createObjectStore("checklists", { keyPath: "id" });
      const notes = db.createObjectStore("notes", { keyPath: "id" });
      const now = new Date().toISOString();
      const id = "11111111-1111-4111-8111-111111111111";
      preferences.put({ state, revision: 12, generation: 4 }, "state");
      checklists.put({ id, createdAt: now, updatedAt: now, revision: 7, name: "Existing", tasks: [], dailyEnabled: false, resetTime: "04:00", lastReset: null });
      notes.put({ id, createdAt: now, updatedAt: now, revision: 8, title: "Saved", body: "preserve", pinned: true });
      void templates;
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => { request.result.close(); resolve(); };
  }), prior);
  await page.goto("/settings");
  await ready(page);
  expect(await record(page)).toMatchObject({ revision: 13, generation: 5, state: { schemaVersion: 4, clockSchedules: {} } });
  const db = await page.evaluate(() => new Promise<{ version: number; stores: string[] }>((resolve, reject) => {
    const request = indexedDB.open("bpo-essentials", 5);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("Unexpected blocked open"));
    request.onsuccess = () => {
      const database = request.result;
      const result = { version: database.version, stores: Array.from(database.objectStoreNames) };
      database.close();
      resolve(result);
    };
  }));
  expect(db).toEqual({ version: 5, stores: ["checklists", "hashtagCollections", "invoiceDraft", "notes", "preferences", "templates"] });
});

test("over-budget v3 migration aborts without changing the source database", async ({ page }) => {
  await page.goto("/mark.svg");
  const prior = { ...defaults(), schemaVersion: 3 } as Record<string, unknown>;
  delete prior.clockSchedules;
  await page.evaluate(state => new Promise<void>((resolve, reject) => {
    const request = indexedDB.open("bpo-essentials", 3);
    request.onupgradeneeded = () => {
      const db = request.result;
      const prefs = db.createObjectStore("preferences");
      const templates = db.createObjectStore("templates", { keyPath: "id" });
      const checklists = db.createObjectStore("checklists", { keyPath: "id" });
      const notes = db.createObjectStore("notes", { keyPath: "id" });
      const rows = Array.from({ length: 500 }, (_, i) => ({
        id: `${String(i + 1).padStart(8, "0")}-1111-4111-8111-111111111111`,
        createdAt: "2026-12-15T00:00:00.000Z", updatedAt: "2026-12-15T00:00:00.000Z",
        title: "", body: "", pinned: false, revision: 1,
      }));
      const compact = (value: unknown) => JSON.stringify(value, (key, child) => key === "revision" ? undefined : child);
      const base = new TextEncoder().encode(compact({ state, templates: [], checklists: [], notes: rows })).length;
      const totalBody = 10 * 1024 * 1024 - 1000 - base;
      rows.forEach((row, i) => { row.body = "x".repeat(Math.floor(totalBody / rows.length) + (i < totalBody % rows.length ? 1 : 0)); });
      prefs.put({ state, revision: 5, generation: 2 }, "state");
      for (const row of rows) notes.put(row);
      void templates; void checklists;
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => { request.result.close(); resolve(); };
  }), prior);
  await page.goto("/settings");
  await expect(page.getByText(/Browser storage is unavailable/)).toBeVisible();
  const priorData = await page.evaluate(() => new Promise<{ version: number; revision: number; schema: number; count: number }>((resolve, reject) => {
    const request = indexedDB.open("bpo-essentials", 3);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction(["preferences", "notes"]);
      const pref = tx.objectStore("preferences").get("state");
      const count = tx.objectStore("notes").count();
      tx.oncomplete = () => { db.close(); resolve({ version: db.version, revision: pref.result.revision, schema: pref.result.state.schemaVersion, count: count.result }); };
    };
  }));
  expect(priorData).toEqual({ version: 3, revision: 5, schema: 3, count: 500 });
});

async function reset(page: Page, partial = false) {
  await button(page, "Clear All Data").click();
  await page.getByRole("dialog").getByRole("button", { name: "Clear All Data" }).click();
  await expect(page.getByText(partial ? /Cleanup of the older copy/ : "Local data cleared.")).toBeVisible();
}

test("first opens migrate once, retain legacy data and ignore later changes even after reset", async ({ page, context }) => {
  const other = await context.newPage();
  await context.addInitScript(([key, value]) => localStorage.setItem(key, value), [storageKey, raw]);
  for (const tab of [page, other]) {
    await tab.addInitScript(() => Object.defineProperty(navigator, "locks", { value: undefined }));
  }
  await Promise.all([page.goto("/settings"), other.goto("/settings")]);
  for (const tab of [page, other]) {
    await ready(tab);
    expect(await record(tab)).toEqual({ state: saved, revision: 1, generation: 0 });
    expect(await legacy(tab)).toBe(raw);
  }
  await other.evaluate(key => localStorage.setItem(key, "{}"), storageKey);
  await expect(page.getByText(/Older preferences changed/)).toBeVisible();
  await page.reload();
  await ready(page);
  expect(await read(page)).toEqual(saved);
  await reset(page);
  expect(await legacy(page)).toBeNull();
  await page.reload();
  await ready(page);
  expect(await legacy(page)).toBe(raw);
  expect(await record(page)).toEqual({ state: defaults(), revision: 2, generation: 1 });
});

test("failed legacy cleanup reports partial success and cannot resurrect data", async ({ page }) => {
  await seedLegacy(page, raw);
  await page.goto("/settings");
  await ready(page);
  await page.evaluate(() => { Storage.prototype.removeItem = () => { throw new DOMException("Denied", "SecurityError"); }; });
  await reset(page, true);
  await expect(page.getByText(/could not be removed/)).toBeVisible();
  expect(await legacy(page)).toBe(raw);
  await page.reload();
  await ready(page);
  expect(await read(page)).toEqual(defaults());
});

test("aborted migration after put success preserves the source and can initialize on reload", async ({ page }) => {
  await seedLegacy(page, raw);
  await page.addInitScript(() => {
    if (sessionStorage.getItem("interrupted")) return;
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...args) {
      const request = put.apply(this, args);
      request.onsuccess = () => {
        sessionStorage.setItem("interrupted", "yes");
        this.transaction.abort();
      };
      return request;
    };
  });
  await page.goto("/settings");
  await expect(page.getByText(/Browser storage is unavailable/)).toBeVisible();
  expect(await legacy(page)).toBe(raw);
  expect(await record(page)).toBeUndefined();
  await page.reload();
  await ready(page);
  expect(await record(page)).toEqual({ state: saved, revision: 1, generation: 0 });
});

test("missing IndexedDB permits only temporary preferences and an explicit temporary backup", async ({ page }) => {
  await seedLegacy(page, raw);
  await page.addInitScript(() => Object.defineProperty(window, "indexedDB", { value: undefined }));
  await page.goto("/settings");
  await expect(page.getByText(/Browser storage is unavailable/)).toBeVisible();
  await button(page, "Light").click();
  for (const action of ["Restore backup", "Clear All Data", "Clear Recently Used"]) {
    await expect(button(page, action)).toBeDisabled();
  }
  const download = page.waitForEvent("download");
  await button(page, "Export backup").click();
  const backup = JSON.parse(await readFile(await (await download).path(), "utf8"));
  expect(backup.state).toEqual({ ...defaults(), theme: "light" });
  await expect(page.getByText(/Download requested for temporary/)).toBeVisible();
  expect(await legacy(page)).toBe(raw);
});

test("version changes disconnect the old connection and a newer database stays protected", async ({ page }) => {
  await page.goto("/settings");
  await ready(page);
  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const request = indexedDB.open("bpo-essentials", 6);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => { request.result.close(); resolve(); };
  }));
  await expect(page.getByText(/database version changed/)).toBeVisible();
  await page.reload();
  await expect(page.getByText(/Unsupported database version/)).toBeVisible();
  await expect(button(page, "Clear All Data")).toBeDisabled();
  expect(await read(page)).toEqual(defaults());
});

test("missing notifications recover on focus and export reads committed state independently", async ({ page, context }) => {
  await page.addInitScript(() => Object.defineProperty(window, "BroadcastChannel", { value: undefined }));
  await page.goto("/settings");
  await ready(page);
  const other = await context.newPage();
  await other.goto("/settings");
  await button(other, "Dark").click();
  await committedTheme(other, "dark");
  const download = page.waitForEvent("download");
  await button(page, "Export backup").click();
  expect(JSON.parse(await readFile(await (await download).path(), "utf8")).state.theme).toBe("dark");
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(button(page, "Dark")).toHaveAttribute("aria-pressed", "true");
});

function wouldWarn(page: Page) {
  return page.evaluate(() => !window.dispatchEvent(new Event("beforeunload", { cancelable: true })));
}

for (const reload of [true, false]) {
  test(`pending preference warns on immediate ${reload ? "reload" : "hard navigation"} and releases after commit`, async ({ page }) => {
    await page.goto("/settings");
    const release = await hold(page);
    expect(await wouldWarn(page)).toBe(false);
    await button(page, "Light").click();
    await release(1, false);
    expect(await wouldWarn(page)).toBe(true);
    await expect(button(page, "Export backup")).toBeDisabled();
    const dialog = page.waitForEvent("dialog");
    const navigation = page.evaluate(refresh => {
      if (refresh) location.reload();
      else location.assign("/tools/case-converter");
    }, reload);
    const warning = await dialog;
    expect(warning.type()).toBe("beforeunload");
    await warning.dismiss();
    await navigation;
    await expect(page).toHaveURL("/settings");
    await release(1);
    await committedTheme(page, "light");
    expect(await wouldWarn(page)).toBe(false);
    await expect(button(page, "Export backup")).toBeEnabled();
    if (reload) await page.reload();
    else await page.goto("/tools/case-converter");
    await expect(page.locator("[data-theme]")).toHaveAttribute("data-theme", "light");
  });
}

test("queued automatic visits do not warn and client navigation can finish", async ({ page }) => {
  await page.goto("/");
  const release = await hold(page);
  await page.locator('main a[href="/tools/case-converter"]').click();
  await release(1, false);
  expect(await wouldWarn(page)).toBe(false);
  await page.getByRole("link", { name: "BPO Essentials home" }).click();
  await expect(page).toHaveURL("/");
  await release(1);
  await expect.poll(async () => (await read(page))?.recents[0]?.toolId).toBe("case-converter");
});

test("forced closure while queued leaves a complete valid record", async ({ page, context }) => {
  await page.goto("/settings");
  const other = await context.newPage();
  await other.goto("/settings");
  const release = await hold(page);
  await button(other, "Dark").click();
  await release(1, false);
  await other.close({ runBeforeUnload: false });
  await page.evaluate(() => window.dispatchEvent(new Event("release-writes")));
  expect([defaults(), { ...defaults(), theme: "dark" }]).toContainEqual(await read(page));
});

test("a blocked open reports temporary mode without deleting data", async ({ page }) => {
  await page.addInitScript(() => {
    const open = IDBFactory.prototype.open;
    IDBFactory.prototype.open = function (...args) {
      const request = open.apply(this, args);
      queueMicrotask(() => request.dispatchEvent(new Event("blocked")));
      return request;
    };
  });
  await page.goto("/settings");
  await expect(page.getByText(/Database opening is blocked/)).toBeVisible();
  await expect(button(page, "Clear All Data")).toBeDisabled();
});

test("notifications contain only committed revisions, never editor text or output", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  await page.evaluate(() => {
    const channel = new BroadcastChannel("bpo-essentials:preferences");
    const messages: unknown[] = [];
    Object.assign(window, { channel, messages });
    channel.onmessage = event => messages.push(event.data);
  });
  await page.locator('main a[href="/tools/case-converter"]').click();
  await page.getByLabel("Original text", { exact: true }).fill("private synthetic content");
  await button(page, "Add Case Converter to favorites").click();
  await expect.poll(() => page.evaluate(() => Reflect.get(window, "messages"))).toEqual([2, 3]);
  expect(Object.keys((await record(page))!).sort()).toEqual(["generation", "revision", "state"]);
  expect(JSON.stringify(await record(page))).not.toMatch(/synthetic/i);
});

test("transaction order determines the final choice and backup after rapid selections", async ({ page }) => {
  await page.goto("/settings");
  for (const choices of [["Light", "Dark"], ["Dark", "Light"]] as const) {
    const release = await hold(page);
    for (const choice of choices) await button(page, choice).click();
    await release(2, false);
    await expect(button(page, "Export backup")).toBeDisabled();
    await release(2);
    const theme = choices[1] === "Light" ? "light" : "dark";
    await committedTheme(page, theme);
    const download = page.waitForEvent("download");
    await button(page, "Export backup").click();
    const backup = JSON.parse(await readFile(await (await download).path(), "utf8"));
    expect(backup.state).toEqual({ ...defaults(), theme });
    expect(Object.keys(backup).sort()).toEqual(["backupVersion", "checklists", "exportedAt", "format", "hashtagCollections", "notes", "state", "templates"]);
  }
});

test("a future authoritative schema stays protected from replacement", async ({ page }) => {
  await seedLegacy(page, raw);
  await page.goto("/settings");
  await ready(page);
  const future = { revision: 9, state: { schemaVersion: 5 } };
  await page.evaluate(data => new Promise<void>((resolve, reject) => {
    const open = indexedDB.open("bpo-essentials");
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction("preferences", "readwrite");
      tx.objectStore("preferences").put(data, "state");
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
      db.close();
    };
  }), future);
  await page.reload();
  await expect(page.getByText(/unsupported version/)).toBeVisible();
  await button(page, "Light").click();
  await expect(button(page, "Light")).toHaveAttribute("aria-pressed", "true");
  expect(await record(page)).toEqual(future);
  await expect(button(page, "Clear All Data")).toBeDisabled();
  await expect(button(page, "Restore backup")).toBeDisabled();
  expect(await record(page)).toEqual(future);
});

test("unexpected closure preserves the last committed selection and disallows destructive actions", async ({ page }) => {
  await page.addInitScript(() => {
    const open = IDBFactory.prototype.open;
    IDBFactory.prototype.open = function (...args) {
      const request = open.apply(this, args);
      request.addEventListener("success", () => window.addEventListener("simulate-close", () => {
        request.result.close();
        request.result.dispatchEvent(new Event("close"));
      }, { once: true }));
      return request;
    };
  });
  await page.goto("/settings");
  await button(page, "Dark").click();
  await committedTheme(page, "dark");
  await page.evaluate(() => window.dispatchEvent(new Event("simulate-close")));
  await expect(page.getByText(/database connection closed/)).toBeVisible();
  await expect(button(page, "Dark")).toHaveAttribute("aria-pressed", "true");
  await expect(button(page, "Clear All Data")).toBeDisabled();
  await button(page, "Light").click();
  expect((await read(page))?.theme).toBe("dark");
});

test("interrupted verification leaves the committed migration authoritative on reload", async ({ page }) => {
  const sorted = { ...saved, recents: [...saved.recents].reverse() };
  await seedLegacy(page, legacyData(sorted));
  await page.addInitScript(() => {
    const openCursor = IDBObjectStore.prototype.openCursor;
    IDBObjectStore.prototype.openCursor = function (...args) {
      const request = openCursor.apply(this, args);
      if (this.transaction.mode === "readonly" && !sessionStorage.getItem("verification")) {
        sessionStorage.setItem("verification", "interrupted");
        this.transaction.abort();
      }
      return request;
    };
  });
  await page.goto("/settings");
  await expect(page.getByText(/Browser storage is unavailable/)).toBeVisible();
  expect(await record(page)).toEqual({ revision: 1, generation: 0, state: sorted });
  expect(await legacy(page)).toBe(legacyData(sorted));
  await page.evaluate(key => localStorage.setItem(key, "{}"), storageKey);
  await page.reload();
  await ready(page);
  expect(await record(page)).toEqual({ revision: 1, generation: 0, state: sorted });
  await expect(button(page, "Dark")).toHaveAttribute("aria-pressed", "true");
});

test("denied database opening leaves the source intact and no persistent fallback", async ({ page }) => {
  await seedLegacy(page, raw);
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => { throw new DOMException("Denied", "SecurityError"); };
  });
  await page.goto("/settings");
  await expect(page.getByText(/Storage access denied/)).toBeVisible();
  await button(page, "Light").click();
  await expect(button(page, "Light")).toHaveAttribute("aria-pressed", "true");
  expect(await legacy(page)).toBe(raw);
  expect(await page.evaluate(() => indexedDB.databases())).toEqual([]);
});

test("manual abort removes the departure guard and export contains only committed data", async ({ page }) => {
  await page.goto("/settings");
  await ready(page);
  await abortWrite(page);
  await button(page, "Dark").click();
  await expect(page.getByText(/Couldn’t save changes/)).toBeVisible();
  expect(await wouldWarn(page)).toBe(false);
  const download = page.waitForEvent("download");
  await button(page, "Export backup").click();
  const backup = JSON.parse(await readFile(await (await download).path(), "utf8"));
  expect(backup.state).toEqual(defaults());
  await expect(page.getByText(/Couldn’t save changes/)).toBeVisible();
});
