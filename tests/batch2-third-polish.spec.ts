import { expect, test } from "@playwright/test";
import { unzipSync, strFromU8 } from "fflate";
import { completeAudit } from "./helpers/audit";

test("QA rows stay compact and center checkbox targets while feedback expands", async ({ page }) => {
  await page.goto("/tools/qa-call-chat-audit-scorecard");
  const row = page.locator(".audit-table tbody tr").first();
  const feedback = row.locator("textarea");
  expect((await row.boundingBox())!.height).toBeLessThanOrEqual(64);
  for (const checkbox of await row.getByRole("checkbox").all()) {
    const box = (await checkbox.boundingBox())!;
    const cell = (await checkbox.locator("xpath=ancestor::td").boundingBox())!;
    expect(Math.abs(box.x + box.width / 2 - cell.x - cell.width / 2)).toBeLessThanOrEqual(1);
    expect(Math.abs(box.y + box.height / 2 - cell.y - cell.height / 2)).toBeLessThanOrEqual(1);
  }
  await feedback.fill("Detailed feedback.\n".repeat(30));
  expect(await feedback.evaluate(el => el.scrollHeight > el.clientHeight)).toBe(true);
  await expect(feedback).toHaveValue("Detailed feedback.\n".repeat(30));
});

test("QA requires details and failed feedback and exports semantic statuses", async ({ page }) => {
  await page.goto("/tools/qa-call-chat-audit-scorecard");
  const pdf = page.getByRole("button", { name: "Download PDF" });
  await expect(pdf).toBeDisabled();
  await page.getByLabel("Contact ID").fill("   ");
  await page.getByLabel("Contact ID").blur();
  await expect(page.getByText("Contact ID is required.")).toBeVisible();
  await page.getByLabel("Contact ID").fill("CASE");
  await page.getByLabel("Passed: All key information was provided.").check();
  await page.getByLabel("N/A: Provided the most appropriate solution.").check();
  await completeAudit(page);
  await page.getByLabel("Passing Rate (%)").fill("90");
  await expect(pdf).toBeEnabled();
  const feedback = page.getByLabel("Feedback: Answered all queries adequately.");
  await feedback.fill("  ");
  await feedback.blur();
  await expect(pdf).toBeDisabled();
  await expect(page.getByText("Feedback is required for a failed metric.")).toBeVisible();
  await feedback.fill("Needs follow-up.");
  await page.getByRole("checkbox", { name: "Sensitive information disclosed" }).check();
  await expect(pdf).toBeEnabled();
  await page.getByRole("button", { name: "Download format" }).click();
  const pending = page.waitForEvent("download");
  await page.getByRole("menuitem", { name: "DOCX" }).click();
  const chunks: Buffer[] = [];
  for await (const chunk of (await (await pending).createReadStream())!) chunks.push(Buffer.from(chunk));
  const xml = strFromU8(unzipSync(Buffer.concat(chunks))["word/document.xml"]);
  for (const value of ["Metric breakdown", "166534", "B91C1C", "475569", "FEE2E2", "Raw score"]) expect(xml).toContain(value);
  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await expect(pdf).toBeDisabled();
  await expect(page.getByLabel("Passing Rate (%)")).toHaveValue("90");
});

test("finder validates completion and copies E.164", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/tools/phone-number-formatter");
  await page.getByPlaceholder("Search countries").fill("United States (US)");
  await page.getByLabel("Search areas").fill("New York");
  const area = page.getByLabel("Area", { exact: true });
  await expect(area.locator("option").filter({ hasText: "New York, NY (212)" })).toHaveCount(1);
  await expect(area.locator("option").filter({ hasText: "New York, NY (646)" })).toHaveCount(1);
  await area.selectOption({ label: "New York, NY (212)" });
  const copy = page.getByRole("button", { name: "Copy completed E.164 number" });
  await page.getByLabel("Subscriber number").fill("555");
  await expect(copy).toBeDisabled();
  await page.getByLabel("Subscriber number").fill("555-0123");
  await copy.click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("+12125550123");
  await page.getByPlaceholder("Search countries").fill("United Kingdom (GB)");
  await expect(page.getByLabel("National number")).toHaveValue("");
  await page.getByLabel("National number").fill("020 7946 0958");
  await expect(page.getByText("+44 20 7946 0958", { exact: true })).toBeVisible();
  await copy.click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("+442079460958");
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await page.getByRole("button", { name: "Confirm Reset" }).click();
  await expect(page.getByPlaceholder("Search countries")).toHaveValue("");
});

test("Clear descriptions appear on hover and keyboard focus without moving controls", async ({ page }) => {
  for (const [route, description] of [
    ["sales-conversion-tracker", "Clear all contacts. Keep quotas and currency."],
    ["qa-call-chat-audit-scorecard", "Clear audit entries, scores and feedback. Keep the current form and passing rate."],
    ["add-caption", "Clear captions and caption settings. Keep the image."]
  ]) {
    await page.goto("/tools/" + route);
    if (route === "add-caption") {
      await page.getByLabel("Image", { exact: true }).setInputFiles("tests/fixtures/batch3/alpha.png");
    }
    const clear = page.getByRole("button", { name: "Clear", exact: true });
    await expect(clear).toHaveAttribute("aria-description", description);
    if (route === "sales-conversion-tracker") continue;
    await clear.scrollIntoViewIfNeeded();
    const before = await clear.boundingBox();
    await clear.focus();
    await expect(page.locator('[role="tooltip"]')).toHaveText(description);
    expect(await clear.boundingBox()).toEqual(before);
    await clear.hover();
    await clear.click();
  }
});
