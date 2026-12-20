import { expect, test } from "vitest";
import { contactFields, emptyQrFields, localCalendarTime, qrPayload, qrTypes, encodeQr } from "./qr";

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
  expect(qrPayload("SMS", f)).toBe("sms:+12025550100?body=Hi%2C%20%C3%A9%0A%26body%3Dx");
  expect(qrPayload("SMS", { ...f, smsMessage: "" })).toBe("sms:+12025550100");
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

test("events validate local dates and serialize stable UTC calendar data", () => {
  const previous = process.env.TZ;
  try {
    process.env.TZ = "America/New_York";
    const f = { ...emptyQrFields, eventName: "Review, phase\nTwo", eventLocation: "Room; 1",
      eventStart: "2026-03-08T01:30", eventEnd: "2026-03-08T03:30" };
    const identity = { uid: "test@example.com", stamp: "20260101T000000Z" };
    const payload = qrPayload("Event", f, identity);
    expect(payload).toContain("DTSTART:20260308T063000Z\r\nDTEND:20260308T073000Z");
    expect(payload).toContain("SUMMARY:Review\\, phase\\nTwo");
    expect(payload).toContain("LOCATION:Room\\; 1");
    expect(qrPayload("Event", f, identity)).toBe(payload);
    expect(() => localCalendarTime("2026-03-08T02:30")).toThrow();
    expect(() => localCalendarTime("2026-02-30T12:00")).toThrow();
    expect(() => qrPayload("Event", { ...f, eventEnd: f.eventStart }, identity)).toThrow();
    process.env.TZ = "Asia/Manila";
    expect(localCalendarTime("2026-03-08T01:30").toISOString()).toBe("2026-03-07T17:30:00.000Z");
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
