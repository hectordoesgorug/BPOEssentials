import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { ready, abortWrite } from "./storage";
import { completeAudit } from "./helpers/audit";
import { formatBytes } from "../src/lib/device-information";

async function open(page: Page, id: string) {
  await page.goto("/tools/" + id);
  await ready(page);
}
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const image = "tests/fixtures/batch3/alpha.png";

test("date calculator distinguishes required dates from out-of-range dates", async ({ page }) => {
  await open(page, "date-working-days-calculator");
  const start = page.getByLabel("Start date", { exact: true }), end = page.getByLabel("End date", { exact: true });
  const calculate = button(page, "Calculate"), error = page.locator("main").getByRole("alert");
  await calculate.click(); await expect(error).toHaveText("Enter a start date.");
  await start.fill("2026-01-01");
  await calculate.click(); await expect(error).toHaveText("Enter an end date.");
  await end.fill("2200-01-01");
  await calculate.click(); await expect(error).toHaveText("Use dates between 1900 and 2199.");
  await end.fill("2026-01-02");
  await calculate.click(); await expect(page.locator("output")).toContainText("2026-01-02");
  for (const mode of ["Add/Subtract Calendar Days", "Add/Subtract Working Days"]) {
    await page.getByRole("radio", { name: mode }).check();
    await button(page, "Clear inputs").click();
    await calculate.click(); await expect(error).toHaveText("Enter a start date.");
    await start.fill("1899-12-31");
    await calculate.click(); await expect(error).toHaveText("Use dates between 1900 and 2199.");
    await start.fill("2026-01-01");
    await calculate.click(); await expect(page.locator("output")).toContainText("2026-01-02");
  }
});

test("date and planner clear only temporary inputs", async ({ page }) => {
  await open(page, "date-working-days-calculator");
  const mode = page.getByRole("radio", { name: "Add/Subtract Working Days" });
  await mode.check();
  await button(page, "Monday").click();
  await ready(page);
  await page.getByLabel("Start date").fill("2026-04-01");
  await page.getByLabel(/Holidays/).fill("2026-04-02");
  await button(page, "Calculate").click();
  await button(page, "Clear inputs").click();
  await expect(mode).toBeChecked();
  await expect(page.getByLabel("Start date")).toHaveValue("");
  await expect(page.getByLabel(/Holidays/)).toHaveValue("");
  await expect(button(page, "Monday")).toHaveAttribute("aria-pressed", "true");

  await open(page, "meeting-planner");
  await page.getByLabel("Reference location").selectOption("city:new-york");
  await page.getByLabel("Add participant").selectOption("city:london");
  await page.getByLabel("Interval (minutes)").selectOption("60");
  await ready(page);
  const date = page.getByLabel("Date", { exact: true }), duration = page.getByLabel("Duration (minutes)");
  const saved = await duration.inputValue();
  await date.fill("2026-03-09");
  await page.getByRole("region", { name: "Meeting timetable" }).getByRole("button").first().click();
  await expect(button(page, "Export .ics")).toBeVisible();
  await duration.fill("119");
  await button(page, "Clear").click();
  await expect(duration).toHaveValue(saved);
  await expect(date).toHaveValue("");
  await expect(page.getByRole("region", { name: "Meeting timetable" })).toHaveCount(0);
  await date.fill("2026-03-09");
  await expect(button(page, "Export .ics")).toHaveCount(0);
  await page.reload();
  await ready(page);
  await expect(duration).toHaveValue(saved);
  await expect(page.getByLabel("Interval (minutes)")).toHaveValue("60");
  await expect(page.locator("main details summary")).toHaveCount(2);
});

test("phone panels clear independently and handoff clears both tabs", async ({ page }) => {
  await open(page, "phone-number-formatter");
  const phone = page.getByRole("textbox", { name: "Phone Number", exact: true });
  const country = page.getByPlaceholder("Search countries");
  await phone.fill("+14145550123");
  await country.fill("Philippines (PH)");
  await page.getByLabel("National number").fill("9753035287");
  await button(page, "Clear phone number").click();
  await expect(phone).toHaveValue("");
  await expect(button(page, "Copy completed E.164 number")).toBeEnabled();
  await phone.fill("+14145550123");
  await button(page, "Clear finder").click();
  await expect(country).toHaveValue("");
  await expect(page.getByText("Wisconsin", { exact: true })).toBeVisible();
  await open(page, "shift-handoff-generator");
  await page.getByLabel("Prepared By").fill("Alex");
  const second = page.getByRole("tab", { name: "Handover Information" });
  await second.click();
  await page.getByLabel("Completed Tasks").fill("Processed");
  await button(page, "Clear").click();
  await expect(second).toHaveAttribute("aria-selected", "true");
  await expect(page.getByLabel("Completed Tasks")).toHaveValue("");
  await expect(button(page, "Print")).toBeDisabled();
  await page.getByRole("tab", { name: "Shift Details" }).click();
  await expect(page.getByLabel("Prepared By")).toHaveValue("");
});

