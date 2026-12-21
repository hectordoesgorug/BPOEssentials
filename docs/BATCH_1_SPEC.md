# Batch 1 — Foundational utility specifications

**Status:** All nine Batch 1 tool scopes approved (DD019–DD027). Version 0.0.6 implements DD019–DD027. Batch 1 shipped in the first public release, 0.1.0.

The published Batch 1 scope includes Caption Formatter and Hashtag Organizer. Both tools are retired from the current development registry. Legacy hashtag collections remain available through backup export and restore.

## Shared requirements

Process text locally in the browser; do not persist input or output, transmit content, or include it in URLs or logs. Keep original input unchanged. Provide accessible labeled controls, clear/reset behavior, readable validation feedback and copyable output where applicable. Do not monitor the clipboard; copying must follow an explicit action and report failures accurately. Use plain text rendering, not interpreted HTML. Bound expensive input processing if necessary based on measured performance; document any limits before release.

The eight text editors reject an edit above 200,000 UTF-16 code units without truncating it or replacing the previous value. See [performance checks](TEST_PLAN.md) for the measurements. A browser textarea exposes line breaks as LF. The processing functions can also accept strings containing CR or CRLF directly.

## Word and Character Counter (DD019)

Purpose: assess text length and approximate delivery time for written or spoken communication.

- Input: multiline plain text. Update statistics immediately when input changes.
- Outputs: words, characters including whitespace, characters excluding whitespace, lines, sentences, paragraphs, estimated reading time and estimated speaking time.
- Controls: clear text.
- Count words as whitespace-delimited tokens containing a Unicode letter or number. Count characters as Unicode code points, not UTF-16 code units or grapheme clusters. Treat CRLF as one line separator for line counting; a nonempty input has one line plus its line separators. Paragraphs are nonempty groups separated by blank or whitespace-only lines. Sentence count is approximate; use a documented deterministic sentence-boundary method and test punctuation and abbreviations. Clearly distinguish estimates from exact statistics.
- Reading and speaking estimates use 200 and 130 words per minute respectively, rounded to the nearest second. Show zero for empty input.

Word and whitespace rules follow JavaScript `\s`, including tabs and nonbreaking spaces. Punctuation within a token doesn’t split a word. A combining mark counts separately, so precomposed é counts as one character and e followed by a combining acute accent counts as two. An emoji sequence can include multiple code points. CRLF counts as two characters and one line break in raw strings. CR, LF, U+2028 and U+2029 also separate lines. A trailing break adds a line.

Sentence estimates count spans containing a Unicode letter or number between runs of `.`, `!`, `?`, `…`, `。`, `！` or `？`. Repeated marks add no empty sentences. Unpunctuated prose counts as one sentence even across lines. Punctuation alone counts as zero. Abbreviations such as Dr. and decimals can produce extra boundaries.

Acceptance cases: empty input returns zero statistics; "Hello world." returns 2 words, 12 characters, 11 non-whitespace characters, 1 line, 1 sentence and 1 paragraph; "a\n\nb" returns 2 words, 3 lines and 2 paragraphs. Test CRLF, tabs, punctuation, emoji, combining marks and long input. Verify estimates, live updates, clear behavior and absence of persistent content.

The counter places statistics beneath the editor, with Platform Limits and Top Keywords alongside it when space permits. The small bundled keyword stop-word list is manually curated in `src/lib/text.ts`; it is case-insensitive, Unicode-aware and does not change the whitespace-delimited word count. Show up to ten repeated words, ordered by frequency and then lowercase token order. Common English words are excluded by default and can be included with a control. Text and results remain temporary.

The shared [platform-limit catalog](../src/lib/platform-limits.ts) records source, content type, verification date and caveats. The current references were checked on 2026-12-15:

