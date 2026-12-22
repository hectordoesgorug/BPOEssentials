import { describe, expect, test } from "vitest";
import { createDecipheriv, pbkdf2Sync } from "node:crypto";
import { encrypt, decrypt, headerSize, fromBase64, toBase64, fileLimit, textLimit, validateContainer } from "./crypto";
import { cents, quota, salesTotals, contactExport, scoreAudit, type Category } from "./work";
import { wrapCaption } from "./caption";
import { phoneResult } from "./phone";

test("sales uses exact cents and retains non-conversions in exports", () => {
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

test("audit normalizes N/A and preserves raw score during overrides", () => {
  const categories: Category[] = [{ id: 1, name: "Quality", metrics: [
    { id: 2, name: "A", weight: "25", score: "100" },
    { id: 3, name: "B", weight: "25", score: "0" },
    { id: 4, name: "C", weight: "50", score: "N/A" }
  ] }];
  expect(scoreAudit(categories, [], false)).toMatchObject({ valid: true, complete: true, raw: 50, effective: 50 });
  expect(scoreAudit(categories, [{ id: 5, name: "Critical", checked: true }], false)).toMatchObject({ raw: 50, effective: 0 });
  expect(scoreAudit(categories, [], true).effective).toBe(0);
  categories[0].metrics.forEach(m => { m.score = "N/A"; });
  expect(scoreAudit(categories, [], false).raw).toBeUndefined();
  categories[0].metrics[0].score = "";
  expect(scoreAudit(categories, [], false).complete).toBe(false);
  categories[0].metrics[0].weight = "24";
  expect(scoreAudit(categories, [], false).valid).toBe(false);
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
