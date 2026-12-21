import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { version } from "../package.json";
import { ready } from "./storage";

test("production pages and local assets carry the application header policy", async ({ request }) => {
  const html = await (await request.get("/")).text();
  const chunk = html.match(/src="(\/_next\/static\/[^"]+\.js)"/)?.[1];
  const style = html.match(/href="(\/_next\/static\/[^"]+\.css)"/)?.[1];
  expect(chunk).toBeTruthy();
  expect(style).toBeTruthy();
  for (const path of ["/", "/settings", "/tools/world-clock", "/tools/url-encoder-decoder",
    "/licenses", "/third-party-notices.txt", "/missing-page", "/mark.svg", chunk!, style!]) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(path === "/missing-page" ? 404 : 200);
    const headers = response.headers();
    expect(headers["x-powered-by"]).toBeUndefined();
    expect(headers["referrer-policy"]).toBe("no-referrer");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["permissions-policy"]).toContain("camera=()");
    expect(headers["permissions-policy"]).not.toContain("clipboard");
    const csp = headers["content-security-policy"].split("; ");
    expect(csp).toEqual(expect.arrayContaining(["frame-ancestors 'none'", "object-src 'none'",
      "base-uri 'none'", "form-action 'self'", "script-src-attr 'none'", "connect-src 'self'"]));
    expect(headers["content-type"]).toContain(path === chunk ? "javascript" : path === style ? "text/css" :
      path.endsWith(".svg") ? "image/svg+xml" : path.endsWith(".txt") ? "text/plain" : "text/html");
  }
  expect((await request.get(chunk + ".map")).status()).toBe(404);
});

test("Settings exposes local license texts without a source link", async ({ page, baseURL }) => {
  const external: string[] = [];
  page.on("request", r => { if (new URL(r.url()).origin !== baseURL) external.push(r.url()); });
  await page.goto("/settings");
  await ready(page);
  const main = page.getByRole("main");
  await expect(main.getByText("v" + version)).toBeVisible();
  await expect(main.getByRole("link", { name: "Source on GitHub" })).toHaveCount(0);
  await main.getByRole("button", { name: "Clear All Data", exact: true }).focus();
  for (const name of ["MIT License", "Third-party notices"]) {
    await page.keyboard.press("Tab");
    await expect(main.getByRole("link", { name, exact: true })).toBeFocused();
  }
  const notices = await readFile("public/third-party-notices.txt", "utf8");
  const license = await readFile("LICENSE", "utf8");
  expect(notices).toContain("core-js 3.38.1");
  expect(notices).toContain("Denis Pushkarev");
  expect(notices).toContain("Cole Bemis");
  expect(await (await page.request.get("/third-party-notices.txt")).text()).toBe(notices);
  for (const [name, hash] of [["MIT License", "project"], ["Third-party notices", "third-party"]]) {
    await main.getByRole("link", { name, exact: true }).press("Enter");
    await expect(page).toHaveURL("/licenses#" + hash);
    await expect(page).toHaveTitle("Licenses · BPO Essentials");
    await expect(page.locator("#" + hash)).toBeInViewport();
    await expect(main.locator("pre").first()).toHaveText(license);
    const groups = main.locator("details");
    expect(await groups.count()).toBeGreaterThan(50);
    await expect(main.locator("details[open]")).toHaveCount(0);
    const rendered = await groups.locator("pre").allTextContents();
    expect(rendered.join("")).toBe(notices);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await main.getByRole("link", { name: "Back to Settings" }).press("Enter");
    await expect(page).toHaveURL("/settings");
  }
  expect(external).toEqual([]);
});
