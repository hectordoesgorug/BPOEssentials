import { expect, test, type Page } from "@playwright/test";
import { deploymentHeaders } from "../src/lib/deployment-security";
import { tools } from "../src/lib/tools";
import { ready } from "./storage";

const origin = "http://127.0.0.1:8797";
const browserFailures: string[] = [];
test.beforeEach(async ({ context, page }) => {
  browserFailures.length = 0;
  await context.route("**/*", async route => {
    const url = route.request().url();
    if (url.startsWith(origin + "/") || /^(data:|blob:)/.test(url)) await route.continue();
    else { browserFailures.push("External request: " + url); await route.abort(); }
  });
  const watch = (target: Page) => target.on("pageerror", error => browserFailures.push(error.message));
  watch(page);
  context.on("page", watch);
  context.on("response", response => {
    if (response.status() >= 400) browserFailures.push(response.status() + " " + response.url());
  });
});
test.afterEach(() => expect(browserFailures).toEqual([]));

test("every direct route hydrates and a client transition uses the mirror origin", async ({ page }) => {
  for (const path of ["/", "/about/", "/favorites/", "/licenses/", "/privacy/", "/recent/", "/settings/",
    "/media/microphone/", "/media/webcam/", ...tools.map(tool => tool.route + "/")]) {
    const response = await page.goto(path, { waitUntil: "domcontentloaded" });
    expect(response?.status(), path).toBe(200);
    await expect(page.locator("h1").first()).toBeVisible();
    if (!path.startsWith("/media/")) await ready(page);
  }
  await page.goto("/");
  await ready(page);
  await page.locator('main a[href="/tools/case-converter/"]').first().click();
  await expect(page).toHaveURL(origin + "/tools/case-converter/");
  await ready(page);
  await page.getByLabel("Original text", { exact: true }).fill("Hello World");
  await page.getByRole("button", { name: /^UPPERCASE/ }).click();
  await expect(page.getByRole("textbox", { name: "Output", exact: true })).toHaveValue("HELLO WORLD");
  await page.evaluate(() => Object.defineProperty(navigator, "share", { configurable: true,
    value: async (value: ShareData) => { document.body.dataset.shared = JSON.stringify(value); } }));
  await page.getByRole("button", { name: "Share", exact: true }).click();
  await expect(page.locator("body")).toHaveAttribute("data-shared", JSON.stringify({ url: origin + "/tools/case-converter/" }));
  await page.getByRole("button", { name: "Add Case Converter to favorites", exact: true }).click();
  await ready(page);
  await page.reload();
  await ready(page);
  await expect(page.getByRole("button", { name: "Remove Case Converter from favorites", exact: true })).toBeVisible();
});

test("all production security response headers match, including worker and capture exceptions", async ({ request }) => {
  const rules = deploymentHeaders(true);
  const map = (headers: typeof rules[number]["headers"]) =>
    Object.fromEntries(headers.map(({ key, value }) => [key.toLowerCase(), value]));
  const common = map(rules[0].headers);
  for (const route of ["/", "/tools/device-information/", "/tools/image-to-text/",
    "/batch-4-ocr/worker.min.js", "/media/microphone/", "/media/webcam/",
    "/media/microphone", "/media/webcam/index.html", "/missing-cloudflare-proof-route"]) {
    const response = await request.get(route);
    const special = rules.find(rule => rule.source !== "/:path*" &&
      (route === rule.source || route === rule.source + "/" || route === rule.source + "/index.html"));
    const expected = { ...common, ...map(special?.headers ?? []) };
    expect(response.status(), route).toBe(route.startsWith("/missing-") ? 404 : 200);
    for (const [key, value] of Object.entries(expected)) expect(response.headers()[key], route + " " + key).toBe(value);
  }
});