test("audit counts missing feedback, keeps feedback and exports valid reports", async ({ page }) => {
  await open(page, "qa-call-chat-audit-scorecard");
  const field = page.getByLabel("Feedback: All key information was provided.");
  const count = page.getByText(/Failed metrics missing feedback/);
  await expect(count).toHaveText("Failed metrics missing feedback: 13");
  await expect(field).toHaveAttribute("placeholder", "Leave feedback*");
  await field.fill("Retained");
  for (const status of ["Passed", "N/A"]) {
    const checkbox = page.getByLabel(status + ": All key information was provided.");
    await checkbox.check();
    await expect(field).toHaveAttribute("placeholder", "Optional");
    await checkbox.uncheck();
    await expect(field).toHaveValue("Retained");
  }
  await completeAudit(page);
  await field.fill("   ");
  await expect(count).toHaveText("Failed metrics missing feedback: 1");
  await expect(field.locator("..").getByText("!")).toBeVisible();
  const pdf = button(page, "Download PDF");
  await expect(pdf).toBeDisabled();
  await field.fill("Checked");
  await expect(count).toHaveText("Failed metrics missing feedback: 0");
  const [file] = await Promise.all([page.waitForEvent("download"), pdf.click()]);
  expect((await readFile(await file.path())).subarray(0, 4).toString()).toBe("%PDF");
});

test("note filenames are portable and aborted deletion retains the record", async ({ page }) => {
  await open(page, "notes");
  await button(page, "New note").click();
  const body = "Plain **body**\nSecond line";
  await page.getByLabel("Note body").fill(body);
  for (const [title, expected] of [["", "Untitled.txt"], ["CON", "_CON.txt"], ["Shift: A/B?  ", "Shift_ A_B_.txt"]]) {
    await page.getByLabel("Note title").fill(title);
    const [file] = await Promise.all([page.waitForEvent("download"), button(page, "Download note as text").click()]);
    expect(file.suggestedFilename()).toBe(expected);
    expect(await readFile(await file.path(), "utf8")).toBe(body);
  }
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await abortWrite(page);
  await button(page, "Delete note").click();
  await expect(page.getByRole("alert").filter({ hasText: /save changes/i })).toBeVisible();
  await ready(page);
  await page.reload();
  await ready(page);
  await expect(page.getByRole("button", { name: /Shift: A/ })).toBeVisible();
});

test("an aborted checklist clear keeps completed tasks", async ({ page }) => {
  await open(page, "daily-checklist");
  await page.getByLabel("New checklist").fill("Day");
  await button(page, "New checklist").click();
  await page.getByLabel("New one-off task").fill("Review");
  await button(page, "Add one-off task").click();
  const task = page.getByRole("checkbox", { name: "Review" });
  await task.click();
  await expect(task).toBeChecked();
  await ready(page);
  const clear = button(page, "Clear completed one-off tasks");
  await abortWrite(page);
  await clear.click();
  await expect(page.getByRole("alert").filter({ hasText: /save changes/i })).toBeVisible();
  await ready(page);
  await page.reload();
  await ready(page);
  const toggle = page.locator("article button[aria-expanded]").first();
  if (await toggle.getAttribute("aria-expanded") === "false") await toggle.click();
  await expect(page.getByRole("checkbox", { name: "Review" })).toBeChecked();
});

test("custom DPI controls the raster output", async ({ page }) => {
  await open(page, "pdf-to-image-converter");
  await page.getByLabel("PDF document").setInputFiles("tests/fixtures/batch3/scan.pdf");
  await expect(page.getByText("1 selected pages")).toBeVisible();
  const dpi = page.getByLabel("DPI");
  await dpi.fill("71");
  expect(await dpi.evaluate(e => (e as HTMLInputElement).validity.rangeUnderflow)).toBe(true);
  await dpi.fill("100");
  const [file] = await Promise.all([page.waitForEvent("download"), button(page, "Convert & Download").click()]);
  const png = await readFile(await file.path());
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([500, 350]);
});

test("compression compares actual input and downloaded bytes", async ({ page }) => {
  await open(page, "image-compressor");
  await page.getByLabel("Images", { exact: true }).setInputFiles(image);
  await button(page, "Compress").click();
  const region = page.getByLabel("Image result");
  await expect(region.getByText("alpha.png")).toBeVisible();
  const [file] = await Promise.all([page.waitForEvent("download"), button(page, "Download").click()]);
  const before = (await readFile(image)).length, after = (await readFile(await file.path())).length;
  for (const size of [before, after]) await expect(region).toContainText(formatBytes(size));
  await expect(region).toContainText(before === after ? "Unchanged" :
    (100 * Math.abs(before - after) / before).toFixed(2) + "% " + (before > after ? "smaller" : "larger"));
});

