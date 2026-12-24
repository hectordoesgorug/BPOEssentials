import { describe, expect, test } from "vitest";
import { createDecipheriv, pbkdf2Sync } from "node:crypto";
import { encrypt, decrypt, headerSize, fromBase64, toBase64, fileLimit, textLimit, validateContainer } from "./crypto";
import { cents, quota, salesTotals, contactExport, scoreAudit, trackerName, type Category } from "./work";
import { wrapCaption } from "./caption";
import { areasForCountry, geographicAreasForCountry, completeNumber, nanpArea, phoneResult } from "./phone";
import { auditSections } from "./audit-export";

test("sales uses exact cents and retains non-conversions in exports", () => {
  expect(trackerName(new Date(2026, 11, 22, 23, 59))).toBe("Conversion Tracker 22-Dec-2026");
  expect(trackerName(new Date(2027, 0, 1))).toBe("Conversion Tracker 01-Jan-2027");
  const entries = [
    { id: "1", converted: true, cents: cents("0.10"), notes: "=SUM(A1)", time: 0 },
    { id: "2", converted: false, cents: 0n, notes: "hidden", time: 1 },
    { id: "3", converted: true, cents: cents("0.20"), notes: '"quoted",\nline', time: 2 }
  ];
  expect(salesTotals(entries)).toEqual({ contacts: 3, count: 2, rate: 2 / 3 * 100, amount: 30n });
  expect(salesTotals([]).rate).toBe(0);
  const csv = contactExport(entries, "USD", ["Total"], ",");
  expect(csv).toContain("'=SUM(A1)");
  expect(csv).toContain('"No"'); expect(csv).toContain('""quoted""');
  expect(quota("0", "2", "0.30")).toEqual({ rate: 0, count: 2, amount: 30n });
  for (const value of ["0", "-1", "1.001", "1e2"]) expect(() => cents(value)).toThrow();
  expect(() => quota("101", "", "")).toThrow();
  expect(() => quota("", "1.5", "")).toThrow();
});

test("audit normalizes category weights and preserves raw score during overrides", () => {
  const metric = (id: number, passed: boolean, na = false) => ({ id, name: String(id), passed, na, feedback: "" });
  const categories: Category[] = [
    { id: 1, name: "Resolution", weight: "70", metrics: [metric(2, true), metric(3, false), metric(4, true, true)] },
    { id: 5, name: "Communication", weight: "10", metrics: [metric(6, true)] },
    { id: 7, name: "Compliance", weight: "20", metrics: [metric(8, false, true)] }
  ];
  expect(scoreAudit(categories, [], false)).toMatchObject({ valid: true, raw: 56.25, effective: 56.25 });
  expect(scoreAudit(categories, [{ id: 9, name: "Critical", checked: true }], false)).toMatchObject({ raw: 56.25, effective: 0 });
  expect(scoreAudit(categories, [], true).effective).toBe(0);
  categories.flatMap(c => c.metrics).forEach(m => { m.na = true; });
  expect(scoreAudit(categories, [], false).raw).toBeUndefined();
  categories[0].weight = "69";
  expect(scoreAudit(categories, [], false).valid).toBe(false);
});

test("category credit excludes N/A metrics from the denominator", () => {
  for (const [passed, failed, na, expected] of [[8, 2, 0, 24], [8, 0, 2, 30], [9, 0, 1, 30], [0, 10, 0, 0], [0, 0, 10, undefined]] as const) {
    const metrics = Array.from({ length: passed + failed + na }, (_, id) => ({
      id, name: String(id), passed: id < passed, na: id >= passed + failed, feedback: ""
    }));
    const category: Category = { id: 20, name: "Category", weight: "30", metrics };
    const other: Category = { id: 21, name: "Other", weight: "70", metrics: [{ id: 22, name: "Other", passed: false, na: true, feedback: "" }] };
    expect(scoreAudit([category, other], [], false).subscores[0].weighted).toBe(expected);
  }
});

test("QA report styles reflect outcomes, thresholds and critical triggers", () => {
  const categories: Category[] = [{ id: 1, name: "Test", weight: "100", metrics: [
    { id: 2, name: "Pass", passed: true, na: false, feedback: "" },
    { id: 3, name: "Fail", passed: false, na: false, feedback: "Review" },
    { id: 4, name: "Skip", passed: false, na: true, feedback: "" }
  ] }];
  const sections = auditSections({ details: [], disposition: "Auto-Fail", passing: "90%", final: "0.00%", effective: 0, threshold: 90,
    critical: [{ id: 5, name: "Trigger", checked: true }], categories });
  expect(sections[1].style?.(2, 1)).toEqual({ tone: "error", prominent: true });
  expect(sections[2].style?.(0, 0)).toEqual({ tone: "error", highlight: true });
  expect(sections[3].style?.(0, 2)).toEqual({ tone: "error" });
  expect([0, 1, 2].map(r => sections[4].style?.(r, 2).tone)).toEqual(["success", "error", "neutral"]);
});

