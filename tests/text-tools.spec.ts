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
const output = (page: Page) => page.getByRole("textbox", { name: "Output", exact: true });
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
  const formats = ["Sentence case", "lowercase", "UPPERCASE", "Title Case", "Capitalize Each Word", "camelCase", "PascalCase", "snake_case", "kebab-case"];
  await expect(main(page).locator("section.panel").first().locator('button[aria-pressed]')).toHaveCount(9);
  await expect(output(page)).toHaveJSProperty("readOnly", true);
  const results = ["Hello world", "hello world", "HELLO WORLD", "Hello World", "Hello World", "helloWorld", "HelloWorld", "hello_world", "hello-world"];
  for (const [index, expected] of results.entries()) {
    await main(page).getByRole("button", { name: new RegExp(`^${formats[index]}\\b`) }).click();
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
    if (id === "caption-formatter") await page.getByRole("combobox").first().selectOption("Single paragraph");
    if (id === "hashtag-organizer") {
      await page.getByRole("checkbox").check();
      await page.getByRole("combobox").selectOption("Comma");
    }
    if (id === converter) await main(page).getByRole("button", { name: /^snake_case\b/ }).click();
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
  await expect(main(page).getByRole("button", { name: /^UPPERCASE\b/ })).toHaveAttribute("aria-pressed", "true");
});

for (const id of ["caption-formatter", "hashtag-organizer"]) {
  test(id + " updates live, preserves input, handles copy and resets", async ({ page, context }) => {
    if (context.browser()?.browserType().name() === "chromium") await context.grantPermissions(["clipboard-write"]);
    await page.goto(route(id));
    await ready(page);
    const caption = id === "caption-formatter";
    const input = caption ? "Hello\n\n\nWorld" : "#BPO #RemoteWork #bpo, CustomerService";
    const select = caption ? page.getByLabel("Paragraph spacing") : page.getByRole("combobox");
    const copy = button(page, caption ? "Copy Caption" : "Copy Output");
    const sort = page.getByRole("checkbox");
    const counts = main(page).locator("dd");
    await expect(copy).toBeDisabled();
    await source(page).fill(input);
    if (caption) {
      await expect(output(page)).toHaveValue("Hello\n\nWorld");
      await expect(page.getByText("Output characters 12", { exact: true })).toBeVisible();
      await select.selectOption("Compact lines");
      await expect(output(page)).toHaveValue("Hello\nWorld");
      await select.selectOption("Single paragraph");
      await expect(page.getByText("Output characters 11", { exact: true })).toBeVisible();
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
    await expect(page.getByText(caption ? "Caption copied." : "Output copied.")).toBeVisible();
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

test("counter compares Unicode counts with verified, custom and advisory limits", async ({ page }) => {
  await page.goto(route(counter));
  await ready(page);
  await source(page).fill("é".repeat(281));
  const limits = main(page).getByRole("region", { name: "Platform Limits" });
  await expect(limits.getByRole("heading", { name: "X / Twitter post" })).toBeVisible();
  await expect(limits.getByText(/Over the 280 character limit by 1/)).toBeVisible();
  await expect(limits.getByRole("heading", { name: "Instagram caption" }).locator(".." )).toContainText("281 / 2,200 · Comparison limit");
  await expect(limits.getByRole("link", { name: /Source/ })).toHaveCount(0);
  await expect(limits.getByRole("heading", { name: "SEO meta description" }).locator(".." )).toContainText("Guideline");
  await expect(main(page).getByRole("heading", { name: "Top Keywords" })).toBeVisible();
  await source(page).fill("client CLIENT café café");
  await expect(main(page).getByText("client", { exact: true })).toBeVisible();
  await expect(main(page).getByText("2 times", { exact: true })).toHaveCount(2);
  await main(page).getByRole("checkbox", { name: "Skip common English words" }).uncheck();
  await source(page).fill("the THE the");
  await expect(main(page).getByText("the", { exact: true })).toBeVisible();
  const custom = main(page).getByLabel("Custom character limit");
  await custom.fill("2");
  await source(page).fill("abc");
  await expect(main(page).getByText(/Over your custom limit of 2 by 1/)).toBeVisible();
  await source(page).fill("");
  await expect(main(page).getByText("Repeated keywords will appear here.")).toBeVisible();
});

test("caption formatting, emoji insertion and copied output stay in sync", async ({ page, context }) => {
  if (context.browser()?.browserType().name() === "chromium") await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto(route("caption-formatter"));
  await ready(page);
  const input = source(page);
  const preview = page.getByLabel("Social post preview");
  const outputField = output(page);
  await input.fill("Hello 😀 #tag @client");
  await input.evaluate((element: HTMLTextAreaElement) => element.setSelectionRange(0, 5));
  await button(page, "Bold").click();
  await expect(input).toHaveValue("𝐇𝐞𝐥𝐥𝐨 😀 #tag @client");
  await expect(outputField).toHaveValue("𝐇𝐞𝐥𝐥𝐨 😀 #tag @client");
  await expect(preview).toContainText("𝐇𝐞𝐥𝐥𝐨 😀 #tag @client");
  await input.evaluate((element: HTMLTextAreaElement) => element.setSelectionRange(0, 10));
  await button(page, "Remove formatting").click();
  await expect(input).toHaveValue("Hello 😀 #tag @client");
  await input.evaluate((element: HTMLTextAreaElement) => element.setSelectionRange(5, 5));
  await button(page, "Insert ✨").click();
  await expect(input).toHaveValue("Hello✨ 😀 #tag @client");
  await expect(page.getByText("1 hashtags · 1 mentions")).toBeVisible();
  await page.getByLabel("Platform", { exact: true }).selectOption("Threads");
  await input.fill("x".repeat(500));
  await expect(page.getByText("500 / 500 · Platform limit")).toBeVisible();
  await expect(page.getByText(/Over the 500 character limit/)).toHaveCount(0);
  await input.fill("x".repeat(501));
  await expect(page.getByText(/Over the 500 character limit by 1/)).toBeVisible();
  await button(page, "Copy Caption").click();
  await expect(page.getByText("Caption copied.")).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("x".repeat(501));
  await page.goto("/settings");
  expect(JSON.stringify(await record(page))).not.toContain("Hello");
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
