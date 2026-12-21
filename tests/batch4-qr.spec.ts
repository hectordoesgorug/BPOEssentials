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
  await page.getByRole("button", { name: "URL", exact: true }).click();
  await page.getByLabel("Website URL").fill("javascript:alert(1)");
  await expect(page.getByRole("button", { name: "Download SVG" })).toBeDisabled();
  await page.getByLabel("Website URL").fill("https://example.com/");
  await expect(page.getByRole("img", { name: "QR preview" })).toBeVisible();
  const settings = await page.getByText("Error correction", { exact: true }).boundingBox();
  const preview = await page.getByRole("img", { name: "QR preview" }).boundingBox();
  expect(settings && preview).toBeTruthy();
  if ((page.viewportSize()?.width ?? 0) >= 768) expect(preview!.x).toBeGreaterThan(settings!.x);
  else expect(preview!.y).toBeGreaterThan(settings!.y);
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
  await page.getByRole("button", { name: "Wi-Fi", exact: true }).click();
  await page.getByLabel("Network name").fill("Example;Network");
  await page.getByLabel("Network password").fill("secret");
  await page.getByLabel("Quiet zone (modules)").fill("4");
  await expect(page.getByRole("img", { name: "QR preview" })).toBeVisible();
  await page.getByRole("button", { name: "Email", exact: true }).click();
  await page.getByLabel("Email address").fill("a@example.com");
  await expect(page.getByRole("img", { name: "QR preview" })).toBeVisible();
  await page.getByRole("button", { name: "Telephone", exact: true }).click();
  await page.getByLabel("Telephone number").fill("+1 555 123 4567");
  await expect(page.getByRole("img", { name: "QR preview" })).toBeVisible();
});

test("uploaded images decode locally without unsafe links", async ({ page }) => {
  const png = await downloadPng(page, "javascript:alert(1)");
  await page.getByRole("radio", { name: "Scan" }).check();
  await page.evaluate(() => Object.defineProperty(window, "BarcodeDetector", { value: undefined, configurable: true }));
  await page.getByLabel("QR image").setInputFiles({ name: "code.png", mimeType: "image/png", buffer: png });
  await expect(page.getByText("javascript:alert(1)", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Open HTTP/HTTPS link" })).toHaveCount(0);
  await page.getByRole("button", { name: "Cancel or clear" }).click();
  await expect(page.getByRole("heading", { name: "Decoded content" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Paste image" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /live scanner/i })).toHaveCount(0);
});

test("dropped images offer only validated links", async ({ page }) => {
  const png = await downloadPng(page, "https://example.com/");
  await page.getByRole("radio", { name: "Scan" }).check();
  const data = await page.evaluateHandle(bytes => {
    const transfer = new DataTransfer();
    transfer.items.add(new File([new Uint8Array(bytes)], "code.png", { type: "image/png" }));
    return transfer;
  }, [...png]);
  await page.getByLabel("QR image").dispatchEvent("drop", { dataTransfer: data });
  await expect(page.getByRole("link", { name: "Open HTTP/HTTPS link" })).toHaveAttribute("href", "https://example.com/");
  await data.dispose();
});
