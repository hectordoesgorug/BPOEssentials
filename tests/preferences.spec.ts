import { test, expect, type Page } from "@playwright/test";
import { cities } from "../src/lib/clock";
import { backup, defaults, preferenceLock, storageKey, type Preferences } from "../src/lib/preferences";

const star = (page: Page, index = 0) => page.locator("main article button").nth(index);
const button = (page: Page, name: string) => page.locator("main").getByRole("button", { name, exact: true });
const confirm = (page: Page, name: string) => page.getByRole("dialog").getByRole("button", { name });
const first = "word-character-counter";
const second = "case-converter";
const saved = { ...defaults(), theme: "dark" as const, favorites: [second],
  recents: [{ toolId: "world-clock", lastVisited: "2099-01-01T00:00:00.000Z" }] };

async function read(page: Page): Promise<Preferences | null> {
  return page.evaluate(key => JSON.parse(localStorage.getItem(key) ?? "null"), storageKey);
}

async function seed(page: Page, state: Preferences) {
  await page.goto("/");
  await page.evaluate(([key, value]) => localStorage.setItem(key, value), [storageKey, JSON.stringify(state)]);
  await page.goto("/settings");
  await expect(button(page, "Restore backup")).toBeEnabled();
}

// Hold the real lock until every intended write is queued, including the first one.
async function hold(page: Page) {
  await page.evaluate(name => new Promise<void>(resolve => {
    void navigator.locks.request(name, () => new Promise<void>(release => {
      window.addEventListener("release-preferences", () => release(), { once: true });
      resolve();
    }));
  }), preferenceLock);
  return async (count: number, release = true) => {
    await expect.poll(() => page.evaluate(async name => (await navigator.locks.query()).pending
      ?.filter(lock => lock.name === name && lock.mode === "exclusive").length, preferenceLock)).toBe(count);
    if (release) await page.evaluate(() => window.dispatchEvent(new Event("release-preferences")));
  };
}

test("queued favorites retain independent additions and deduplicate identical selections", async ({ page, context }) => {
  const other = await context.newPage();
  await Promise.all([page.goto("/"), other.goto("/")]);
  const queue = await hold(page);
  await Promise.all([star(page).click(), star(other, 1).click()]);
  await star(other).click();
  await queue(3, false);
  expect(await read(page)).toBeNull();
  await expect(page.getByText(/Waiting to update/)).toBeVisible();
  await queue(3);
  for (const tab of [page, other]) {
    await expect(star(tab)).toHaveAttribute("aria-pressed", "true");
    await expect(star(tab, 1)).toHaveAttribute("aria-pressed", "true");
    expect((await read(tab))?.favorites.sort()).toEqual([second, first]);
    await expect(tab.locator("main [role=alert]")).toHaveCount(0);
  }
});

test("rapid appearance changes serialize with a favorite removal and a visit during navigation", async ({ page, context }) => {
  await seed(page, saved);
  const other = await context.newPage();
  await other.goto("/");
  const queue = await hold(page);
  await button(page, "Light").click();
  await button(page, "Dark").click();
  await star(other, 1).click();
  await other.locator('main a[href="/tools/text-cleaner"]').click();
  await queue(4, false);
  await other.getByRole("link", { name: "BPO Essentials home" }).click();
  await expect(other).toHaveURL("/");
  await queue(4);
  await expect.poll(async () => (await read(page))?.recents[0].toolId).toBe("text-cleaner");
  for (const tab of [page, other]) {
    await expect(tab.locator("[data-theme]")).toHaveAttribute("data-theme", "dark");
    expect(await read(tab)).toMatchObject({ favorites: [], recents: [{ toolId: "text-cleaner" }, ...saved.recents] });
  }
  await expect(star(other, 1)).toHaveAttribute("aria-pressed", "false");
  await other.goto("/settings");
  const conflict = await hold(page);
  await button(page, "Light").click();
  await conflict(1, false);
  await button(other, "System").click();
  await conflict(2);
  for (const tab of [page, other]) await expect(button(tab, "System")).toHaveAttribute("aria-pressed", "true");
  expect((await read(page))?.theme).toBe("system");
});

