import { read, ready, seedLegacy } from "./storage";
import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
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

test("clock schedule edits persist, report relative offsets and support overnight windows", async ({ browser }) => {
  const context = await browser.newContext({ timezoneId: "UTC" });
  try {
    const page = await context.newPage();
    await page.clock.install({ time: new Date("2026-12-13T12:30:40Z") });
    await page.addInitScript(() => {
      const Native = Intl.DateTimeFormat;
      Object.defineProperty(window, "__deviceZone", { value: "UTC", writable: true });
      const wrap = (formatted: Intl.DateTimeFormat, args: unknown[]) => {
        if ((args[1] as Intl.DateTimeFormatOptions | undefined)?.timeZone) return formatted;
        return new Proxy(formatted, { get(instance, key) {
          if (key === "resolvedOptions") return () => ({ ...instance.resolvedOptions(), timeZone: (window as Window & { __deviceZone?: string }).__deviceZone ?? "UTC" });
          return Reflect.get(instance, key, instance);
        } });
      };
      Intl.DateTimeFormat = new Proxy(Native, {
        apply(target, receiver, args) { return wrap(Reflect.apply(target, receiver, args), args); },
        construct(target, args, newTarget) { return wrap(Reflect.construct(target, args, newTarget), args); },
      });
    });
    await page.goto(route);
    await ready(page);
    const card = page.locator("main article").filter({ has: page.getByRole("heading", { name: "Manila" }) });
    await expect(card.getByText("8 hours ahead of you")).toBeVisible();
    await expect(card.getByText("Outside configured working hours")).toBeVisible();
    await card.getByText("Working schedule").click();
    await card.getByRole("button", { name: "Sunday" }).click();
    await card.getByLabel("Manila work start").fill("20:00");
    await card.getByLabel("Manila work end").fill("02:00");
    await card.getByRole("button", { name: "Save schedule" }).click();
    await expect(card.getByText("Within configured working hours")).toBeVisible();
    await page.evaluate(() => { (window as Window & { __deviceZone?: string }).__deviceZone = "Asia/Singapore"; });
    await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    await expect(card.getByText("Same time zone offset as you")).toBeVisible();
    await expect.poll(async () => (await read(page))?.clockSchedules?.manila).toEqual({ days: [1, 2, 3, 4, 5, 7], start: "20:00", end: "02:00" });
    await page.reload();
    await expect(page.locator("main article").filter({ has: page.getByRole("heading", { name: "Manila" }) }).getByText("Within configured working hours")).toBeVisible();
  } finally { await context.close(); }
});

test("backup restores customized city working schedules", async ({ page }) => {
  await page.goto(route);
  await ready(page);
  const card = page.locator("main article").filter({ has: page.getByRole("heading", { name: "Manila" }) });
  await card.getByText("Working schedule").click();
  await card.getByRole("button", { name: "Saturday" }).click();
  await card.getByLabel("Manila work start").fill("10:00");
  await card.getByLabel("Manila work end").fill("18:00");
  await card.getByRole("button", { name: "Save schedule" }).click();
  await expect.poll(async () => (await read(page))?.clockSchedules?.manila).toEqual({ days: [1, 2, 3, 4, 5, 6], start: "10:00", end: "18:00" });
  await page.goto("/settings");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export backup" }).click();
  const backup = JSON.parse(await readFile(await (await download).path(), "utf8"));
  expect(backup.state.clockSchedules.manila).toEqual({ days: [1, 2, 3, 4, 5, 6], start: "10:00", end: "18:00" });
  await page.getByRole("button", { name: "Clear All Data" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Clear All Data" }).click();
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Restore backup" }).click();
  await (await chooser).setFiles({ name: "clock-backup.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(backup)) });
  await page.getByRole("dialog").getByRole("button", { name: "Replace local data" }).click();
  await expect(page.getByText("Backup restored.")).toBeVisible();
  await expect.poll(async () => (await read(page))?.clockSchedules?.manila).toEqual({ days: [1, 2, 3, 4, 5, 6], start: "10:00", end: "18:00" });
});

test("concurrent clock schedules preserve city and format edits across tabs", async ({ page, context }) => {
  const other = await context.newPage();
  const manager = await context.newPage();
  await Promise.all([page.goto(route), other.goto(route), manager.goto(route)]);
  await Promise.all([ready(page), ready(other), ready(manager)]);
  const manila = page.locator("main article").filter({ has: page.getByRole("heading", { name: "Manila" }) });
  const newYork = other.locator("main article").filter({ has: other.getByRole("heading", { name: "New York" }) });
  await manila.getByText("Working schedule").click();
  await newYork.getByText("Working schedule").click();
  await manila.getByRole("button", { name: "Monday" }).click();
  await newYork.getByRole("button", { name: "Sunday" }).click();
  await manila.getByLabel("Manila work start").fill("08:00");
  await manila.getByLabel("Manila work end").fill("16:00");
  await newYork.getByLabel("New York work start").fill("20:00");
  await newYork.getByLabel("New York work end").fill("02:00");
  await Promise.all([
    manila.getByRole("button", { name: "Save schedule" }).click(),
    newYork.getByRole("button", { name: "Save schedule" }).click(),
    manager.getByRole("combobox", { name: "Time format" }).selectOption("24h"),
    add(manager).click(),
  ]);
  await Promise.all([
    expect(manila.getByRole("status")).toHaveText("Schedule saved. Overnight hours are supported."),
    expect(newYork.getByRole("status")).toHaveText("Schedule saved. Overnight hours are supported."),
  ]);
  await Promise.all([ready(page), ready(other), ready(manager)]);
  await expect(newYork.getByLabel("New York work start")).toHaveValue("20:00");
  await expect(newYork.getByLabel("New York work end")).toHaveValue("02:00");
  await expect.poll(async () => read(page)).toMatchObject({
    clockSchedules: {
      manila: { days: [2, 3, 4, 5], start: "08:00", end: "16:00" },
      "new-york": { days: [1, 2, 3, 4, 5, 7], start: "20:00", end: "02:00" },
    },
    worldClock: { format: "24h", cityIds: expect.arrayContaining(["singapore"]) },
  });
  await other.reload();
  await expect(names(manager)).toHaveText([...initial, "Singapore"]);
  await expect(format(manager)).toHaveValue("24h");
  await expect.poll(async () => (await read(page))?.clockSchedules?.["new-york"]?.end).toBe("02:00");
});
