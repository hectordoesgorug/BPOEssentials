import { expect, test } from "@playwright/test";
import { completeAudit } from "./helpers/audit";

test("quota states and validated tracker edits retain settings", async ({ page }) => {
  await page.goto("/tools/sales-conversion-tracker");
  await page.getByText("Set Quota").click();
  await page.getByLabel("Count", { exact: true }).fill("2");
  await page.getByLabel("Amount (USD)").fill("5");
  const add = async (value: string) => {
    await page.getByLabel("Sales", { exact: true }).fill(value);
    await page.getByRole("button", { name: "Add", exact: true }).click();
  };
  const metric = (name: string) => page.locator("div.rounded-lg").filter({ has: page.getByText(name, { exact: true }) }).first();
  await add("2");
  await expect(metric("Count to Quota")).toContainText("1");
  await expect(metric("Amount to Quota")).toContainText("USD 3.00");
  await expect(metric("Amount to Quota")).toHaveClass(/text-error/);
  await add("3");
  await expect(metric("Count to Quota")).toContainText("0");
  await expect(metric("Amount to Quota")).toContainText("USD 0.00");
  await add("1");
  await expect(metric("Count to Quota")).toContainText("+1");
  await expect(metric("Amount to Quota")).toContainText("+USD 1.00");
  await expect(metric("Amount to Quota")).toHaveClass(/text-success/);
  const first = page.locator("tbody tr").first();
  const timestamp = await first.locator("td").nth(1).innerText();
  await page.getByRole("button", { name: "Edit conversion 1" }).click();
  await page.getByLabel("Edit amount").fill("0.001");
  await page.getByRole("button", { name: "Save conversion 1" }).click();
  await expect(page.getByText("Enter an amount with up to two decimal places.")).toBeVisible();
  await page.getByLabel("Edit amount").fill("4.25");
  await page.getByLabel("Edit notes").fill("Updated");
  await page.getByRole("button", { name: "Save conversion 1" }).click();
  await expect(first).toContainText("USD 4.25");
  await expect(first).toContainText(timestamp);
  await expect(metric("Amount to Quota")).toContainText("+USD 3.25");
  await page.getByRole("button", { name: "Download format" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitem", { name: "TSV" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Download format" })).toBeFocused();
  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await expect(page.locator("tbody tr")).toHaveCount(0);
  await expect(page.getByLabel("Count", { exact: true })).toHaveValue("2");
  await expect(page.getByLabel("Amount (USD)")).toHaveValue("5");
});

