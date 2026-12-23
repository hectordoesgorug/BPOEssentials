import { tools } from "../src/lib/tools";
import { expect, test, type Page } from "@playwright/test";
import { version } from "../package.json";
import { ready } from "./storage";

let errors: string[];

test.beforeEach(async ({ page, baseURL }) => {
  errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    // Chromium reports the deliberate missing document as a console resource error.
    if (message.location().url === new URL("/missing-page", baseURL).href &&
        message.text() === "Failed to load resource: the server responded with a status of 404 (Not Found)") return;
    errors.push(message.text());
  });
});

test.afterEach(() => {
  expect(errors).toEqual([]);
});

async function checkWidth(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
}

async function navigation(page: Page) {
  const open = page.getByRole("button", { name: "Open navigation" });
  if (await open.isVisible()) await open.click();
  return page.getByRole("navigation", { name: "Main" });
}

test("homepage category cards share row bottoms and the header opens Settings", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  await ready(page);
  const cards = page.getByRole("main").locator(".category-card");
  const bottoms = await cards.evaluateAll(nodes => nodes.map(node => {
    const rect = node.getBoundingClientRect();
    return { top: rect.top, bottom: rect.bottom };
  }));
  const firstRow = bottoms.filter(rect => Math.abs(rect.top - bottoms[0].top) < 1);
  expect(firstRow.length).toBeGreaterThan(1);
  expect(Math.max(...firstRow.map(rect => rect.bottom)) - Math.min(...firstRow.map(rect => rect.bottom))).toBeLessThan(1);
  const settings = page.getByRole("banner").getByRole("link", { name: "Settings" });
  await expect(settings).toHaveAttribute("href", "/settings");
  await expect(settings).toHaveAttribute("title", "Settings");
  await settings.click();
  await expect(page).toHaveURL(/\/settings$/);
});

test("platform limit cards show compact comparison values and retain progress", async ({ page }) => {
  await page.goto("/tools/word-character-counter");
  await ready(page);
  const limits = page.getByRole("main").locator(".limit-meter");
  const instagram = limits.filter({ has: page.getByRole("heading", { name: "Instagram" }) });
  await expect(instagram).toContainText("0 / 2,200");
  await expect(instagram).not.toContainText("Comparison limit");
  await expect(instagram.getByRole("link")).toHaveCount(0);
  await expect(instagram.locator("p")).toHaveCount(0);
  await expect(limits.filter({ has: page.getByRole("heading", { name: "Facebook" }) })).toContainText("0 / 63,206");
  await expect(limits.filter({ has: page.getByRole("heading", { name: "TikTok" }) })).toContainText("0 / 4,000");
  await expect(page.getByText("Platform counting rules may differ from this Unicode code-point count.")).toBeVisible();
  await page.getByLabel("Original text").fill("a".repeat(2201));
  await expect(instagram.getByRole("progressbar")).toHaveJSProperty("value", 2200);
  await expect(instagram.getByRole("status")).toContainText("Over the 2,200 character limit");
});

