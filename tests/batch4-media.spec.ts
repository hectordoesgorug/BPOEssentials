import { expect, test } from "@playwright/test";

const chromium = !process.env.TEST_BROWSER || process.env.TEST_BROWSER === "chromium";
test.use({ launchOptions: chromium ? { args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] } : {} });

test("production permission headers isolate capture documents", async ({ page, request }) => {
  for (const [path, policy] of [
    ["/tools/device-information", "camera=(), microphone=()"],
    ["/tools/microphone-tester", "camera=(), microphone=()"],
    ["/tools/qr-code-generator-scanner", "camera=(), microphone=()"],
    ["/media/microphone", "camera=(), microphone=(self)"],
    ["/media/webcam", "camera=(self), microphone=()"],
    ["/media/qr", "camera=(), microphone=()"],
  ]) {
    const response = await request.get(path);
    expect(response.headers()["permissions-policy"]).toContain(policy);
    expect(response.headers()["content-security-policy"]).toContain("script-src 'self' 'unsafe-inline'");
  }
  if (!chromium) return; // Header checks remain useful where fake capture is unavailable.
  await page.goto("/tools/device-information");
  const denied = await page.evaluate(async () => {
    if (!navigator.mediaDevices) return true;
    try { const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true }); stream.getTracks().forEach(t => t.stop()); return false; }
    catch { return true; }
  });
  expect(denied).toBe(true);
});

test("device report handles independent query failures and exports the visible report", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: {
      writeText: async (text: string) => { (window as unknown as { copiedReport: string }).copiedReport = text; },
    } });
    Object.defineProperty(navigator, "storage", { value: { estimate: () => Promise.reject(new Error("Denied")) } });
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(this: HTMLCanvasElement, type: string, ...args: unknown[]) {
      if (type === "webgl") throw new Error("Denied");
      return Reflect.apply(getContext, this, [type, ...args]);
    } as typeof getContext;
  });
  await page.goto("/tools/device-information");
  await expect(page.getByText("Graphics renderer (browser-reported)")).toBeVisible();
  for (const label of ["Graphics renderer (browser-reported)", "Website storage usage (estimate)", "Website storage quota (estimate)"]) {
    await expect(page.getByText(label, { exact: true }).locator("..").locator("dd")).toHaveText("Unavailable");
  }
  await expect(page.getByText("Viewport (CSS pixels)")).toBeVisible();
  await page.getByRole("button", { name: "Copy Report" }).click();
  expect(await page.evaluate(() => (window as unknown as { copiedReport: string }).copiedReport)).toContain("Graphics renderer (browser-reported): Unavailable");
  const system = await page.getByRole("heading", { name: "System", exact: true }).boundingBox();
  const storage = await page.getByRole("heading", { name: "Website storage and environment" }).boundingBox();
  expect(system && storage).toBeTruthy();
  if ((page.viewportSize()?.width ?? 0) >= 768) {
    expect(storage!.x).toBeGreaterThan(system!.x);
  } else {
    expect(storage!.y).toBeGreaterThan(system!.y);
  }
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download TXT" }).click();
  expect((await download).suggestedFilename()).toBe("device-information.txt");
});

