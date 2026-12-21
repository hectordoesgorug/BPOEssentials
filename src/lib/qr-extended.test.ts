import { expect, test } from "vitest";
import { contactFields, emptyQrFields, qrPayload, qrTypes, encodeQr } from "./qr";

test("QR content types and existing payloads stay stable", () => {
  const f = { ...emptyQrFields, text: " hello ", url: "https://example.com", ssid: "a;b", password: "p:q",
    email: "a@example.com", subject: "hello world", body: "é", telephone: "+1 (202) 555-0100" };
  expect(qrTypes).toEqual(["Text", "URL", "Wi-Fi", "Email", "Telephone", "SMS", "vCard", "Event", "Bitcoin"]);
  expect(qrPayload("Text", f)).toBe(" hello ");
  expect(qrPayload("URL", f)).toBe("https://example.com/");
  expect(qrPayload("Wi-Fi", f)).toBe("WIFI:T:WPA;S:a\\;b;P:p\\:q;;");
  expect(qrPayload("Email", f)).toBe("mailto:a@example.com?subject=hello%20world&body=%C3%A9");
  expect(qrPayload("Telephone", f)).toBe("tel:+12025550100");
});

test("SMS encodes one recipient and an optional UTF-8 message", () => {
  const f = { ...emptyQrFields, smsPhone: "+1 (202) 555-0100", smsMessage: "Hi, é\n&body=x" };
  expect(qrPayload("SMS", f)).toBe("SMSTO:+12025550100:Hi, é\n&body=x");
  expect(qrPayload("SMS", { ...f, smsPhone: "0975 303-5287", smsMessage: "" })).toBe("SMSTO:09753035287:");
  expect(qrPayload("SMS", { ...f, smsMessage: " A: https://example.com/?x=1&y=2 😀 " }))
    .toBe("SMSTO:+12025550100: A: https://example.com/?x=1&y=2 😀 ");
  for (const smsPhone of ["123?body=x", "123\r\nX", "123,456"]) {
    expect(() => qrPayload("SMS", { ...f, smsPhone })).toThrow();
  }
  expect(() => qrPayload("SMS", { ...f, smsMessage: "a\0b" })).toThrow();
});

test("vCard 3 preserves typed fields and folds escaped UTF-8 lines", () => {
  expect(contactFields).toHaveLength(16);
  const f = { ...emptyQrFields, firstName: "Ana", lastName: "Lee;Smith", organization: "A,B",
    position: "Lead", workPhone: "123", homePhone: "456", mobilePhone: "789", workFax: "321",
    homeFax: "654", contactEmail: "ana@example.com", website: "https://example.com",
    street: "1\\Main\nFloor 2", city: "Manila", state: "Metro", zip: "1000", country: "PH" };
  expect(qrPayload("vCard", f)).toBe([
    "BEGIN:VCARD", "VERSION:3.0", "N:Lee\\;Smith;Ana;;;", "FN:Ana Lee\\;Smith",
    "ORG:A\\,B", "TITLE:Lead", "TEL;TYPE=WORK,VOICE:123", "TEL;TYPE=HOME,VOICE:456",
    "TEL;TYPE=CELL,VOICE:789", "TEL;TYPE=WORK,FAX:321", "TEL;TYPE=HOME,FAX:654",
    "EMAIL:ana@example.com", "URL:https://example.com/", "ADR:;;1\\\\Main\\nFloor 2;Manila;Metro;1000;PH",
    "END:VCARD", "",
  ].join("\r\n"));
  const long = qrPayload("vCard", { ...f, organization: "é".repeat(100) });
  for (const line of long.split("\r\n")) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
  expect(long.replace(/\r\n /g, "")).toContain("é".repeat(100));
  expect(() => qrPayload("vCard", emptyQrFields)).toThrow();
  expect(() => qrPayload("vCard", { ...f, organization: "bad\0value" })).toThrow();
});

test("events preserve floating wall time and escape text", () => {
  const previous = process.env.TZ;
  try {
    const f = { ...emptyQrFields, eventName: "TEST", eventLocation: "Test",
      eventStart: "2026-12-21T01:44", eventEnd: "2026-12-21T03:44" };
    const reference = "BEGIN:VEVENT\nSUMMARY:TEST\nLOCATION:Test\nDTSTART:20261221T014400\nDTEND:20261221T034400\nEND:VEVENT\n";
    for (const zone of ["America/New_York", "Asia/Manila", "UTC"]) {
      process.env.TZ = zone;
      expect(qrPayload("Event", f)).toBe(reference);
      expect(qrPayload("Event", { ...f, eventStart: "2026-03-08T02:30", eventEnd: "2026-03-09T00:01" }))
        .toContain("DTSTART:20260308T023000\nDTEND:20260309T000100");
    }
    const special = qrPayload("Event", { ...f, eventName: "Review, phase\nEND:VEVENT", eventLocation: "Room; 1\\é" });
    expect(special).toContain("SUMMARY:Review\\, phase\\nEND:VEVENT\nLOCATION:Room\\; 1\\\\é\n");
    expect(qrPayload("Event", { ...f, eventLocation: "" })).not.toContain("LOCATION:");
    for (const eventStart of ["2026-02-30T12:00", "2025-02-29T12:00", "2026-13-01T00:00", "2026-01-01T24:00", "bad", "2026-01-01T00:00Z"])
      expect(() => qrPayload("Event", { ...f, eventStart })).toThrow();
    for (const eventEnd of [f.eventStart, "2026-12-20T23:59"])
      expect(() => qrPayload("Event", { ...f, eventEnd })).toThrow();
    expect(() => qrPayload("Event", { ...f, eventName: " " })).toThrow();
    expect(() => qrPayload("Event", { ...f, eventLocation: "bad\0value" })).toThrow();
    expect(qrPayload("Event", { ...f, eventStart: "2028-02-29T23:59:10", eventEnd: "2028-03-01T00:00:01" }))
      .toContain("DTSTART:20280229T235910\nDTEND:20280301T000001");
  } finally {
    if (previous === undefined) delete process.env.TZ;
    else process.env.TZ = previous;
  }
});

test("Bitcoin checks syntax and decimal precision without rounding", async () => {
  const address = "1BoatSLRHtKNngkdXEeobR76b53LETtpyT";
  const f = { ...emptyQrFields, bitcoinAddress: address, bitcoinAmount: "0.00000001" };
  expect(qrPayload("Bitcoin", f)).toBe("bitcoin:" + address + "?amount=0.00000001");
  expect(qrPayload("Bitcoin", { ...f, bitcoinAmount: "" })).toBe("bitcoin:" + address);
  for (const bitcoinAmount of ["-1", "1e2", "1,5", "0.000000001"]) {
    expect(() => qrPayload("Bitcoin", { ...f, bitcoinAmount })).toThrow();
  }
  for (const bitcoinAddress of [address + "?x=1", " " + address, "bc1qAbcdefghijklm", "not an address"]) {
    expect(() => qrPayload("Bitcoin", { ...f, bitcoinAddress })).toThrow();
  }
  await expect(encodeQr("é".repeat(2000), "L")).rejects.toThrow(/capacity/);
});
