import { expect, test, type Page } from "@playwright/test";
import { defaults } from "../src/lib/preferences";
import { tools } from "../src/lib/tools";
import { abortWrite, hold, ready, seedLegacy } from "./storage";

const favorites = tools.slice(0, 4).map(tool => tool.id);
const cards = (page: Page) => page.locator('main article button[aria-label^="Remove "]');

async function openList(page: Page, route: string) {
  await seedLegacy(page, JSON.stringify({ ...defaults(), favorites }));
  await page.goto(route);
  await ready(page);
  await expect(cards(page)).toHaveCount(4);
}

for (const route of ["/favorites", "/tools/world-clock"]) {
  test(`${route} restores focus after first, middle, last and only removal`, async ({ page }) => {
    await openList(page, route);
    const controls = cards(page);
    const names = await controls.evaluateAll(nodes => nodes.map(node => node.getAttribute("aria-label")!));
    for (const [position, target, remaining] of [[0, 1, 3], [1, 3, 2], [1, 1, 1]]) {
      await controls.nth(position).press("Enter");
      await expect(controls).toHaveCount(remaining);
      await expect(page.getByRole("button", { name: names[target], exact: true })).toBeFocused();
      await ready(page);
    }
    await page.keyboard.press("Enter");
    await expect(controls).toHaveCount(0);
    await expect(page.locator(route === "/favorites" ? "main h1" : "#city-select")).toBeFocused();
  });

  test(`${route} respects moved focus and keeps the control on failure`, async ({ page }) => {
    await openList(page, route);
    const queue = await hold(page);
    await cards(page).first().press("Enter");
    await queue(1, false);
    await expect(cards(page).first()).toBeFocused();
    const home = page.getByRole("link", { name: "BPO Essentials home" });
    await home.focus();
    await queue(1);
    await expect(cards(page)).toHaveCount(3);
    await expect(home).toBeFocused();
    await abortWrite(page);
    await cards(page).first().press("Enter");
    await expect(page.getByText(/Couldn’t save/)).toBeVisible();
    await expect(cards(page)).toHaveCount(3);
    await expect(cards(page).first()).toBeFocused();
  });

  test(`${route} cannot reclaim focus after navigation`, async ({ page }) => {
    await openList(page, route);
    const queue = await hold(page);
    await cards(page).first().press("Enter");
    await queue(1, false);
    await page.getByRole("link", { name: "BPO Essentials home" }).press("Enter");
    const search = page.getByRole("searchbox", { name: "Search tools" });
    await search.focus();
    await queue(1);
    await ready(page);
    await expect(search).toBeFocused();
  });
}

test("remote removal recovers only lost focus and empty city search remains reachable", async ({ page, context }) => {
  await openList(page, "/tools/world-clock");
  const other = await context.newPage();
  await other.goto("/tools/world-clock");
  await ready(other);
  await cards(page).first().focus();
  await cards(other).first().click();
  await expect(page.getByRole("button", { name: "Remove New York" })).toBeFocused();
  const filter = page.getByRole("searchbox");
  await filter.fill("no match");
  await cards(other).first().click();
  await expect(cards(page)).toHaveCount(2);
  await expect(filter).toBeFocused();
  for (const count of [1, 0]) {
    await cards(page).first().press("Enter");
    await expect(cards(page)).toHaveCount(count);
  }
  await expect(filter).toBeFocused();
});

test("route metadata survives direct loading, refresh and browser history", async ({ page }) => {
  test.setTimeout(120_000);
  for (const [path, title] of [
    ["/", ""], ["/favorites", "Favorites"], ["/recent", "Recently Used"], ["/settings", "Settings"],
    ...tools.map(tool => [tool.route, tool.name]), ["/missing-page", "Page Not Found"],
  ]) {
    const expected = title ? title + " · BPO Essentials" : "BPO Essentials";
    await page.goto(path);
    await expect(page).toHaveTitle(expected);
    await page.reload();
    await expect(page).toHaveTitle(expected);
  }
  await page.goto("/");
  await ready(page);
  await page.locator('main a[href="/tools/world-clock"]').press("Enter");
  await expect(page).toHaveTitle("World Clock · BPO Essentials");
  await page.goBack();
  await expect(page).toHaveTitle("BPO Essentials");
  await page.goForward();
  await expect(page).toHaveTitle("World Clock · BPO Essentials");
});

