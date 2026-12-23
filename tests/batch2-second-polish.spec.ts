import { expect, test, type Download } from "@playwright/test";
import { unzipSync, strFromU8 } from "fflate";
import { PDFDocument } from "pdf-lib";
import { ready } from "./storage";
import { completeAudit } from "./helpers/audit";

async function bytes(download: Download) {
  const chunks: Buffer[] = [];
  for await (const chunk of (await download.createReadStream())!) chunks.push(Buffer.from(chunk));
  return Buffer.concat(chunks);
}
async function downloadFormat(page: import("@playwright/test").Page, format: string) {
  const pending = page.waitForEvent("download");
  if (await page.getByRole("button", { name: "Download " + format, exact: true }).isVisible()) {
    await page.getByRole("button", { name: "Download " + format }).click();
  } else {
    await page.getByRole("button", { name: "Download format" }).click();
    await page.getByRole("menuitem", { name: format, exact: true }).click();
  }
  return pending;
}

test.describe("local calendar exports", () => {
  test.use({ timezoneId: "America/Los_Angeles" });
  test("tracker downloads every format using the local date and structured reports", async ({ page }) => {
    await page.clock.setFixedTime(new Date("2026-12-23T02:00:00Z"));
    await page.goto("/tools/sales-conversion-tracker");
    await page.getByText("Set Quota").click();
    await page.getByLabel("Count", { exact: true }).fill("2");
    await page.getByLabel("Amount (USD)").fill("10");
    await page.getByLabel("Sales", { exact: true }).fill("4");
    await page.getByLabel("Notes").fill("Long sales note ".repeat(250));
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await page.getByRole("radio", { name: "No" }).check();
    await page.getByLabel("Notes").fill("No conversion");
    await page.getByRole("button", { name: "Add", exact: true }).click();
    for (const format of ["CSV", "TSV", "TXT", "PDF", "DOCX"]) {
      const file = await downloadFormat(page, format);
      expect(file.suggestedFilename()).toBe("Conversion Tracker 22-Dec-2026." + format.toLowerCase());
      const data = await bytes(file);
      if (format === "PDF") expect((await PDFDocument.load(data)).getPageCount()).toBeGreaterThan(1);
      else if (format === "DOCX") {
        const xml = strFromU8(unzipSync(data)["word/document.xml"]);
        for (const text of ["Dashboard summary", "Configured quotas", "Contact records", "No conversion", "Long sales note", "w:tblHeader"]) expect(xml).toContain(text);
      } else {
        expect(data.toString()).toContain("No conversion");
      }
    }
  });

  test("QA exports local audit date and long feedback with critical override", async ({ page }) => {
    await page.clock.setFixedTime(new Date("2026-12-23T02:00:00Z"));
    await page.goto("/tools/qa-call-chat-audit-scorecard");
    await expect(page.getByLabel("Contact ID")).toHaveAttribute("placeholder", "Call/Chat/Email ID");
    await expect(page.getByLabel("Channel")).toHaveValue("");
    await expect(page.getByLabel("Contact Date")).toHaveValue("");
    await page.getByLabel("Contact ID").fill("QA123");
    await page.getByLabel("Channel").selectOption("Chat");
    await page.getByLabel("Contact Date").fill("2026-12-20");
    await page.getByLabel("Passed: All key information was provided.").check();
    await page.getByLabel("Feedback: All key information was provided.").fill("Long feedback value ".repeat(250));
    await page.getByRole("checkbox", { name: "Sensitive information disclosed" }).check();
    await completeAudit(page);
    for (const format of ["PDF", "DOCX"]) {
      const file = await downloadFormat(page, format);
      expect(file.suggestedFilename()).toBe("QA-QA123." + format.toLowerCase());
      const data = await bytes(file);
      if (format === "PDF") expect((await PDFDocument.load(data)).getPageCount()).toBeGreaterThan(1);
      else {
        const xml = strFromU8(unzipSync(data)["word/document.xml"]);
        for (const text of ["2026-12-22", "2026-12-20", "Chat", "Department/Team", "Raw score", "Long feedback value", "w:tblHeader"]) expect(xml).toContain(text);
      }
    }
  });
});

test("NANP selection stays local and distinguishes shared calling codes", async ({ page }) => {
  const external: string[] = [];
  page.on("request", request => { if (/^https?:/.test(request.url()) && !request.url().startsWith("http://127.0.0.1:3100/")) external.push(request.url()); });
  await page.goto("/tools/phone-number-formatter");
  await ready(page);
  await page.getByRole("textbox", { name: "Phone Number", exact: true }).fill("+14145550123");
  await expect(page.getByText("Wisconsin", { exact: true })).toBeVisible();
  await page.getByRole("textbox", { name: "Phone Number", exact: true }).fill("+12125550123");
  await expect(page.getByText("New York, NY", { exact: true })).toBeVisible();
  await page.getByPlaceholder("Search countries").fill("United States (US)");
  await page.getByLabel("Search areas").fill("414");
  await page.getByLabel("Area", { exact: true }).selectOption({ label: "Wisconsin (414)" });
  await expect(page.getByText("+1 414", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Copy calling code" }).click();
  await page.getByLabel("Subscriber number").fill("555-0123");
  await expect(page.getByText("Recognized numbering pattern", { exact: true }).last()).toBeVisible();
  await expect(page.getByRole("button", { name: "Copy completed E.164 number" })).toBeEnabled();
  await page.getByPlaceholder("Search countries").fill("Canada (CA)");
  await expect(page.getByLabel("Area", { exact: true }).locator("option").filter({ hasText: "(414)" })).toHaveCount(0);
  await page.getByPlaceholder("Search countries").fill("Bahamas (BS)");
  await page.getByLabel("Search areas").fill("242");
  await expect(page.getByLabel("Area", { exact: true }).locator("option").filter({ hasText: "(242)" })).not.toHaveCount(0);
  await page.getByPlaceholder("Search countries").fill("United Kingdom (GB)");
  await expect(page.getByLabel("Area", { exact: true })).toBeDisabled();
  expect(external).toEqual([]);
});

test("caption uses the standard empty preview", async ({ page }) => {
  await page.goto("/tools/add-caption");
  await expect(page.getByRole("heading", { name: "Image preview" })).toBeVisible();
  await expect(page.getByText("No image loaded")).toBeVisible();
  await expect(page.getByText("Select images to preview them here.")).toBeVisible();
});