test("dedicated microphone requires Start, records locally and stops tracks", async ({ page, context }) => {
  test.skip(!chromium, "Fake capture uses Chromium flags.");
  await page.goto("/tools/microphone-tester");
  const opened = context.waitForEvent("page");
  await page.getByRole("link", { name: /Open microphone tester/ }).click();
  const media = await opened;
  await media.waitForLoadState();
  expect(await media.evaluate(() => window.opener === null)).toBe(true);
  await media.evaluate(() => {
    const original = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    const state = window as unknown as { tracks: MediaStreamTrack[] };
    state.tracks = [];
    navigator.mediaDevices.getUserMedia = async constraints => {
      const stream = await original(constraints); state.tracks.push(...stream.getTracks()); return stream;
    };
  });
  await expect(media.getByText(/Select Start to request access/)).toBeVisible();
  await media.getByRole("button", { name: "Start", exact: true }).click();
  await expect(media.getByText("Capture active.")).toBeVisible();
  await expect(media.getByText(/Digital level -?[\d.]+ dBFS/)).toBeVisible();
  await media.getByRole("button", { name: "Record", exact: true }).click();
  await expect(media.getByText("Recording…")).toBeVisible();
  await media.waitForTimeout(600);
  await media.getByRole("button", { name: "Stop recording" }).click();
  await expect(media.getByText("Recording ready.")).toBeVisible();
  await expect(media.locator("audio")).toHaveAttribute("src", /^blob:/);
  const download = media.waitForEvent("download");
  await media.getByRole("button", { name: "Download audio" }).click();
  expect((await download).suggestedFilename()).toMatch(/^microphone\.(webm|ogg|m4a)$/);
  await media.getByRole("button", { name: "Stop", exact: true }).click();
  expect(await media.evaluate(() => (window as unknown as { tracks: MediaStreamTrack[] }).tracks.every(t => t.readyState === "ended"))).toBe(true);
  await media.getByRole("button", { name: "Clear recording" }).click();
  await expect(media.locator("audio")).toHaveCount(0);
  await expect(page).toHaveURL(/microphone-tester/);
  await media.close();
});

test("webcam preview captures native dimensions and releases tracks on exit", async ({ page }) => {
  test.skip(!chromium, "Fake capture uses Chromium flags.");
  await page.goto("/media/webcam");
  await page.evaluate(() => {
    const original = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    const state = window as unknown as { tracks: MediaStreamTrack[]; ended: boolean };
    state.tracks = [];
    navigator.mediaDevices.getUserMedia = async constraints => {
      const stream = await original(constraints); state.tracks.push(...stream.getTracks()); return stream;
    };
    window.addEventListener("pagehide", () => { state.ended = state.tracks.every(t => t.readyState === "ended"); });
  });
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByText("Capture active.")).toBeVisible();
  await expect.poll(() => page.locator("video").evaluate((v: HTMLVideoElement) => v.videoWidth)).toBeGreaterThan(0);
  const dimensions = await page.locator("video").evaluate((v: HTMLVideoElement) => [v.videoWidth, v.videoHeight]);
  await page.getByLabel("Mirror preview").uncheck();
  await page.getByRole("button", { name: "Capture still image" }).click();
  await expect(page.getByAltText("Captured camera frame")).toBeVisible();
  const captured = await page.getByAltText("Captured camera frame").evaluate((img: HTMLImageElement) => [img.naturalWidth, img.naturalHeight]);
  expect(captured).toEqual(dimensions);
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download image" }).click();
  expect((await download).suggestedFilename()).toBe("webcam.png");
  await page.evaluate(() => {
    const state = window as unknown as { tracks: MediaStreamTrack[]; facing: MediaTrackConstraints };
    const original = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getSupportedConstraints = () => ({ facingMode: true });
    navigator.mediaDevices.getUserMedia = async constraints => {
      state.facing = constraints?.video as MediaTrackConstraints;
      return original({ video: true });
    };
  });
  await page.getByRole("button", { name: "Front camera" }).click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { tracks: MediaStreamTrack[] }).tracks.length)).toBe(2);
  expect(await page.evaluate(() => (window as unknown as { facing: MediaTrackConstraints }).facing.facingMode))
    .toEqual({ exact: "user" });
  await page.getByRole("button", { name: "Stop", exact: true }).click();
  expect(await page.evaluate(() => (window as unknown as { tracks: MediaStreamTrack[] }).tracks.every(t => t.readyState === "ended"))).toBe(true);
  await page.getByRole("link", { name: "BPO Essentials home" }).click();
  await expect(page).toHaveURL("/");
  await page.goBack();
  await expect(page.getByText("Select Start to request access.")).toBeVisible();
});

