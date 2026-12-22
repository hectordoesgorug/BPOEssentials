import type { Page } from "@playwright/test";

export async function completeAudit(page: Page) {
  for (const [label, value] of [["Contact ID", "TEST"], ["Contact Date", "2026-12-20"], ["Evaluator", "Analyst"], ["Agent", "Agent"]]) {
    const field = page.getByLabel(label, { exact: true });
    if (!await field.inputValue()) await field.fill(value);
  }
  const channel = page.getByLabel("Channel", { exact: true });
  if (!await channel.inputValue()) await channel.selectOption("Phone");
  for (const field of await page.locator('textarea[aria-label^="Feedback:"][required]').all()) {
    if (!(await field.inputValue()).trim()) await field.fill("Review noted.");
  }
}
