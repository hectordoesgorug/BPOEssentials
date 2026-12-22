import { expect, test } from "@playwright/test";
import { completeAudit } from "./helpers/audit";
import { strFromU8, unzipSync } from "fflate";

test("sales records hidden contacts and clears entries independently of quotas", async ({ page }) => {
  await page.goto("/tools/sales-conversion-tracker");
  await page.getByText("Set Quota").click();
  await page.getByLabel("Count", { exact: true }).fill("1");
  await page.getByLabel("Sales", { exact: true }).fill("0.10");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await page.getByRole("radio", { name: "No", exact: true }).check();
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await page.getByRole("button", { name: "Undo Last", exact: true }).click();
  await expect(page.getByText("100%", { exact: true })).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download CSV" }).click();
  expect((await download).suggestedFilename()).toMatch(/^Conversion Tracker \d{2}-[A-Z][a-z]{2}-\d{4}\.csv$/);
  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await expect(page.locator("tbody tr")).toHaveCount(0);
  await expect(page.getByLabel("Count", { exact: true })).toHaveValue("1");
});

test("audit handles critical failures and editable category weights", async ({ page }) => {
  await page.goto("/tools/qa-call-chat-audit-scorecard");
  await page.getByLabel("Passed: All key information was provided.").check();
  await expect(page.getByText("17.50%", { exact: true })).toBeVisible();
  await page.getByRole("checkbox", { name: "Sensitive information disclosed" }).check();
  await expect(page.getByText("0.00%", { exact: true })).toBeVisible();
  await expect(page.getByText("Raw score: 17.50%")).toBeVisible();
  await page.getByRole("checkbox", { name: "Sensitive information disclosed" }).uncheck();
  await page.getByRole("tab", { name: "Edit Form" }).click();
  await page.getByLabel("Weight (%)").first().fill("65");
  await expect(page.getByText(/Total weight: 95%/)).toBeVisible();
  await page.getByRole("button", { name: "Save Form" }).click();
  await expect(page.getByText("Complete all definitions and set category weights to 100% before saving.")).toBeVisible();
  await page.getByLabel("Weight (%)").first().fill("70");
  await page.getByRole("button", { name: "Save Form" }).click();
  await expect(page.getByRole("tab", { name: "Form", exact: true })).toHaveAttribute("aria-selected", "true");
});

test("text encryption round trip and invalidation", async ({ page }) => {
  await page.goto("/tools/file-text-encrypt-decrypt");
  await page.getByRole("tab", { name: "Text" }).click();
  await page.getByLabel("Text to encrypt").fill("Hello 世界");
  await page.getByLabel("Password", { exact: true }).fill("test passphrase");
  await page.getByLabel("Confirm password", { exact: true }).fill("test passphrase");
  await page.getByRole("button", { name: "Encrypt", exact: true }).click();
  const output = page.getByRole("textbox", { name: "Result", exact: true });
  await expect(output).toBeVisible();
  const encoded = await output.inputValue();
  await page.getByLabel("Text to encrypt").fill("changed");
  await expect(output).toHaveCount(0);
  await page.getByRole("radio", { name: "Decrypt" }).check();
  await page.getByLabel("Encrypted text (Base64)").fill(encoded);
  await page.getByLabel("Password", { exact: true }).fill("test passphrase");
  await page.getByRole("button", { name: "Decrypt", exact: true }).click();
  await expect(output).toHaveValue("Hello 世界");
});

test("caption modes render and download a local image", async ({ page }) => {
  await page.goto("/tools/add-caption");
  await page.getByLabel("Image", { exact: true }).setInputFiles("tests/fixtures/batch3/alpha.png");
  await expect(page.getByLabel("Caption preview")).toBeVisible();
  await page.getByRole("radio", { name: "Caption Bar" }).check();
  await page.getByLabel("Caption", { exact: true }).fill("Hello");
  await page.getByRole("radio", { name: "Text", exact: true }).check();
  await page.getByRole("button", { name: "Top left" }).click();
  await page.getByRole("radio", { name: "PNG" }).check();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download PNG" }).click();
  expect((await download).suggestedFilename()).toBe("alpha-caption.png");
});