test("scorecard saves valid definitions and clears assessment independently", async ({ page }) => {
  await page.goto("/tools/qa-call-chat-audit-scorecard");
  await page.getByLabel("Contact ID").fill("A/123");
  await page.getByLabel("Channel").selectOption("Email");
  await expect(page.getByLabel("Evaluator")).toHaveAttribute("placeholder", "Quality Analyst's Name");
  await page.getByLabel("Passing Rate (%)").fill("101");
  await expect(page.getByText("Enter 1–100%.")).toBeVisible();
  await page.getByLabel("Passing Rate (%)").fill("10");
  await page.getByLabel("Passed: All key information was provided.").check();
  await page.getByLabel("Feedback: All key information was provided.").fill("Helpful response");
  await expect(page.getByText("17.50%", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Final Score")).toHaveClass(/text-success/);
  await page.getByLabel("Passing Rate (%)").fill("90");
  await expect(page.getByText("Final Score")).toHaveClass(/text-error/);
  await page.getByLabel("N/A: All key information was provided.").check();
  await expect(page.getByLabel("Passed: All key information was provided.")).toBeDisabled();
  await page.getByLabel("N/A: All key information was provided.").uncheck();
  await expect(page.getByLabel("Passed: All key information was provided.")).not.toBeChecked();
  await page.getByRole("checkbox", { name: "Sensitive information disclosed" }).check();
  await expect(page.getByText("Raw score: 0.00%")).toBeVisible();
  await expect(page.getByText("Final Score")).toHaveClass(/text-error/);
  await page.getByRole("tab", { name: "Edit Form" }).click();
  await expect(page.getByRole("button", { name: "Download PDF" })).toHaveCount(0);
  await page.getByLabel("Metric", { exact: true }).first().fill("Updated information");
  await page.getByRole("button", { name: "Save Form" }).click();
  await expect(page.getByLabel("Feedback: Updated information")).toHaveValue("Helpful response");
  await completeAudit(page);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download PDF" }).click();
  expect((await download).suggestedFilename()).toBe("QA-A_123.pdf");
  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await expect(page.getByLabel("Feedback: Updated information")).toHaveValue("");
  await expect(page.getByLabel("Passing Rate (%)")).toHaveValue("90");
  await expect(page.getByRole("checkbox", { name: "Sensitive information disclosed" })).not.toBeChecked();
});

test("custom captions can be independently edited, moved and exported", async ({ page }) => {
  await page.goto("/tools/add-caption");
  await expect(page.getByRole("radio", { name: "Custom" })).toHaveCount(0);
  const png = await page.evaluate(() => {
    const c = document.createElement("canvas"); c.width = 800; c.height = 600;
    const ctx = c.getContext("2d")!; ctx.fillStyle = "white"; ctx.fillRect(0, 0, 800, 600);
    return c.toDataURL("image/png").split(",")[1];
  });
  await page.getByLabel("Image", { exact: true }).setInputFiles({ name: "test.png", mimeType: "image/png", buffer: Buffer.from(png, "base64") });
  await page.getByRole("radio", { name: "Custom" }).check();
  await page.getByRole("textbox", { name: "Caption", exact: true }).fill("First");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  const first = page.getByRole("button", { name: "Caption First" });
  await expect(first).toHaveAttribute("aria-pressed", "true");
  const before = await first.boundingBox();
  await first.focus(); await page.keyboard.press("ArrowRight");
  expect((await first.boundingBox())!.x).toBeGreaterThan(before!.x);
  await page.getByRole("button", { name: "Deselect" }).click();
  await page.getByRole("textbox", { name: "Caption", exact: true }).fill("Second");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await page.getByRole("textbox", { name: "Caption", exact: true }).fill("Second edited");
  await first.click();
  await expect(page.getByRole("textbox", { name: "Caption", exact: true })).toHaveValue("First");
  const box = (await first.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down(); await page.mouse.move(box.x + box.width / 2 + 30, box.y + box.height / 2 + 20); await page.mouse.up();
  expect((await first.boundingBox())!.x).toBeGreaterThan(box.x);
  await page.getByRole("radio", { name: "PNG" }).check();
  const preview = await page.getByLabel("Caption preview").evaluate((c: HTMLCanvasElement) => c.toDataURL());
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download PNG" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("test-caption.png");
  const chunks: Buffer[] = [];
  for await (const chunk of (await file.createReadStream())!) chunks.push(Buffer.from(chunk));
  const exported = "data:image/png;base64," + Buffer.concat(chunks).toString("base64");
  const matches = await page.evaluate(async ({ preview, exported }) => {
    async function pixels(src: string) {
      const image = new Image(); image.src = src; await image.decode();
      const c = document.createElement("canvas"); c.width = image.width; c.height = image.height;
      const ctx = c.getContext("2d")!; ctx.drawImage(image, 0, 0);
      return ctx.getImageData(0, 0, c.width, c.height).data;
    }
    const a = await pixels(preview), b = await pixels(exported);
    return a.length === b.length && a.every((value, i) => value === b[i]);
  }, { preview, exported });
  expect(matches).toBe(true);
  await page.getByRole("button", { name: "Remove", exact: true }).click();
  await expect(first).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Caption Second edited" })).toBeVisible();
  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await expect(page.getByLabel("Caption preview")).toBeVisible();
  await expect(page.getByRole("radio", { name: "Meme" })).toBeChecked();
});

test("phone errors and independent password visibility", async ({ page }) => {
  await page.goto("/tools/phone-number-formatter");
  await expect(page.getByRole("button", { name: "Add Phone Number Formatter to favorites" })).toBeEnabled();
  await page.locator("select").filter({ has: page.getByRole("option", { name: "United States (US)", exact: true }) }).selectOption("US");
  await page.getByLabel("Phone Number", { exact: true }).fill("123");
  await expect(page.locator("p[role=status]")).toHaveClass(/text-error/);
  await page.getByPlaceholder("Search countries").fill("United States (US)");
  await expect(page.getByText("+1", { exact: true })).toBeVisible();
  await page.goto("/tools/file-text-encrypt-decrypt");
  await page.getByRole("tab", { name: "Text" }).click();
  await page.getByLabel("Password", { exact: true }).fill("secret");
  await page.getByRole("button", { name: "Show Password" }).click();
  await expect(page.getByLabel("Password", { exact: true })).toHaveAttribute("type", "text");
  await expect(page.getByLabel("Confirm password", { exact: true })).toHaveAttribute("type", "password");
  await page.getByRole("button", { name: "Show Confirm password" }).click();
  await page.getByRole("button", { name: "Hide Password" }).click();
  await expect(page.getByLabel("Password", { exact: true })).toHaveAttribute("type", "password");
});

test("encryption accepts a pasted file", async ({ page }) => {
  await page.goto("/tools/file-text-encrypt-decrypt");
  const input = page.locator('input[type="file"]');
  await input.focus();
  await input.evaluate(element => {
    const data = new DataTransfer();
    data.items.add(new File(["sample"], "pasted.txt", { type: "text/plain" }));
    element.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true }));
  });
  await expect(page.getByText(/pasted\.txt/)).toBeVisible();
});
