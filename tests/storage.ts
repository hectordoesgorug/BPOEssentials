import { expect, type Page } from "@playwright/test";
import { storageKey, type Preferences } from "../src/lib/preferences";

export async function ready(page: Page) {
  await expect(page.locator('[data-storage="ready"][data-pending="0"]')).toBeAttached();
}

export function legacyData({theme, favorites, recents, worldClock}: Partial<Record<keyof Preferences, unknown>>) {
  return JSON.stringify({ schemaVersion: 1, theme, favorites, recents, worldClock });
}

export async function seedLegacy(page: Page, value: string) {
  if (/"schemaVersion":[234],/.test(value)) value = legacyData(JSON.parse(value));
  await page.addInitScript(([key, raw]) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "yes");
    localStorage.setItem(key, raw);
    localStorage.setItem("unrelated", "private");
  }, [storageKey, value]);
}

export async function record(page: Page): Promise<{ revision: number; state: Preferences } | undefined> {
  return page.evaluate(() => new Promise((resolve, reject) => {
    const open = indexedDB.open("bpo-essentials");
    open.onupgradeneeded = () => open.transaction?.abort();
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction("preferences");
      const request = tx.objectStore("preferences").get("state");
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(tx.error);
      db.close();
    };
  }));
}

export async function read(page: Page) {
  return (await record(page))?.state;
}

export async function committedTheme(page: Page, theme: Preferences["theme"]) {
  await expect.poll(async () => (await read(page))?.theme).toBe(theme);
  await ready(page);
}

// Keep a real read/write transaction active until the test releases its request chain.
// Other transactions queue in the browser. No application storage methods are mocked.
export async function hold(page: Page, corrupt = false) {
  const tabs = page.context().pages().filter(p => p.url().startsWith("http"));
  await Promise.all(tabs.map(ready));
  await page.evaluate(breakRecord => new Promise<void>((resolve, reject) => {
    const open = indexedDB.open("bpo-essentials");
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction("preferences", "readwrite");
      const store = tx.objectStore("preferences");
      let holding = true;
      window.addEventListener("release-writes", () => { holding = false; }, { once: true });
      function request() {
        store.get("state").onsuccess = () => {
          resolve();
          if (holding) request();
          else if (breakRecord) store.put("{", "state");
        };
      }
      request();
      db.close();
    };
  }), corrupt);
  return async (count: number, release = true) => {
    await expect.poll(async () => {
      const counts = await Promise.all(tabs.map(tab => tab.locator("[data-pending]").getAttribute("data-pending")));
      return counts.reduce((sum, value) => sum + Number(value), 0);
    }).toBe(count);
    if (release) await page.evaluate(() => window.dispatchEvent(new Event("release-writes")));
  };
}

export async function abortWrite(page: Page) {
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...args) {
      const request = put.apply(this, args);
      request.addEventListener("success", () => this.transaction.abort());
      return request;
    };
  });
}