| Content type | Limit | Classification and source |
| --- | ---: | --- |
| Standard X post | 280 | Platform limit; [X Help](https://help.x.com/en/using-x/how-to-post). X's weighted treatment of URLs and some Unicode means this tool's code-point count can differ. |
| Instagram caption | 2,200 | Configured comparison value; not independently verified as an official limit. |
| LinkedIn post | 3,000 | Platform limit; [LinkedIn Help](https://www.linkedin.com/help/linkedin/answer/a528176). |
| Facebook post | 63,206 | Configured comparison value; not independently verified as an official limit. |
| TikTok caption | 4,000 | Configured comparison value; not independently verified as an official limit. |
| Main Threads post text | 500 | Platform limit; [Meta](https://about.fb.com/news/2023/07/introducing-threads-new-app-text-sharing/). Longer text attachments are separate and have a distinct 10,000-character limit. |
| Pinterest Pin description | 800 | Platform limit; [Pinterest Help](https://help.pinterest.com/en/article/review-pin-specs). |
| YouTube video title | 100 | Platform limit; [YouTube Help](https://support.google.com/youtubecreatorstudio/answer/57404?co=GENIE.Platform%3DDesktop&hl=en). A description instead has a 5,000-character limit. |
| YouTube video description | 5,000 | Platform limit; same YouTube source. This distinct type is used by Caption Formatter. |
| SEO meta description | 160 | Desktop drafting guideline, not a Google restriction; [Ahrefs](https://ahrefs.com/seo/glossary/meta-description) describes 160 as optimal for desktop and 120 for mobile. [Google Search Central](https://developers.google.com/search/docs/appearance/snippet) documents no fixed maximum and says snippets can be truncated to fit. |
| One SMS segment | 160 | GSM-7 reference guideline; [Twilio](https://www.twilio.com/docs/glossary/what-sms-character-limit). UCS-2 permits 70 characters in one segment; concatenated segment capacities are lower. |

Platform Limits cards show counts, limits and progress without individual descriptions or source links. The catalog retains source metadata and caveats for other consumers. A custom limit is available. The counter measures Unicode code points, not grapheme clusters, weighted URL units, SMS encoding units or every platform's own count.

## Case Converter (DD020)

Purpose: convert text casing without altering the source text.

- Input: multiline plain text and one format selection. Update the separate output immediately.
- Formats: uppercase, lowercase, title case, sentence case, toggle case, snake_case and kebab-case.
- Controls: format selection, clear and copy output.
- Technical baseline: use Unicode-aware case mapping where supported. Title case capitalizes the first cased letter of each word and lowercases other letters; sentence case lowercases the input then capitalizes the first cased letter at the start or after a sentence boundary. These are mechanical transformations, not editorial or grammar correction. Toggle case swaps cased letters and preserves uncased characters. For snake_case and kebab-case, trim outer whitespace, lowercase and replace internal whitespace runs with underscores or hyphens; retain other punctuation. Preserve original whitespace and punctuation for other modes. Document boundary behavior and Unicode limitations.
- No camelCase, PascalCase or additional formats initially.

Title Case treats each non-whitespace run as a word. Apostrophes and hyphens stay inside a word. Sentence case uses the counter’s punctuation boundaries. Both lowercase the entire string before capitalizing the first cased character in each span. Toggle Case converts lowercase characters to uppercase and other cased characters to lowercase. Mappings follow JavaScript Unicode rules without locale-specific overrides. They may expand characters (ß to SS) and need not be reversible.

Acceptance cases: "Hello World" produces "HELLO WORLD", "hello world", "Hello World", "Hello world", "hELLO wORLD", "hello_world" and "hello-world" respectively. Verify empty input, repeated spaces, newlines, punctuation, accented letters, non-Latin scripts and multi-code-point case mappings. Confirm original input is unchanged and copying does not alter either value.

## Text Cleaner (DD021)

Purpose: clean pasted text through explicitly selected operations.

- Input: multiline plain text with independent cleaning options.
- Options: trim leading/trailing whitespace per line; collapse repeated spaces/tabs within lines to one space; remove blank/whitespace-only lines; remove duplicate lines; remove line breaks by joining lines with a space.
- Processing: run on explicit Clean text action. Apply selected operations in the order listed. Preserve the first occurrence and order when removing duplicate lines; compare exact lines after earlier selected cleaning operations. Preserve source input and show separate output. No automatic reprocessing; make stale output apparent after input or selection changes.
- Technical baseline: normalize CRLF/CR to LF for line-based operations. Default selection follows the concept preview: first four options enabled and line-break removal disabled. Make all selections visible and editable before processing.
- Controls: Clean text, copy output and clear/reset. No regex editor, custom rules or saved presets.

Collapse replaces each run of at least two ASCII spaces or tabs with one space. A single tab stays intact. Trim and blank-line detection use JavaScript whitespace rules. Any selected operation normalizes CRLF and CR to LF. With none selected the function returns its exact input. Editing the source or any option clears the output and disables copying until the next nonempty result. Clear resets all five options to their defaults.

Acceptance cases: with first four options selected, input "  Hello   world  \n\nHello world\nThank you  " produces "Hello world\nThank you". Enabling line-break removal additionally produces "Hello world Thank you". Test individual operations, combinations, case-sensitive duplicate detection, blank inputs, mixed newline conventions, unchanged original input, stale-output feedback and no persistence. With no operation selected, return the original input unchanged.

## World Clock (DD022)

Purpose: check local times across work locations without a network time service.

- Display each selected city's name, local time, local calendar date, current UTC offset and day/night indicator. Allow adding and removing cities from a small bundled list of named locations mapped to IANA time-zone identifiers, and switching between 12- and 24-hour display.
- Update automatically from the device clock, using browser time-zone APIs for the same current instant across all cities. Recalculate from the current instant after a suspended or backgrounded tab resumes; do not accumulate timer drift. DST and historical offset accuracy depend on the browser's time-zone data. Display an explicit error or limitation for an unsupported zone.
- Technical baseline: start with Manila, New York, London and Sydney as illustrated in the approved concept; use Asia/Manila, America/New_York, Europe/London and Australia/Sydney. Prevent duplicate city entries. Use a fixed local-hour day/night convention (06:00–17:59 day, otherwise night), explicitly described as approximate rather than a sunrise/sunset calculation. Display current offsets including fractional-hour offsets.
- Persist selected city identifiers and time format. Keep legacy city schedules in the existing preference settings for backup compatibility. Show whether fixed local working hours currently apply and the offset difference from the device zone at the same instant (including half-hour and quarter-hour differences). Day/night remains an independent approximate indicator. Schedule status does not represent a person’s actual availability. Include preferences in backup/restore under DD014. Respect intentionally empty city lists; reset restores defaults. The default is 12-hour time. Select up to 20 cities. No clock history is stored.
- No meeting planner, conversion of arbitrary dates/times, geolocation permissions or external time service. Time accuracy depends on the device clock.

The [bundled catalog](../src/lib/clock.ts) maps 30 stable IDs to IANA zones. Filter by city name and add cities in display order. Each clock shows seconds. Midnight in 24-hour mode is `00:00:00`.

World Clock uses fixed Monday–Friday 09:00–17:00 hours in each city, inclusive at 09:00 and exclusive at 17:00. Show working, outside working, or outside working during the typical sleep period. Existing custom clock schedules remain valid in preferences and backups but are no longer applied or edited here. Meeting Planner schedules remain configurable. City cards distinguish day in yellow, night in cyan, working hours in green, outside hours in orange and typical sleep in red. Sleep takes precedence over ordinary outside hours.

Supported cities include Manila, Singapore, Hong Kong, Tokyo, Seoul, Taipei, Kuala Lumpur, Bangkok, Jakarta, Mumbai, Kathmandu, Dubai, London, Dublin, Paris, Berlin, Amsterdam, Madrid, Johannesburg, New York, Chicago, Denver, Los Angeles, Toronto, Vancouver, Mexico City, São Paulo, Perth, Sydney and Auckland.

Acceptance cases: at 2026-12-13T12:30:00Z, Manila displays 20:30 UTC+08:00, New York 07:30 UTC-05:00, London 12:30 UTC+00:00 and Sydney 23:30 UTC+11:00, all on December 13. Test date rollover, 12-hour noon/midnight, fractional offsets, summer/winter DST, unsupported identifiers, duplicate prevention, persistence and reload, reset, and resumption after backgrounding.

## Caption Formatter (DD023)

Purpose: format existing social captions for copy and paste.

- Input: multiline plain text. Update the selectable output and character count automatically after edits or preset selection. Provide copy and clear/reset controls.
- Presets: Preserve paragraph spacing trims outer whitespace, treats one or more blank/whitespace-only lines as a paragraph boundary, and joins nonempty paragraphs with one blank line, preserving internal nonblank line breaks. Compact lines trims each line, removes blank lines and joins with LF. Single paragraph collapses whitespace runs to one space and trims outer whitespace.
- Technical baseline: normalize CRLF and CR to LF for processing; preserve original source text. Count output Unicode code points including whitespace, consistent with DD019. Default to Preserve paragraph spacing. The approved refinement below supersedes the earlier prohibition on platform limit guidance; a count is not a publishing guarantee.
- Keep input, output and per-use formatting selection temporary. No AI generation, social accounts, platform integrations or publishing.

Acceptance cases: input "Hello\n\n\nWorld" produces "Hello\n\nWorld", "Hello\nWorld" or "Hello World" respectively, with output character counts 12, 11 and 11. Verify mixed newline conventions, whitespace-only input, emoji/combining marks, live preview, source preservation, copy failure handling and absence of persistent content.

The approved caption refinement adds a selection-aware toolbar for Unicode bold, italic, bold italic and monospace, combining-mark strikethrough and underline, removal of supported decorative forms, and a small local emoji palette. Preserve unsupported characters. Styling uses Unicode characters rather than platform rich text, which can affect assistive-technology pronunciation, search, counting and rendering. Preserve all three paragraph presets. A shared platform selector, custom limit, live count/progress, hashtags and mention counts, selectable output and explicit **Copy Caption** action refer to the same formatted output. The compact limit display uses the shared catalog without individual descriptions or links. Keep all input and settings temporary.

## Hashtag Organizer (DD024)

Purpose: normalize and organize user-provided hashtags for reuse.

- Input: plain text, with candidate tags separated by whitespace or commas. Normalize leading hash characters to exactly one hash in output. Ignore empty tokens and hash-only tokens.
- Remove duplicates using case-insensitive comparison, retaining the first occurrence's original spelling and order unless sorting is selected. Show candidate count after normalization and exclusion of empty tokens, unique count and duplicate count (candidate minus unique).
- Optional alphabetical sorting; output separators are single space, comma followed by space, or LF. Update output and counts automatically. Provide clear/reset and explicit copy controls.
- Technical baseline: default to unsorted space-separated output. Apply Unicode-aware lowercase comparison, sort lowercase keys lexicographically by UTF-16 code units and render output as plain text. Only leading ASCII hashes are stripped before adding one hash. Internal hashes, punctuation, emoji and non-ASCII hash symbols stay intact. The tool does not check platform rules.
- Keep input, output and per-use selections temporary. The initial scope did not include stored collections, recommendations, trend analysis or platform requests.

The current version also supports explicitly saved, named hashtag collections. Save stores only the normalized tags and collection name; the working input, generated output and per-use sort and separator choices remain temporary. Collections can be used as the working input, merged with it, copied with the selected output separator, renamed, edited, duplicated or deleted. Saving and editing normalize and deduplicate tags while preserving first-occurrence spelling. A collection holds up to 500 tags and has an 80-unit name limit; the existing 100-unit tag limit and aggregate 10 MiB storage budget apply. Saved collections are included in version 4 backups and Clear All Application Data.

Acceptance cases: "#BPO #RemoteWork #bpo, CustomerService" yields 4 candidates, 3 unique and 1 duplicate, with default output "#BPO #RemoteWork #CustomerService". Verify sorting, separator changes, repeated prefix hashes, empty and hash-only tokens, mixed case, Unicode, source preservation, copying and no persistence.

## JSON Formatter and Validator (DD025)

Purpose: format, compact and check JSON documents without changing their meaning or silently losing original values.

- Input: multiline JSON text. Actions: Format, Minify and Validate. Formatting indentation: two spaces (default), four spaces or tabs. Separate original input, output, status, explicit copy and clear/reset controls.
- Accept JSON values permitted by the JSON grammar, including top-level strings, numbers, booleans and null. Reject comments, trailing commas, missing values, malformed strings and other syntax errors. Distinguish an empty input from valid JSON. Report actionable syntax errors, including location when available.
- Technical baseline: validate the JSON grammar and perform token-preserving whitespace transformations outside strings. Preserve number lexemes, string escape sequences, object-member order, duplicate object members and array order. Do not rely on a JSON.parse/JSON.stringify round trip for formatting or minification, since it may round large numbers or discard duplicate members. Duplicate names are preserved without a warning. Other programs may discard duplicates when reading the result.
- Only process after an explicit action. Clear or visibly invalidate stale results on input/indentation changes; Validate reports status without generating a transformed document. Keep all document content and per-use options temporary. No JSON Schema validation, tree editor or comparison.

The workspace checks syntax with `JSON.parse` and discards its return value. Syntax errors include a line and column or character position when the browser supplies a recognized location. Format and Minify scan the original tokens iteratively, leaving empty containers compact. Both stop above 128 nested containers or 500,000 output units and return a processing-limit message without partial output. Validate checks syntax alone. It clears any prior output, as do edits and indentation changes.

Acceptance cases: format and minify an object with nested arrays; preserve the exact numeric token 9007199254740993 and both occurrences in {"a":1,"a":2}; preserve whitespace and escaped quotes inside strings; accept null and true; reject trailing commas, comments, incomplete strings and empty input. Verify indentation settings, invalid-input feedback, stale-result behavior, copy and no persistence. Test depth and input-size limits if needed.

## Base64 Encoder/Decoder (DD026)

Purpose: convert UTF-8 text to and from standard Base64.

- Input: plain text in Encode or Decode mode. Separate output, explicit copy and clear/reset controls; explain that encoding is not encryption.
- Technical baseline: use UTF-8 bytes for encoding and strict UTF-8 decoding. Use the standard Base64 alphabet (+ and /), with canonical padding when needed. For decoding, allow ASCII whitespace between encoded characters, validate alphabet, length, padding and unused pad bits; reject malformed or noncanonical encoded content and invalid UTF-8. An empty input is empty output. Do not silently replace malformed UTF-16 input during encoding; report an error if an unpaired surrogate is encountered.
- Convert live in both modes. Do not replace user input on mode changes. Clear stale output on invalid input. Keep content temporary.
- No Base64URL, files, arbitrary binary output or batch processing initially.

Decode ignores only ASCII space and U+0009 through U+000D. It verifies canonical padding and re-encodes the bytes to detect nonzero unused bits. Fatal UTF-8 decoding preserves an initial U+FEFF. Encoding rejects unpaired surrogates and converts bytes in bounded chunks. At the editor limit the largest encoded output is 800,000 units.

Acceptance cases: "Hello, BPO!" encodes as "SGVsbG8sIEJQTyE=" and decodes back unchanged; test UTF-8 round trips with Filipino text, accents and emoji; verify blank input, invalid alphabet, invalid padding, noncanonical pad bits, and invalid UTF-8 (e.g. "/w=="). Verify explicit copy, original input preservation and no persistence.

## URL Encoder/Decoder (DD027)

Purpose: encode or decode text according to URI component or complete URI semantics.

- Input: plain text with Encode/Decode and Component/Complete URI selections. Display a separate live output and explanation of the selected mode. Provide copy and clear/reset controls.
- Technical baseline: use encodeURIComponent/decodeURIComponent for Component and encodeURI/decodeURI for Complete URI. Component mode escapes structural delimiters as appropriate for a component; Complete URI preserves the structural characters defined by the browser API, and decoding preserves reserved encoded delimiters as defined by decodeURI. These are transformations, not URL validation or form encoding. Spaces become %20, and plus signs are not interpreted as spaces on decoding. Default to Component/Encode.
- Show an explicit error for malformed percent escapes, invalid UTF-8 sequences or invalid surrogate inputs when the API rejects them. Do not modify input on mode changes, recursively decode results, auto-link input, navigate, fetch or inspect any URL. Keep content and per-use options temporary.

Both modes convert live. The maximum encoded length at the input limit is 1,800,000 units, allowing three UTF-8 bytes per UTF-16 unit and three characters per escaped byte. Decoding cannot expand the input in either converter.

Acceptance cases: component encoding of "customer service & support" yields "customer%20service%20%26%20support"; decoding restores the original. Complete URI encoding of "https://example.com/a b?q=x&y=z" preserves URI structure and encodes the space. Test component versus complete URI treatment of %2F and %26, literal plus signs, Unicode, malformed % escapes, invalid UTF-8, empty input, clear, explicit copy and no network or persistent content.

## Scope completion

All nine first-release utilities are implemented. Integration, accessibility, browser and release checks remain open. Later-batch tools remain outside first-release scope.

## Text workspace refinements

Word Counter counts whitespace-delimited tokens containing a Unicode letter or number. Character counts use Unicode code points. Words in scripts without spaces may count as one token. Sentence counts are approximate and can split abbreviations and decimals. The editor groups live statistics below the input, with platform limits and repeated keywords alongside when space permits.

Text Cleaner updates its output as options or input change and reports reductions in characters, spaces and logical lines. Case Converter includes dot.case and starts in Sentence case. Clearing or changing input does not persist tool content.

## Responsive statistics

Word Counter uses four statistics per row when the editor has room and two on narrow layouts. Platform limits use two columns where the panel permits. Limit labels, progress, custom input and counting caveats remain available.
