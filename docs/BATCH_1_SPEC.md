# Batch 1 — Foundational utility specifications

**Status:** First three tool scopes approved (DD019–DD021). Remaining six specifications pending. No implementation authorized.

## Shared requirements

Process text locally in the browser; do not persist input or output, transmit content, or include it in URLs or logs. Keep original input unchanged. Provide accessible labeled controls, clear/reset behavior, readable validation feedback and copyable output where applicable. Do not monitor the clipboard; copying must follow an explicit action and report failures accurately. Use plain text rendering, not interpreted HTML. Bound expensive input processing if necessary based on measured performance; document any limits before release.

The technical conventions and examples below establish a proposed implementation baseline within the approved feature scope. Confirm any material behavior changes before implementation.

## Word and Character Counter (DD019)

Purpose: assess text length and approximate delivery time for written or spoken communication.

- Input: multiline plain text. Update statistics immediately when input changes.
- Outputs: words, characters including whitespace, characters excluding whitespace, lines, sentences, paragraphs, estimated reading time and estimated speaking time.
- Controls: clear text.
- Technical baseline: count words as nonempty whitespace-delimited tokens; count characters as Unicode code points, not UTF-16 code units or grapheme clusters. Treat CRLF as one line separator for line counting; a nonempty input has one line plus its line separators. Paragraphs are nonempty groups separated by blank or whitespace-only lines. Sentence count is approximate; use a documented deterministic sentence-boundary method and test punctuation and abbreviations. Clearly distinguish estimates from exact statistics.
- Reading and speaking estimates use 200 and 130 words per minute respectively, rounded to the nearest second. Show zero for empty input. Do not add keyword-frequency or readability features.

Acceptance cases: empty input returns zero statistics; "Hello world." returns 2 words, 12 characters, 11 non-whitespace characters, 1 line, 1 sentence and 1 paragraph; "a\n\nb" returns 2 words, 3 lines and 2 paragraphs. Test CRLF, tabs, punctuation, emoji, combining marks and long input. Verify estimates, live updates, clear behavior and absence of persistent content.

## Case Converter (DD020)

Purpose: convert text casing without altering the source text.

- Input: multiline plain text and one format selection. Update the separate output immediately.
- Formats: uppercase, lowercase, title case, sentence case, toggle case, snake_case and kebab-case.
- Controls: format selection, clear and copy output.
- Technical baseline: use Unicode-aware case mapping where supported. Title case capitalizes the first cased letter of each word and lowercases other letters; sentence case lowercases the input then capitalizes the first cased letter at the start or after a sentence boundary. These are mechanical transformations, not editorial or grammar correction. Toggle case swaps cased letters and preserves uncased characters. For snake_case and kebab-case, trim outer whitespace, lowercase and replace internal whitespace runs with underscores or hyphens; retain other punctuation. Preserve original whitespace and punctuation for other modes. Document boundary behavior and Unicode limitations.
- No camelCase, PascalCase or additional formats initially.

Acceptance cases: "Hello World" produces "HELLO WORLD", "hello world", "Hello World", "Hello world", "hELLO wORLD", "hello_world" and "hello-world" respectively. Verify empty input, repeated spaces, newlines, punctuation, accented letters, non-Latin scripts and multi-code-point case mappings. Confirm original input is unchanged and copying does not alter either value.

## Text Cleaner (DD021)

Purpose: clean pasted text through explicitly selected operations.

- Input: multiline plain text with independent cleaning options.
- Options: trim leading/trailing whitespace per line; collapse repeated spaces/tabs within lines to one space; remove blank/whitespace-only lines; remove duplicate lines; remove line breaks by joining lines with a space.
- Processing: run on explicit Clean text action. Apply selected operations in the order listed. Preserve the first occurrence and order when removing duplicate lines; compare exact lines after earlier selected cleaning operations. Preserve source input and show separate output. No automatic reprocessing; make stale output apparent after input or selection changes.
- Technical baseline: normalize CRLF/CR to LF for line-based operations. Default selection follows the concept preview: first four options enabled and line-break removal disabled. Make all selections visible and editable before processing.
- Controls: Clean text, copy output and clear/reset. No regex editor, custom rules or saved presets.

Acceptance cases: with first four options selected, input "  Hello   world  \n\nHello world\nThank you  " produces "Hello world\nThank you". Enabling line-break removal additionally produces "Hello world Thank you". Test individual operations, combinations, case-sensitive duplicate detection, blank inputs, mixed newline conventions, unchanged original input, stale-output feedback and no persistence. With no operation selected, return the original input unchanged.

## Remaining tools

World Clock, Caption Formatter, Hashtag Organizer, JSON Formatter and Validator, Base64 Encoder/Decoder and URL Encoder/Decoder remain to be specified.
