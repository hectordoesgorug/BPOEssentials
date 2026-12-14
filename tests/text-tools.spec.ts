import { committedTheme, read, ready, record } from "./storage";
import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { defaults } from "../src/lib/preferences";

const counter = "word-character-counter";
const converter = "case-converter";
const cleaner = "text-cleaner";
const marker = "bpoPrivate793456";
const route = (id: string) => `/tools/${id}`;
const source = (page: Page) => page.getByLabel("Original text", { exact: true });
const output = (page: Page) => page.getByLabel("Output", { exact: true });
const main = (page: Page) => page.getByRole("main");
const button = (page: Page, name: string) => main(page).getByRole("button", { name, exact: true });

let errors: string[];
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error" || message.text().toLowerCase().includes(marker.toLowerCase())) {
      errors.push(message.text());
    }
  });
  page.on("request", (request) => {
    const data = [request.url(), request.headers(), request.postData()];
    if (JSON.stringify(data).toLowerCase().includes(marker.toLowerCase())) errors.push("Text in request");
  });
});

test.afterEach(async ({ page }) => {
  expect(errors).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("live statistics, Unicode, clearing and the oversized edit safeguard", async ({ page }) => {
  await page.goto(route(counter));
  await page.reload();
  await ready(page);
  const values = main(page).locator("dd");
  await source(page).fill("Hello world.");
  await expect(values).toHaveText(["2", "12", "11", "1", "1", "1", "1 s200 words/min", "1 s130 words/min"]);
  await source(page).fill("😀\n\ne\u0301");
  await expect(values.nth(1)).toHaveText("5");
  await expect(values.nth(3)).toHaveText("3");
  await expect(values.nth(5)).toHaveText("2");
  await source(page).fill("x".repeat(200001));
  await expect(main(page).getByRole("alert")).toContainText("Edit rejected");
  await expect(source(page)).toHaveValue("😀\n\ne\u0301");
  await button(page, "Clear").press("Enter");
  await expect(source(page)).toHaveValue("");
  await expect(values.nth(0)).toHaveText("0");
  await expect(main(page).getByRole("alert")).toHaveCount(0);
});

test("all case modes update live, copy explicitly and preserve source", async ({ page, context }) => {
  if (context.browser()?.browserType().name() === "chromium") {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  } else if (context.browser()?.browserType().name() === "webkit") {
    await context.grantPermissions(["clipboard-read"]);
  }
  await page.goto(route(converter));
  await page.reload();
  await ready(page);
  const input = "Hello World";
  await source(page).fill(input);
  const selector = page.getByRole("combobox", { name: "Case format" });
  await expect(selector.locator("option")).toHaveCount(7);
  await expect(output(page)).toHaveJSProperty("readOnly", true);
  const results = ["HELLO WORLD", "hello world", "Hello World", "Hello world", "hELLO wORLD", "hello_world", "hello-world"];
  for (const [index, expected] of results.entries()) {
    await selector.selectOption({ index });
    await expect(output(page)).toHaveValue(expected);
    await expect(source(page)).toHaveValue(input);
  }
  await button(page, "Copy Output").press("Enter");
  await expect(page.getByText("Output copied.")).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("hello-world");
  await expect(source(page)).toHaveValue(input);
  await button(page, "Clear").click();
  await expect(source(page)).toHaveValue("");
  await expect(output(page)).toHaveValue("");
  await expect(button(page, "Copy Output")).toBeDisabled();
});

test("clean only on request, discard stale output, handle denied copy and reset", async ({ page }) => {
  await page.goto(route(cleaner));
  await page.reload();
  await ready(page);
  const input = "  Hello   world  \n\nHello world\nThank you  ";
  const run = button(page, "Clean Text");
  const copy = button(page, "Copy Output");
  const join = page.getByRole("checkbox", { name: "Remove line breaks" });
  await expect(page.getByRole("checkbox", { checked: true })).toHaveCount(4);
  await source(page).fill(input);
  await expect(output(page)).toHaveValue("");
  await run.press("Enter");
  await expect(output(page)).toHaveValue("Hello world\nThank you");
  await join.press("Space");
  await expect(output(page)).toHaveValue("");
  await expect(copy).toBeDisabled();
  await run.click();
  await expect(output(page)).toHaveValue("Hello world Thank you");
  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: () => Promise.reject(new DOMException("Denied", "NotAllowedError")) },
    });
  });
  await copy.click();
  await expect(page.getByText(/copy it manually/)).toBeVisible();
  await expect(output(page)).toHaveValue("Hello world Thank you");
  await expect(source(page)).toHaveValue(input);
  await source(page).fill("changed");
  await expect(output(page)).toHaveValue("");
  await expect(copy).toBeDisabled();
  await button(page, "Clear").click();
  await expect(join).not.toBeChecked();
  await expect(source(page)).toHaveValue("");
});

