import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { ready, abortWrite, read, legacyData } from "./storage";
import { defaults } from "../src/lib/preferences";
import { tools } from "../src/lib/tools";

const main = (p: Page) => p.getByRole("main");
const button = (p: Page, name: string) => main(p).getByRole("button", { name, exact: true });
async function open(p: Page, id: string) {
  await p.goto("/tools/" + id);
  await ready(p);
  await expect(main(p).getByRole("heading", { level: 1 })).toHaveText(tools.find(t => t.id === id)!.name);
}
async function exportFile(p: Page, name: string) {
  const download = p.waitForEvent("download");
  await button(p, name).click();
  return readFile(await (await download).path(), "utf8");
}
async function backup(p: Page) {
  await p.goto("/settings");
  await ready(p);
  return JSON.parse(await exportFile(p, "Export backup"));
}
async function importFile(p: Page, data: unknown) {
  await p.getByLabel("Backup file").setInputFiles({ name: "sample.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(data)) });
}
function parseCalendar(text: string) {
  expect(text.endsWith("\r\n")).toBe(true);
  const physical = text.slice(0, -2).split("\r\n");
  expect(physical.every(line => Buffer.byteLength(line, "utf8") <= 75)).toBe(true);
  const lines: string[] = [];
  for (const line of physical) {
    if (line.startsWith(" ")) {
      expect(lines.length).toBeGreaterThan(0);
      lines[lines.length - 1] += line.slice(1);
    } else lines.push(line);
  }
  expect(lines[0]).toBe("BEGIN:VCALENDAR");
  expect(lines.at(-1)).toBe("END:VCALENDAR");
  expect(lines.filter(line => line === "BEGIN:VEVENT")).toHaveLength(1);
  expect(lines.filter(line => line === "END:VEVENT")).toHaveLength(1);
  const property = (name: string) => lines.find(line => line.startsWith(name + ":"))?.slice(name.length + 1) ?? "";
  const uid = property("UID");
  expect(uid).toMatch(/^[\da-f-]{36}$/i);
  expect(property("DTSTART")).toMatch(/^\d{8}T\d{6}Z$/);
  expect(property("DTEND")).toMatch(/^\d{8}T\d{6}Z$/);
  const description = property("DESCRIPTION").replace(/\\([\\,;n])/g, (_, code: string) => code === "n" ? "\n" : code);
  return { uid, start: property("DTSTART"), end: property("DTEND"), description };
}
test("new routes, mobile width, discovery and saved links", async ({ page }) => {
  test.setTimeout(60000);
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(e.message));
  for (const tool of tools.slice(4, 14)) {
    await open(page, tool.id);
    await expect.poll(async () => (await read(page))?.recents[0]?.toolId).toBe(tool.id);
    await expect(main(page).getByRole("button", { name: "Add " + tool.name + " to favorites" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), tool.name).toBe(true);
  }
  await page.goto("/");
  await ready(page);
  await button(page, "Add KPI Calculators to favorites").click();
  await ready(page);
  await page.goto("/favorites");
  await expect(main(page).getByRole("link", { name: /KPI Calculators/ })).toBeVisible();
  await page.goto("/recent");
  await expect(main(page).locator("article")).toHaveCount(10);
  await page.goto("/");
  await ready(page);
  await page.getByRole("searchbox").fill("Pomodoro");
  const matches = main(page).getByRole("link");
  await expect(matches).toHaveCount(1);
  await expect(matches).toHaveAccessibleName(/Focus & Break Timer/);
  expect(errors).toEqual([]);
});
test("convert gap and repeated times, plan a DST meeting and download", async ({ page }) => {
  await open(page, "time-zone-converter");
  await page.getByLabel("Choose reference").selectOption("city:new-york");
  const destination = page.getByLabel("Add destination");
  await destination.selectOption(await destination.locator("option").filter({ hasText: /Kat[h]?mandu/ }).first().getAttribute("value") as string);
  await page.getByLabel("Date", { exact: true }).fill("2026-03-08");
  await page.getByLabel("Reference time").fill("02:30");
  await expect(page.getByText(/does not exist/)).toBeVisible();
  await page.getByLabel("Date", { exact: true }).fill("2026-11-01");
  await page.getByLabel("Reference time").fill("01:30");
  await page.getByLabel(/Repeated time/).selectOption({ index: 2 });
  await expect(main(page).getByText(/difference.*10:45/)).toBeVisible();
  await open(page, "meeting-planner");
  await page.getByLabel("Reference location").selectOption("city:new-york");
  await page.getByLabel("Add participant").selectOption("city:london");
  await ready(page);
  await page.getByLabel("Date", { exact: true }).fill("2026-03-08");
  await expect(page.locator("thead th")).toHaveCount(3);
  await expect(page.locator("tbody tr")).not.toHaveCount(0);
  await page.getByRole("button", { name: /New York, 2026-03-08 1:30 AM/ }).click();
  const ics = await exportFile(page, "Export .ics");
  const event = parseCalendar(ics);
  expect(event.start).toBe("20260308T063000Z");
  expect(event.end).toBe("20260308T070000Z");
  expect(event.description).toContain("New York:");
  expect(event.description).toContain("London:");
  const nextEvent = parseCalendar(await exportFile(page, "Export .ics"));
  expect(nextEvent.uid).not.toBe(event.uid);
  expect(JSON.stringify(await backup(page))).not.toContain("2026-03-08");
});
test("repeated planner starts remain readable and distinguishable by keyboard", async ({ page }) => {
  await open(page, "meeting-planner");
  await page.getByLabel("Reference location").selectOption("city:new-york");
  await page.getByLabel("Add participant").selectOption("city:london");
  await page.getByLabel("Date", { exact: true }).fill("2026-11-01");
  const table = page.getByRole("region", { name: "Meeting timetable" });
  await expect(table.locator("thead th")).toHaveCount(3);
  for (const offset of ["−04:00", "−05:00"]) {
    const occurrence = offset === "−04:00" ? "first" : "second";
    const start = table.getByRole("button", { name: new RegExp(`New York, 2026-11-01 1:30 AM,.*${occurrence} occurrence`) });
    await start.focus();
    await start.press("Enter");
    await expect(page.locator("output")).toContainText("01:30");
    expect(await start.evaluate(el => el.scrollWidth <= el.clientWidth && el.clientHeight < 120)).toBe(true);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("planner reset clears saved locations and selection after confirmation", async ({ page }) => {
  await open(page, "meeting-planner");
  await page.getByLabel("Reference location").selectOption("city:manila");
  await ready(page);
  await page.getByLabel("Add participant").selectOption("city:london");
  await ready(page);
  await page.getByLabel("Date", { exact: true }).fill("2026-12-16");
  await page.getByRole("region", { name: "Meeting timetable" }).getByRole("button", { name: /Manila/ }).first().click();
  await expect(page.locator("output")).toBeVisible();
  await button(page, "Reset").click();
  await expect(page.locator("output")).toBeVisible();
  await button(page, "Confirm Reset").click();
  await ready(page);
  await expect(page.getByLabel("Date", { exact: true })).toHaveValue("");
  await expect(page.locator("output")).toHaveCount(0);
  const data = await backup(page);
  expect(data.state.planner.locations).toEqual([]);
});

test("converter Now uses the source zone and preserves the captured repeated-time occurrence", async ({ browser }) => {
  const context = await browser.newContext({ timezoneId: "Asia/Singapore" });
  try {
    const page = await context.newPage();
    await page.clock.install({ time: new Date("2026-11-01T06:30:49Z") });
    await open(page, "time-zone-converter");
    await page.getByLabel("Choose reference").selectOption("city:new-york");
    await page.getByLabel("Add destination").selectOption("city:kathmandu");
    await ready(page);
    await page.getByRole("button", { name: "Now", exact: true }).click();
    await expect(page.getByLabel("Date", { exact: true })).toHaveValue("2026-11-01");
    await expect(page.getByLabel("Reference time")).toHaveValue("01:30");
    await expect(page.getByLabel(/Repeated time/)).toHaveValue(String(Date.parse("2026-11-01T06:30:00Z")));
    const card = page.getByRole("heading", { name: "Kathmandu" }).locator("..");
    await expect(card).toContainText("12:15 PM");
    await expect(card).toContainText("UTC+05:45");
  } finally { await context.close(); }
});

test("converter Now honors a matching device zone, fractional offset and local date rollover", async ({ browser }) => {
  const context = await browser.newContext({ timezoneId: "Asia/Singapore" });
  try {
    const page = await context.newPage();
    await page.clock.install({ time: new Date("2026-12-31T16:45:45Z") });
    await open(page, "time-zone-converter");
    await page.getByLabel("Choose reference").selectOption("city:singapore");
    await page.getByLabel("Add destination").selectOption("city:kathmandu");
    await ready(page);
    await page.getByRole("button", { name: "Now", exact: true }).click();
    await expect(page.getByLabel("Date", { exact: true })).toHaveValue("2027-01-01");
    await expect(page.getByLabel("Reference time")).toHaveValue("00:45");
    const card = page.getByRole("heading", { name: "Kathmandu" }).locator("..");
    await expect(card).toContainText("2026-12-31");
    await expect(card).toContainText("10:30 PM");
    await expect(card).toContainText("UTC+05:45");
  } finally { await context.close(); }
});

test("converter reset clears the date and time while retaining locations and format", async ({ page }) => {
  await open(page, "time-zone-converter");
  await page.getByLabel("Choose reference").selectOption("city:manila");
  await ready(page);
  await page.getByLabel("Add destination").selectOption("city:london");
  await ready(page);
  await page.getByLabel("Display").selectOption("24h");
  await ready(page);
  await button(page, "Now").click();
  await expect(page.getByRole("heading", { name: "London" })).toBeVisible();
  await button(page, "Clear date and time").click();
  await expect(page.getByLabel("Date", { exact: true })).toHaveValue("");
  await expect(page.getByLabel("Reference time")).toHaveValue("");
  await expect(page.getByLabel("Display")).toHaveValue("24h");
  await expect(main(page).getByText("Reference location · Manila")).toBeVisible();
  await expect(button(page, "Remove London")).toBeVisible();
});

test("meeting grid labels work, outside-work and sleep cells and keeps date changes local", async ({ page }) => {
  await open(page, "meeting-planner");
  await page.getByLabel("Reference location").selectOption("city:new-york");
  await page.getByLabel("Add participant").selectOption("city:london");
  await page.getByLabel("Date", { exact: true }).fill("2026-03-09");
  const table = page.getByRole("region", { name: "Meeting timetable" });
  await expect(table.locator("thead th")).toHaveCount(3);
  await expect(table.getByRole("button", { name: /New York, 2026-03-09 .*Working hours/ }).first()).toBeVisible();
  await expect(table.getByRole("button", { name: /New York, 2026-03-09 .*Outside working hours/ }).first()).toBeVisible();
  await expect(table.getByRole("button", { name: /New York, 2026-03-09 .*Sleep hours/ }).first()).toBeVisible();
  const suitable = table.getByRole("button", { name: /New York, 2026-03-09 9:00 AM, Working hours, suitable full meeting start/ });
  await suitable.click();
  await expect(suitable).toHaveAttribute("aria-pressed", "true");
  await expect(table.getByRole("button", { name: /London, 2026-03-10 12:00 AM/ })).toBeVisible();
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await table.evaluate(element => element.scrollWidth > element.clientWidth)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("shift, holiday and negative NPS calculations", async ({ page }) => {
  await open(page, "work-hours-calculator");
  await page.getByLabel("Start time").first().fill("22:00");
  await page.getByLabel("End time").first().fill("07:00");
  await page.getByLabel("Unpaid break").first().fill("30");
  await button(page, "Calculate").click();
  await expect(page.getByRole("group", { name: /Shift 1/ })).toContainText("Overtime: 0h 30m");
  await open(page, "date-working-days-calculator");
  await page.getByRole("radio", { name: "Add/Subtract Working Days" }).check();
  await page.getByLabel("Start date").fill("2026-01-05");
  await page.getByLabel("Days (negative").fill("-1");
  await page.getByLabel("Holidays").fill("2026-01-02");
  await button(page, "Calculate").click();
  const result = page.locator("output");
  await expect(result).toContainText("2026-01-01");
  await expect(result).toContainText("Output Date");
  await expect(result).toContainText("Calendar Days");
  await expect(result).toContainText("Working Days");
  await expect(result.locator(".grid > div")).toHaveCount(3);
  await open(page, "performance-metrics-calculator");
  const card = main(page).locator("details").filter({ hasText: "Net Promoter Score (NPS)" });
  await card.locator("summary").click();
  for (const [i, value] of ["2", "1", "5"].entries()) await card.locator("input").nth(i).fill(value);
  await card.getByRole("button", { name: "Calculate" }).click();
  await expect(page.locator("output")).toContainText("-37.50 points");
});
test("templates and spelling keep literal values temporary", async ({ page }) => {
  const marker = "temporary-XY91234";
  const requests: string[] = [];
  page.on("request", r => requests.push(r.url(), r.postData() ?? ""));
  await open(page, "communication-templates");
  await main(page).getByRole("button", { name: /^Email ·/ }).click();
  await button(page, "Follow-up").click();
  await button(page, "Duplicate").click();
  await page.getByLabel("Template body").fill("<script>bad()</script>{{customer}} {{customer}}");
  await page.getByLabel("Subject (optional)").fill("Update for {{customer}}");
  await button(page, "Save template").click();
  await page.getByLabel("customer", { exact: true }).fill(marker);
  await expect(page.locator("output").last()).toContainText(marker + " " + marker);
  await expect(main(page).locator("script")).toHaveCount(0);
  await open(page, "phonetic-alphabet");
  await page.getByLabel("Text to spell").fill("Aj 2!");
  await expect(page.locator("output")).toHaveText("Alfa Juliett [space] Two !");
  await page.getByLabel("Text to spell").fill(marker);
  const data = await backup(page);
  expect(data.templates).toHaveLength(1);
  expect(JSON.stringify([data, requests, await page.context().storageState({ indexedDB: true })])).not.toContain(marker);
});
test("timer stays in the shell and expires once", async ({ page }) => {
  await page.clock.install();
  await open(page, "focus-break-timer");
  const progress = page.getByRole("progressbar", { name: "Current phase progress" });
  await expect(progress).toHaveJSProperty("value", 0);
  await button(page, "Pomodoro").click();
  await page.getByLabel("Start next").click();
  await expect(page.getByLabel("Start next")).toBeChecked();
  await ready(page);
  await button(page, "Start").click();
  await page.clock.fastForward(60_000);
  await expect(progress).toHaveJSProperty("value", 4);
  await button(page, "Pause").click();
  const paused = await progress.evaluate(element => (element as HTMLProgressElement).value);
  await page.clock.fastForward(60_000);
  await expect(progress).toHaveJSProperty("value", paused);
  await button(page, "Resume").click();
  await page.getByRole("link", { name: "BPO Essentials home" }).click();
  await expect(page.getByRole("heading", { name: "Essential tools for the way you work." })).toBeVisible();
  await page.clock.fastForward(3600000);
  await page.locator("header").getByRole("link", { name: /Short Break/ }).click();
  await expect(main(page).getByText("1 of 4 focus sessions complete")).toBeVisible();
  await expect(progress).toHaveJSProperty("value", 0);
  await button(page, "Pause").click();
  await expect(button(page, "Resume")).toBeVisible();
  await page.reload();
  await expect(button(page, "Start")).toBeVisible();
});
test("standalone breaks and Lunch run independently from Pomodoro", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-16T00:00:00Z") });
  await open(page, "focus-break-timer");
  await expect(page.getByLabel("Lunch", { exact: true })).toHaveValue("60");
  const cycle = page.getByText(/\d of 4 focus sessions complete/);
  await expect(cycle).toHaveCount(0);
  await button(page, "Short Break").click();
  await page.getByLabel("Short Break", { exact: true }).fill("1");
  await page.getByLabel("Short Break", { exact: true }).blur();
  await ready(page);
  await button(page, "Start").click();
  await page.clock.fastForward(60_000);
  await expect(main(page).getByText("Short Break complete.")).toBeVisible();
  await expect(cycle).toHaveCount(0);
  await button(page, "Pomodoro").click();
  await expect(page.getByText("0 of 4 focus sessions complete")).toBeVisible();
  await button(page, "Lunch").click();
  await expect(page.getByRole("timer")).toHaveText("60:00");
  await expect(cycle).toHaveCount(0);
});
test("notes autosave, export, conflict and failed edit retention", async ({ page, context }) => {
  await open(page, "notes");
  await button(page, "New note").click();
  await page.getByLabel("Note title").fill("Meeting");
  await page.getByLabel("Note body").fill("<b>synthetic</b>");
  await expect(main(page).getByText("Saved", { exact: true })).toBeVisible();
  expect(await exportFile(page, "Download note as text")).toBe("<b>synthetic</b>");
  const other = await context.newPage();
  await open(other, "notes");
  await main(other).getByRole("button", { name: /Meeting/ }).click();
  await button(other, "Edit note").click();
  await other.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function(...args) {
      if (this.name === "notes") {
        IDBObjectStore.prototype.put = put;
        throw new DOMException("Quota", "QuotaExceededError");
      }
      return put.apply(this, args);
    };
  });
  await other.getByLabel("Note body").fill("retain draft");
  await expect(other.getByText(/Save failed or conflicting/)).toBeVisible();
  await expect(other.getByLabel("Note body")).toHaveValue("retain draft");
  await expect(other.getByText(/Browser storage is full/)).toBeVisible();
  await page.getByLabel("Note body").fill("newer content");
  await expect(main(page).getByText("Saved", { exact: true })).toBeVisible();
  await button(other, "Save now").click();
  await expect(other.getByText(/Record changed or was deleted/)).toBeVisible();
  await expect(other.getByLabel("Note body")).toHaveValue("retain draft");
  await other.close();
  await page.bringToFront();
  await abortWrite(page);
  await page.getByLabel("Note body").fill("another change");
  await expect(page.getByText(/Save failed or conflicting/)).toBeVisible();
  await page.getByRole("link", { name: "BPO Essentials home" }).click();
  await main(page).locator('a[href="/tools/notes"]').click();
  await expect(page.getByLabel("Note body")).toHaveValue("another change");
});
test("saved checklist, transactional restore, legacy replacement and clear", async ({ page }) => {
  await open(page, "daily-checklist");
  await page.getByLabel("New checklist").fill("Start");
  await button(page, "New checklist").click();
  await ready(page);
  await page.getByLabel("New recurring task").fill("Read email");
  await button(page, "Add recurring task").click();
  await ready(page);
  await page.getByRole("checkbox", { name: "Read email" }).click();
  await ready(page);
  await expect(page.getByRole("checkbox", { name: "Read email" })).toBeChecked();
  await expect(page.getByText(/1 of 1 complete/)).toBeVisible();
  const file = await backup(page);
  expect(file.backupVersion).toBe(4);
  expect(file.checklists[0].tasks[0].completed).toBe(true);
  const legacy = { format: file.format, backupVersion: 1, state: JSON.parse(legacyData(defaults())), exportedAt: file.exportedAt };
  await importFile(page, legacy);
  await expect(page.getByText(/Version 1 removes/)).toBeVisible();
  await button(page, "Replace local data").click();
  await expect(page.getByText("Backup restored.")).toBeVisible();
  expect((await backup(page)).checklists).toEqual([]);
  await importFile(page, file);
  await button(page, "Replace local data").click();
  await expect(page.getByText("Backup restored.")).toBeVisible();
  expect((await backup(page)).checklists).toEqual(file.checklists);
  await abortWrite(page);
  await importFile(page, legacy);
  await button(page, "Replace local data").click();
  await expect(page.getByText(/Nothing was replaced/)).toBeVisible();
  expect((await backup(page)).checklists).toEqual(file.checklists);
  await button(page, "Clear All Data").click();
  await page.getByRole("dialog").getByRole("button", { name: "Clear All Data" }).click();
  await expect(page.getByText("Local data cleared.")).toBeVisible();
  expect((await backup(page)).checklists).toEqual([]);
  expect(await read(page)).toEqual(defaults());
});

for (const action of ["delete", "restore", "reset"]) test("stale note cannot undo " + action, async ({ page, context }) => {
  await open(page, "notes");
  await button(page, "New note").click();
  await page.getByLabel("Note title").fill("Original");
  await expect(main(page).getByText("Saved", { exact: true })).toBeVisible();
  const stale = await context.newPage();
  await stale.addInitScript(() => Object.defineProperty(window, "BroadcastChannel", { value: undefined }));
  await open(stale, "notes");
  await main(stale).getByRole("button", { name: /Original/ }).click();
  await button(stale, "Edit note").click();
  await stale.clock.install();
  await stale.clock.pauseAt(new Date(Date.now() + 10000));
  await stale.getByLabel("Note body").fill("unsaved draft");
  if (action === "delete") {
    await button(page, "Delete note").click();
    await button(page, "Confirm Delete").click();
    await expect(page.getByLabel("Note body")).toHaveCount(0);
  } else {
    const file = await backup(page);
    if (action === "restore") {
      file.notes[0].body = "replacement";
      await importFile(page, file);
      await button(page, "Replace local data").click();
      await expect(page.getByText("Backup restored.")).toBeVisible();
    } else {
      await button(page, "Clear All Data").click();
      await page.getByRole("dialog").getByRole("button", { name: "Clear All Data" }).click();
      await expect(page.getByText("Local data cleared.")).toBeVisible();
    }
  }
  await stale.clock.fastForward(501);
  await expect(stale.getByText(/Record changed or was deleted/)).toBeVisible();
  await expect(stale.getByLabel("Note body")).toHaveValue("unsaved draft");
  const records = (await backup(page)).notes;
  expect(records.map((n: { body: string }) => n.body)).toEqual(action === "restore" ? ["replacement"] : []);
});

test("missed checklist resets apply once across two tabs", async ({ page, context }) => {
  await open(page, "daily-checklist");
  await page.getByLabel("New checklist").fill("Daily");
  await button(page, "New checklist").click();
  await ready(page);
  await page.getByLabel("New recurring task").fill("Sample");
  await button(page, "Add recurring task").click();
  await ready(page);
  await page.getByRole("checkbox", { name: "Sample" }).click();
  await ready(page);
  await expect(page.getByRole("checkbox", { name: "Sample" })).toBeChecked();
  await page.getByLabel("New one-off task").fill("Do not reset this task");
  await button(page, "Add one-off task").click();
  await ready(page);
  await page.getByRole("checkbox", { name: "Do not reset this task" }).click();
  await ready(page);
  await expect(page.getByRole("checkbox", { name: "Do not reset this task" })).toBeChecked();
  const data = await backup(page);
  Object.assign(data.checklists[0], { dailyEnabled: true, lastReset: { date: "2020-01-01", instant: "2020-01-01T04:00:00Z" } });
  const second = await context.newPage();
  await open(second, "daily-checklist");
  await ready(page);
  await importFile(page, data);
  await button(page, "Replace local data").click();
  await expect(page.getByText("Backup restored.")).toBeVisible();
  await main(second).getByRole("article", { name: "Checklist: Daily" }).getByRole("button", { name: /Daily/ }).click();
  await expect(second.getByRole("checkbox", { name: "Sample" })).not.toBeChecked();
  await expect(second.getByRole("checkbox", { name: "Do not reset this task" })).toBeChecked();
  await second.getByRole("checkbox", { name: "Sample" }).click();
  await expect(second.getByRole("checkbox", { name: "Sample" })).toBeChecked();
  second.once("dialog", dialog => dialog.accept());
  await button(second, "Reset recurring completion").click();
  await expect(second.getByRole("checkbox", { name: "Sample" })).not.toBeChecked();
  await expect(second.getByRole("checkbox", { name: "Do not reset this task" })).toBeChecked();
  await second.reload();
  await main(second).getByRole("article", { name: "Checklist: Daily" }).getByRole("button", { name: /Daily/ }).click();
  await expect(second.getByRole("checkbox", { name: "Sample" })).not.toBeChecked();
  await expect(second.getByRole("checkbox", { name: "Do not reset this task" })).toBeChecked();
});
