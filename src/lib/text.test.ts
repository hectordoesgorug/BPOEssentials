import { expect, test } from "vitest";
import { cleanText, cleaningReductions, convertCase, countText, defaultCleaning, formats, topKeywords } from "./text";

test("empty input has no lines or time", () => {
  expect(Object.values(countText("")).every((value) => value === 0)).toBe(true);
});

test("Hello world acceptance statistics", () => {
  expect(countText("Hello world.")).toEqual({
    words: 2, characters: 12, nonWhitespace: 11, lines: 1, paragraphs: 1,
    sentences: 1, readingSeconds: 1, speakingSeconds: 1,
  });
});

test("blank lines separate paragraphs, CRLF counts as one break", () => {
  expect(countText("a\n\nb")).toMatchObject({ words: 2, lines: 3, paragraphs: 2 });
  expect(countText("a\r\n \t\rb\u2028c\u2029")).toMatchObject({ words: 3, lines: 5, paragraphs: 2 });
  expect(countText("\r\n \t")).toMatchObject({
    lines: 2, characters: 4, words: 0, nonWhitespace: 0, sentences: 0, paragraphs: 0,
  });
});

test("counts code points and Unicode whitespace, without normalizing marks", () => {
  expect(countText("é\u00a0e\u0301\t😀")).toMatchObject({ words: 2, characters: 6, nonWhitespace: 4 });
  expect(countText("👩‍💻").characters).toBe(3);
});

test.each([
  ["Dr. Reyes arrived... Really?! Yes", 4], ["Hello\nworld", 1], ["...?!", 0],
  ["你好。世界！", 2], ["3.14", 2], ["One. “Two!”", 2],
] as const)("sentence approximation for %s", (input, sentences) => {
  expect(countText(input).sentences).toBe(sentences);
});

test("time estimates round to the nearest second for long text", () => {
  expect(countText("word ".repeat(100000))).toMatchObject({
    words: 100000, readingSeconds: 30000, speakingSeconds: 46154,
  });
  expect(countText("x ".repeat(5)).readingSeconds).toBe(2);
});

test("all ten conversion examples", () => {
  expect(formats.map((format) => convertCase("Hello World", format))).toEqual([
    "Hello world", "hello world", "HELLO WORLD", "Hello World", "Hello World", "helloWorld", "HelloWorld", "hello_world", "hello-world", "hello.world",
  ]);
  for (const format of formats) expect(convertCase("", format)).toBe("");
});

test("case mappings preserve punctuation, marks and uncased scripts", () => {
  expect(convertCase("«éCOLE»\t 123ab-Cd\n中文 abc's", "Title Case")).toBe("«École»\t 123Ab-Cd\n中文 Abc's");
  expect(convertCase("The art of clear communication", "Title Case")).toBe("The Art of Clear Communication");
  expect(convertCase("The art of clear communication", "Capitalize Each Word")).toBe("The Art Of Clear Communication");
  expect(convertCase("“012hI”!\n¿qué TAL? ДА. mE", "Sentence case")).toBe("“012Hi”!\n¿Qué tal? Да. Me");
  expect(convertCase("ßẞ, éБ! 😀猫", "UPPERCASE")).toBe("SSẞ, ÉБ! 😀猫");
  expect(convertCase("straße", "UPPERCASE")).toBe("STRASSE");
  expect(convertCase("İ ΟΣ", "lowercase")).toBe("i\u0307 ος");
  expect(convertCase("a\u0301 b", "Title Case")).toBe("A\u0301 B");
});

test("separator formats retain other punctuation", () => {
  expect(convertCase("  HEY, \n\t You!\u00a0A-B ", "snake_case")).toBe("hey,_you!_a-b");
  expect(convertCase(" A_\t B. ", "kebab-case")).toBe("a_-b.");
  expect(convertCase(" \t ", "UPPERCASE")).toBe(" \t ");
  expect(convertCase(" \t ", "snake_case")).toBe("");
});

const none = { trim: false, collapse: false, blank: false, duplicates: false, join: false, removeEmoji: false, removeMarkers: false, removeHidden: false };
const sample = "  Hello   world  \n\nHello world\nThank you  ";

test.each([
  ["hello !!! world", 2], ["!!!", 0], ["don't stop", 2], ["well-known phrase", 2],
  ["Hello 😊 world", 2], ["Magandang umaga", 2], ["你好 world", 2],
  ["123 + 😀", 1], ["e\u0301\t猫123\r\n!", 2], ["   ", 0],
])("counts qualifying whitespace tokens in %s", (input, words) => {
  expect(countText(input).words).toBe(words);
});

test("cleaning reductions count code points, horizontal spaces and logical lines", () => {
  expect(cleaningReductions(" 😀  \r\n\tA", "😀\nA")).toEqual({ characters: 5, spaces: 4, lines: 0 });
  expect(cleaningReductions("a\n\na", "a")).toEqual({ characters: 3, spaces: 0, lines: 2 });
  expect(cleaningReductions("", "")).toEqual({ characters: 0, spaces: 0, lines: 0 });
  expect(cleaningReductions("a", "longer\n")).toEqual({ characters: 0, spaces: 0, lines: 0 });
});

test("cleaning order applies normalization before deduplication and joining", () => {
  expect(cleanText(sample, defaultCleaning)).toBe("Hello world\nThank you");
  expect(cleanText(sample, { ...defaultCleaning, join: true })).toBe("Hello world Thank you");
  expect(cleanText(" A\ra\r\n A\nB\na", defaultCleaning)).toBe("A\na\nB");
  expect(cleanText("  \t\n ", defaultCleaning)).toBe("");
  expect(cleanText("", defaultCleaning)).toBe("");
});

test.each([
  ["trim", "\tA   B   \r C ", "A   B\nC"],
  ["collapse", " A \t B\tC\r\n", " A B\tC\n"],
  ["blank", " \t\n A \r\n\u00a0\rB", " A \nB"],
  ["duplicates", " A\nA\n A\na\nA", " A\nA\na"],
  ["join", " a \r\n\rB\n", " a   B "],
] as const)("cleaning option %s works independently", (key, input, output) => {
  expect(cleanText(input, { ...none, [key]: true })).toBe(output);
});

test("no cleaning returns the exact source including CR and CRLF", () => {
  const text = "\t X \r\n\rY\nX  ";
  expect(cleanText(text, none)).toBe(text);
});

test("top keywords are Unicode-aware, case-insensitive, repeated-only and deterministic", () => {
  expect(topKeywords("Été été ÉTÉ café Café x x y !!! 123 123", false)).toEqual([
    { word: "Été", count: 3 }, { word: "123", count: 2 }, { word: "café", count: 2 }, { word: "x", count: 2 },
  ]);
  expect(topKeywords("the the hello HELLO hello", true)).toEqual([{ word: "hello", count: 3 }]);
  expect(topKeywords("... !!! --", false)).toEqual([]);
  expect(topKeywords(Array.from({ length: 12 }, (_, index) => `w${index} w${index}`).join(" "), false)).toHaveLength(10);
});