test("reflow keeps navigation, headings and controls within the viewport", async ({ page }) => {
  for (const path of ["/", "/tools/base64-encoder-decoder", "/tools/world-clock", "/settings"]) {
    await page.goto(path);
    await ready(page);
    for (const width of [320, 360, 390, 640, 768, 1024, 1280, 1920]) {
      await page.setViewportSize({ width, height: width === 320 ? 200 : 740 });
      for (const scale of [100, 200]) {
        const overflow = await page.evaluate(scale => {
          document.documentElement.style.fontSize = scale + "%";
          return [...document.querySelectorAll("html, header, main, h1, article, button, select")]
            .filter(node => node.scrollWidth > node.clientWidth + 1).map(node => node.tagName);
        }, scale);
        expect(overflow, `${path} at ${width}px and ${scale}%`).toEqual([]);
      }
    }
  }
  await page.setViewportSize({ width: 320, height: 480 });
  const open = page.getByRole("button", { name: "Open navigation" });
  await open.press("Enter");
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("button", { name: "Close navigation" })).toBeFocused();
  expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.keyboard.press("Escape");
  await expect(open).toBeFocused();
});

test("delayed loading, pending changes and failed saves leave the narrow workspace unobstructed", async ({ page, context }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ colorScheme: "dark" });
  const other = await context.newPage();
  await other.goto("/settings");
  await ready(other);
  await page.goto("/settings");
  await ready(page);
  const queue = await hold(other);
  await page.reload();
  await page.addStyleTag({ content: "html { font-size: 200% }" });
  const status = page.locator("[data-storage]");
  const top = () => page.locator("main h1").evaluate(el => el.getBoundingClientRect().top + scrollY);
  await expect(status).toHaveText("Loading preferences…");
  await expect(page.locator("main [aria-label=Light]")).toBeDisabled();
  for (const name of ["Export backup", "Restore backup", "Clear All Data"]) {
    await expect(page.getByRole("button", { name, exact: true })).toBeDisabled();
  }
  await page.getByRole("link", { name: "BPO Essentials home" }).focus();
  const initial = await top();
  await queue(0);
  await ready(page);
  await expect(page.getByRole("link", { name: "BPO Essentials home" })).toBeFocused();
  expect(await top()).toBe(initial);
  const release = await hold(other);
  await page.locator("main [aria-label=Light]").press("Enter");
  await release(1, false);
  await expect(status).toHaveText("Updating preferences…");
  expect(await status.evaluate(el => el.getBoundingClientRect().bottom <= document.querySelector("main h1")!.getBoundingClientRect().top)).toBe(true);
  expect(await top()).toBe(initial);
  await release(1);
  await ready(page);
  await page.reload();
  await expect(page.locator("[data-theme]")).toHaveAttribute("data-theme", "light");
  await abortWrite(page);
  await page.locator("main [aria-label=Dark]").press("Enter");
  await expect(page.getByText(/Couldn’t save/)).toBeVisible();
  await expect(page.locator("[data-theme]")).toHaveAttribute("data-theme", "light");
});

test("long confirmations start at the warning and return to a usable location", async ({ page }) => {
  await page.goto("/tools/world-clock");
  await ready(page);
  await page.goto("/settings");
  await ready(page);
  await page.setViewportSize({ width: 320, height: 480 });
  await page.addStyleTag({ content: "html { font-size: 200% }" });
  const dialog = page.getByRole("dialog");
  for (const name of ["Clear Recently Used", "Clear All Data"]) {
    const trigger = page.getByRole("button", { name, exact: true });
    await trigger.press("Enter");
    await expect(dialog.getByRole("heading")).toBeFocused();
    await expect(dialog.getByRole("heading")).toBeInViewport();
    expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await page.keyboard.press("Tab");
    await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
    await trigger.press("Enter");
    await dialog.getByRole("button", { name, exact: true }).press("Enter");
    await ready(page);
    await expect(page.locator("#local-title")).toBeFocused();
  }
});

test("a late mobile breakpoint event keeps keyboard navigation open until desktop", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 740 });
  await page.addInitScript(() => {
    // Share the real query so we can deliver its change after the drawer opens.
    const match = window.matchMedia.bind(window);
    const desktop = match("(min-width: 56rem)");
    window.matchMedia = query => query === desktop.media ? desktop : match(query);
  });
  await page.goto("/settings");
  await ready(page);
  await page.setViewportSize({ width: 320, height: 480 });
  const open = page.getByRole("button", { name: "Open navigation" });
  const drawer = page.getByRole("dialog", { name: "Navigation" });
  await open.press("Enter");
  await expect(drawer).toBeVisible();
  await page.evaluate(() => {
    const query = window.matchMedia("(min-width: 56rem)");
    query.dispatchEvent(new MediaQueryListEvent("change", { matches: query.matches, media: query.media }));
  });
  await expect(drawer.getByRole("button", { name: "Close navigation" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(open).toBeFocused();
  await open.press("Enter");
  await expect(drawer).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(drawer).toBeHidden();
  await expect(page.getByRole("button", { name: "Collapse sidebar" })).toBeVisible();
});
