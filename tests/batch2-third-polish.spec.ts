import { expect, test } from "@playwright/test";
import { unzipSync, strFromU8 } from "fflate";
import { ready } from "./storage";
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

test("audit labels and columns stay aligned through validation and long feedback", async ({ page }, testInfo) => {
  await page.goto("/tools/qa-call-chat-audit-scorecard");
  const details = page.locator(".audit-details");
  const inputs = details.locator("input, select");
  for (const label of ["Contact ID", "Channel", "Contact Date", "Evaluator", "Agent"]) {
    const control = details.getByLabel(label, { exact: true });
    await expect(control).toHaveAttribute("required", "");
    await expect(control.locator("..")).toContainText(label + " *");
  }
  await expect(details.getByLabel("Department/Team")).not.toHaveAttribute("required");
  const positions = await inputs.evaluateAll(els => els.map(el => {
    const r = el.getBoundingClientRect(); return [r.top, r.height];
  }));
  if (testInfo.project.name !== "mobile") {
    expect(positions[0][0]).toBe(positions[1][0]);
    expect(positions[1][0]).toBe(positions[2][0]);
  }
  expect(positions.every(p => p[1] === 44)).toBe(true);
  const widths = () => page.locator(".audit-table thead th").evaluateAll(els => els.map(el => el.getBoundingClientRect().width));
  const before = await widths();
  const feedback = page.getByLabel("Feedback: All key information was provided.");
  const height = () => feedback.evaluate(el => el.getBoundingClientRect().height);
  const initialHeight = await height();
  await feedback.fill("UnbrokenFeedback".repeat(100));
  await feedback.blur();
  await expect(feedback).toHaveAttribute("aria-invalid", "false");
  await page.getByLabel("Passed: All key information was provided.").check();
  await page.getByLabel("Passed: All key information was provided.").uncheck();
  await feedback.fill("  ");
  await feedback.blur();
  await expect(feedback).toHaveAttribute("aria-invalid", "true");
  expect(await widths()).toEqual(before);
  await feedback.fill("UnbrokenFeedback".repeat(100));
  expect(await height()).toBe(initialHeight);
  expect(await feedback.evaluate(el => {
    const s = getComputedStyle(el); return [s.resize, s.overflowWrap, el.scrollWidth <= el.clientWidth, el.scrollHeight > el.clientHeight];
  })).toEqual(["vertical", "anywhere", true, true]);
  if (testInfo.project.name === "desktop") {
    await feedback.scrollIntoViewIfNeeded();
    const box = (await feedback.boundingBox())!;
    await page.mouse.move(box.x + box.width - 3, box.y + box.height - 3);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width - 3, box.y + box.height + 35, { steps: 6 });
    await page.mouse.up();
    expect(await height()).toBeGreaterThan(initialHeight);
    expect(await widths()).toEqual(before);
  }
});

test("renamed tools retain routes, search, favorites and sidebar typography", async ({ page }) => {
  const entries = [
    ["date-working-days-calculator", "Date Calculator", "Date and Working Days Calculator"],
    ["performance-metrics-calculator", "KPI Calculators", "Performance Metrics Calculator"],
    ["shift-handoff-generator", "EOD/Handover Generator", "End-of-Day & Shift Handoff Generator"],
    ["font-browser-preview", "Font Browser", "Font Browser and Preview"],
    ["qr-code-generator-scanner", "QR Generator and Scanner", "QR Code Generator and Scanner"],
    ["json-formatter-validator", "JSON Formatter", "JSON Formatter and Validator"],
  ];
  for (const [id, name, previous] of entries) {
    await page.goto("/");
    await page.getByRole("searchbox", { name: "Search tools" }).fill(previous);
    await expect(page.locator("main").getByRole("link", { name: new RegExp(name) })).toHaveAttribute("href", "/tools/" + id);
    await page.goto("/tools/" + id);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
    await page.getByRole("button", { name: "Add " + name + " to favorites" }).click();
    const sidebar = page.locator("#sidebar");
    const nav = await sidebar.isVisible() ? sidebar : page.getByRole("dialog", { name: "Navigation" });
    if (!(await sidebar.isVisible())) await page.getByRole("button", { name: "Open navigation" }).click();
    const link = nav.getByRole("link", { name, exact: true });
    await expect(link).toHaveAttribute("href", "/tools/" + id);
    expect(await link.locator("span").evaluate(el => getComputedStyle(el).fontSize)).toBe("13.5px");
  }
  await page.goto("/favorites");
  for (const [, name] of entries) await expect(page.locator("main").getByRole("link", { name: new RegExp(name) })).toBeVisible();
});

test("phone placeholders and compact completion row", async ({ page }) => {
  await page.goto("/tools/phone-number-formatter");
  await ready(page);
  await expect(page.getByPlaceholder("+1 202 555 0147")).toBeVisible();
  await expect(page.locator("select").first().locator("option").first()).toHaveText("Select country");
  await page.getByPlaceholder("Search countries").fill("Philippines (PH)");
  await page.getByLabel("National number").fill("9753035287");
  await expect(page.getByText("Recognized numbering pattern")).toBeVisible();
  const input = (await page.getByLabel("National number").boundingBox())!;
  const copy = (await page.getByRole("button", { name: "Copy completed E.164 number" }).boundingBox())!;
  expect(copy.x).toBeGreaterThan(input.x);
  expect(copy.y).toBe(input.y);
  await expect(page.getByRole("button", { name: "Copy completed E.164 number" })).toBeEnabled();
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
  await expect(feedback).toHaveAttribute("aria-invalid", "true");
  await expect(feedback).toHaveAccessibleDescription(/add feedback for each failed metric/);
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
  await ready(page);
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
  await expect(page.getByText("Recognized numbering pattern", { exact: true })).toBeVisible();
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
