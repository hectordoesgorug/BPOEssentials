import { expect, test } from "@playwright/test";

const routes = [
  ["text-comparison", "Text Diff"], ["typing-speed-test", "Typing Speed Test"],
  ["keyboard-shortcut-directory", "Keyboard Shortcuts"], ["random-number-generator", "Random Number Generator"],
  ["password-generator", "Password Generator"], ["keyboard-tester", "Keyboard Tester"],
  ["speaker-headphone-tester", "Speaker and Headphone Tester"],
];

test("new routes fit the viewport in light and dark themes", async ({ page }) => {
  for (const [route, title] of routes) {
    await page.goto("/tools/" + route);
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    for (const theme of ["light", "dark"]) {
      await page.evaluate(t => { document.querySelector("[data-theme]")?.setAttribute("data-theme", t); }, theme);
      const dimensions = await page.evaluate(() => ({ width: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth }));
      expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.width);
    }
  }
});

test("comparison runs in a worker, invalidates results and downloads the unfiltered patch", async ({ page }) => {
  await page.goto("/tools/text-comparison");
  await page.getByLabel("Original text").fill("Hello world\n");
  await page.getByLabel("Modified text").fill("hello  world\n");
  await page.getByLabel("Ignore case").check();
  await page.getByLabel("Ignore whitespace").check();
  await expect(page.getByText("Added lines 0 · Removed lines 0 · Unchanged lines 1")).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download patch" }).click();
  expect((await download).suggestedFilename()).toBe("comparison.diff");
  await page.getByLabel("Modified text").fill("changed");
  await expect(page.getByRole("heading", { name: "Comparison result" })).toHaveCount(0);
  await page.getByRole("button", { name: "Swap" }).click();
  await expect(page.getByLabel("Original text")).toHaveValue("changed");
  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await expect(page.getByLabel("Original text")).toHaveValue("");
});

test("typing starts, blocks paste, restarts and changes settings", async ({ page }) => {
  await page.goto("/tools/typing-speed-test");
  await page.getByRole("radio", { name: "5", exact: true }).check();
  await page.getByRole("radio", { name: "Hard", exact: true }).check();
  const input = page.getByLabel("Type the passage");
  await input.fill("At");
  await expect(page.getByText("Test in progress.")).toBeVisible();
  const prevented = await input.evaluate(el => !el.dispatchEvent(new ClipboardEvent("paste", { bubbles: true, cancelable: true })));
  expect(prevented).toBe(true);
  await page.getByRole("button", { name: "Restart" }).click();
  await expect(input).toHaveValue("");
  await page.getByRole("button", { name: "Change Text" }).click();
  await expect(page.getByText("The timer starts when you type.")).toBeVisible();
});

test("shortcut filters and empty states", async ({ page }) => {
  await page.goto("/tools/keyboard-shortcut-directory");
  await page.getByRole("button", { name: /Operating system/ }).click();
  await page.getByRole("menuitemradio", { name: "Linux", exact: true }).click();
  await page.getByRole("button", { name: /Application or desktop/ }).click();
  await page.getByRole("menuitemradio", { name: "Chrome", exact: true }).click();
  await page.getByLabel("Search actions or keys").fill("Ctrl + T");
  await expect(page.getByText("Open a new tab")).toBeVisible();
  await page.getByLabel("Search actions or keys").fill("no such shortcut");
  await expect(page.getByText("No shortcuts match these filters.")).toBeVisible();
});