test("the directory loads with branding and exposes the 61 registered utilities", async ({ page }) => {
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle("BPO Essentials");
  const brand = page.getByRole("link", { name: "BPO Essentials home" });
  await expect(brand).toBeVisible();
  await expect(brand).toContainText("BPO Essentials");
  await expect(brand.locator("svg")).toHaveAttribute("aria-hidden", "true");
  const wordmark = brand.locator("svg");
  await expect(wordmark.locator("text").last()).toHaveText("Essentials");
  const wordmarkFits = await wordmark.evaluate((svg: SVGSVGElement) => {
    const view = svg.viewBox.baseVal;
    const text = svg.querySelector<SVGTextElement>("text:last-of-type")?.getBBox();
    return !!text && text.x + text.width <= view.x + view.width;
  });
  expect(wordmarkFits).toBe(true);
  const icon = page.locator('link[rel="icon"]');
  await expect(icon).toHaveAttribute("href", "/mark.svg");
  expect((await page.request.get("/mark.svg")).headers()["content-type"]).toContain("image/svg+xml");
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1, name: "Essential tools for the way you work." })).toBeVisible();
  await expect(main.getByText(/A curated toolkit built for BPO professionals/)).toBeVisible();
  const cards = main.getByRole("link");
  await expect(main.getByRole("heading", { name: "Text Utilities" })).toBeInViewport();
  await expect(main.locator(".category-card")).toHaveCount(12);
  await expect(cards).toHaveCount(61);
  await checkWidth(page);
  const search = page.getByRole("searchbox", { name: "Search tools" });
  await search.fill("   UPPERCASE  ");
  await expect(cards).toHaveCount(1);
  await expect(cards).toHaveAttribute("href", "/tools/case-converter");
  for (const term of ["Text Utilities", "estimate reading", "Text Cleaner"]) {
    await search.fill(term);
    await expect(cards).toHaveCount(term === "Text Utilities" ? 7 : 1);
  }
  for (const name of ["World Clock",
    "JSON Formatter and Validator", "Base64 Encoder/Decoder", "URL Encoder/Decoder"]) {
    await search.fill(name);
    await expect(cards).toHaveCount(1);
    await expect(cards).toContainText(name === "JSON Formatter and Validator" ? "JSON Formatter" : name);
  }
  await search.fill("Developer Utilities");
  await expect(cards).toHaveCount(7);
  await search.fill("nonexistent tool");
  await expect(main.getByText("No matching tools")).toBeVisible();
  await expect(cards).toHaveCount(0);
  await search.clear();
  await expect(cards).toHaveCount(61);
  const nav = await navigation(page);
  const textCategory=nav.getByRole("button",{name:/Text Utilities/});
  const developerCategory=nav.getByRole("button",{name:/Developer Utilities/});
  await expect(textCategory).toHaveAttribute("aria-expanded","false");
  await textCategory.click();await developerCategory.click();
  await expect(textCategory).toHaveAttribute("aria-expanded","true");
  await expect(developerCategory).toHaveAttribute("aria-expanded","true");
  await expect(nav.getByRole("link",{name:"Text Cleaner",exact:true})).toBeVisible();
  await textCategory.click();await developerCategory.click();
  while(await nav.locator('button[aria-expanded="false"]').count())await nav.locator('button[aria-expanded="false"]').first().click();
  await expect(nav.locator('a[href^="/tools/"]')).toHaveCount(61);
  await expect(nav.getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");
  await expect(page.getByText(`v${version}`).filter({ visible: true }).first()).toBeVisible();
  const routes = await page.locator('a[href^="/tools/"]').evaluateAll(links => [...new Set(links.map(a=>a.getAttribute("href")))].sort());
  expect(routes).toEqual(tools.map(t=>t.route).sort());
  const routeResponses = await Promise.all(tools.map(tool => page.request.get(tool.route)));
  expect(routeResponses.map(response => response.status())).toEqual(tools.map(() => 200));
  await page.setViewportSize({ width: 320, height: 640 });
  await checkWidth(page);
  await expect(main.locator(".category-card").first()).toBeVisible();
  await expect(main.getByRole("link", { name: /Holiday Calendar/ })).toBeVisible();
});

