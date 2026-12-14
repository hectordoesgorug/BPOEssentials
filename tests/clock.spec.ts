import { read, ready, seedLegacy } from "./storage";
import { expect, test, type Page } from "@playwright/test";
import { cities } from "../src/lib/clock";
import { defaults } from "../src/lib/preferences";

const route = "/tools/world-clock";
const names = (page: Page) => page.locator("main article h2");
const format = (page: Page) => page.getByRole("combobox", { name: "Time format" });
const add = (page: Page) => page.getByRole("button", { name: "Add City", exact: true });
const initial = ["Manila", "New York", "London", "Sydney"];

test("all zones work, city order and format survive reload and synchronize across tabs", async ({ page, context }) => {
  await page.goto(route);
  await ready(page);
  expect(await page.evaluate((catalog) => catalog.map(({ zone }) =>
    new Intl.DateTimeFormat("en", { timeZone: zone }).format(0)), cities)).toHaveLength(30);
  await expect(names(page)).toHaveText(initial);
  await expect(format(page)).toHaveValue("12h");
  const filter = page.getByRole("searchbox");
  await filter.fill("MANILA");
  await expect(add(page)).toBeDisabled();
  await filter.fill("kAtH");
  await expect(add(page)).toBeEnabled();
  await add(page).press("Enter");
  await format(page).selectOption("24h");
  await expect(format(page)).toHaveValue("24h");
  await page.reload();
  await expect(names(page)).toHaveText([...initial, "Kathmandu"]);
  await expect(format(page)).toHaveValue("24h");
  const other = await context.newPage();
  await other.goto(route);
  await expect(names(other)).toHaveCount(5);
  await other.getByRole("button", { name: "Remove London" }).click();
  await expect(names(page)).toHaveText(["Manila", "New York", "Sydney", "Kathmandu"]);
  await format(page).selectOption("12h");
  await expect(format(other)).toHaveValue("12h");
});

test("twenty cities, empty selection, reload, adding again and failed saves", async ({ page }) => {
  await seedLegacy(page, JSON.stringify({
    ...defaults(), worldClock: { cityIds: cities.slice(0, 19).map(({ id }) => id), format: "24h" },
  }));
  await page.goto(route);
  await expect(names(page)).toHaveCount(19);
  await add(page).click();
  await expect(names(page)).toHaveCount(20);
  await expect(add(page)).toBeDisabled();
  await expect(page.getByText(/20-city limit/)).toBeVisible();
  for (let i = 0; i < 20; i++) {
    await page.locator("main article button").first().click();
    await expect(names(page)).toHaveCount(19 - i);
  }
  await page.reload();
  await expect(page.getByText(/No cities selected/)).toBeVisible();
  await add(page).click();
  await expect(names(page)).toHaveText(["Manila"]);
  await page.evaluate(() => { IDBObjectStore.prototype.put = () => { throw new DOMException("quota", "QuotaExceededError"); }; });
  await add(page).click();
  await expect(page.getByText(/Couldn’t save/)).toBeVisible();
  await expect(names(page)).toHaveText(["Manila"]);
  await page.reload();
  await expect(names(page)).toHaveText(["Manila"]);
});

test("an unsupported zone leaves the other clocks usable", async ({ page }) => {
  await page.addInitScript(() => {
    Intl.DateTimeFormat = new Proxy(Intl.DateTimeFormat, {
      construct(target, args) {
        if (args[1]?.timeZone === "Asia/Manila") throw new RangeError("Unsupported");
        return Reflect.construct(target, args);
      },
    });
  });
  await page.goto(route);
  await expect(page.getByText(/doesn’t support Asia\/Manila/)).toBeVisible();
  await expect(page.locator("main article").getByText(/^UTC/)).toHaveCount(3);
  await page.getByRole("button", { name: "Remove Manila" }).click();
  await expect(names(page)).toHaveText(initial.slice(1));
});

test("clock ticks, resamples on resume and releases the interval on navigation", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-13T12:29:55Z") });
  await page.clock.pauseAt(new Date("2026-12-13T12:30:00Z"));
  await page.addInitScript(() => {
    const intervals = new Set<number>();
    const start = window.setInterval.bind(window);
    const stop = window.clearInterval.bind(window);
    Object.assign(window, {
      clockIntervals: intervals,
      setInterval(handler: TimerHandler, delay: number, ...args: unknown[]) {
        const id = start(handler, delay, ...args);
        if (delay === 1000) intervals.add(id);
        return id;
      },
      clearInterval(id: number) { intervals.delete(id); stop(id); },
    });
  });
  await page.goto(route);
  await expect.poll(async () => (await read(page))?.recents[0]?.toolId).toBe("world-clock");
  await page.clock.runFor(100);
  await expect(page.getByText("8:30:00 PM")).toBeVisible();
  await page.clock.runFor(1000);
  await expect(page.getByText("8:30:01 PM")).toBeVisible();
  await page.clock.setSystemTime(new Date("2026-12-13T16:00:00Z"));
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect(page.getByText("12:00:00 AM")).toBeVisible();
  const count = () => page.evaluate(() => (window as Window & { clockIntervals?: Set<number> }).clockIntervals?.size);
  expect(await count()).toBe(1);
  await page.getByRole("link", { name: "BPO Essentials home" }).press("Enter");
  await expect(page).toHaveURL("/");
  await expect.poll(count).toBe(0);
});