test("NANP lookup uses the longest validated geographic prefix", () => {
  expect(nanpArea("+12125550123")).toBe("New York, NY");
  expect(nanpArea("+14145550123")).toBe("Wisconsin");
  expect(nanpArea("+14142661234")).toBe("Wauwatosa, WI");
  expect(nanpArea("+14142201234")).toBe("Milwaukee, WI");
  expect(nanpArea("+18005551212")).toBeUndefined();
  expect(nanpArea("+442079460958")).toBeUndefined();
  expect(nanpArea("+1414")).toBeUndefined();
  expect(areasForCountry("US")).toContain("414");
  expect(areasForCountry("CA")).not.toContain("414");
  expect(areasForCountry("BS")).toContain("242");
  expect(areasForCountry("BS")).not.toContain("414");
  expect(areasForCountry("GB")).toEqual([]);
});

test("geographic choices use verified labels and complete validated numbers", () => {
  const areas = geographicAreasForCountry("US");
  expect(areas.some(a => a.label === "New York, NY" && a.code === "212")).toBe(true);
  expect(areas.some(a => a.label === "New York, NY" && a.code === "646")).toBe(true);
  expect(areas.some(a => a.label === "Milwaukee, WI" && a.code === "414")).toBe(true);
  expect(new Set(areas.map(a => a.key)).size).toBe(areas.length);
  expect(geographicAreasForCountry("CA").some(a => a.code === "414")).toBe(false);
  expect(completeNumber("US", "212", "555-0123")).toMatchObject({ international: "+1 212 555 0123", e164: "+12125550123" });
  expect(completeNumber("US", "212", "555").e164).toBeUndefined();
  expect(completeNumber("US", "212", "000-0000").e164).toBeUndefined();
  expect(completeNumber("GB", "", "020 7946 0958")).toMatchObject({ e164: "+442079460958" });
  expect(completeNumber("CA", "212", "5550123").e164).toBeUndefined();
});

test("caption wraps long Unicode words and explicit lines", () => {
  expect(wrapCaption("abcd\n😀😀😀", 2, s => Array.from(s).length)).toEqual(["ab", "cd", "😀😀", "😀"]);
});

test("phone formatting respects national plans and rejects invalid input", () => {
  expect(phoneResult("+44 20 7946 0958")).toMatchObject({ e164: "+442079460958", type: "fixed line" });
  expect(phoneResult("020 7946 0958", "GB")).toMatchObject({ e164: "+442079460958" });
  expect(phoneResult("+1 800 555 1212")).toMatchObject({ type: "toll free" });
  expect(phoneResult("+39 02 12345678")).toMatchObject({ e164: "+390212345678" });
  expect(phoneResult("123").standard).toBeUndefined();
  expect(phoneResult("abc").standard).toBeUndefined();
});

describe("EVRY v1", () => {
  test("independent Node crypto decrypts Web Crypto output and authenticates the header", async () => {
    const data = new Uint8Array([0, 255, 12, 42]);
    const result = await encrypt(data, " pass 🔐 ", "report.bin");
    const key = pbkdf2Sync(" pass 🔐 ", result.slice(6, 22), 600000, 32, "sha256");
    const cipher = createDecipheriv("aes-256-gcm", key, result.slice(22, 34));
    cipher.setAAD(result.slice(0, headerSize));
    cipher.setAuthTag(result.slice(-16));
    const payload = Buffer.concat([cipher.update(result.slice(headerSize, -16)), cipher.final()]);
    expect(payload.readUInt16BE(0)).toBe(10);
    expect(payload.subarray(2, 12).toString()).toBe("report.bin");
    expect([...payload.subarray(12)]).toEqual([...data]);
    expect(await decrypt(result, " pass 🔐 ")).toEqual({ name: "report.bin", data });
    const another = await encrypt(data, " pass 🔐 ", "report.bin");
    expect(another).not.toEqual(result);
    await expect(decrypt(result, "wrong")).rejects.toThrow("Incorrect password");
    for (const offset of [6, 22, headerSize, result.length - 1]) {
      const changed = result.slice(); changed[offset] ^= 1;
      await expect(decrypt(changed, " pass 🔐 ")).rejects.toThrow();
    }
  }, 30000);
  test("text round trip and strict malformed container checks", async () => {
    const encoded = new TextEncoder().encode("Hello 世界 🌏");
    const result = await encrypt(encoded, "test", "", textLimit);
    expect((await decrypt(fromBase64(toBase64(result)), "test", textLimit)).data).toEqual(encoded);
    for (const value of ["", "!!!", "AAAA=", "AB==", "a b"]) expect(() => fromBase64(value)).toThrow();
    expect(() => validateContainer(result.slice(0, -1))).toThrow();
    const version = result.slice(); version[4] = 2;
    expect(() => validateContainer(version)).toThrow("Unsupported");
    const length = result.slice(); length[37] ^= 1;
    expect(() => validateContainer(length)).toThrow();
    expect(fileLimit).toBe(20 * 1024 ** 2);
    await expect(encrypt(new Uint8Array(textLimit + 1), "test", "", textLimit)).rejects.toThrow();
  }, 30000);
});