test("Holiday Calendar renders the approved countries, coverage, sources and local month navigation", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-16T12:00:00Z") });
  const externalRequests: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).hostname !== "127.0.0.1") externalRequests.push(request.url());
  });
  const response = await page.goto("/tools/holiday-calendar");
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle("Holiday Calendar · BPO Essentials");
  await expect(page.getByRole("heading", { level: 1, name: "Holiday Calendar" })).toBeVisible();
  const country = page.getByRole("combobox", { name: "Country" });
  await expect(country.locator("option")).toHaveCount(12);
  const coverageLabels = new Map([
    ["PH", "Verified coverage"], ["US", "Verified coverage"], ["GB", "Partial coverage"], ["CA", "Partial coverage"],
    ["AU", "Partial coverage"], ["NZ", "Partial coverage"], ["SG", "Verified coverage"], ["IN", "Unavailable"],
    ["JP", "Verified coverage"], ["DE", "Partial coverage"], ["FR", "Partial coverage"], ["AE", "Partial coverage"],
  ]);
  const holidayList = page.getByRole("region", { name: "Holidays this month" });
  for (const [code, label] of coverageLabels) {
    await country.selectOption(code);
    await expect(holidayList.getByText(label, { exact: true })).toBeVisible();
  }
  await country.selectOption("US");
  await expect(holidayList.getByText("Christmas Day", { exact: true })).toBeVisible();
  await expect(holidayList.getByText(/Federal holiday/)).toBeVisible();
  await expect(holidayList.getByRole("link", { name: /U\.S\. Office of Personnel Management/ })).toHaveAttribute("href", /opm\.gov/);
  const christmas = page.getByRole("button", { name: /December 25, 2026: Christmas Day/ });
  await expect(christmas).toHaveClass(/has-holiday/);
  await christmas.focus();
  await expect(page.getByRole("region", { name: "Holidays on selected date" })).toContainText("Christmas Day");
  await christmas.press("Enter");
  await expect(page.getByRole("region", { name: "Holidays on selected date" })).toContainText("Christmas Day");
  await expect(page.getByText("Observed or replacement date", { exact: true })).toHaveCount(0);
  await country.selectOption("IN");
  const unavailable = holidayList.getByRole("status");
  await expect(unavailable).toContainText("Holiday data is unavailable");
  await expect(unavailable).toContainText("India");
  await expect(unavailable).toContainText("This does not mean there are no holidays");
  await country.selectOption("JP");
  await expect(holidayList.getByRole("status")).toContainText("No listed holidays for this month");
  const month = page.getByRole("heading", { name: /202\d/ });
  const initialMonth = await month.textContent();
  await page.getByRole("button", { name: "Previous month" }).click();
  await expect(month).not.toHaveText(initialMonth ?? "");
  await page.getByRole("button", { name: "Next month" }).click();
  await expect(month).toHaveText(initialMonth ?? "");
  await page.getByRole("button", { name: "Today" }).click();
  await expect(page.getByRole("button", { name: "Add Holiday Calendar to favorites" })).toBeEnabled();
  await page.getByRole("button", { name: "Add Holiday Calendar to favorites" }).click();
  await expect(page.getByRole("button", { name: "Remove Holiday Calendar from favorites" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.goto("/favorites");
  await expect(page.getByRole("main").getByRole("link", { name: /^Holiday Calendar/ })).toBeVisible();
  await page.goto("/tools/holiday-calendar");
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "Holiday Calendar" })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Country" })).toHaveValue("PH");
  await expect(month).toHaveText("December 2026");
  await expect(page.getByRole("button", { name: /Add Holiday Calendar to favorites|Remove Holiday Calendar from favorites/ })).toBeVisible();
  expect(await page.locator("[data-theme]").getAttribute("data-theme")).toBeTruthy();
  expect(externalRequests).toEqual([]);
});

test("Holiday Calendar keeps date-only holiday dates stable across device time zones", async ({ browser }) => {
  for (const timezoneId of ["Pacific/Honolulu", "Pacific/Kiritimati"]) {
    const context = await browser.newContext({ baseURL: "http://127.0.0.1:3100", timezoneId });
    const page = await context.newPage();
    await page.clock.install({ time: new Date("2026-12-16T12:00:00Z") });
    await page.goto("/tools/holiday-calendar");
    await page.getByRole("combobox", { name: "Country" }).selectOption("US");
    const christmas = page.getByRole("table").locator('time[datetime="2026-12-25"]');
    await expect(christmas).toBeVisible();
    await expect(christmas).toHaveAttribute("datetime", "2026-12-25");
    await expect(page.getByRole("region", { name: "Holidays this month" }).locator('time[datetime="2026-12-25"]')).toHaveText(/December 25, 2026/);
    await context.close();
  }
});