test("phone formatter and calling code finder", async ({ page }) => {
  await page.goto("/tools/phone-number-formatter");
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Phone Number", { exact: true }).fill("+44 20 7946 0958");
  await expect(page.getByText("+442079460958", { exact: true })).toBeVisible();
  await page.getByPlaceholder("Search countries").fill("Philippines (PH)");
  await expect(page.getByText("+63", { exact: true })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Area", exact: true })).toBeDisabled();
});

test("file encryption restores the original synthetic bytes", async ({ page }) => {
  await page.goto("/tools/file-text-encrypt-decrypt");
  const original = Buffer.from([0, 255, 10, 42, 128]);
  await page.locator('input[type="file"]').setInputFiles({ name: "sample.bin", mimeType: "application/octet-stream", buffer: original });
  await page.getByLabel("Password", { exact: true }).fill("test passphrase");
  await page.getByLabel("Confirm password", { exact: true }).fill("test passphrase");
  const encrypted = page.waitForEvent("download");
  await page.getByRole("button", { name: "Encrypt", exact: true }).click();
  const encryptedFile = await encrypted;
  const chunks: Buffer[] = [];
  for await (const chunk of (await encryptedFile.createReadStream())!) chunks.push(Buffer.from(chunk));
  await page.getByRole("radio", { name: "Decrypt" }).check();
  await page.locator('input[type="file"]').setInputFiles({ name: "sample.bin.enc", mimeType: "application/octet-stream", buffer: Buffer.concat(chunks) });
  await page.getByLabel("Password", { exact: true }).fill("test passphrase");
  const restored = page.waitForEvent("download");
  await page.getByRole("button", { name: "Decrypt", exact: true }).click();
  const file = await restored;
  expect(file.suggestedFilename()).toBe("sample.bin");
  const output: Buffer[] = [];
  for await (const chunk of (await file.createReadStream())!) output.push(Buffer.from(chunk));
  expect(Buffer.concat(output)).toEqual(original);
});

test("sales and audit export document formats", async ({ page }) => {
  await page.goto("/tools/sales-conversion-tracker");
  await page.getByLabel("Sales", { exact: true }).fill("12.34");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  for (const format of ["TSV", "TXT", "PDF", "DOCX"]) {
    await page.getByRole("button", { name: "Download format" }).click();
    const download = page.waitForEvent("download");
    await page.getByRole("menuitem", { name: format, exact: true }).click();
    expect((await download).suggestedFilename()).toMatch(new RegExp("^Conversion Tracker \\d{2}-[A-Z][a-z]{2}-\\d{4}\\." + format.toLowerCase() + "$"));
  }
  await page.goto("/tools/qa-call-chat-audit-scorecard");
  await page.getByLabel("Passed: All key information was provided.").check();
  await completeAudit(page);
  for (const format of ["PDF", "DOCX"]) {
    if (format === "DOCX") await page.getByRole("button", { name: "Download format" }).click();
    const download = page.waitForEvent("download");
    await (format === "PDF" ? page.getByRole("button", { name: "Download PDF" }) :
      page.getByRole("menuitem", { name: "DOCX" })).click();
    const file = await download;
    expect(file.suggestedFilename()).toBe("QA-TEST." + format.toLowerCase());
    const chunks: Buffer[] = [];
    for await (const chunk of (await file.createReadStream())!) chunks.push(Buffer.from(chunk));
    const bytes = Buffer.concat(chunks);
    if (format === "PDF") expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");
    else {
      const xml = strFromU8(unzipSync(bytes)["word/document.xml"]);
      for (const heading of ["QA Scorecard", "Audit details", "Assessment", "Critical / Auto-fail", "Category results", "Metric breakdown", "All key information was provided."])
        expect(xml).toContain(heading);
    }
  }
});
