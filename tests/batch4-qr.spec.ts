import { expect, test, type Page } from "@playwright/test";

async function downloadPng(page: Page, value: string) {
  await page.goto("/tools/qr-code-generator-scanner");
  await expect(page.getByRole("button", { name: /Add QR Code Generator and Scanner to favorites/ })).toBeEnabled();
  await page.getByLabel("Plain text").fill(value);
  await expect(page.getByRole("img", { name: "QR preview" })).toBeVisible();
  const event = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download PNG" }).click();
  const download = await event;
  expect(download.suggestedFilename()).toBe("qr-code.png");
  const stream = await download.createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(Buffer.from(chunk));
  return Buffer.concat(chunks);
}

test("QR generation validates content and exports SVG", async ({ page }) => {
  await page.goto("/tools/qr-code-generator-scanner");
  await page.getByRole("radio", { name: "URL", exact: true }).check();
  await page.getByLabel("Website URL").fill("javascript:alert(1)");
  await expect(page.getByRole("button", { name: "Download SVG" })).toBeDisabled();
  await page.getByLabel("Website URL").fill("https://example.com/");
  await expect(page.getByRole("img", { name: "QR preview" })).toBeVisible();
  const event = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download SVG" }).click();
  const download = await event;
  expect(download.suggestedFilename()).toBe("qr-code.svg");
  const stream = await download.createReadStream();
  let svg = "";
  for await (const chunk of stream) svg += chunk.toString();
  expect(svg).toContain("<svg");
  expect(svg).not.toContain("example.com");
  await page.getByLabel("Quiet zone (modules)").fill("3");
  await expect(page.getByRole("button", { name: "Download SVG" })).toBeDisabled();
  await page.getByRole("radio", { name: "Wi-Fi" }).check();
  await page.getByLabel("Network name").fill("Example;Network");
  await page.getByLabel("Network password").fill("secret");
  await page.getByLabel("Quiet zone (modules)").fill("4");
  await expect(page.getByRole("img", { name: "QR preview" })).toBeVisible();
  await page.getByRole("radio", { name: "Email" }).check();
  await page.getByLabel("Email address").fill("a@example.com");
  await expect(page.getByRole("img", { name: "QR preview" })).toBeVisible();
  await page.getByRole("radio", { name: "Telephone" }).check();
  await page.getByLabel("Telephone number").fill("+1 555 123 4567");
  await expect(page.getByRole("img", { name: "QR preview" })).toBeVisible();
});

test("PNG upload and explicit paste decode locally without unsafe links", async ({ page }) => {
  const png = await downloadPng(page, "javascript:alert(1)");
  await page.getByRole("radio", { name: "Scan" }).check();
  await page.evaluate(() => Object.defineProperty(window, "BarcodeDetector", { value: undefined, configurable: true }));
  await page.getByLabel("Upload or drop a QR image").setInputFiles({ name: "code.png", mimeType: "image/png", buffer: png });
  await expect(page.getByText("javascript:alert(1)", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Open HTTP/HTTPS link" })).toHaveCount(0);
  await page.getByRole("button", { name: "Cancel or clear" }).click();
  const safePng = await downloadPng(page, "https://example.com/");
  await page.getByRole("radio", { name: "Scan" }).check();
  await page.evaluate(bytes => {
    Object.defineProperty(window, "BarcodeDetector", { value: undefined, configurable: true });
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: {
      read: async () => [{ types: ["image/png"], getType: async () => new Blob([new Uint8Array(bytes)], { type: "image/png" }) }],
    } });
  }, [...safePng]);
  await page.getByRole("button", { name: "Paste image" }).click();
  await expect(page.getByRole("link", { name: "Open HTTP/HTTPS link" })).toHaveAttribute("href", "https://example.com/");
});

test("dedicated live scanner stops its camera after a code is found", async ({ page, context, request, browserName }) => {
  test.skip(browserName !== "chromium", "Canvas captureStream is tested with Chromium.");
  const png = await downloadPng(page, "https://example.com/");
  await page.getByRole("radio", { name: "Scan" }).check();
  const opened = context.waitForEvent("page");
  await page.getByRole("link", { name: "Open live scanner in new tab" }).click();
  const media = await opened;
  await media.waitForLoadState();
  expect(await media.evaluate(() => window.opener === null)).toBe(true);
  const response = await request.get("/media/qr");
  expect(response.headers()["permissions-policy"]).toContain("camera=(self), microphone=()");
  await media.evaluate(async bytes => {
    Object.defineProperty(window, "BarcodeDetector", { value: undefined, configurable: true });
    const bitmap = await createImageBitmap(new Blob([new Uint8Array(bytes)], { type: "image/png" }));
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width; canvas.height = bitmap.height;
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0); bitmap.close();
    const stream = canvas.captureStream(2);
    (window as unknown as { qrTracks: MediaStreamTrack[] }).qrTracks = stream.getTracks();
    navigator.mediaDevices.getUserMedia = async () => stream;
  }, [...png]);
  await media.getByRole("button", { name: "Start", exact: true }).click();
  await expect(media.getByText("Code found. Capture stopped.")).toBeVisible();
  expect(await media.evaluate(() => (window as unknown as { qrTracks: MediaStreamTrack[] }).qrTracks.every(t => t.readyState === "ended"))).toBe(true);
  await media.close();
});