test("number and password generators validate and keep credentials temporary", async ({ page }) => {
  await page.goto("/tools/random-number-generator");
  await page.getByLabel("Minimum").fill("-1");
  await page.getByLabel("Maximum").fill("1");
  await page.getByLabel("Count").fill("3");
  await page.getByLabel("Unique results").check();
  await page.getByRole("radio", { name: "Ascending", exact: true }).check();
  await page.getByRole("button", { name: "Generate" }).click();
  await expect(page.getByLabel("Generated numbers").locator("span")).toHaveText(["-1", "0", "1"]);
  const copy = page.getByRole("button", { name: "Copy", exact: true });
  const download = page.getByRole("button", { name: "Download TXT" });
  await expect(copy).toBeEnabled(); await expect(download).toBeEnabled();
  await page.getByLabel("Count").fill("4");
  await expect(page.getByText("Previous results. Generate again to copy or download.")).toBeVisible();
  await expect(copy).toBeDisabled(); await expect(download).toBeDisabled();
  await page.getByRole("button", { name: "Generate" }).click();
  await expect(page.getByText(/The range has too few/)).toBeVisible();
  await expect(page.getByLabel("Generated numbers").locator("span")).toHaveText(["-1", "0", "1"]);
  await expect(copy).toBeDisabled(); await expect(download).toBeDisabled();
  await page.getByLabel("Count").fill("3");
  await page.getByRole("button", { name: "Generate" }).click();
  await expect(copy).toBeEnabled(); await expect(download).toBeEnabled();
  await expect(page.getByText("Previous results. Generate again to copy or download.")).toHaveCount(0);
  await page.goto("/tools/password-generator");
  await page.getByRole("radio", { name: "PIN", exact: true }).check();
  await page.getByLabel("Digits", { exact: true }).fill("12");
  await page.getByRole("button", { name: "Generate" }).click();
  await expect(page.getByText(/Estimated entropy/)).toBeVisible();
  await page.getByRole("radio", { name: "Passphrase", exact: true }).check();
  await page.getByRole("button", { name: "Generate" }).click();
  await expect(page.getByText(/Estimated entropy/)).toBeVisible();
  await page.getByRole("button", { name: "Clear results" }).click();
  await expect(page.getByRole("heading", { name: "Generated credentials" })).toHaveCount(0);
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([]);
});

test("each random number parameter invalidates exports until generation", async ({ page }) => {
  await page.goto("/tools/random-number-generator");
  const generate = page.getByRole("button", { name: "Generate" });
  const output = page.getByLabel("Generated numbers");
  const copy = page.getByRole("button", { name: "Copy", exact: true });
  const download = page.getByRole("button", { name: "Download TXT" });
  await generate.click();
  for (const change of [
    () => page.getByLabel("Minimum").fill("2"), () => page.getByLabel("Maximum").fill("90"),
    () => page.getByLabel("Count").fill("4"), () => page.getByRole("radio", { name: "Decimal" }).check(),
    () => page.getByLabel("Decimal places").selectOption("3"), () => page.getByLabel("Unique results").check(),
    () => page.getByRole("radio", { name: "Descending" }).check(),
  ]) {
    const previous = await output.innerText();
    await change();
    await expect(output).toHaveText(previous, { useInnerText: true });
    await expect(copy).toBeDisabled(); await expect(download).toBeDisabled();
    await generate.click();
    await expect(copy).toBeEnabled(); await expect(download).toBeEnabled();
  }
});

test("keyboard test captures only focused keys and clears pressed state on blur", async ({ page }) => {
  await page.goto("/tools/keyboard-tester");
  const area = page.getByRole("group", { name: "Keyboard test area" });
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(area).toBeFocused();
  await page.keyboard.down("Control");
  await page.keyboard.down("a");
  await expect(page.getByText("ControlLeft + KeyA")).toBeVisible();
  await page.getByRole("button", { name: "Reset" }).focus();
  await expect(page.getByText("ControlLeft + KeyA")).toHaveCount(0);
  await page.keyboard.up("a"); await page.keyboard.up("Control");
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await page.getByRole("button", { name: "Confirm Reset" }).click();
  await page.getByRole("radio", { name: "Compact", exact: true }).check();
  await expect(page.getByText("NumpadEnter")).toHaveCount(0);
});

