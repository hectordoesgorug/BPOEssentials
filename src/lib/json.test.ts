import { expect, test } from "vitest";
import { depthLimit, outputLimit, processJson } from "./json";

test.each(["null", "true", "false", "0", "-1.23e+30", '"hello"', "[]", "{}"])(
  "accepts top-level %s without rewriting", (value) => {
    expect(processJson(" \t" + value + "\r\n", "Format", "Two spaces").output).toBe(value);
    expect(processJson(value, "Validate", "Tab")).toMatchObject({ error: false, output: "" });
  },
);

test("formatting and minification preserve duplicate members, number lexemes and string escapes", () => {
  const source = String.raw`{"id":9007199254740993,"a":1,"a":2,"n":[-0,1.00,1e+10,1E-05,1e999],"text":" a  \"\\\u00E9  {}[],: \t ","end":"\\"}`;
  for (const indent of ["Two spaces", "Four spaces", "Tab"] as const) {
    const formatted = processJson(source, "Format", indent);
    expect(formatted.error).toBe(false);
    expect(formatted.output).toContain('"id": 9007199254740993');
    expect(processJson(formatted.output, "Minify", indent).output).toBe(source);
  }
});

test.each([["Two spaces", "  "], ["Four spaces", "    "], ["Tab", "\t"]] as const)(
  "formats nested structures and compact empty containers with %s", (indent, unit) => {
    const result = processJson(' { "a" : [ { }, [ ], true ] } ', "Format", indent);
    expect(result.output).toBe(["{", unit + '"a": [', unit.repeat(2) + "{},", unit.repeat(2) + "[],",
      unit.repeat(2) + "true", unit + "]", "}"].join("\n"));
  },
);

test.each(["", " \t\r\n"])("distinguishes empty input (%#)", (source) => {
  expect(processJson(source, "Validate", "Tab").message).toMatch(/Enter a JSON/);
});

test.each(['{"a":1,}', "[1,2,]", '{"a":}', '{"a":01}', '{"a":NaN}', '{"a":1} {"b":2}',
  '"unclosed', '"\\x00"', '"a\nb"', "/*x*/true", "{a:1}", "[1 2]", "[\u00a00]", "+1", "1.", "1e", "undefined"])(
  "rejects invalid JSON (%#)", (source) => {
    for (const action of ["Validate", "Format", "Minify"] as const) {
      expect(processJson(source, action, "Tab")).toMatchObject({
        output: "", error: true, message: expect.stringMatching(/^Invalid JSON/),
      });
    }
  },
);

test("depth limits apply to transformation only and ignore punctuation inside strings", () => {
  const nested = (n: number) => "[".repeat(n) + '"[[["' + "]".repeat(n);
  expect(processJson(nested(depthLimit), "Format", "Four spaces").error).toBe(false);
  for (const action of ["Format", "Minify"] as const) {
    expect(processJson(nested(depthLimit + 1), action, "Tab")).toMatchObject({
      output: "", error: true, message: expect.stringMatching(/^Valid JSON.*128/),
    });
  }
  expect(processJson(nested(50000), "Validate", "Tab").error).toBe(false);
  expect(processJson(nested(50000).slice(1), "Format", "Tab").message).toMatch(/^Invalid/);
});

test("expanded output at the exact boundary is complete, one extra character rejects the whole result", () => {
  const array = (last: string) => "[" + "0,".repeat(71427) + last + "]";
  // Brackets and closing LF cost three units, each preceding entry costs seven.
  const exact = array("123");
  expect(processJson(exact, "Format", "Four spaces").output).toHaveLength(outputLimit);
  const over = array("1234");
  expect(processJson(over, "Format", "Four spaces")).toMatchObject({
    error: true, output: "", message: expect.stringMatching(/^Valid JSON.*500,000/),
  });
  expect(processJson(over, "Minify", "Four spaces").output).toBe(over);
});