test("permission rejection remains recoverable", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: {
      getUserMedia: async () => { throw new DOMException("Denied", "NotAllowedError"); },
    } });
  });
  for (const path of ["/media/microphone", "/media/webcam"]) {
    await page.goto(path);
    await page.getByRole("button", { name: "Start", exact: true }).click();
    await expect(page.getByText(/Permission was denied/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Start", exact: true })).toBeEnabled();
  }
});

test("media documents deny the other capture capability and stop the previous device on switch", async ({ page }) => {
  test.skip(!chromium, "Fake capture uses Chromium flags.");
  for (const [path, other, selector] of [
    ["/media/microphone", "video", "Microphone device"],
    ["/media/webcam", "audio", "Camera device"],
  ]) {
    await page.goto(path);
    const denied = await page.evaluate(async kind => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia(kind === "audio" ? { audio: true } : { video: true });
        stream.getTracks().forEach(t => t.stop()); return false;
      } catch { return true; }
    }, other);
    expect(denied).toBe(true);
    await page.evaluate(() => {
      const original = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
      const state = window as unknown as { tracks: MediaStreamTrack[] };
      state.tracks = [];
      navigator.mediaDevices.getUserMedia = async constraints => {
        const stream = await original(constraints); state.tracks.push(...stream.getTracks()); return stream;
      };
    });
    await page.getByRole("button", { name: "Start", exact: true }).click();
    await expect(page.getByText("Capture active.")).toBeVisible();
    const select = page.getByLabel(selector);
    await expect.poll(() => select.locator("option").count()).toBeGreaterThan(1);
    const value = await select.locator("option").nth(1).getAttribute("value");
    await select.selectOption(value!);
    await expect.poll(() => page.evaluate(() => (window as unknown as { tracks: MediaStreamTrack[] }).tracks.length)).toBe(2);
    expect(await page.evaluate(() => (window as unknown as { tracks: MediaStreamTrack[] }).tracks.map(t => t.readyState)))
      .toEqual(["ended", "live"]);
    await page.getByRole("button", { name: "Stop", exact: true }).click();
  }
});

test("recording stops at the 60-second limit", async ({ page }) => {
  test.skip(!chromium, "Fake capture uses Chromium flags.");
  await page.clock.install();
  await page.goto("/media/microphone");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByText("Capture active.")).toBeVisible();
  await page.getByRole("button", { name: "Record", exact: true }).click();
  await expect(page.getByText("Recording…")).toBeVisible();
  await page.waitForTimeout(400);
  await page.clock.fastForward(60000);
  await expect(page.getByRole("button", { name: "Record", exact: true })).toBeEnabled();
  await expect(page.getByText("Recording ready.")).toBeVisible();
});

test("opening a dedicated tab preserves the original timer and hours handoff", async ({ page, context }) => {
  test.skip(!chromium, "Dedicated tab test uses Chromium fake capture.");
  const openTool = async (name: string) => {
    await page.getByRole("link", { name: "BPO Essentials home" }).click();
    await page.getByRole("main").getByRole("link", { name: new RegExp(name) }).click();
  };
  await page.goto("/tools/focus-break-timer");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await openTool("Work Hours Calculator");
  await page.getByLabel("Hourly rate (optional)").fill("150");
  await page.getByRole("button", { name: "Calculate", exact: true }).click();
  await expect(page.getByLabel("Calculation summary")).toBeVisible();
  await openTool("Microphone Tester");
  const opened = context.waitForEvent("page");
  await page.getByRole("link", { name: /Open microphone tester/ }).click();
  const media = await opened;
  await media.getByRole("button", { name: "Start", exact: true }).click();
  await expect(media.getByText("Capture active.")).toBeVisible();
  await media.close();
  await openTool("Invoice Generator");
  await page.getByRole("tab", { name: "Items" }).click();
  await page.getByRole("button", { name: "Total hours" }).click();
  await expect(page.getByLabel(/Hourly rate in/)).toHaveValue("150");
  await expect(page.getByRole("link", { name: /Countdown.*\d+:/ })).toBeVisible();
});