test("audio requires activation and supports stop and observations", async ({ page }) => {
  await page.goto("/tools/speaker-headphone-tester");
  await expect(page.getByRole("button", { name: "Stop" })).toBeDisabled();
  await page.getByRole("button", { name: "Sweep" }).click();
  await expect(page.getByText("Playing Sweep.")).toBeVisible();
  await page.getByRole("button", { name: "Stop" }).click();
  await expect(page.getByText("Stopped.", { exact: true })).toBeVisible();
  await page.getByRole("group", { name: "Left channel", exact: true }).getByRole("radio", { name: "As expected" }).check();
  await page.getByRole("button", { name: "Clear observations" }).click();
  await expect(page.getByRole("group", { name: "Left channel", exact: true }).getByRole("radio", { name: "Not checked" })).toBeChecked();
});

test("new diagnostics favorites and visits appear in navigation lists", async ({ page }) => {
  await page.goto("/tools/keyboard-tester");
  await page.getByRole("button", { name: "Add Keyboard Tester to favorites" }).click();
  await page.goto("/favorites");
  await expect(page.getByRole("main").getByRole("link", { name: /Keyboard Tester/ })).toBeVisible();
  await page.goto("/recent");
  await expect(page.getByRole("main").getByRole("link", { name: /Keyboard Tester/ })).toBeVisible();
});

test("comparison cancels workers on cancel, edits and navigation", async ({ page }) => {
  await page.addInitScript(() => {
    const state = window as unknown as { workerStops: number };
    state.workerStops = 0;
    Object.defineProperty(window, "Worker", { value: class {
      postMessage() {}
      terminate() { state.workerStops++; }
    } });
  });
  await page.goto("/tools/text-comparison");
  await page.getByLabel("Original text").fill("Original");
  await page.getByLabel("Modified text").fill("Initial");
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(page.getByText("Comparison cancelled.")).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { workerStops: number }).workerStops)).toBe(1);
  await page.getByLabel("Modified text").fill("Changed");
  await expect(page.getByRole("button", { name: "Cancel", exact: true })).toBeVisible();
  await page.locator("[data-tool-reset]").click();
  await page.getByRole("button", { name: "Confirm Reset" }).click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { workerStops: number }).workerStops)).toBe(2);
  await expect(page.getByLabel("Original text")).toHaveValue("");
  await page.getByLabel("Original text").fill("New original");
  await page.getByLabel("Modified text").fill("New comparison");
  await expect(page.getByRole("button", { name: "Cancel", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "BPO Essentials home" }).click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { workerStops: number }).workerStops)).toBe(3);
});

test("audio reports unavailable and blocked playback", async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(window, "AudioContext", { value: undefined, configurable: true }); });
  await page.goto("/tools/speaker-headphone-tester");
  await page.getByRole("button", { name: "Left", exact: true }).click();
  await expect(page.getByText("Web Audio is unavailable in this browser.")).toBeVisible();
  await page.evaluate(() => {
    Object.defineProperty(window, "AudioContext", { configurable: true, value: class {
      state = "suspended";
      resume() { return Promise.reject(new Error("Playback blocked.")); }
      close() { return Promise.resolve(); }
    } });
  });
  await page.getByRole("button", { name: "Right", exact: true }).click();
  await expect(page.getByText("Playback blocked.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Stop" })).toBeDisabled();
});

test("comparison imports text and presentation changes do not restart the worker", async ({ page }) => {
  await page.addInitScript(() => {
    const NativeWorker = window.Worker;
    const state = window as unknown as { starts: number };
    state.starts = 0;
    window.Worker = class extends NativeWorker {
      constructor(url: string | URL, options?: WorkerOptions) { super(url, options); state.starts++; }
    };
  });
  await page.goto("/tools/text-comparison");
  await page.getByLabel("Import original").setInputFiles({ name: "original.txt", mimeType: "text/plain", buffer: Buffer.from("one\ntwo\n") });
  await page.getByLabel("Modified text").fill("one\nthree\n");
  await expect(page.getByRole("heading", { name: "Comparison result" })).toBeVisible();
  const starts = await page.evaluate(() => (window as unknown as { starts: number }).starts);
  await page.getByRole("radio", { name: "Unified" }).check();
  await page.getByLabel("Hide unchanged").check();
  await expect(page.getByRole("heading", { name: "Comparison result" })).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { starts: number }).starts)).toBe(starts);
  await page.getByLabel("Modified text").fill("");
  await expect(page.getByRole("heading", { name: "Comparison result" })).toHaveCount(0);
});