test("real cards, workspace stars, history and deduplicated visits", async ({ page }) => {
  await page.goto("/");
  await button(page, "Add Case Converter to favorites").click();
  await expect(page).toHaveURL("/");
  await main(page).getByRole("link", { name: /Case Converter/ }).click();
  await expect(page).toHaveURL(route(converter));
  await button(page, "Remove Case Converter from favorites").click();
  await page.goBack();
  await expect(button(page, "Add Case Converter to favorites")).toBeVisible();
  await page.goForward();
  await button(page, "Add Case Converter to favorites").click();
  await expect(button(page, "Remove Case Converter from favorites")).toBeVisible();
  await page.goto("/");
  await button(page, "Remove Case Converter from favorites").click();
  await button(page, "Add Case Converter to favorites").click();
  await expect(button(page, "Remove Case Converter from favorites")).toBeVisible();
  await page.goto("/favorites");
  await page.reload();
  await ready(page);
  await expect(main(page).getByRole("link")).toHaveAttribute("href", route(converter));
  await button(page, "Remove Case Converter from favorites").click();
  await expect(page.getByText("No favorites yet")).toBeVisible();
  for (const id of [counter, cleaner, counter]) {
    await page.goto("/");
    await main(page).locator(`a[href="${route(id)}"]`).click();
    await expect(page).toHaveURL(route(id));
    await expect.poll(async () => (await read(page))?.recents[0]?.toolId).toBe(id);
  }
  await page.goto("/recent");
  await page.reload();
  await ready(page);
  await expect(main(page).locator("article h2")).toHaveText([
    "Word and Character Counter", "Text Cleaner", "Case Converter",
  ]);
});

test("only theme and visits survive text entry, settings navigation and backup", async ({ page }) => {
  await page.goto("/settings");
  await button(page, "Dark").click();
  await committedTheme(page, "dark");
  for (const id of [counter, converter, cleaner, "caption-formatter", "hashtag-organizer"]) {
    await page.goto(route(id));
    await ready(page);
    await expect(page.locator("[data-theme]")).toHaveAttribute("data-theme", "dark");
    await source(page).fill(`<b>${marker}</b>  Second word`);
    if (id === "caption-formatter") await page.getByRole("combobox").selectOption("Single paragraph");
    if (id === "hashtag-organizer") {
      await page.getByRole("checkbox").check();
      await page.getByRole("combobox").selectOption("Comma");
    }
    if (id === converter) await page.getByRole("combobox").selectOption("snake_case");
    if (id === cleaner) {
      await page.getByRole("checkbox", { name: "Remove line breaks" }).check();
      await button(page, "Clean Text").click();
    }
    await expect(main(page).locator("b")).toHaveCount(0);
    await expect(page).toHaveURL(route(id));
    await expect.poll(async () => (await read(page))?.recents[0]?.toolId).toBe(id);
    expect(JSON.stringify(await record(page))).not.toMatch(/bpoprivate793456/i);
    expect(await page.evaluate(() => JSON.stringify([localStorage, sessionStorage]))).not.toMatch(/bpoprivate793456/i);
  }
  await page.goto("/settings");
  const download = page.waitForEvent("download");
  await button(page, "Export backup").click();
  const data = JSON.parse(await readFile(await (await download).path(), "utf8"));
  expect(data.state).toEqual({
    ...defaults(), theme: "dark",
    recents: ["hashtag-organizer", "caption-formatter", cleaner, converter, counter].map((toolId) => ({ toolId, lastVisited: expect.any(String) })),
  });
  expect(JSON.stringify(data)).not.toMatch(/bpoprivate793456/i);
  expect(await read(page)).toEqual(data.state);
  await button(page, "Light").click();
  await committedTheme(page, "light");
  await page.goto(route(converter));
  await expect(page.locator("[data-theme]")).toHaveAttribute("data-theme", "light");
  await expect(source(page)).toHaveValue("");
  await expect(page.getByRole("combobox")).toHaveValue("Uppercase");
});

