import { abortWrite, hold, read, ready, record, seedLegacy } from "./storage";
import { test, expect, type Page } from "@playwright/test";
import { cities } from "../src/lib/clock";
import { backup, defaults, type Preferences } from "../src/lib/preferences";

const star = (page: Page, name: string) => {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return page.getByRole("button", { name: new RegExp(`^(?:Add ${escaped} to favorites|Remove ${escaped} from favorites)$`) });
};
const button = (page: Page, name: string) => page.locator("main").getByRole("button", { name, exact: true });
const confirm = (page: Page, name: string) => page.getByRole("dialog").getByRole("button", { name });
const first = "word-character-counter";
const second = "case-converter";
const saved = { ...defaults(), theme: "dark" as const, favorites: [second],
  recents: [{ toolId: "world-clock", lastVisited: "2099-01-01T00:00:00.000Z" }] };

async function seed(page: Page, state: Preferences) {
  await seedLegacy(page, JSON.stringify(state));
  await page.goto("/settings");
  await ready(page);
}

test("queued favorites retain independent additions and deduplicate identical selections", async ({ page, context }) => {
  const other = await context.newPage();
  await Promise.all([page.goto("/"), other.goto("/")]);
  const queue = await hold(page);
  await Promise.all([star(page, "Word and Character Counter").click(), star(other, "Case Converter").click()]);
  await star(other, "Word and Character Counter").click();
  await queue(3, false);
  await expect(star(page, "Word and Character Counter")).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByText(/Updating preferences/)).toBeVisible();
  await queue(3);
  for (const tab of [page, other]) {
    await expect(star(tab, "Word and Character Counter")).toHaveAttribute("aria-pressed", "true");
    await expect(star(tab, "Case Converter")).toHaveAttribute("aria-pressed", "true");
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
  await star(other, "Case Converter").click();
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
  await expect(star(other, "Case Converter")).toHaveAttribute("aria-pressed", "false");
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
    await page.getByRole("radio", { name: "24h", exact: true }).click();
    await queue(3);
    const expected = cities.slice(0, Math.min(count + 2, 20));
    for (const tab of [page, other]) {
      await expect(tab.getByRole("radio", { name: "24h", exact: true })).toBeChecked();
      await expect(tab.locator("main article h2")).toHaveText(expected.map(c => c.name));
      expect((await read(tab))?.worldClock).toEqual({ cityIds: expected.map(c => c.id), format: "24h" });
    }
    if (count === 19) await expect(other.getByText(/Couldn’t add this city/)).toBeVisible();
  });
}

async function upload(page: Page) {
  await expect(button(page, "Restore backup")).toBeEnabled();
  await page.locator('input[type="file"]').setInputFiles({
    name: "saved.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(backup(saved))),
  });
}

for (const restore of [true, false]) {
  test(`${restore ? "restore" : "reset"} checks confirmation inside the transaction and subsequent edits use fresh data`, async ({ page, context }) => {
    await seed(page, { ...defaults(), theme: "light", favorites: ["text-cleaner"] });
    const other = await context.newPage();
    await other.goto("/");
    const ask = () => restore ? upload(page) : button(page, "Clear All Data").click();
    const accept = () => confirm(page, restore ? "Replace local data" : "Clear All Data").click();
    await ask();
    const before = await hold(page);
    await star(other, "Word and Character Counter").click();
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
    await star(other, "World Clock").click();
    await after(2);
    const base = restore ? saved : defaults();
    await expect.poll(() => read(page)).toEqual({ ...base, favorites: [...base.favorites, "world-clock"] });
    await expect(page.getByText(restore ? "Backup restored." : "Local data cleared.")).toBeVisible();
    await expect(star(other, "Word and Character Counter")).toHaveAttribute("aria-pressed", "false");
    await expect(star(other, "World Clock")).toHaveAttribute("aria-pressed", "true");
  });
}

test("concurrent visits invalidate a history confirmation, unrelated edits survive a fresh clear", async ({ page, context }) => {
  await seed(page, saved);
  const left = await context.newPage();
  const right = await context.newPage();
  const clear = () => button(page, "Clear Recently Used").click();
  const accept = () => confirm(page, "Clear Recently Used").click();
  await Promise.all([left.goto("/"), right.goto("/")]);
  await clear();
  const queue = await hold(page);
  await left.locator('main a[href="/tools/' + first + '"]').click();
  await queue(1, false);
  await right.locator('main a[href="/tools/' + second + '"]').click();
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
  await star(left, "Case Converter").click();
  await expect(star(right, "Case Converter")).toHaveAttribute("aria-pressed", "false");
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
  const queue = await hold(page, true);
  await button(page, "Light").click();
  await queue(1, false);
  await queue(1);
  await expect(page.getByText(/Saved data is unreadable/)).toBeVisible();
  await expect(button(page, "Light")).toHaveAttribute("aria-pressed", "true");
  expect(await record(page)).toBe("{");
  await upload(page);
  await confirm(page, "Replace local data").click();
  await expect(page.getByText("Backup restored.")).toBeVisible();
  expect(await read(page)).toEqual(saved);
});

test("request success followed by abort leaves committed data intact across notifications", async ({ page, context }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await seed(page, saved);
  await abortWrite(page);
  await button(page, "System").click();
  const warning = page.getByText(/Couldn’t save changes/);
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