test("typing countdown and reference viewport follow typing and backspace", async ({ page }) => {
  await page.clock.install();
  await page.goto("/tools/typing-speed-test");
  const timer = page.getByLabel("Time remaining");
  const passage = page.getByLabel("Reference passage");
  const input = page.getByLabel("Type the passage");
  await expect(timer).toHaveText("01:00");
  const reference = await passage.textContent() ?? "";
  await input.fill(reference.slice(0, 400));
  await page.clock.fastForward(2000);
  await expect(timer).toHaveText(/00:5[78]/);
  await expect.poll(() => passage.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
  await input.fill(reference.slice(0, 3));
  await expect.poll(() => passage.evaluate(el => el.scrollTop)).toBeLessThanOrEqual(16);
  await page.getByRole("button", { name: "Restart" }).click();
  await expect(timer).toHaveText("01:00");
});

test("number exports and password copies preserve exact generated text", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/tools/random-number-generator");
  await page.getByRole("radio", { name: "Decimal" }).check();
  await page.getByLabel("Minimum").fill("1.10");
  await page.getByLabel("Maximum").fill("1.15");
  await page.getByLabel("Count").fill("3");
  await page.getByLabel("Unique results").check();
  await page.getByRole("radio", { name: "Ascending" }).check();
  await page.getByRole("button", { name: "Generate" }).click();
  const values = await page.getByLabel("Generated numbers").locator("span").allTextContents();
  expect(values).toHaveLength(3);
  expect(new Set(values).size).toBe(3);
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download TXT" }).click();
  const download = await downloadPromise;
  const stream = await download.createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(Buffer.from(chunk));
  expect(Buffer.concat(chunks).toString()).toBe(values.join("\n"));
  await page.goto("/tools/password-generator");
  await page.getByRole("button", { name: "Generate" }).click();
  const credential = page.locator("code").first();
  const value = await credential.textContent();
  expect(value).toBeTruthy();
  await page.getByRole("button", { name: "Copy", exact: true }).first().click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(value);
});

test("comparison debounces edits and ignores messages from superseded workers", async ({ page }) => {
  await page.clock.install();
  await page.addInitScript(() => {
    const instances: { onmessage?: (event: { data: { error: string } }) => void; stopped: boolean }[] = [];
    (window as unknown as { instances: typeof instances }).instances = instances;
    Object.defineProperty(window, "Worker", { value: class {
      onmessage?: (event: { data: { error: string } }) => void;
      stopped = false;
      constructor() { instances.push(this); }
      postMessage() {}
      terminate() { this.stopped = true; }
    } });
  });
  await page.goto("/tools/text-comparison");
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000);
  const original = page.getByLabel("Original text"), modified = page.getByLabel("Modified text");
  const workers = () => page.evaluate(() => (window as unknown as { instances: { stopped: boolean }[] }).instances.map(w => w.stopped));
  await original.fill("first");
  await modified.fill("second");
  await page.clock.fastForward(200);
  expect(await workers()).toEqual([]);
  await modified.fill("third");
  await page.clock.fastForward(301);
  await expect.poll(workers).toEqual([false]);
  await modified.fill("fourth");
  expect(await workers()).toEqual([true]);
  await page.clock.fastForward(301);
  await expect.poll(workers).toEqual([true, false]);
  await page.evaluate(() => {
    const w = (window as unknown as { instances: { onmessage: (event: { data: { error: string } }) => void }[] }).instances;
    w[0].onmessage({ data: { error: "Stale response" } });
  });
  await expect(page.getByText("Stale response")).toHaveCount(0);
  await page.evaluate(() => {
    const w = (window as unknown as { instances: { onmessage: (event: { data: { error: string } }) => void }[] }).instances;
    w[1].onmessage({ data: { error: "Current response" } });
  });
  await expect(page.getByText("Current response")).toBeVisible();
});