test("ordinary pages deny fake capture and the dedicated documents permit only their device", async ({ page }) => {
  for (const [route, audio, video] of [
    ["/tools/device-information/", false, false],
    ["/tools/microphone-tester/", false, false],
    ["/tools/webcam-tester/", false, false],
    ["/media/microphone/", true, false],
    ["/media/webcam/", false, true],
  ] as const) {
    await page.goto(route);
    if (!route.startsWith("/media/")) await ready(page);
    else await page.waitForLoadState("networkidle");
    const actual = await page.evaluate(async () => {
      const allowed: boolean[] = [];
      for (const kind of ["audio", "video"]) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ [kind]: true });
          stream.getTracks().forEach(track => track.stop());
          allowed.push(true);
        } catch { allowed.push(false); }
      }
      return allowed;
    });
    expect(actual, route).toEqual([audio, video]);
    if (route.startsWith("/media/")) {
      await page.getByRole("button", { name: "Start", exact: true }).click();
      await expect(page.getByText("Capture active.", { exact: true })).toBeVisible();
      await page.getByRole("button", { name: "Stop", exact: true }).click();
    }
  }
});

test("local models, fonts, PDF rendering, phone labels and persisted notes work", async ({ page, context }) => {
  const requests: string[] = [];
  context.on("request", request => requests.push(request.url()));
  await page.goto("/tools/password-generator/");
  await ready(page);
  await page.getByRole("radio", { name: "Passphrase", exact: true }).check();
  await page.getByRole("button", { name: "Generate" }).click();
  await expect(page.getByText(/Estimated entropy/)).toBeVisible();
  expect(requests.some(url => url.endsWith("/data/eff-large-wordlist.txt"))).toBe(true);
  await page.goto("/tools/font-browser-preview/");
  await ready(page);
  await page.getByLabel("Preview text").fill("SYNTHETIC FONT PREVIEW");
  await expect(page.getByText("SYNTHETIC FONT PREVIEW", { exact: true }).first()).toBeVisible();
  expect(requests.some(url => /\/batch-3-fonts\/.*\.(woff2|ttf)$/.test(url))).toBe(true);
  await page.goto("/tools/pdf-to-image-converter/");
  await ready(page);
  await page.getByLabel("PDF document").setInputFiles("tests/fixtures/batch3/scan.pdf");
  await expect(page.getByText("1 selected pages")).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Convert & Download", exact: true }).click();
  expect((await download).suggestedFilename()).toBe("scan-page-01.png");
  expect(requests.some(url => url.endsWith("/batch-3-pdf/pdf.worker.min.mjs"))).toBe(true);
  await page.goto("/tools/image-to-text/");
  await ready(page);
  const image = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 900; canvas.height = 200;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "white"; ctx.fillRect(0, 0, 900, 200);
    ctx.fillStyle = "black"; ctx.font = "36px Arial";
    ctx.fillText("The meeting starts at nine tomorrow.", 30, 90);
    return canvas.toDataURL().split(",")[1];
  });
  await page.locator("input[type=file]").setInputFiles({ name: "sample.png", mimeType: "image/png", buffer: Buffer.from(image, "base64") });
  await expect(page.getByLabel("Edit text")).toHaveValue(/meeting starts at nine/i, { timeout: 90_000 });
  expect(requests.some(url => url.endsWith("/batch-4-ocr/eng.traineddata.gz"))).toBe(true);
  await page.goto("/tools/phone-number-formatter/");
  await ready(page);
  await page.getByLabel("Phone Number", { exact: true }).fill("+1 202 555 0147");
  await expect(page.getByText("+12025550147", { exact: true })).toBeVisible();
  await page.goto("/tools/notes/");
  await ready(page);
  await page.getByRole("button", { name: "New note" }).click();
  await page.getByLabel("Note title").fill("Synthetic mirror note");
  await page.getByLabel("Note body").fill("Synthetic local record");
  await page.getByRole("button", { name: "Save now" }).click();
  await ready(page);
  await page.reload();
  await ready(page);
  await page.getByRole("button", { name: /Synthetic mirror note/ }).click();
  await page.getByRole("button", { name: "Edit note", exact: true }).click();
  await expect(page.getByLabel("Note body")).toHaveValue("Synthetic local record");
});
