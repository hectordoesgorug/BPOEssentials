import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { applyPatch } from "diff";
import { describe, expect, test } from "vitest";
import { compareText } from "./text-comparison";
import { displayRows } from "./comparison-display";
import { enterTyping, newTypingSession, tickTyping, typingPassage, typingScore } from "./typing-test";
import { generateNumbers, parseScaled, passwordGroups, passwordSpace, randomBelow, parseEffWords, generatePassphrase, entropyBits, type RandomBytes } from "./secure-generation";
import { emptyKeyboard, updateKeyboard, keyRows, extraRows, mainPositions, navigationPositions, keypadPositions } from "./keyboard-test";
import { signalPlan, playSignal } from "./audio-test";
import { shortcuts, systems, shortcutCategories } from "./shortcuts";

const zero: RandomBytes = bytes => bytes.fill(0);
const line = { granularity: "Line" as const, ignoreCase: false, ignoreWhitespace: false };
describe("text comparison", () => {
  test.each([["", ""], ["same", "same"], ["a\nb\n", "a\nc\n"], ["😀 café\n", "😀 tea\n"], ["a\r\nb\r\n", "a\r\nc\r\n"], ["a", "a\n"]])("patch applies to %j", (a, b) => {
    const result = compareText(a, b, line);
    expect(applyPatch(a, result.patch)).toBe(b);
  });
  test("filters view while preserving the original patch", () => {
    const result = compareText("Hello world\n", "hello  world\n", { ...line, ignoreCase: true, ignoreWhitespace: true });
    expect(result.counts).toEqual({ added: 0, removed: 0, unchanged: 1 });
    expect(applyPatch("Hello world\n", result.patch)).toBe("hello  world\n");
  });
  test.each(["Line", "Word", "Character"] as const)("%s changes have labeled rows", granularity => {
    const result = compareText("one\ntwo\n", "one\nthree\n", { ...line, granularity });
    expect(result.counts).toEqual({ added: 1, removed: 1, unchanged: 1 });
    expect(displayRows(result.changes).some(row => row.changed)).toBe(true);
  });
  test("rejects oversized and expensive input", () => {
    expect(() => compareText("x".repeat(200001), "", line)).toThrow();
    expect(() => compareText("a".repeat(3000), "b".repeat(3000), { ...line, granularity: "Character" })).toThrow();
  });
});
describe("typing", () => {
  test("corrections preserve historical attempts", () => {
    let s = newTypingSession();
    s = enterTyping(s, "a", "abc def", 100, 60000);
    s = enterTyping(s, "ax", "abc def", 200, 60000);
    s = enterTyping(s, "a", "abc def", 300, 60000);
    s = enterTyping(s, "ab", "abc def", 400, 60000);
    s = enterTyping(s, "abc ", "abc def", 500, 60000);
    expect(s).toMatchObject({ attempts: 5, correctAttempts: 4, errors: 1 });
    expect(typingScore(s, "abc def")).toMatchObject({ correct: 4, incorrect: 0, words: 1, accuracy: 80 });
    expect(typingScore(s, "abc def").raw).toBeCloseTo(150);
  });
  test("deadline, delayed tick and early completion freeze", () => {
    const started = enterTyping(newTypingSession(), "a", "ab", 100, 60000);
    const expired = tickTyping(started, 90000, 60000);
    expect(expired).toMatchObject({ elapsed: 60000, finished: true });
    expect(enterTyping(expired, "ab", "ab", 90001, 60000)).toEqual(expired);
    const complete = enterTyping(started, "ab", "ab", 500, 60000);
    expect(complete).toMatchObject({ finished: true, elapsed: 400 });
    expect(tickTyping(complete, 99999, 60000)).toEqual(complete);
  });
  test("empty input, Unicode and restart", () => {
    expect(typingScore(newTypingSession(), "")).toMatchObject({ raw: 0, net: 0, accuracy: 0, words: 0 });
    const s = enterTyping(newTypingSession(), "😀", "😀 café", 10, 60000);
    expect(s.attempts).toBe(1);
    expect(newTypingSession().started).toBeNull();
  });
  test.each(["Easy", "Medium", "Hard"] as const)("%s has alternate passages for all durations", difficulty => {
    expect(typingPassage(difficulty, 0)).not.toBe(typingPassage(difficulty, 1));
    for (const duration of [60000, 180000, 300000]) {
      expect(tickTyping(enterTyping(newTypingSession(), "x", typingPassage(difficulty, 0), 0, duration), duration, duration).finished).toBe(true);
    }
  });
});
describe("secure generation", () => {
  test("inclusive unique dense ranges and sorting", () => {
    expect(generateNumbers("-2", "2", 0, 5, true, "Ascending", zero)).toEqual(["-2", "-1", "0", "1", "2"]);
    expect(generateNumbers("3", "3", 0, 3, false, "None", zero)).toEqual(["3", "3", "3"]);
    expect(generateNumbers("-0.02", "0.02", 2, 5, true, "Descending", zero)).toEqual(["0.02", "0.01", "0.00", "-0.01", "-0.02"]);
    expect(() => generateNumbers("1", "2", 0, 3, true, "None", zero)).toThrow();
    expect(() => generateNumbers("-9007199254740991", "9007199254740991", 0, 1, false, "None", zero)).toThrow();
  });
  test.each([["", 0], ["NaN", 0], ["1.001", 2], ["9007199254740992", 0], ["1e3", 0], ["1", 7]] as const)("rejects %s", (value, places) => {
    expect(() => parseScaled(value, places)).toThrow();
  });
  test("secure failures and rejection bound", () => {
    expect(() => randomBelow(3n, () => { throw Error("unavailable"); })).toThrow("unavailable");
    expect(() => randomBelow(3n, b => b.fill(255))).toThrow();
    let draws = 0;
    expect(randomBelow(3n, b => b.fill(draws++ ? 2 : 3))).toBe(2n);
    expect(draws).toBe(2);
  });
  test("constrained space counts and samples every valid string uniformly by rank", () => {
    const space = passwordSpace([["a", "b"], ["1"]], 2, true);
    expect(space.total).toBe(4n);
    const outputs = [0, 1, 2, 3].map(n => space.sample(b => b.fill(n)));
    expect(new Set(outputs)).toEqual(new Set(["a1", "b1", "1a", "1b"]));
    expect(entropyBits(space.total)).toBe(2);
    expect(() => passwordSpace([["a"], ["1"]], 1, true)).toThrow();
    expect(() => passwordGroups(["Digits"], "", "0123456789", false)).toThrow();
    expect(passwordGroups(["Symbols"], "!!?", "?", false)).toEqual([["!"]]);
    expect(() => passwordGroups(["Symbols"], "a", "", false)).toThrow();
  });
  test("PIN retains leading zeros and passphrases use verified list", () => {
    expect(passwordSpace([Array.from("0123456789")], 6, false).sample(zero)).toBe("000000");
    const artifact = readFileSync("public/data/eff-large-wordlist.txt");
    expect(createHash("sha256").update(artifact).digest("hex").toUpperCase()).toBe("ADDD35536511597A02FA0A9FF1E5284677B8883B83E986E43F15A3DB996B903E");
    const words = parseEffWords(artifact.toString("utf8"));
    expect(words).toHaveLength(7776);
    expect(generatePassphrase(words, 3, zero)).toBe("abacus-abacus-abacus");
    expect(() => parseEffWords("11111\tabacus")).toThrow();
  });
});
test("shortcut coverage includes every system and category", () => {
  for (const system of systems) for (const category of shortcutCategories) {
    expect(shortcuts.some(s => s.system === system && s.category === category)).toBe(true);
  }
});
test("keyboard tracks simultaneous keys, repeats and release", () => {
  const event = { code: "ControlLeft", key: "Control", ctrlKey: true, altKey: false, shiftKey: false, metaKey: false };
  let s = updateKeyboard(emptyKeyboard(), event, true);
  s = updateKeyboard(s, event, true);
  s = updateKeyboard(s, { ...event, code: "KeyA", key: "a" }, true);
  expect(s.pressed).toEqual(["ControlLeft", "KeyA"]);
  expect(s.modifiers).toEqual(["Ctrl"]);
  s = updateKeyboard(s, event, false);
  expect(s.pressed).toEqual(["KeyA"]);
  expect(s.tested).toHaveLength(2);
  expect([...keyRows.flat(), ...extraRows.flat()]).toContain("NumpadEnter");
});
test("audio plans route channels, phase, balance and bounded sweep", () => {
  expect(signalPlan("Left", 0)).toMatchObject({ left: 1, right: 0 });
  expect(signalPlan("Right", 0)).toMatchObject({ left: 0, right: 1 });
  expect(signalPlan("Out of phase", 0.5)).toMatchObject({ left: 0.5, right: -1 });
  expect(signalPlan("Sweep", -1)).toMatchObject({ startHz: 200, endHz: 4000, seconds: 3, right: 0 });
  expect(() => signalPlan("Both", 2)).toThrow();
});
test("audio nodes stop, update and disconnect", () => {
  const calls: string[] = [];
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, cancelScheduledValues() {}, setTargetAtTime() {} });
  const nodes: { onended?: (() => void) | null }[] = [];
  const make = () => {
    const n = { gain: param(), frequency: param(), type: "", onended: null as (() => void) | null,
      connect() {}, disconnect() { calls.push("disconnect"); }, start() {}, stop() { calls.push("stop"); } };
    nodes.push(n); return n;
  };
  const context = { currentTime: 0, createOscillator: make, createGain: make, createChannelMerger: make, destination: {} } as unknown as AudioContext;
  const playing = playSignal(context, "Sweep", 0, 0.2, () => calls.push("ended"));
  playing.volume(0.5); playing.balance(0.2); playing.stop(); playing.stop(); nodes[0].onended?.(); nodes[0].onended?.();
  expect(calls.filter(c => c === "disconnect")).toHaveLength(6);
  expect(calls.filter(c => c === "ended")).toHaveLength(1);
});

test("keyboard grid positions do not overlap and stay within their clusters", () => {
  for (const [positions, columns] of [[mainPositions,60],[navigationPositions,12],[keypadPositions,16]] as const) {
    const occupied = new Set<string>();
    for (const p of positions) {
      expect(p.column + p.width - 1).toBeLessThanOrEqual(columns);
      expect(p.row + p.height - 1).toBeLessThanOrEqual(6);
      for (let r=p.row;r<p.row+p.height;r++) for(let c=p.column;c<p.column+p.width;c++) {
        const cell = r + ":" + c;
        expect(occupied.has(cell), p.code + " overlaps " + cell).toBe(false);
        occupied.add(cell);
      }
    }
  }
  expect(keypadPositions.find(p=>p.code==="NumpadAdd")?.height).toBe(2);
  expect(keypadPositions.find(p=>p.code==="NumpadEnter")?.height).toBe(2);
  expect(keypadPositions.find(p=>p.code==="Numpad0")?.width).toBe(8);
});