for (const count of [0, 19]) {
  test(`cities and format serialize with ${count} existing cities`, async ({ page, context }) => {
    const initial = cities.slice(0, count);
    await seed(page, { ...defaults(), worldClock: { cityIds: initial.map(c => c.id), format: "12h" } });
    const other = await context.newPage();
    for (const tab of [page, other]) {
      await tab.goto("/tools/world-clock");
      await expect(tab.locator("main article")).toHaveCount(count);
      await expect.poll(async () => (await read(tab))?.recents[0]?.toolId).toBe("world-clock");
    }
    const queue = await hold(page);
    await page.getByRole("combobox", { name: "City", exact: true }).selectOption(cities[count].id);
    await other.getByRole("combobox", { name: "City", exact: true }).selectOption(cities[count + 1].id);
    await button(page, "Add City").click();
    await queue(1, false);
    await button(other, "Add City").click();
    await page.getByLabel("Time format").selectOption("24h");
    await queue(3);
    const expected = cities.slice(0, Math.min(count + 2, 20));
    for (const tab of [page, other]) {
      await expect(tab.getByLabel("Time format")).toHaveValue("24h");
      await expect(tab.locator("main article h2")).toHaveText(expected.map(c => c.name));
      expect((await read(tab))?.worldClock).toEqual({ cityIds: expected.map(c => c.id), format: "24h" });
    }
    if (count === 19) await expect(other.getByText(/Couldn’t add this city/)).toBeVisible();
  });
}

async function upload(page: Page) {
  await page.locator('input[type="file"]').setInputFiles({
    name: "saved.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(backup(saved))),
  });
}

for (const restore of [true, false]) {
  test(`${restore ? "restore" : "reset"} checks confirmation inside the lock and subsequent edits use fresh data`, async ({ page, context }) => {
    await seed(page, { ...defaults(), theme: "light", favorites: ["text-cleaner"] });
    const other = await context.newPage();
    await other.goto("/");
    const ask = () => restore ? upload(page) : button(page, "Clear All Data").click();
    const accept = () => confirm(page, restore ? "Replace local data" : "Clear All Data").click();
    await ask();
    const before = await hold(page);
    await star(other).click();
    await before(1, false);
    await accept();
    await before(2, false);
    await expect(page.getByText("Updating local data…")).toBeVisible();
    await before(2);
    await expect(page.getByText(/Local data changed/)).toBeVisible();
    expect((await read(page))?.favorites).toEqual(["text-cleaner", first]);
    await ask();
    const after = await hold(page);
    await accept();
    await after(1, false);
    await star(other, 3).click();
    await after(2);
    const base = restore ? saved : defaults();
    await expect.poll(() => read(page)).toEqual({ ...base, favorites: [...base.favorites, "world-clock"] });
    await expect(page.getByText(restore ? "Backup restored." : "Local data cleared.")).toBeVisible();
    await expect(star(other)).toHaveAttribute("aria-pressed", "false");
    await expect(star(other, 3)).toHaveAttribute("aria-pressed", "true");
  });
}

test("concurrent visits invalidate a history confirmation, unrelated edits survive a fresh clear", async ({ page, context }) => {
  await seed(page, saved);
  const left = await context.newPage();
  const right = await context.newPage();
  const clear = () => button(page, "Clear Recently Used").click();
  const accept = () => confirm(page, "Clear Recently Used").click();
  await clear();
  const queue = await hold(page);
  await left.goto("/tools/" + first);
  await queue(1, false);
  await right.goto("/tools/" + second);
  await queue(2, false);
  await accept();
  await queue(3);
  await expect(page.getByText(/Local data changed/)).toBeVisible();
  for (const tab of [left, right]) {
    expect((await read(tab))?.recents.map(r => r.toolId)).toEqual([second, first, "world-clock"]);
    await tab.goto("/recent");
    await expect(tab.locator("main article a")).toHaveCount(3);
    await expect(tab.locator("main article a").first()).toHaveAttribute("href", "/tools/" + second);
  }
  await clear();
  await star(left).click();
  await expect(star(right)).toHaveAttribute("aria-pressed", "false");
  await accept();
  await expect(page.getByText("Recently Used cleared.")).toBeVisible();
  expect(await read(page)).toEqual({ ...saved, favorites: [], recents: [] });
  for (const tab of [left, right]) await expect(tab.getByText("No recent tools")).toBeVisible();
});

