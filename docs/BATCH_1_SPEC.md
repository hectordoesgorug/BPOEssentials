# Batch 1 — Foundational utility specifications

**Status:** Six tool scopes approved (DD019–DD024). Remaining three specifications pending. No implementation authorized.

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

## World Clock (DD022)

Purpose: check local times across work locations without a network time service.

- Display each selected city's name, local time, local calendar date, current UTC offset and day/night indicator. Allow adding and removing cities from a small bundled list of named locations mapped to IANA time-zone identifiers, and switching between 12- and 24-hour display.
- Update automatically from the device clock, using browser time-zone APIs for the same current instant across all cities. Recalculate from the current instant after a suspended or backgrounded tab resumes; do not accumulate timer drift. DST and historical offset accuracy depend on the browser's time-zone data. Display an explicit error or limitation for an unsupported zone.
- Technical baseline: start with Manila, New York, London and Sydney as illustrated in the approved concept; use Asia/Manila, America/New_York, Europe/London and Australia/Sydney. Prevent duplicate city entries. Use a fixed local-hour day/night convention (06:00–17:59 day, otherwise night), explicitly described as approximate rather than a sunrise/sunset calculation. Display current offsets including fractional-hour offsets.
- Persist selected city identifiers and the time-format preference locally. Include these supported preferences in backup/restore under DD014. Respect intentionally empty city lists; reset restores defaults. No other clock content or history is stored. The specific default time format, supported city list and maximum selection are to be finalized during foundation review.
- No meeting planner, conversion of arbitrary dates/times, geolocation permissions or external time service. Time accuracy depends on the device clock.

Acceptance cases: at 2026-12-13T12:30:00Z, Manila displays 20:30 UTC+08:00, New York 07:30 UTC-05:00, London 12:30 UTC+00:00 and Sydney 23:30 UTC+11:00, all on December 13. Test date rollover, 12-hour noon/midnight, fractional offsets, summer/winter DST, unsupported identifiers, duplicate prevention, persistence and reload, reset, and resumption after backgrounding.

## Caption Formatter (DD023)

Purpose: format existing social captions for copy and paste.

- Input: multiline plain text. Update a separate plain-text preview and output character count automatically after edits or preset selection. Provide copy and clear/reset controls.
- Presets: Preserve paragraph spacing trims outer whitespace, treats one or more blank/whitespace-only lines as a paragraph boundary, and joins nonempty paragraphs with one blank line, preserving internal nonblank line breaks. Compact lines trims each line, removes blank lines and joins with LF. Single paragraph collapses whitespace runs to one space and trims outer whitespace.
- Technical baseline: normalize CRLF and CR to LF for processing; preserve original source text. Count output Unicode code points including whitespace, consistent with DD019. Default to Preserve paragraph spacing. Do not introduce platform-specific character limits or imply publishing compatibility.
- Keep input, output and per-use formatting selection temporary. No AI generation, social accounts, platform integrations or publishing.

Acceptance cases: input "Hello\n\n\nWorld" produces "Hello\n\nWorld", "Hello\nWorld" or "Hello World" respectively, with output character counts 12, 11 and 11. Verify mixed newline conventions, whitespace-only input, emoji/combining marks, live preview, source preservation, copy failure handling and absence of persistent content.

## Hashtag Organizer (DD024)

Purpose: normalize and organize user-provided hashtags for reuse.

- Input: plain text, with candidate tags separated by whitespace or commas. Normalize leading hash characters to exactly one hash in output. Ignore empty tokens and hash-only tokens.
- Remove duplicates using case-insensitive comparison, retaining the first occurrence's original spelling and order unless sorting is selected. Show candidate count after normalization and exclusion of empty tokens, unique count and duplicate count (candidate minus unique).
- Optional alphabetical sorting; output separators are single space, comma followed by space, or LF. Update output and counts automatically. Provide clear/reset and explicit copy controls.
- Technical baseline: default to unsorted space-separated output. Apply Unicode-aware lowercase comparison, use a deterministic documented alphabetical order, preserve non-prefix characters, and render output as plain text. Do not claim universal platform hashtag validity; define treatment of invalid or unsupported characters in implementation review rather than silently dropping substantive text.
- Keep input, output and per-use selections temporary. No stored collections, recommendations, trend analysis or platform requests.

Acceptance cases: "#BPO #RemoteWork #bpo, CustomerService" yields 4 candidates, 3 unique and 1 duplicate, with default output "#BPO #RemoteWork #CustomerService". Verify sorting, separator changes, repeated prefix hashes, empty and hash-only tokens, mixed case, Unicode, source preservation, copying and no persistence.

## Remaining tools

JSON Formatter and Validator, Base64 Encoder/Decoder and URL Encoder/Decoder remain to be specified.
