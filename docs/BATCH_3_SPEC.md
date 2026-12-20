# Batch 3 specifications

**Historical status:** M14–M15 implemented eleven utilities in 0.3.0-dev.1, for a development inventory of 30 utilities across eleven categories. M16 covered integration and release readiness. Published v0.3.0 includes 31 utilities; the local v0.4.0-rc.1 candidate includes 46 across twelve categories. See the [decision log](DESIGN_DECISIONS.md#dd059--all-eleven-batch-3-utilities) and [roadmap](ROADMAP.md#batch-3-milestones-dd080).

## Shared requirements

### Holiday Calendar

The Calendar is an approved M16 utility under Time & Scheduling. Its country catalog is fixed at Philippines, United States, United Kingdom, Canada, Australia, New Zealand, Singapore, India, Japan, Germany, France and United Arab Emirates. Bundle verified 2026 and 2027 holiday facts locally; do not use a runtime holiday API. Show a Monday-first current-month grid, month navigation, Today, marked dates, a chronological list, country-appropriate classifications, actual/observed distinctions, jurisdiction coverage, and links to the official sources.

Coverage is explicit per country and year: verified, partial or unavailable. A verified month with no listed holidays may say so only within its stated jurisdiction and coverage. Partial or unavailable data must never be presented as a holiday-free month. Omit dates pending official confirmation and regional-only dates outside the stated scope. The Philippines uses regular holiday, special non-working day, additional special non-working day and special working day labels. Other countries retain their own statutory or administrative terms. The dataset validator checks Gregorian dates, country/year coverage, identifiers, required fields and source references. Country and month selection remain temporary. See the [coverage record and update process](HOLIDAY_CALENDAR_DATA.md).

- Use the existing shell, typed registry, route metadata, search, favorites, recents, themes and responsive navigation. Group tools under File Utilities, Image Utilities, Design Utilities and Document Utilities. Keep unfinished routes out of production discovery.
- Process user files locally. Keep source files, filenames, working rules, custom preview text, signatures, invoice contents, palettes and generated outputs temporary. Keep temporary work across theme and viewport changes. Confirm destructive workspace actions where practical and explain what navigation or reload may discard. Persist only the approved preferences in the [Batch 3 storage contract](FOUNDATION_SPEC.md#batch-3-storage-and-backup).
- Provide labeled native file selection alongside drop support. Make reordering, selection, sampling, placement and download controls usable with keyboard and touch. Provide visible focus, status and actionable error feedback, including on narrow layouts. Reuse controls with shared behavior.
- Use explicit actions for expensive processing and exports. Run one sequential job per workspace with progress and cancellation. Prefer a same-origin worker where practical, with a suitable Canvas fallback. Stop between processing stages, terminate the worker when immediate cancellation is needed and ignore stale results. Identify failed batch items. Release file references, object URLs, canvases, bitmaps, workers and PDF tasks when their work ends or is discarded.
- Validate untrusted content and sizes before allocation where possible and recheck after decoding. Base filenames on NFC-normalized text. Remove path semantics, prohibited characters, reserved names and trailing characters that prevent portable downloads. Enforce a 240 UTF-8-byte basename ceiling with room for the extension and collision suffix. Compare collision keys case-insensitively and use deterministic suffixes before the extension. Keep ZIP entries flat. Prefer store mode for already-compressed media and budget for archive metadata and accumulated output.

### Resource targets

These ceilings guide implementation and acceptance. Check decoded resource sizes, dimensions, retained outputs and ZIP overhead separately from compressed input bytes. Verify physical devices before setting supported ceilings. Reduce limits if representative workloads show instability and explain the applicable limit before or during processing.

| Resource | Desktop | Mobile target |
| --- | ---: | ---: |
| Bulk renaming count | 100 | 100 |
| Rename aggregate input | 125 MiB | 60 MiB |
| Rename ZIP output | 125 MiB | 60 MiB |
| Image batch count | 50 | 50 |
| Individual image input | 25 MiB | 25 MiB |
| Aggregate image input | 125 MiB | 60 MiB |
| Image resolution | 24 MP | 12 MP |
| Image maximum side | 8,192 px | 4,096 px |
| Individual image output | 25 MiB | 15 MiB |
| Retained image outputs or ZIP | 100 MiB | 50 MiB |
| Individual PDF input | 50 MiB | 25 MiB |
| Combined PDF input | 100 MiB | 50 MiB |
| Combined PDF pages | 300 | 150 |
| Accumulated PDF outputs | 100 MiB | 50 MiB |
| PDF raster resolution | 16 MP | 10 MP |
| PDF raster maximum side | 8,192 px | 4,096 px |
| PDF rendering DPI | 72–300 | 72–300 |

## File, image and design utilities

### Bulk File Renamer (DD060)

Select multiple files and expand a literal name pattern using {name}, {n}, {date}, {today}, {original} and {ext}. Modification and current dates use local time, with the current date captured when files are selected. Apply literal replacement, case conversion and space handling to the original stem before expanding {name}. The {original} token retains the original stem. Append the original extension unless {ext} is present or the result already ends in that extension. Extension case can be preserved, lowered or raised. No format conversion occurs.

Offer selection, name, date and size ordering, reversal, a starting number, step and padding. Preview sequence, original and proposed names, and sanitization or collision warnings. Add deterministic suffixes when enabled and block conflicts when disabled. Preserve dotfiles and compound extensions. Downloads retain original bytes. Provide ZIP-only export. ZIP headers count toward the separate output limit. Use grouped segmented controls and confirm before clearing meaningful work, including the preview and date snapshot. Remove individual source files by stable identity and recalculate numbering, collisions, counts and input size. Batch changes invalidate pending ZIP generation.

**Acceptance** — Exercise token expansion, literal replacement, ordering, numbering, extension edge cases, Unicode-equivalent names, reserved names and case-insensitive collisions. Reopen ZIPs independently and compare output names, order, entry count and file bytes. Check empty files, cancellation and batch limits.

### Image admission and output (DD075, DD081, DD087–DD089)

Support still JPEG, PNG and WebP as inputs. Image Converter also produces SVG and ICO. Validate signatures, container structure and declared dimensions as appropriate. Confirm actual decoded dimensions and actual encoded MIME and signature. Reject unsupported animation, ambiguous EXIF orientation layouts, malformed inputs and mislabeled encoder fallback. Normalize ordinary EXIF orientation once. Other input formats remain unsupported. Use native browser color management and document verified limitations. Re-encode generated images from pixels and verify original metadata, including EXIF, GPS, IPTC and XMP, does not carry through. Preserve alpha in supported formats. The compressor composites JPEG over the selected background; the converter uses white.

Image batches accept up to 50 files, 25 MiB each and 125 MiB combined on desktop or 60 MiB combined on mobile. Resolution and side limits are 24 MP / 8,192 px on desktop and 12 MP / 4,096 px on mobile. Individual outputs are limited to 25 MiB on desktop and 15 MiB on mobile. Retained outputs and ZIPs are limited to 100 MiB and 50 MiB respectively. Process files sequentially and include ZIP overhead in the budget.

### Image Compressor (DD061)

Compress one file or a batch while preserving the oriented pixel dimensions. Show the active original and actual output in a comparison slider, with dimensions and byte sizes. Provide JPEG and WebP quality from 5% to 95% and optional target size. Try at most eight quality settings and select the highest tested quality that meets the target. If none fits, show the smallest observed result and require explicit acceptance for its download. PNG uses lossless re-encoding. Output dimensions remain fixed during target-size trials. Download one output directly or multiple outputs as a ZIP.

Default to WebP and allow explicit JPEG, PNG, WebP or original format. Show the selected format before processing. PNG ignores quality and may grow after re-encoding. Recommend WebP or JPEG when PNG misses the target, without changing the selection. JPEG composites transparency over the selected background. Show target achievement and distinguish reductions, unchanged sizes and increases. The reported identical PNG sizes cannot be reproduced exactly without the source image.

**Acceptance** — Verify dimensions, alpha and JPEG background, quality choices, a reachable and unreachable target, larger-than-source output, acceptance before download and ZIP integrity.

### Image Resizer (DD062)

Resize one file or a batch by pixels, percentage or preset. Provide aspect-ratio lock, fit, padded fit, center fill, stretch and optional upscaling prevention. Round positive dimensions to the nearest integer with a minimum of one pixel. Fit uses fitted dimensions. Padded fit uses the requested output canvas and centers the image. Center fill crops from the center to the requested dimensions. Report a conflict when fill requires upscaling and upscaling is disabled. Stretch can constrain each axis independently when upscaling is disabled.

The [configured presets](../src/lib/batch3/image-presets.ts) group 22 labeled dimensions by Instagram, Facebook, LinkedIn, X / Twitter, YouTube, Pinterest, TikTok and Other. These are drafting conveniences. Manual dimension changes clear the selected preset. Align pixel dimensions, sizing mode and background on wide layouts and wrap on narrow screens. Compressor, resizer and converter Clear actions cancel or invalidate active work and reset temporary workspace controls without changing saved preferences.

**Acceptance** — Check exact dimensions and representative pixel positions for each mode, including a narrow aspect ratio, one-pixel output, padding, crop anchor and the upscaling conflict.

### Image Converter (DD063)

Convert individual files or batches with a common output format or a per-file override. JPEG and WebP use fixed 95% quality. JPEG composites transparency over white. PNG preserves transparency. SVG embeds a locally encoded PNG at the oriented source dimensions and does not contain editable vector paths. ICO contains one PNG fitted proportionally to a transparent 256 × 256 canvas. SVG and ICO are output-only. Show the generated output after conversion. Download one file directly or multiple files as a ZIP.

**Acceptance** — Reopen outputs and verify MIME, dimensions, alpha or compositing, metadata stripping and byte counts. Inspect the SVG wrapper and embedded PNG, and the ICO directory and PNG payload. Test encoder fallback and a batch with a failed item.

### Font Browser and Preview (DD064, DD074, DD085)

Provide search, category filters, custom preview text and typography controls for size, supported weights and styles, spacing and colors. Show a card for every matching family, with its license and official source links. Use a responsive grid of up to four columns. Load same-origin font assets as cards approach the viewport, with at most four concurrent loads and one registration per face. Report unavailable previews. Keep preview text temporary.

| Category | Target families |
| --- | ---: |
| Sans Serif | 35 |
| Serif | 25 |
| Display | 15 |
| Handwriting | 15 |
| Monospace | 10 |

The catalog contains approximately 100 families. Verify that opening the catalog does not fetch every asset and that scrolling loads nearby previews within the concurrency limit. Record source, license, available faces and glyph coverage, with notices for each redistributed asset.

**Acceptance** — Verify filtering, keyboard-accessible comparison and controls, honest style and glyph coverage, asset budgets, on-demand loading and license links. Verify custom text remains temporary.

### Image Color Analysis (DD065)

Provide interactive pixel sampling with keyboard and pointer controls. Show HEX, RGB and HSL values, estimated shares and individual copy actions. Use a bounded sample with a 256-pixel long edge and stable median-cut ordering to extract 2–16 representative colors. Ignore fully transparent pixels and weight partially transparent pixels by alpha. A uniform image may produce fewer colors. Export CSS variables, PNG, JSON and plain text from the current palette. Determinism applies to identical normalized pixels. Browser decoding and color conversion can change those pixels.

**Acceptance** — Verify coordinates at different display sizes, stable output for identical pixel data, known alpha-weighted distributions and all four exports.

## Document utilities

### PDF admission, preview and export (DD076, DD082)

Support ordinary unencrypted workplace PDFs. Preserve supported selectable text, vectors, scans, page boxes and rotation in written PDFs. Reject files that are encrypted, malformed, interactive forms, or contain active actions, scripts or attachments outside the verified support boundary. Reject detected digitally signed PDFs for modification. Static rendering gives no assurance of signature validity. Keep annotation, hyperlink and bookmark preservation outside the initial write path unless verified within the approved scope. Reject or clearly warn before export where content cannot be reliably retained. Never carry forward unreviewed actions.

Normal write mode preserves supported direct web links and rejects unsupported navigation. For eligible borderless links and bookmarks, the write tools offer navigation removal after explicit acknowledgment. Full source admission runs before reconstruction and full write admission runs on the reconstructed PDF. Reconstruction drops links, bookmarks and catalog-level features including page labels, named destinations and metadata. Visible comments, highlights, stamps and other unsupported annotations remain rejected. Scripts, unrecognized attachments, forms and signed modifications remain rejected. The original file is unchanged.

Use static Canvas previews, without interactive PDF scripting or external actions. Check source resources as well as output page geometry. If a source image exceeds the rendering limit, reject or clearly fail the affected output. A renderer that completes after omitting content has failed the operation. Start without WASM and review the exact PDF.js font and decoder assets needed before redistribution. Reopen generated PDFs and verify structure, page ordering and representative content independently.

PDF admission rejects an inline-image operator (`BI`) detected in inspected page or Form XObject content streams. This applies to merger, splitter, visual signature placement and PDF-to-image conversion, even when the inline image is small. A separate 16-megapixel preflight limit applies to image XObjects. Content inspection accepts unfiltered streams, Flate and ASCII85 optionally followed by Flate, with a 32 MiB decoded budget. Other page-content encodings are outside the supported boundary. PDF.js uses browser system substitution for some unembedded standard fonts, so the appearance of those documents can vary.

The decoded budget is cumulative per document across distinct page and Form streams. Shared stream objects are inspected once. Synthetic tests cover shared streams and distinct streams over the limit. No increase to the budget is approved. The original reported failure still requires a nonconfidential sample to establish its cause.

Simple direct HTTP(S) links can be copied in normal mode. The opt-in removal path accepts only restricted borderless links and validated outline structures. It reconstructs pages without navigation, then reopens and validates the result. Other annotations remain unsupported. The static raster path disables annotation rendering and external actions. Scripts, automatic actions, interactive forms and rich media are rejected. Digital signatures prevent modification.

Read-only raster inspection permits one structurally recognized catalog-associated Content Credentials manifest with matching file specification and name-tree entry, C2PA relationship and MIME subtype, and a bounded unfiltered stream. The application does not decode or authenticate the manifest. For PDF writes, the same strict recognition permits an explicit acknowledgment of credential removal. Reconstruct pages without the catalog attachment or its references and validate the resulting PDF. Navigation and credential consent are separate and reset when the batch changes. Page-only reconstruction can also discard document metadata, page labels and other catalog information. Other attachments and attachment annotations remain rejected. Raster images do not retain the original credentials. For decoded-budget failures, request a nonconfidential source with the same page and Form streams, or a structurally equivalent reproduction.

### PDF Merger (DD066)

Select multiple PDFs, reorder documents and select individual pages or ranges from each. Show page counts, thumbnails and the selected output order. Let users configure the combined export within the supported policy. Copy selected pages without rasterizing supported content.

Compact rows include a lazy first-page thumbnail, sequence, file size, drag handle, remove and accessible move controls. Append files or sort them A–Z within the existing limits. The editable basename defaults to merged. Merge & Download starts the PDF download and retains a recovery action. Clear cancels processing, closes handles and removes selections and downloads immediately on explicit Clear. Splitter, Sign PDF and PDF-to-Image Converter use the same clear behavior.

**Acceptance** — Reopen a mixed-size, rotated, scanned and text/vector result. Verify page count and order, geometry, selectable text and unsupported input handling.

### PDF Splitter (DD067)

Extract selected pages and custom ranges, split by fixed interval or create one PDF per page. Show thumbnails and the output groups. The editable basename defaults to the source name followed by -split. Split & Download saves a single PDF directly or a ZIP with uniquely numbered PDFs. Retain the generated download for recovery.

**Acceptance** — Reopen each output and verify group boundaries, order, text/vector preservation, independent page rendering and archive integrity.

### Sign PDF (DD068)

The stable tool ID and route remain `pdf-signature-placement` and `/tools/pdf-signature-placement`. Clear also removes signature sources and placements. Structural parsing, encryption and preview parsing report separate errors.

Create a drawn or typed signature or upload a supported image. Add editable visual text and dates using the same placement controls. Dates default to the local date in YYYY-MM-DD format. Clear Signature clears the drawing surface and leaves placements intact. The desktop preview sits beside the controls and the layout stacks on narrow screens. Navigate pages and add multiple visual placements with size, rotation and opacity controls. Reposition placements by pointer or with arrow keys on the preview, using Shift for larger steps. Keep the preview panel visible with a shared empty state before loading and after clearing a document. Loading and rejected documents have distinct feedback. Show compatibility warnings below the preview and require each applicable acknowledgment before download. Convert preview coordinates to PDF page coordinates, accounting for crop offsets, page scale and rotation. Export the visual overlay with the underlying content intact. This tool performs no cryptographic signing or signature validation.

**Acceptance** — Compare preview and exported placement on unrotated, rotated and cropped pages, including multiple placements, transparency and opacity. Reopen the exported PDF and verify the original content remains underneath.

### PDF-to-Image Converter (DD069)

Select pages from a progressively rendered thumbnail grid. All pages are selected by default. Toggle thumbnails or use Select all / Deselect all. Render selected pages in original order with bounded concurrency and cancellation. Screen, Standard and Print select 72, 150 and 300 DPI, with Standard as the default and an editable 72–300 DPI field. Offer PNG, JPG and WebP and show quality only for lossy formats. Convert & Download saves one image directly or a ZIP named from the editable basename. Image names include the original page number, padded to at least two digits. Report failed pages and require an explicit action to download partial results. Embedded print-DPI metadata is outside the output contract.

**Acceptance** — Verify selected-page order, output signatures, dimensions and representative fidelity at 72, 150 and 300 DPI. Check that excessive page dimensions and PDF resources cannot produce seemingly successful incomplete output.

### Invoice Generator (DD070, DD077, DD084)

Clear resets the draft, logo, imported items and preview after confirmation when populated. It retains currency and paper preferences and the separate Work Hours session snapshot. In-flight preview work is invalidated.

Provide issuer and client details, optional logo, invoice number and dates, currency, up to 100 line items, fixed or percentage discount, one optional percentage tax, payment instructions and notes. Support A4 and US Letter, an accent color, live preview and multipage PDF export. Render the preview from the same bytes offered for download, with wrapped descriptions, repeated table headers and readable totals. Display ISO currency codes in the PDF.

The editor has Details, Items and Payment & notes tabs. Issuer and Bill To have separate name, company, email, phone and address fields. Empty fields are omitted from the PDF. Work Hours imports use the latest valid in-memory calculation in the current tab. Review and explicitly append or replace items. Total hours and per-day imports separate regular and overtime rates when applicable. Undated shifts remain separate. A missing rate requires entry, and a currency mismatch requires an explicit new rate in the invoice currency. Imported quantities and rates use two decimal places, rounded from their source values with exact arithmetic and ties away from zero. Manual and previously saved invoice values retain four-decimal input support. The review identifies differences from the source earnings estimate caused by rounding. Imported items become part of the current invoice draft when accepted.

[DD091](DESIGN_DECISIONS.md#dd091--standard-pdf-fonts-for-invoices) uses standard PDF Helvetica and Helvetica Bold with WinAnsi encoding. The approved English, Filipino, Spanish, French, German and Portuguese samples include supported accented characters and ligatures such as œ. Text is normalized to NFC before measurement and output. Characters outside the encoding, such as emoji, Greek characters and the narrow no-break space, produce an error listing their code points. PDF viewers can render the standard font references with substitute glyph outlines. [PDF-LIB font encoding](https://github.com/Hopding/pdf-lib#fonts-and-unicode).

Use the [ISO 4217 minor units](https://www.six-group.com/en/products-services/financial-information/market-reference-data/data-standards.html) for the approved currency list.

| Minor units | Supported currencies |
| --- | --- |
| 0 | JPY, KRW, VND |
| 2 | PHP, USD, EUR, GBP, AUD, CAD, NZD, MYR, THB, IDR, INR, CNY, HKD, SGD, AED |
| 3 | KWD, BHD |

Default to PHP. Parse quantity and unit price as exact decimals of up to four fractional places and reject negative values. Use scaled BigInt for multiplication, sums and rounding. Round each line amount to the chosen currency's minor units, with ties away from zero, then sum the rounded lines. Round the fixed or percentage discount and enforce the subtotal limit. Subtract the discount, calculate and round tax on the resulting amount and add that tax for the final total. Save the current invoice as described in the [draft storage contract](FOUNDATION_SPEC.md#invoice-draft-storage-indexeddb-5). Exchange rates, automatic tax determination, invoice history and client management are outside scope.

**Acceptance** — Independently check zero-, two- and three-minor-unit currencies, rounding ties, subtotal from rounded lines, both discount modes, tax after discount and invalid input. Reopen 100-line A4 and Letter PDFs to verify totals, text, logo, wrapping and pagination. Verify preview/export parity, accented text and explicit failure on unsupported glyphs.

## Integration and release acceptance

Use the [Batch 3 architecture](ARCHITECTURE.md#batch-3-integration) and [Batch 3 acceptance plan](TEST_PLAN.md#batch-3-acceptance-plan). Retain existing tool behavior, record and backup compatibility, local processing, and the applicable release workflow. Prototype results guide implementation. Acceptance requires the integrated application and representative physical-device checks.

## Invoice draft and sample

Load Sample fills a complete example invoice and asks before replacing populated fields or a logo. The preview scales to its panel within the existing rendering bounds. The editor saves a single local draft, including an optional logo up to 5 MiB, in the separate IndexedDB 5 store. Drafts are excluded from backups and are not encrypted by the app. Restore leaves the draft untouched. Confirmed invoice reset and Clear All Data remove it. See the [storage contract](FOUNDATION_SPEC.md#invoice-draft-storage-indexeddb-5).

## Workspace layout and file selection

PDF and image inputs use a keyboard-accessible dashed drop zone. Accepted sources show their names and metadata. Invalid selections leave existing work intact. Merger keeps its add-more picker, and Editor offers Add PDF after the initial source. PDF workspaces show an empty preview before acceptance. Clear cancels temporary work immediately; universal Reset and feature-loss acknowledgments retain their confirmations.

PDF Compressor accepts up to five documents on desktop and three on mobile. Individual inputs are limited to 50 / 25 MiB, combined inputs to 100 / 50 MiB, and combined pages to 300 / 150. The decoded inspection budget remains 32 MiB per document. Retained output and ZIP limits are 100 / 50 MiB, including archive overhead. Documents are inspected and compressed sequentially. Each document must satisfy the existing loss acknowledgments. Download one result directly or use a ZIP for a batch. A partial batch requires an explicit download of successful files.

Merger, Splitter and PDF-to-Image place controls beside the preview when space permits. Sign PDF uses a bounded thumbnail group beside the main page at wide internal widths and above it on narrow layouts. Placement coordinates remain relative to the PDF page. PDF-to-Image retains document-specific credential notices and bounded page rendering.

## Workspace refinements

Font Browser and Bulk File Renamer use the centered 64rem shell cap. Font size and spacing share a row, as do the text and background colors when space permits. Image Color Analysis places the source beside the analysis panel and reflows palette cards. Image Compressor aligns target size and background when space permits. Renamer uses the shared multi-file drop zone and confirms replacement of an accepted selection. Clear immediately cancels work and clears files and previews while retaining configuration. Universal Reset still requires confirmation.
