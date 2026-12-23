import { read, ready, record } from "./storage";
import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { defaults } from "../src/lib/preferences";

const json = "/tools/json-formatter-validator";
const base64 = "/tools/base64-encoder-decoder";
const url = "/tools/url-encoder-decoder";
const button = (page: Page, name: string) => page.getByRole("main").getByRole("button", { name, exact: true });
const source = (page: Page) => page.getByLabel("Original text", { exact: true });
const output = (page: Page) => page.getByLabel("Output", { exact: true });
const operation = (page: Page, name = "Encode") => page.getByRole("radio", { name, exact: true });
const mode = (page: Page, name = "Component") => page.getByRole("radio", { name, exact: true });
const copy = (page: Page) => button(page, "Copy");

test.afterEach(async ({ page }) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("JSON only processes on request and invalidates results after every change", async ({ page }) => {
  await page.goto(json);
  await ready(page);
  const indent = (name: string) => page.getByRole("radio", { name, exact: true });
  const input = '{"id":9007199254740993, "a":1,"a":2}';
  await expect(indent("Two spaces")).toBeChecked();
  await button(page, "Validate").click();
  await expect(page.getByText("Enter a JSON value first.")).toBeVisible();
  await source(page).fill(input);
  await expect(page.getByText(/Valid JSON|Invalid JSON|Enter a JSON/)).toHaveCount(0);
  await expect(output(page)).toHaveValue("");
  await button(page, "Format").press("Enter");
  await expect(output(page)).toHaveValue('{\n  "id": 9007199254740993,\n  "a": 1,\n  "a": 2\n}');
  for (const [name, unit] of [["Four spaces", "    "], ["Tab", "\t"]]) {
    await indent(name).check();
    await expect(output(page)).toHaveValue("");
    await expect(copy(page)).toBeDisabled();
    await button(page, "Format").click();
    await expect(output(page)).toHaveValue('{\n' + unit + '"id": 9007199254740993,\n' + unit + '"a": 1,\n' + unit + '"a": 2\n}');
  }
  await button(page, "Minify").click();
  await expect(output(page)).toHaveValue(input.replace(" ", ""));
  await expect(source(page)).toHaveValue(input);
  await button(page, "Validate").click();
  await expect(page.getByText("Valid JSON.", { exact: true })).toBeVisible();
  await expect(output(page)).toHaveValue("");
  await expect(copy(page)).toBeDisabled();
  await button(page, "Format").click();
  await source(page).fill("[1,]");
  await expect(output(page)).toHaveValue("");
  await expect(page.getByText(/Invalid JSON/)).toHaveCount(0);
  await button(page, "Minify").click();
  await expect(page.getByText(/Invalid JSON/)).toBeVisible();
  await expect(copy(page)).toBeDisabled();
  await source(page).fill("[".repeat(129) + "]".repeat(129));
  await button(page, "Format").click();
  await expect(page.getByText(/Valid JSON.*128/)).toBeVisible();
  await indent("Four spaces").check();
  await source(page).fill("[" + "0,".repeat(72000) + "0]");
  await button(page, "Format").click();
  await expect(page.getByText(/Valid JSON.*500,000/)).toBeVisible();
  await expect(copy(page)).toBeDisabled();
  await button(page, "Clear").click();
  await expect(indent("Two spaces")).toBeChecked();
  await expect(source(page)).toHaveValue("");
  await expect(page.getByText(/Valid JSON/)).toHaveCount(0);
});

test("Base64 converts live and rejects invalid UTF-8 and noncanonical padding", async ({ page }) => {
  await page.goto(base64);
  await ready(page);
  await source(page).fill("Hello, BPO!");
  await expect(output(page)).toHaveValue("SGVsbG8sIEJQTyE=");
  await operation(page, "Decode").check();
  await expect(source(page)).toHaveValue("Hello, BPO!");
  await expect(output(page)).toHaveValue("");
  await source(page).fill("77u/YQ==");
  await expect(output(page)).toHaveValue("\uFEFFa");
  await source(page).fill("Zh==");
  await expect(page.getByText(/padding bits/)).toBeVisible();
  await expect(output(page)).toHaveValue("");
  await expect(copy(page)).toBeDisabled();
  await source(page).fill("/w==");
  await expect(page.getByText(/not valid UTF-8/)).toBeVisible();
  await button(page, "Clear").click();
  await expect(operation(page)).toBeChecked();
  await expect(source(page)).toHaveValue("");
  await expect(page.getByText(/not valid UTF-8/)).toHaveCount(0);
});

test("URI selectors preserve source, reserved escapes and literal plus signs", async ({ page }) => {
  await page.goto(url);
  await ready(page);
  const input = "https://example.invalid/a b?q=x&y=z";
  await source(page).fill(input);
  await expect(output(page)).toHaveValue(encodeURIComponent(input));
  await mode(page, "Complete URI").check();
  await expect(output(page)).toHaveValue(encodeURI(input));
  await operation(page, "Decode").check();
  await expect(source(page)).toHaveValue(input);
  await source(page).fill("%2F%26+%2520");
  await expect(output(page)).toHaveValue("%2F%26+%20");
  await mode(page, "Component").check();
  await expect(output(page)).toHaveValue("/&+%20");
  await mode(page, "Complete URI").check();
  await source(page).fill("%FF");
  await expect(page.getByText(/Cannot decode/)).toBeVisible();
  await expect(copy(page)).toBeDisabled();
  await expect(output(page)).toHaveValue("");
  await button(page, "Clear").click();
  await expect(operation(page)).toBeChecked();
  await expect(mode(page)).toBeChecked();
  await expect(page.getByText(/Cannot decode/)).toHaveCount(0);
  await expect(source(page)).toHaveValue("");
});

for (const [route, input, expected] of [[json, "[ 1 ]", "[1]"], [base64, "foo", "Zm9v"], [url, "a+b", "a%2Bb"]]) {
  test(route + " rejects oversized edits and handles explicit copy success and failure", async ({ page, context }) => {
    if (context.browser()?.browserType().name() === "chromium") await context.grantPermissions(["clipboard-write"]);
    await page.goto(route);
    await ready(page);
    await expect(copy(page)).toBeDisabled();
    await source(page).fill(input);
    if (route === json) await button(page, "Minify").click();
    await expect(output(page)).toHaveJSProperty("readOnly", true);
    await source(page).fill("x".repeat(200001));
    await expect(page.getByRole("main").getByRole("alert")).toContainText("Edit rejected");
    await expect(source(page)).toHaveValue(input);
    await expect(output(page)).toHaveValue(expected);
    await copy(page).press("Enter");
    await expect(page.getByText("Output copied.")).toBeVisible();
    await page.evaluate(() => {
      Object.defineProperty(navigator, "clipboard", {
        value: { writeText: () => Promise.reject(new DOMException("Denied", "NotAllowedError")) },
      });
    });
    await copy(page).click();
    await expect(page.getByText(/copy it manually/)).toBeVisible();
    await expect(output(page)).toHaveValue(expected);
    await button(page, "Clear").click();
    await expect(output(page)).toHaveValue("");
    await expect(copy(page)).toBeDisabled();
    await expect(page.getByRole("main").getByRole("alert")).toHaveCount(0);
  });
}

test("developer content and options stay out of storage, backups, URLs, requests and logs", async ({ page }) => {
  const marker = "privateM6test5489";
  const text = "<b>" + marker + "</b>";
  const encoded = Buffer.from(text).toString("base64");
  const host = "private5489.invalid";
  const observed: string[] = [];
  page.on("console", (message) => observed.push(message.text()));
  page.on("pageerror", (error) => observed.push(error.message));
  page.on("request", (request) => observed.push(JSON.stringify([request.url(), request.headers(), request.postData()])));
  const routes = [json, base64, url];
  for (const route of routes) {
    await page.goto(route);
    await ready(page);
    if (route === json) {
      await page.getByRole("radio", { name: "Tab", exact: true }).check();
      await source(page).fill(JSON.stringify([text]));
      await button(page, "Format").click();
      await expect(output(page)).toHaveValue('[\n\t"' + text + '"\n]');
    } else if (route === base64) {
      await source(page).fill(text);
      await expect(output(page)).toHaveValue(encoded);
      await operation(page, "Decode").check();
      await source(page).fill(encoded);
      await expect(output(page)).toHaveValue(text);
    } else {
      await mode(page, "Complete URI").check();
      const input = "https://" + host + "/" + text;
      await source(page).fill(input);
      await expect(output(page)).toHaveValue(encodeURI(input));
      await expect(page.locator("main b")).toHaveCount(0);
      expect(await page.locator("main a").evaluateAll(links => links.map(link => link.getAttribute("href"))))
        .toEqual(["/", "/#tools-developer-utilities"]);
    }
    await expect(page).toHaveURL(route);
    await expect.poll(async () => (await read(page))?.recents[0]?.toolId).toBe(route.slice(7));
    expect(await page.evaluate(() => [Object.keys(localStorage), Object.keys(sessionStorage)])).toEqual([[], []]);
    observed.push(JSON.stringify(await record(page)));
  }
  await page.goto("/settings");
  const download = page.waitForEvent("download");
  await button(page, "Export backup").click();
  const data = await readFile(await (await download).path(), "utf8");
  observed.push(data);
  const expected = { ...defaults(), recents: routes.reverse().map((route) => ({
    toolId: route.slice(7), lastVisited: expect.any(String),
  })) };
  expect(JSON.parse(data).state).toEqual(expected);
  expect(await read(page)).toEqual(expected);
  for (const secret of [marker, encoded, host]) expect(observed.join("\n")).not.toContain(secret);
});
