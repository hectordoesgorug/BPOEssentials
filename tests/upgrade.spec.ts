import { test, expect } from "@playwright/test";
import { defaults } from "../src/lib/preferences";
import { record, ready, legacyData } from "./storage";

for (const scenario of ["valid", "corrupt", "abort", "blocked"]) test("v1 upgrade: " + scenario, async ({ page }) => {
  await page.goto("/mark.svg");
  const saved = { ...defaults(), theme: "dark", worldClock: { cityIds: [], format: "24h" } };
  const state = scenario === "corrupt" ? { schemaVersion: 1 } : JSON.parse(legacyData(saved));
  const other = await page.context().newPage();
  await other.goto("/mark.svg");
  await other.evaluate(({ state, scenario }) => new Promise<void>((resolve, reject) => {
    const req = indexedDB.open("bpo-essentials", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("preferences").put({ state, revision: 4 }, "state");
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      if (scenario !== "blocked") req.result.close(); else Reflect.set(window, "held", req.result);
      resolve();
    };
  }), { state, scenario });
  if (scenario === "abort") await page.addInitScript(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function(...args) {
      const req = put.apply(this, args);
      req.onsuccess = () => this.transaction.abort();
      return req;
    };
  });
  await page.goto("/settings");
  if (scenario === "valid") {
    await ready(page);
    expect(await record(page)).toEqual({ state: saved, revision: 5, generation: 0 });
    expect(await page.evaluate(() => new Promise(resolve => {
      const req = indexedDB.open("bpo-essentials", 1);
      req.onerror = () => resolve(req.error?.name);
    }))).toBe("VersionError");
  } else {
    await expect(page.getByText(/Browser storage is unavailable/)).toBeVisible();
    await other.close();
    expect(await record(page)).toEqual({ state, revision: 4 });
    expect(await page.evaluate(() => indexedDB.databases())).toEqual([{ name: "bpo-essentials", version: 1 }]);
  }
});