test("future backup, clock rollback, ties and a revisit keep actual UTC times in event order", async ({ page }) => {
  await page.goto("/settings");
  await upload(page);
  await confirm(page, "Replace local data").click();
  await expect(page.getByText("Backup restored.")).toBeVisible();
  const late = "2026-12-14T15:00:00.000Z";
  const early = "2026-12-14T14:01:00.000Z";
  let recents = saved.recents;
  for (const [toolId, lastVisited] of [[first, late], [second, early], [first, early]]) {
    await page.clock.setFixedTime(new Date(lastVisited));
    await page.goto("/tools/" + toolId);
    recents = [{ toolId, lastVisited }, ...recents.filter(r => r.toolId !== toolId)];
    await expect.poll(() => read(page)).toEqual({ ...saved, recents });
    await expect(page.locator("main [role=alert]")).toHaveCount(0);
  }
  await page.goto("/recent");
  await page.reload();
  for (const [index, { toolId }] of recents.entries()) {
    await expect(page.locator("main article a").nth(index)).toHaveAttribute("href", "/tools/" + toolId);
  }
});

test("newly unreadable data is protected when a queued edit finally executes", async ({ page }) => {
  await seed(page, saved);
  const queue = await hold(page);
  await button(page, "Light").click();
  await queue(1, false);
  await page.evaluate(key => localStorage.setItem(key, "{"), storageKey);
  await queue(1);
  await expect(page.getByText(/Saved data is unreadable/)).toBeVisible();
  await expect(button(page, "Light")).toHaveAttribute("aria-pressed", "true");
  expect(await page.evaluate(key => localStorage.getItem(key), storageKey)).toBe("{");
  await upload(page);
  await confirm(page, "Replace local data").click();
  await expect(page.getByText("Backup restored.")).toBeVisible();
  expect(await read(page)).toEqual(saved);
});

test("missing locks allow temporary edits only, rejected locks surface failure across storage events", async ({ page, context }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await seed(page, saved);
  await page.addInitScript(() => Object.defineProperty(navigator, "locks", { value: undefined, configurable: true }));
  await page.reload();
  await expect(page.getByText(/Web Locks are unavailable/)).toBeVisible();
  await expect(button(page, "Dark")).toHaveAttribute("aria-pressed", "true");
  await button(page, "Light").click();
  await expect(button(page, "Light")).toHaveAttribute("aria-pressed", "true");
  for (const action of ["Restore backup", "Clear All Data", "Clear Recently Used"]) {
    await expect(button(page, action)).toBeDisabled();
  }
  expect(await read(page)).toEqual(saved);
  await page.evaluate(() => {
    Object.defineProperty(navigator, "locks", { value: { request: () => Promise.reject(new Error("blocked")) } });
  });
  await button(page, "System").click();
  const warning = page.getByText(/Couldn’t lock local data/);
  await expect(warning).toBeVisible();
  await expect(button(page, "Dark")).toHaveAttribute("aria-pressed", "true");
  expect(await read(page)).toEqual(saved);
  const other = await context.newPage();
  await other.goto("/settings");
  await button(other, "Light").click();
  await expect(button(page, "Light")).toHaveAttribute("aria-pressed", "true");
  await expect(warning).toBeVisible();
  expect(errors).toEqual([]);
});
