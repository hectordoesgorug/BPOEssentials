import { expect, test } from "@playwright/test";
import { ready } from "./storage";

const open = async (page: import("@playwright/test").Page) => {
  await page.goto("/tools/work-hours-calculator");
  await ready(page);
};
const rows = (page: import("@playwright/test").Page) => page.locator('fieldset').filter({ has: page.getByLabel("Task/client (optional)") });
async function keepFirst(page: import("@playwright/test").Page) {
  while (await rows(page).count() > 1) await rows(page).last().getByRole("button", { name: /Delete shift/ }).click();
}

test("total-period overtime, earnings, safe CSV export and stale-result clearing", async ({ page }) => {
  await open(page);
  await keepFirst(page);
  const first = rows(page).nth(0);
  await first.getByLabel("Task/client (optional)").fill('=SUM(1,2)');
  await first.getByLabel("End time").fill("18:00");
  await first.getByLabel("Unpaid break (min)").fill("0");
  for (let i = 1; i < 5; i++) await first.getByRole("button", { name: /Duplicate shift/ }).click();
  await expect(rows(page)).toHaveCount(5);
  await rows(page).nth(4).getByLabel("Task/client (optional)").fill("Independent shift");
  await page.getByLabel("Overtime mode").selectOption("total-period");
  await expect(page.getByLabel("Overtime threshold in minutes")).toHaveValue("2400");
  await page.getByLabel("Hourly rate (optional)").fill("150");
  await page.getByLabel("Currency").selectOption("PHP");
  await page.getByLabel("Overtime multiplier").fill("1.5");
  await page.getByRole("button", { name: "Calculate", exact: true }).click();
  const output = page.getByLabel("Calculation summary");
  await expect(output).toContainText("Net 45h 00m (45.00 h)");
  await expect(output).toContainText("Regular 40h 00m (40.00 h)");
  await expect(output).toContainText("Overtime 5h 00m (5.00 h)");
  await expect(output).toContainText("PHP 6000.00");
  await expect(output).toContainText("PHP 1125.00");
  await expect(output).toContainText("PHP 7125.00");
  await expect(page.getByText("Estimated total earnings")).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export CSV" }).click();
  const csv = await (await download).createReadStream();
  let text = "";
  for await (const part of csv) text += part.toString();
  expect(text.endsWith("\r\n")).toBe(true);
  expect(text).toContain('"\'=SUM(1,2)"');
  expect(text).toContain('"Total"');
  expect(text).toContain('"PHP 7125.00"');
  await rows(page).nth(4).getByLabel("Task/client (optional)").fill("Edited after calculation");
  await expect(page.getByRole("button", { name: "Export CSV" })).toBeDisabled();
  await expect(output).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Copy summary" })).toBeDisabled();
});

test("per-shift and total-period thresholds differ, and duplicate dated shifts still validate overlap", async ({ page }) => {
  await open(page);
  await keepFirst(page);
  await rows(page).first().getByLabel("Unpaid break (min)").fill("0");
  await page.getByRole("button", { name: "Add shift" }).click();
  for (const row of [rows(page).nth(0), rows(page).nth(1)]) await row.getByLabel("End time").fill("14:00");
  await page.getByRole("button", { name: "Calculate", exact: true }).click();
  await expect(page.getByLabel("Calculation summary")).toContainText("Overtime 0h 00m (0.00 h)");
  await page.getByLabel("Overtime mode").selectOption("total-period");
  await page.getByLabel("Overtime threshold in minutes").fill("480");
  await page.getByRole("button", { name: "Calculate", exact: true }).click();
  await expect(page.getByLabel("Calculation summary")).toContainText("Overtime 2h 00m (2.00 h)");
  await expect(page.getByLabel("Calculation summary")).not.toContainText("Estimated earnings (");
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await page.getByRole("button", { name: "Confirm Reset" }).click();
  const dated = rows(page).nth(0);
  await dated.getByText("Optional dates").click();
  await dated.getByLabel("Start date").fill("2026-01-05");
  await dated.getByLabel("End date").fill("2026-01-05");
  await dated.getByRole("button", { name: /Duplicate shift/ }).click();
  await page.getByRole("button", { name: "Calculate", exact: true }).click();
  await expect(page.getByText("Dated shifts overlap.", { exact: true })).toBeVisible();
});

test("work-hours inputs remain within a narrow viewport", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await open(page);
  await expect(page.getByLabel("Task/client (optional)").first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