for (const id of ["caption-formatter", "hashtag-organizer"]) {
  test(id + " updates live, preserves input, handles copy and resets", async ({ page, context }) => {
    if (context.browser()?.browserType().name() === "chromium") await context.grantPermissions(["clipboard-write"]);
    await page.goto(route(id));
    await ready(page);
    const caption = id === "caption-formatter";
    const input = caption ? "Hello\n\n\nWorld" : "#BPO #RemoteWork #bpo, CustomerService";
    const select = page.getByRole("combobox");
    const copy = button(page, "Copy Output");
    const sort = page.getByRole("checkbox");
    const counts = main(page).locator("dd");
    await expect(copy).toBeDisabled();
    await source(page).fill(input);
    if (caption) {
      await expect(output(page)).toHaveValue("Hello\n\nWorld");
      await expect(page.getByText("Output characters 12")).toBeVisible();
      await select.selectOption("Compact lines");
      await expect(output(page)).toHaveValue("Hello\nWorld");
      await select.selectOption("Single paragraph");
      await expect(page.getByText("Output characters 11")).toBeVisible();
    } else {
      await expect(output(page)).toHaveValue("#BPO #RemoteWork #CustomerService");
      await expect(counts).toHaveText(["4", "3", "1"]);
      await sort.press("Space");
      await expect(output(page)).toHaveValue("#BPO #CustomerService #RemoteWork");
      await select.selectOption("Comma");
      await expect(output(page)).toHaveValue("#BPO, #CustomerService, #RemoteWork");
      await select.selectOption("New line");
      await expect(counts).toHaveText(["4", "3", "1"]);
    }
    const expected = caption ? "Hello World" : "#BPO\n#CustomerService\n#RemoteWork";
    await expect(output(page)).toHaveValue(expected);
    await copy.press("Enter");
    await expect(page.getByText("Output copied.")).toBeVisible();
    await page.evaluate(() => Object.defineProperty(navigator, "clipboard", {
      value: { writeText: () => Promise.reject(new Error("denied")) },
    }));
    await copy.click();
    await expect(page.getByText(/copy it manually/)).toBeVisible();
    await source(page).fill("x".repeat(200001));
    await expect(main(page).getByRole("alert")).toContainText("Edit rejected");
    await expect(source(page)).toHaveValue(input);
    await expect(output(page)).toHaveValue(expected);
    await button(page, "Clear").click();
    await expect(select).toHaveValue(caption ? "Preserve paragraph spacing" : "Space");
    await expect(source(page)).toHaveValue("");
    await expect(output(page)).toHaveValue("");
    await expect(copy).toBeDisabled();
    if (caption) await expect(page.getByText("Output characters 0")).toBeVisible();
    else {
      await expect(sort).not.toBeChecked();
      await expect(counts).toHaveText(["0", "0", "0"]);
    }
  });
}

test("new workspaces appear in favorites and recent visits", async ({ page }) => {
  const names = ["World Clock", "Caption Formatter", "Hashtag Organizer",
    "JSON Formatter and Validator", "Base64 Encoder/Decoder", "URL Encoder/Decoder"];
  for (const name of names) {
    await page.goto("/");
    await main(page).getByRole("link", { name: new RegExp(name) }).click();
    await expect(main(page).getByRole("heading", { level: 1 })).toHaveText(name);
    await button(page, "Add " + name + " to favorites").click();
    await expect(button(page, "Remove " + name + " from favorites")).toBeVisible();
  }
  await page.goto("/favorites");
  await expect(main(page).locator("article h2")).toHaveText(names);
  await page.goto("/recent");
  await expect(main(page).locator("article h2")).toHaveText([...names].reverse());
});

test("unknown tools return 404 and no visits are recorded for searches or shared routes", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("searchbox").fill("uppercase");
  await page.goto("/settings");
  await expect.poll(() => read(page)).toEqual(defaults());
  for (const slug of ["missing-tool", "json-formatter", "url-decoder"]) {
    expect((await page.request.get(route(slug))).status()).toBe(404);
  }
  await page.goto("/recent");
  await expect(main(page).getByText("No recent tools")).toBeVisible();
  await expect.poll(() => read(page)).toEqual(defaults());
});