for (const [route, title, message] of [
  ["/favorites", "Favorites", "No favorites yet"],
  ["/recent", "Recently Used", "No recent tools"],
  ["/settings", "Settings", "Manage appearance and data on this device."],
]) {
  test(`${title} supports direct access, refresh and active navigation`, async ({ page }) => {
    expect((await page.goto(route))?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    await page.reload();
    await expect(page.getByText(message)).toBeVisible();
    await checkWidth(page);
    const nav = await navigation(page);
    await expect(nav.locator('[aria-current="page"]')).toHaveText(title);
  });
}

test.describe("before hydration", () => {
  test.use({ javaScriptEnabled: false });

  test("navigation toggles start disabled", async ({ page }, info) => {
    await page.goto("/");
    const name = info.project.name === "desktop" ? "Collapse sidebar" : "Open navigation";
    await expect(page.getByRole("button", { name })).toBeDisabled();
  });
});

test("keyboard navigation works in the compact sidebar or modal drawer", async ({ page }, info) => {
  await page.goto("/");
  const desktop = info.project.name === "desktop";
  const sidebar = page.getByRole("complementary");
  const width = () => sidebar.evaluate((element) => element.clientWidth);
  const expandedWidth = desktop ? await width() : 0;
  const dialog = page.getByRole("dialog");
  if (desktop) {
    const collapse = page.getByRole("button", { name: "Collapse sidebar" });
    await expect(collapse).toBeEnabled();
    await collapse.press("Enter");
    await expect.poll(width).toBeLessThan(expandedWidth);
    await expect(page.getByRole("button", { name: "Expand sidebar" })).toHaveAttribute("aria-expanded", "false");
  } else {
    const open = page.getByRole("button", { name: "Open navigation" });
    await expect(open).toBeEnabled();
    await open.press("Enter");
    await expect(dialog.getByRole("button", { name: "Close navigation" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(dialog.getByRole("link", { name: "Home" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(open).toBeFocused();
  }

  const nav = await navigation(page);
  await nav.getByRole("link", { name: "Favorites" }).press("Enter");
  await expect(page).toHaveURL("/favorites");
  await expect(dialog).toBeHidden();
  await (await navigation(page)).getByRole("link", { name: "Recently Used" }).click();
  await expect(page).toHaveURL("/recent");
  await page.goBack();
  await expect(page.getByText("No favorites yet")).toBeVisible();
  await page.goForward();
  await expect(page.getByText("No recent tools")).toBeVisible();
  if (desktop) {
    await page.getByRole("button", { name: "Expand sidebar" }).click();
    await expect.poll(width).toBe(expandedWidth);
    await expect(nav.getByText("Recently Used")).toBeInViewport();
  } else {
    await navigation(page);
    await page.setViewportSize({ width: 320, height: 568 });
    await checkWidth(page);
    await expect(dialog.getByRole("button", { name: "Close navigation" })).toBeInViewport();
    expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await page.setViewportSize({ width: 950, height: 700 });
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("complementary")).toBeVisible();
  }
});

test("appearance follows the OS, supports overrides and persists on reload", async ({ page, context }) => {
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.goto("/settings");
  const main = page.getByRole("main");
  const mode = (name: string) => main.getByRole("button", { name });
  const background = () => page.locator("body").evaluate((body) => getComputedStyle(body).backgroundColor);
  await expect(mode("System")).toHaveAttribute("aria-pressed", "true");
  const light = await background();
  await page.emulateMedia({ colorScheme: "dark" });
  await expect.poll(background).not.toBe(light);
  const dark = await background();
  const header = page.getByRole("banner");
  const headerLight = header.getByRole("button", { name: "Light" });
  if (await headerLight.isVisible()) {
    await headerLight.click();
    await expect(mode("Light")).toHaveAttribute("aria-pressed", "true");
  } else {
    await mode("Light").click();
  }
  await expect.poll(background).toBe(light);
  await mode("Dark").click();
  await page.emulateMedia({ colorScheme: "light" });
  await expect.poll(background).toBe(dark);
  if (await headerLight.isVisible()) {
    await expect(header.getByRole("button", { name: "Dark" })).toHaveAttribute("aria-pressed", "true");
  }
  await mode("System").click();
  await expect.poll(background).toBe(light);
  await mode("Dark").click();
  await page.getByRole("link", { name: "BPO Essentials home" }).click();
  await expect(page).toHaveURL("/");
  await expect.poll(background).toBe(dark);
  await page.reload();
  await expect.poll(background).toBe(dark);
  const storage = await context.storageState({ indexedDB: true });
  expect(storage.cookies).toEqual([]);
  expect(storage.origins).toHaveLength(1);
  expect(storage.origins[0].localStorage.map((item) => item.name)).toEqual([]);
  expect(await page.evaluate(() => indexedDB.databases())).toEqual([{ name: "bpo-essentials", version: 5 }]);
  expect(storage.origins[0]).toMatchObject({
    indexedDB: [{ name: "bpo-essentials", stores: [
      { name: "checklists", records: [] }, { name: "hashtagCollections", records: [] }, { name: "invoiceDraft", records: [] }, { name: "notes", records: [] },
      { name: "preferences", records: [{ key: "state" }] }, { name: "templates", records: [] },
    ] }],
  });
});

test("unknown addresses offer a route home", async ({ page }) => {
  const response = await page.goto("/missing-page");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  await page.getByRole("link", { name: "Return to the tool directory" }).click();
  await expect(page).toHaveURL("/");
});
