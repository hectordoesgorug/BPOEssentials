import { expect, test } from "vitest";
import { emptyQrFields, qrPayload, safeWebUrl, encodeQr, qrGeometry, qrSvg, qrContrast } from "./qr";
import jsQR from "jsqr";

test("structured QR payloads validate and escape reserved characters", () => {
  const fields = { ...emptyQrFields, ssid: 'A;B\\C', password: 'p,:;"', hidden: true };
  expect(qrPayload("Wi-Fi", fields)).toBe('WIFI:T:WPA;S:A\\;B\\\\C;P:p\\,\\:\\;\\";H:true;;');
  expect(qrPayload("Wi-Fi", { ...fields, security: "nopass", password: "" })).toContain("T:nopass;");
  expect(() => qrPayload("Wi-Fi", emptyQrFields)).toThrow();
  expect(qrPayload("Email", { ...fields, email: "a@example.com", subject: "a & b" })).toBe("mailto:a@example.com?subject=a%20%26%20b");
  expect(qrPayload("Telephone", { ...fields, telephone: "+1 (555) 123-4567" })).toBe("tel:+15551234567");
  expect(qrPayload("Text", { ...fields, text: "  café 🌐  " })).toBe("  café 🌐  ");
  for (const url of ["javascript:alert(1)", "data:text/html,x", "file:///tmp/a", "https://user:pass@example.com"]) {
    expect(safeWebUrl(url)).toBeNull();
    expect(() => qrPayload("URL", { ...fields, url })).toThrow();
  }
  expect(safeWebUrl("https://example.com")).toBe("https://example.com/");
});

test("QR geometry has a quiet zone and Unicode round-trips through the local decoder", async () => {
  const value = "Hello café 🌐 <script>alert(1)</script>";
  const matrix = await encodeQr(value, "M"), geometry = qrGeometry(matrix, 4);
  expect(geometry.size).toBe(matrix.length + 8);
  expect(geometry.path).toMatch(/^M4 4/);
  expect(() => qrGeometry(matrix, 3)).toThrow();
  const svg = qrSvg(matrix, 4, 512, "#000000", "#ffffff");
  expect(svg).not.toContain("<script>");
  expect(() => qrSvg(matrix, 4, 512, '" onload="x', "#ffffff")).toThrow();
  expect(qrContrast("#000000", "#ffffff")).toBeCloseTo(21);
  const scale = 4, size = geometry.size * scale, data = new Uint8ClampedArray(size * size * 4).fill(255);
  matrix.forEach((row, y) => row.forEach((dark, x) => {
    if (dark) for (let dy = 0; dy < scale; dy++) for (let dx = 0; dx < scale; dx++) {
      const i = (((y + 4) * scale + dy) * size + (x + 4) * scale + dx) * 4;
      data[i] = data[i + 1] = data[i + 2] = 0;
    }
  }));
  expect(jsQR(data, size, size)?.data).toBe(value);
  await expect(encodeQr("x".repeat(3000), "L")).rejects.toThrow(/capacity/);
});