test("partial compression distinguishes a worker failure and keeps the usable output", async ({ page }) => {
  await open(page, "image-compressor");
  await page.evaluate(() => {
    const post = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (data) {
      if (data?.file?.name === "o6.jpg") {
        this.dispatchEvent(new MessageEvent("message", { data: { error: "Synthetic failure" } }));
      } else post.call(this, data);
    };
  });
  await page.getByLabel("Images", { exact: true }).setInputFiles([image, "tests/fixtures/batch3/o6.jpg"]);
  await button(page, "Compress").click();
  const rows = page.getByLabel("Image result").getByRole("listitem");
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toContainText("After");
  await expect(rows.last()).toContainText("Compression failed");
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Synthetic failure");
  const [file] = await Promise.all([page.waitForEvent("download"), button(page, "Download successful files").click()]);
  expect(file.suggestedFilename()).toBe("alpha.webp");
});

test("OCR Clear closes a late bitmap and cancels active recognition", async ({ page }) => {
  await open(page, "image-to-text");
  await page.getByLabel("Language").selectOption("spa");
  await page.getByLabel("Grayscale").check();
  await page.getByRole("radio", { name: "Rectangular Region" }).check();
  await page.evaluate(() => {
    const create = window.createImageBitmap.bind(window);
    window.createImageBitmap = async (source: ImageBitmapSource) => {
      const bitmap = await create(source);
      window.createImageBitmap = create;
      await new Promise<void>(resolve => document.addEventListener("release-bitmap", () => resolve(), { once: true }));
      const close = bitmap.close.bind(bitmap);
      bitmap.close = () => { close(); document.body.dataset.closed = "yes"; };
      return bitmap;
    };
  });
  const input = page.locator("input[type=file]");
  await input.setInputFiles(image);
  await expect(button(page, "Cancel")).toBeVisible();
  await button(page, "Clear").click();
  await expect.poll(() => page.evaluate(() => {
    document.dispatchEvent(new Event("release-bitmap"));
    return document.body.dataset.closed;
  })).toBe("yes");
  await expect(page.locator("canvas")).toHaveCount(0);
  await page.evaluate(() => {
    window.Worker = class extends Worker {
      constructor() { super(URL.createObjectURL(new Blob([""], { type: "text/javascript" }))); }
      postMessage() { document.body.dataset.started = "yes"; }
      terminate() { super.terminate(); document.body.dataset.terminated = "yes"; }
    };
  });
  await input.setInputFiles(image);
  await expect(page.getByLabel("width (px)")).toHaveValue("80");
  await expect(page.locator("body")).toHaveAttribute("data-started", "yes");
  await button(page, "Clear").click();
  await expect(page.locator("body")).toHaveAttribute("data-terminated", "yes");
  await expect(page.getByLabel("Edit text")).toHaveValue("");
  await expect(page.getByLabel("Language")).toHaveValue("spa");
  await expect(page.getByLabel("Grayscale")).toBeChecked();
  await expect(page.getByRole("radio", { name: "Rectangular Region" })).toBeChecked();
  await expect(input).toBeAttached();
  await expect(page.getByText(/Estimated confidence|OCR worker/)).toHaveCount(0);
});

test("calculator and planner actions align and wrap without page overflow", async ({ page }) => {
  for (const [id, label] of [["date-working-days-calculator", "Date Difference"], ["meeting-planner", "Previous day"]]) {
    await open(page, id);
    const panel = page.locator("main .panel").first();
    const left = await panel.getByText(label, { exact: true }).boundingBox();
    const clear = await panel.getByRole("button", { name: /^Clear/ }).boundingBox();
    if (page.viewportSize()!.width >= 768) {
      expect(clear!.x).toBeGreaterThan(left!.x + left!.width);
      expect(Math.abs(clear!.y - left!.y)).toBeLessThan(5);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test("one activation affects only the selected note or checklist", async ({ page }) => {
  const dialogs: string[] = [];
  page.on("dialog", async dialog => { dialogs.push(dialog.message()); await dialog.dismiss(); });
  await open(page, "notes");
  for (const title of ["Retain this", "Remove this"]) {
    await button(page, "New note").click();
    await page.getByLabel("Note title").fill(title);
    await expect(page.getByText("Saved", { exact: true })).toBeVisible();
    if (title === "Retain this") await button(page, "Back to notes").click();
  }
  await button(page, "Delete note").click();
  await expect(page.getByRole("heading", { name: "No note selected" })).toBeVisible();
  await page.reload();
  await ready(page);
  await expect(button(page, "Retain this")).toBeVisible();
  await expect(button(page, "Remove this")).toHaveCount(0);

  await open(page, "daily-checklist");
  const card = (name: string) => page.getByRole("article", { name: "Checklist: " + name, exact: true });
  for (const name of ["Early", "Late"]) {
    await page.getByLabel("New checklist").fill(name);
    await button(page, "New checklist").click();
    await card(name).getByLabel("New one-off task").fill("Review");
    await card(name).getByRole("button", { name: "Add one-off task" }).click();
    const task = card(name).getByRole("checkbox", { name: "Review" });
    await task.click();
    await expect(task).toBeChecked();
    await ready(page);
  }
  await card("Early").getByRole("button", { name: "Clear completed one-off tasks" }).click();
  await expect(card("Early").getByRole("checkbox", { name: "Review" })).toHaveCount(0);
  await expect(card("Late").getByRole("checkbox", { name: "Review" })).toBeChecked();
  expect(dialogs).toEqual([]);
});
