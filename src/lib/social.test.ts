import { expect, test } from "vitest";
import { formatCaption, organizeHashtags, presets } from "./social";

test.each([
  [presets[0], "Hello\n\nWorld", 12],
  [presets[1], "Hello\nWorld", 11],
  [presets[2], "Hello World", 11],
] as const)("%s handles paragraph breaks and empty input", (preset, output, characters) => {
  for (const source of ["Hello\n\n\nWorld", " Hello\r\n \r\t\nWorld  "]) {
    expect(formatCaption(source, preset)).toEqual({ output, characters });
  }
  expect(formatCaption("\t \r\n ", preset)).toEqual({ output: "", characters: 0 });
});

test("nonblank line breaks, tabs and combining marks", () => {
  const text = "\t😀\r  e\u0301\t x \n";
  expect(formatCaption(text, presets[0])).toEqual({ output: "😀\n  e\u0301\t x", characters: 9 });
  expect(formatCaption(text, presets[1]).output).toBe("😀\ne\u0301\t x");
  expect(formatCaption(text, presets[2]).output).toBe("😀 e\u0301 x");
});

test("hashtags preserve the first spelling across options", () => {
  const input = "#BPO #RemoteWork #bpo, CustomerService";
  const counts = { candidates: 4, unique: 3, duplicates: 1 };
  expect(organizeHashtags(input, false, "Space")).toEqual({ ...counts, output: "#BPO #RemoteWork #CustomerService" });
  expect(organizeHashtags(input, true, "Comma")).toEqual({ ...counts, output: "#BPO, #CustomerService, #RemoteWork" });
  expect(organizeHashtags(input, true, "New line")).toEqual({ ...counts, output: "#BPO\n#CustomerService\n#RemoteWork" });
});

test("empty tokens and repeated hashes", () => {
  expect(organizeHashtags("##BPO, #, ###, bpo", false, "Space")).toEqual({
    candidates: 2, unique: 1, duplicates: 1, output: "#BPO",
  });
  for (const input of ["", "  ,\t# ###"]) {
    expect(organizeHashtags(input, true, "Comma")).toEqual({ candidates: 0, unique: 0, duplicates: 0, output: "" });
  }
});

test("lowercase lexical ordering keeps punctuation, internal hashes, fullwidth hashes and emoji", () => {
  expect(organizeHashtags("Été\tété\nZ#1! 😀,＃a <b> A", true, "Space")).toEqual({
    candidates: 7, unique: 6, duplicates: 1, output: "#<b> #A #Z#1! #Été #😀 #＃a",
  });
});
