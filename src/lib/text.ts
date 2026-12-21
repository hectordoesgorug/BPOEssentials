// The same punctuation boundaries drive both sentence statistics and casing.
const sentenceParts = /[^.!?…。！？]+/gu;

export function countText(text: string) {
  let characters = 0;
  let nonWhitespace = 0;
  let words = 0;
  let inWord = false;
  let qualified = false;
  for (const point of text) {
    characters++;
    if (/\s/u.test(point)) {
      inWord = false;
      qualified = false;
    } else {
      nonWhitespace++;
      if (!inWord) { inWord = true; qualified = false; }
      if (!qualified && /[\p{L}\p{N}]/u.test(point)) { words++; qualified = true; }
    }
  }

  const lines = text ? text.split(/\r\n|[\r\n\u2028\u2029]/u) : [];
  let paragraphs = 0;
  let inParagraph = false;
  for (const line of lines) {
    const hasText = /\S/u.test(line);
    if (hasText && !inParagraph) paragraphs++;
    inParagraph = hasText;
  }

  let sentences = 0;
  for (const [part] of text.matchAll(sentenceParts)) {
    if (/[\p{L}\p{N}]/u.test(part)) sentences++;
  }
  return {
    words, characters, nonWhitespace, lines: lines.length, paragraphs, sentences,
    readingSeconds: Math.round(words * 60 / 200),
    speakingSeconds: Math.round(words * 60 / 130),
  };
}

// A deliberately small, manually curated English function-word list; no external corpus or runtime request.
const commonEnglishWords = new Set("a an and are as at be been being but by can could did do does for from had has have he her hers him his how i if in into is it its may me might my no nor not of on once only or other our out she should so some such than that the their them then there these they this those through to too up us was we were what when where which who will with would you your".split(" "));

export type Keyword = { word: string; count: number };

export function topKeywords(text: string, skipCommon = true): Keyword[] {
  const counts = new Map<string, { word: string; count: number }>();
  // Match Unicode words and apostrophe contractions; do not alter countText's whitespace-token rules.
  for (const match of text.matchAll(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:['’][\p{L}\p{M}\p{N}]+)*/gu)) {
    const word = match[0];
    const key = word.toLowerCase();
    if (skipCommon && commonEnglishWords.has(key)) continue;
    const current = counts.get(key);
    if (current) current.count++;
    else counts.set(key, { word, count: 1 });
  }
  return [...counts.entries()]
    .filter(([, item]) => item.count > 1)
    .sort(([aKey, a], [bKey, b]) => b.count - a.count || (aKey < bKey ? -1 : aKey > bKey ? 1 : 0))
    .slice(0, 10)
    .map(([, item]) => item);
}

export const formats = [
  "Sentence case", "lowercase", "UPPERCASE", "Title Case", "Capitalize Each Word",
  "camelCase", "PascalCase", "snake_case", "kebab-case", "dot.case",
] as const;
export type CaseFormat = typeof formats[number];

function capitalize(part: string) {
  return part.replace(/\p{Cased}/u, (letter) => letter.toUpperCase());
}

const wordPattern = /[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu;
const titleSmallWords = new Set(["a", "an", "and", "as", "at", "but", "by", "for", "in", "nor", "of", "on", "or", "the", "to", "up", "via"]);
function words(text: string) { return text.match(wordPattern) ?? []; }

export function convertCase(text: string, format: CaseFormat): string {
  switch (format) {
    case "UPPERCASE": return text.toUpperCase();
    case "lowercase": return text.toLowerCase();
    case "Title Case": {
      const matches = [...text.matchAll(wordPattern)];
      let index = 0;
      return text.replace(wordPattern, (word) => {
        const current = index++;
        const lower = word.toLowerCase();
        return current !== 0 && current !== matches.length - 1 && titleSmallWords.has(lower) ? lower : capitalize(lower);
      });
    }
    case "Capitalize Each Word": return text.replace(wordPattern, (word) => capitalize(word.toLowerCase()));
    case "Sentence case": return text.toLowerCase().replace(sentenceParts, capitalize);
    case "camelCase":
    case "PascalCase": return words(text).map((word, i) => {
      const lower = word.toLowerCase();
      return i === 0 && format === "camelCase" ? lower : capitalize(lower);
    }).join("");
    case "snake_case":
    case "kebab-case":
    case "dot.case":
      return text.trim().toLowerCase().replace(/\s+/gu, format === "snake_case" ? "_" : format === "kebab-case" ? "-" : ".");
  }
}

export const defaultCleaning = {
  trim: true,
  collapse: true,
  blank: true,
  duplicates: true,
  join: false,
  removeEmoji: false,
  removeMarkers: false,
  removeHidden: false,
};

export function cleanText(text: string, options: typeof defaultCleaning): string {
  if (!Object.values(options).some(Boolean)) return text;
  const result: string[] = [];
  const seen = new Set<string>();
  for (let line of text.split(/\r\n?|\n/)) {
    if (options.removeEmoji) line = line.replace(/(?:\p{Regional_Indicator}{2}|(?:#|\*|[0-9])\uFE0F?\u20E3|\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})*(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})*)*)/gu, "");
    if (options.removeHidden) line = line.replace(/(?:\u00AD|\u034F|\u061C|\u115F|\u1160|\u17B4|\u17B5|\u180E|\u200B|\u200C|\u200D|\u2060|\uFEFF)/gu, "");
    if (options.removeMarkers) line = line.replace(/^\s*(?:(?:[-*+•‣◦▪▫●○])|(?:\d{1,3}[.)])|(?:[a-zA-Z][.)]))\s+/u, "");
    if (options.trim) line = line.trim();
    if (options.collapse) line = line.replace(/[ \t]{2,}/g, " ");
    if (options.blank && !line.trim()) continue;
    if (options.duplicates) {
      if (seen.has(line)) continue;
      seen.add(line);
    }
    result.push(line);
  }
  return result.join(options.join ? " " : "\n");
}

 // Net reductions can overlap and are not additive. CRLF counts as one line break.
export function cleaningReductions(input: string, output: string) {
  function measure(text: string) {
    let characters = 0, spaces = 0;
    for (const point of text) {
      characters++;
      if (point === " " || point === "\t") spaces++;
    }
    return { characters, spaces, lines: text ? text.split(/\r\n|[\r\n\u2028\u2029]/u).length : 0 };
  }
  const before = measure(input), after = measure(output);
  return { characters: Math.max(0, before.characters - after.characters),
    spaces: Math.max(0, before.spaces - after.spaces), lines: Math.max(0, before.lines - after.lines) };
}
