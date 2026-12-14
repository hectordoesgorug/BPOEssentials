import { expect, test } from "vitest";
import { convertBase64, convertUri } from "./encoding";

test.each([
  ["Hello, BPO!", "SGVsbG8sIEJQTyE="], ["f", "Zg=="], ["fo", "Zm8="], ["foo", "Zm9v"],
  ["\uFEFFa", "77u/YQ=="], ["", ""], [" ", "IA=="], ["\0", "AA=="],
])("standard Base64 round trip (%#)", (text, encoded) => {
  expect(convertBase64(text, "Encode")).toEqual({ output: encoded, error: "" });
  expect(convertBase64(encoded, "Decode")).toEqual({ output: text, error: "" });
});

test("multilingual, combining and supplementary text round-trips exactly", () => {
  const text = "\uFEFFKumusta, Pilipinas! Niño e\u0301 😃 中文 日本語\0\r\n";
  const encoded = convertBase64(text, "Encode").output;
  expect(encoded).toBe(Buffer.from(text).toString("base64"));
  expect(convertBase64(encoded, "Decode").output).toBe(text);
});

test("only ASCII whitespace is ignored on decode", () => {
  expect(convertBase64(" \tZ\ng\v=\f=\r", "Decode").output).toBe("f");
  expect(convertBase64(" \t\n\v\f\r", "Decode")).toEqual({ output: "", error: "" });
});

test.each(["Zh==", "Zm9=", "Zg", "Zg===", "Z=g=", "Zg==Zg==", "====", "Zg==\u00a0", "abcd____",
  "a-aa", "Zg==\uFEFF", "ßAAA", "AA=A", "A==="])("rejects malformed Base64 %s", (input) => {
  expect(convertBase64(input, "Decode")).toMatchObject({ output: "", error: expect.stringMatching(/Invalid Base64/) });
});

test.each(["/w==", "wK8=", "7aCA", "4oI=", "9JCAgA=="])("strict UTF-8 rejects %s", (input) => {
  expect(convertBase64(input, "Decode").error).toMatch(/UTF-8/);
});

test.each(["\ud800", "\udc00", "a\ud800b"])("encoding rejects unpaired surrogates (%#)", (input) => {
  expect(convertBase64(input, "Encode").error).toMatch(/surrogate/);
  for (const mode of ["Component", "Complete URI"] as const) {
    expect(convertUri(input, "Encode", mode).error).toMatch(/surrogate/);
  }
});

test.each([
  ["customer service & support", "customer%20service%20%26%20support"],
  ["a+b", "a%2Bb"], ["東京😀", "%E6%9D%B1%E4%BA%AC%F0%9F%98%80"], ["", ""],
])("component round trip (%#)", (plain, encoded) => {
  expect(convertUri(plain, "Encode", "Component")).toEqual({ output: encoded, error: "" });
  expect(convertUri(encoded, "Decode", "Component")).toEqual({ output: plain, error: "" });
});

test("native complete URI behavior, reserved delimiters, plus and single-pass decoding", () => {
  expect(convertUri("https://example.com/a b?q=x&y=z", "Encode", "Complete URI").output)
    .toBe("https://example.com/a%20b?q=x&y=z");
  expect(convertUri("%2F%26%2fa+b%2520", "Decode", "Complete URI").output).toBe("%2F%26%2fa+b%20");
  expect(convertUri("%2F%26%2fa+b%2520", "Decode", "Component").output).toBe("/&/a+b%20");
});

test.each(["%", "%ZZ", "%FF", "%C0%80", "%ED%A0%80", "%E2%82"])("invalid escapes (%#)", (input) => {
  for (const mode of ["Component", "Complete URI"] as const) {
    expect(convertUri(input, "Decode", mode)).toMatchObject({ output: "", error: expect.stringMatching(/percent/) });
  }
});

test("maximum UTF-8 expansion remains complete", () => {
  const input = "界".repeat(200000);
  const encoded = convertBase64(input, "Encode").output;
  expect(encoded).toHaveLength(800000);
  expect(convertBase64(encoded, "Decode").output).toBe(input);
  const uri = convertUri(input, "Encode", "Component").output;
  expect(uri).toHaveLength(1800000);
  expect(convertUri(uri, "Decode", "Component").output).toBe(input);
});
