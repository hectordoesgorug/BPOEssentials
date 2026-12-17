export type RandomBytes = (bytes: Uint8Array) => void;

export const secureBytes: RandomBytes = bytes => {
  if (!globalThis.crypto?.getRandomValues) throw new Error("Secure randomness is unavailable.");
  globalThis.crypto.getRandomValues(bytes);
};

export function randomBelow(limit: bigint, fill: RandomBytes = secureBytes): bigint {
  if (limit < 1n) throw new Error("Invalid random range.");
  if (limit === 1n) return 0n;
  const bits = (limit - 1n).toString(2).length;
  const bytes = new Uint8Array(Math.ceil(bits / 8));
  const mask = 255 >>> (bytes.length * 8 - bits);
  for (let attempt = 0; attempt < 128; attempt++) {
    fill(bytes);
    bytes[0] &= mask;
    let value = 0n;
    for (const byte of bytes) value = (value << 8n) | BigInt(byte);
    if (value < limit) return value;
  }
  throw new Error("Secure random sampling failed. Try again.");
}

export function parseScaled(input: string, places: number): bigint {
  if (!Number.isInteger(places) || places < 0 || places > 6) throw new Error("Use zero to six decimal places.");
  const match = /^([+-]?)(\d+)(?:\.(\d+))?$/.exec(input.trim());
  if (!match || (match[3]?.length ?? 0) > places || input.length > 40) throw new Error("Enter valid bounds within the selected precision.");
  const value = BigInt(match[2]) * 10n ** BigInt(places) + BigInt((match[3] ?? "").padEnd(places, "0") || "0");
  if (value > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error("Bounds exceed the safe scaled range.");
  return match[1] === "-" ? -value : value;
}

export function formatScaled(value: bigint, places: number): string {
  const sign = value < 0n ? "-" : "";
  const absolute = (value < 0n ? -value : value).toString().padStart(places + 1, "0");
  return sign + (places ? absolute.slice(0, -places) + "." + absolute.slice(-places) : absolute);
}

export function generateNumbers(min: string, max: string, places: number, count: number, unique: boolean, sort: "None" | "Ascending" | "Descending", fill: RandomBytes = secureBytes) {
  const low = parseScaled(min, places), high = parseScaled(max, places);
  const range = high - low + 1n;
  if (range < 1n) throw new Error("Maximum must be at least the minimum.");
  if (range > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error("The scaled range exceeds the safe limit.");
  if (!Number.isInteger(count) || count < 1 || count > 1000) throw new Error("Count must be between 1 and 1,000.");
  if (unique && BigInt(count) > range) throw new Error("The range has too few distinct values.");
  const swaps = new Map<bigint, bigint>();
  const values: bigint[] = [];
  for (let i = 0; i < count; i++) {
    const remaining = range - BigInt(i);
    const index = randomBelow(unique ? remaining : range, fill);
    const chosen = unique ? swaps.get(index) ?? index : index;
    if (unique) {
      const last = remaining - 1n;
      swaps.set(index, swaps.get(last) ?? last);
      swaps.delete(last);
    }
    values.push(low + chosen);
  }
  if (sort !== "None") values.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0) * (sort === "Ascending" ? 1 : -1));
  return values.map(value => formatScaled(value, places));
}

export const characterGroups = {
  Lowercase: "abcdefghijklmnopqrstuvwxyz",
  Uppercase: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  Digits: "0123456789",
  Symbols: "!@#$%^&*()-_=+[]{};:,.?",
};
export type GroupName = keyof typeof characterGroups;

export function passwordGroups(selected: GroupName[], symbols: string, exclude: string, ambiguous: boolean) {
  if (!selected.length) throw new Error("Select at least one character type.");
  if (selected.includes("Symbols") && /[\p{L}\p{N}\s]/u.test(symbols)) throw new Error("Custom symbols must contain punctuation or symbols only.");
  const excluded = new Set(Array.from(exclude + (ambiguous ? "Il1O0o|\u0060" : "")));
  return [...new Set(selected)].map(name => {
    const chars = [...new Set(Array.from(name === "Symbols" ? symbols : characterGroups[name]))].filter(c => !excluded.has(c));
    if (!chars.length) throw new Error("A selected character type has no remaining characters.");
    return chars;
  });
}

// Count valid suffixes by the set of character types still required.
export function passwordSpace(groups: string[][], length: number, requireTypes: boolean) {
  if (!Number.isInteger(length) || length < 1 || length > 128 || !groups.length || groups.length > 4 || groups.some(g => !g.length)) throw new Error("Invalid password length or character types.");
  if (new Set(groups.flat()).size !== groups.flat().length) throw new Error("Character types must be disjoint.");
  const states = requireTypes ? 1 << groups.length : 1;
  const table: bigint[][] = [Array.from({ length: states }, (_, mask) => mask === 0 ? 1n : 0n)];
  for (let n = 1; n <= length; n++) {
    table.push(Array.from({ length: states }, (_, mask) => groups.reduce((sum, group, i) =>
      sum + BigInt(group.length) * table[n - 1][mask & ~(requireTypes ? 1 << i : 0)], 0n)));
  }
  const total = table[length][states - 1];
  if (!total) throw new Error("Length is too short for the required character types.");
  return { total, sample(fill: RandomBytes = secureBytes) {
    let rank = randomBelow(total, fill), mask = states - 1, result = "";
    for (let n = length; n > 0; n--) {
      for (let i = 0; i < groups.length; i++) {
        const next = mask & ~(requireTypes ? 1 << i : 0);
        const suffix = table[n - 1][next], span = BigInt(groups[i].length) * suffix;
        if (rank >= span) { rank -= span; continue; }
        result += groups[i][Number(rank / suffix)];
        rank %= suffix;
        mask = next;
        break;
      }
    }
    return result;
  } };
}

export function entropyBits(space: bigint): number {
  if (space <= 1n) return 0;
  const binary = space.toString(2);
  const leading = binary.slice(0, 53);
  return binary.length - leading.length + Math.log2(parseInt(leading, 2));
}

export function parseEffWords(text: string): string[] {
  const lines = text.trimEnd().split(/\r?\n/);
  const words = lines.map((line, i) => {
    const match = /^([1-6]{5})\t([a-z]+(?:-[a-z]+)*)$/.exec(line);
    const expected = (i).toString(6).padStart(5, "0").replace(/[0-5]/g, digit => String(Number(digit) + 1));
    if (!match || match[1] !== expected) throw new Error("Invalid local word list.");
    return match[2];
  });
  if (words.length !== 7776 || new Set(words).size !== 7776) throw new Error("Invalid local word list.");
  return words;
}

export function generatePassphrase(words: string[], count: number, fill: RandomBytes = secureBytes) {
  if (words.length !== 7776 || new Set(words).size !== 7776 || !Number.isInteger(count) || count < 1 || count > 12) throw new Error("Invalid word list or word count.");
  return Array.from({ length: count }, () => words[Number(randomBelow(7776n, fill))]).join("-");
}
