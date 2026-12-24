# Batch 4 specifications

**Status** — All fifteen Batch 4 utilities are implemented under [DD094–DD130](DESIGN_DECISIONS.md#dd094--revised-utility-catalog). Published v0.4.0 contains 46 utilities across twelve categories. The preceding v0.3.0 release contained 31 utilities across eleven categories. M20 is complete with the limitations recorded in [DD131-B](DESIGN_DECISIONS.md#dd131-b--final-release-readiness).

## Shared requirements

Use the existing typed registry, dedicated routes, searchable directory, Favorites and Recently Used. Add Diagnostics as a category when its first utility is implemented. Keep stable IDs and route metadata consistent. M19 groups are development steps, with no separate release gates. See the [roadmap](ROADMAP.md#batch-4-milestones-dd118-a).

Process content locally using each tool's approved trigger. Image-to-Text starts after a valid upload and PDF-to-Word starts after acknowledgment. Keep working inputs, outputs, files, credentials, media, reports and OCR text in memory. Do not add durable stores, backup fields, telemetry or external processing. Retain IndexedDB 4, preference schema 4 and backup format 4. Existing favorite and visit records contain only approved navigation data.

Use labeled controls, visible focus, keyboard-operable actions, status announcements and responsive layouts in all themes. Provide alternatives to pointer-only operations. Clear stale results when inputs change. Handle empty, invalid, unsupported, oversized and cancelled work without losing source inputs. Release workers, media tracks, audio contexts, object URLs and temporary buffers when no longer needed.

Media capture follows DD098-C. Open a separately loaded dedicated document in a browser tab for microphone or webcam capture. Deny both capture capabilities in the ordinary document and permit only the required capability in each media document. Use full document navigation when leaving or crossing permission contexts. Preserve the main tab's timer and temporary handoff state. Avoid opener access and cross-tab synchronization. Request capture only after explicit activation and browser consent. Audio output needs no microphone permission.

Worker security follows DD099-A. Serve designated workers, runtimes and models from the application origin. Allow WebAssembly in the designated worker response policy while retaining restrictive document CSP and blocking ordinary string evaluation. Worker CSP does not authorize a route. Keep PDF.js WebAssembly disabled and avoid global cross-origin isolation.

Dependencies and assets remain subject to the [distribution review](../THIRD_PARTY_NOTICES.md) and DD115-A. Pin versions, revisions and hashes, retain required notices and lazy-load each feature. The approved diff package, EFF word list, QR libraries, Tesseract.js and Core 7.0.0, six pinned tessdata_fast models and docx 9.17.0 are integrated. OCR and DOCX decisions are recorded under DD125-A–DD128-A. See the [verification plan](TEST_PLAN.md#batch-4-verification-plan).

## Text Comparison

**Category** — Text Utilities

Accept original and modified text through labeled inputs, explicit paste or text-file import. Limit each input to 200,000 characters using the existing text workspace counting convention. Validate file type, size and decoded text before replacing an input. Cancelled imports leave it intact.

Compare by line, word or character. Offer side-by-side and unified views, ignore-whitespace and ignore-case options, and hide unchanged lines. Show added, removed and unchanged line counts with text labels as well as visual highlighting. Swap inputs, clear the workspace and copy the displayed result. Download a .diff patch built from the actual unfiltered sources, including meaningful whitespace and case changes even when the view ignores them.

Place settings above the inputs and provide pillbox controls for comparison granularity and view. Swap and Clear sit in the input panel header. Compare automatically after a 300 ms debounce when both inputs contain text. Cancel superseded work and discard stale responses. Cancel remains effective until an input or comparison setting changes. View and Hide unchanged only affect presentation.

Handle identical and empty inputs explicitly. Bound comparison work and rendered rows for large inputs. Cancel expensive work and report a limit if comparison cannot finish. Preserve source text on failure. Keep inputs and patches temporary. Acceptance includes Unicode, line endings, insertions, deletions, identical content, filter changes and patch application against the original source.

## Typing Speed Test

**Category** — Productivity

Offer 1, 3 and 5 minute tests with Easy, Medium and Hard original bundled passages. Highlight current, correct and incorrect characters. Start the timer on the first typed character. Restrict paste only in the active test input. Restart resets the session and alternate passage selection starts a fresh test.

Display the selected duration as an MM:SS countdown before typing starts. Show at most three visually wrapped reference lines and scroll the current character into view as typing or backspacing changes the position. Keep the full passage for scoring. The typing field has a visible TYPE HERE placeholder and an accessible label.

Show WPM, raw WPM, accuracy and correct and incorrect character counts. Use elapsed time from a monotonic clock and stop accepting input at the deadline or when the passage is completed. Freeze the result on completion. Handle background-tab delays using elapsed time rather than counting timer ticks.

DD119-A uses five characters per word. Raw WPM counts all committed character-entry attempts, divided by five and elapsed minutes. Net WPM counts correct characters remaining in the passage using the same denominator. Accuracy is correct attempts divided by all attempts. Errors count incorrect attempts, including corrected mistakes. Backspace is not an attempt. Count Unicode code points, spaces and punctuation consistently. Completed words are reference words whose characters match. A completed passage ends the test early. Display rates to one decimal place with a minimum elapsed denominator of one millisecond.

Handle empty passages, restart and timer expiry without retaining prior results. Keep tests in memory. Exclude accounts, leaderboards and persistent history. Verify scoring with fixed input sequences, corrections, early completion and expiry. Announce completion without announcing every character.

## Keyboard Shortcut Directory

**Category** — Productivity

Provide a locally curated, searchable directory for Windows, macOS and Linux. Filter by operating system, applicable application or desktop environment and command category. Cover general commands, text editing, window management, files and folders, system controls, web browsing, screenshots and accessibility.

Use pillbox selectors for operating system, application or desktop, and command category. Update application choices when the operating system changes. Display shortcuts in two columns where space permits and one column on narrow screens.

Label Linux desktop environments and application-specific differences. Keep command labels, key combinations and platform notes visible. Search and filtering operate locally. Show an empty result when no shortcuts match. Verify representative entries against platform and application documentation. Exclude external APIs and custom shortcut management.

## Random Number Generator

**Category** — Developer Utilities

Accept minimum, maximum, result count, integer or decimal mode, duplicate policy and optional sort order. Generate up to 1,000 results with at most six decimal places. Copy results or download TXT.

Arrange bounds, count and decimal places in a compact row. Use pillbox controls for number type and sorting. Present results on a prominent surface, with a larger single-result display and a bounded scroll area for multiple results. Copy and export the exact generated strings.

Use cryptographically secure randomness with unbiased rejection sampling. Reject random draws outside the largest multiple of the range that fits the sampled integer space before mapping values into the range. Convert decimal bounds to a bounded integer scale, validate precision and safe arithmetic, and sample from the inclusive representable range. Reject reversed, nonfinite, unsupported or empty bounds. When uniqueness is required, reject counts larger than the available distinct values and use a bounded method for dense ranges.

Keep results temporary. Changing any generation setting marks prior results as stale, keeps them visible and disables Copy and Download TXT until successful regeneration. Show an error without replacing the previous valid result when validation fails. Verify boundary values, decimal precision, uniqueness, sorting, stale export prevention and cancellation or resource failure. Do not claim statistical guarantees from a small test sample.

## Password Generator

**Category** — Developer Utilities

Provide password, passphrase and PIN modes. Passwords support character-type selection, custom symbols, exclusions, avoidance of visually ambiguous characters and a requirement for selected character types. Generate up to 20 results, with at most 128 password characters, 12 passphrase words or 12 PIN digits. Copy and regenerate explicitly.

Use pillbox controls for mode and place custom symbols and exclusions side by side where space permits. Render credentials as wrapping monospaced text. In Password mode, distinguish letters, digits and symbols with theme colors while preserving the exact copied value.

Use cryptographically secure, unbiased sampling. Validate nonempty character sets, compatible exclusions and sufficient length for required types. Select passphrase words from a reviewed, pinned and redistributable local list. The approved EFF Long Wordlist is pinned and attributed under DD121-A. Estimate entropy from the actual generation method and constraints, and label estimates honestly.

Keep generated credentials and inputs out of storage, backups, logs and URLs. Copy only on request. Clear removes the current results. Verify character restrictions, required types, bounds and secure-random failure handling. Never fall back to a nonsecure generator.

## Keyboard Tester

**Category** — Diagnostics

Display full-size and compact keyboard representations, current and previously tested keys, the last key, key and code values, modifier state and simultaneous presses. Reset clears the current test. Use keyboard events only while the tester is active and focused. Clear pressed state on blur or teardown to avoid stuck keys.

Use a grid for key sizes and alignment, including the navigation cluster, inverted-T arrows and numeric keypad spans. Keep labels and tested markers inside fixed key boundaries. Compact mode omits the navigation cluster and keypad. Start focuses the testing area and activates capture. Reset clears the test. Keep both buttons centered at equal widths. Release pressed states on blur or visibility changes and allow keyboard navigation out of the area. Scroll the representation horizontally on narrow screens.

Explain that browser and operating-system shortcuts may be intercepted and mobile keyboards may not expose physical key codes. Avoid key logging and persistent history. Verify modifier combinations, repeated events, focus loss, reset and keyboard navigation around the test surface.

## Speaker and Headphone Tester

**Category** — Diagnostics

Provide user-initiated left, right and both-channel playback, channel balance, frequency sweep, phase comparison, volume control and immediate Stop. Offer user-confirmed observations. Use Web Audio with conservative initial volume and bounded durations. Stop playback and release audio resources on navigation and teardown.

Use pillbox controls for Listening observations with Not checked, As expected, Unexpected and Unsure choices.

Handle unavailable audio contexts and blocked playback. Do not request microphone access. Explain that the browser cannot identify the physical output device or calibrate hearing. Verify channel routing, balance, phase, sweep bounds and stop behavior. Keep observations temporary.

## Device Information

**Category** — Diagnostics

Show browser-reported operating system, browser name and version, logical processor count, approximate memory where available, graphics renderer where exposed, site storage usage and quota, display and viewport dimensions, pixel ratio, language and time zone. Label estimates and unavailable values. Browser reports may be reduced or spoofed.

Offer Copy Report and TXT download with explicit user action. Include concise native-specification checking instructions for Windows, macOS and Linux. Do not claim access to exact CPU models, installed RAM or physical disk capacity. Handle denied graphics or storage queries without failing the rest of the report. Keep the report temporary and do not transmit it.

Place System and Display in the first column and website storage, environment and native-specification instructions in the second. Stack the columns on narrow screens and place report actions below them. Prefer the WebGL unmasked renderer, fall back to the standard renderer and release the temporary context.

## Microphone Tester

**Category** — Diagnostics

Use a dedicated media document under DD098-C. Offer microphone selection, input-level meter, frequency spectrum and digital levels in dBFS. Provide Start, Stop, Clear, short recording, local playback and download. Cap recording at 60 seconds. Require user activation and browser permission before capture.

Handle denial, missing devices, unsupported recording formats and interrupted streams. Detect supported recording MIME types. Stop tracks and recording on Stop, navigation and teardown. Release playback URLs and buffers on Clear. Keep recordings in memory and never upload or save them automatically.

Verify device selection, meter silence and signal behavior, recording limits, playback, permission isolation and track termination. Digital levels are not calibrated acoustic measurements.

## Webcam Tester

**Category** — Diagnostics

Use a dedicated media document under DD098-C. Offer camera selection, live preview, front/rear switching where supported, mirror toggle, reported resolution and frame rate, still capture and download, Start and Stop. Request permission only after user activation.

Handle denial, missing devices, unsupported constraints and interrupted streams. Stop old tracks before switching and on Stop, navigation and teardown. Keep still images temporary until explicitly downloaded. Label settings as browser-reported. Exclude video recording, facial recognition and background effects.

Verify preview, switching, mirror behavior, image dimensions and cleanup. Physical camera behavior requires device acceptance.

## QR Code Generator and Scanner

**Category** — Developer Utilities

Register one utility with Generate and Scan modes. Generate QR codes for text, URLs, Wi-Fi credentials, email and telephone. Offer error correction, foreground and background colors, output size, and PNG and SVG export. Validate payload capacity and required fields. Preserve a valid quiet zone and warn about inadequate contrast.

Scan uploaded or dropped image files locally. Show decoded content as text and allow explicit copying. Offer link opening only for validated HTTP or HTTPS URLs after user action. Never execute decoded content or automatically navigate. QR scanning does not use camera or clipboard access.

Handle unreadable images, unsupported files, multiple codes and cancellation. Bound image processing and keep QR payloads and credentials temporary. Verify generation and decoding round trips, supported payload escaping and quiet zones. Arrange appearance settings and a centered preview in two columns on wider screens, stacking on narrow screens.

## Image-to-Text

**Category** — Image Utilities

Accept JPEG, PNG and WebP. Offer whole-image and rectangular-region recognition, explicit English, Filipino, Spanish, French, German and Portuguese selection, optional grayscale and contrast enhancement, and line-break preservation or paragraph reconstruction. Show estimated confidence and progress. Provide editable text, Copy and TXT download.

Apply the initial 4 MP mobile and 12 MP desktop limits before decoding or processing. Validate image dimensions and region bounds. The feasibility comparison did not establish a clear accuracy advantage for Filipino or Tagalog on short samples. DD126-A selects the pinned Filipino model. Lazy-load same-origin runtime and language assets without IndexedDB model caching.

Use an application-managed cancellation promise and terminate the worker on cancellation or teardown. A terminated recognition promise may remain pending. Handle model load failure and unsupported images without discarding the source. Keep text and images temporary. Exclude guaranteed handwriting recognition, complex-layout recognition and automatic language detection.

Verify region selection, language accuracy with known transcripts, preprocessing, cancellation, repeated jobs, local requests and device memory. Short clean prototype samples passed across seven models; dark synthetic images remained unreliable. Physical-device limits require validation.

## PDF Compressor

**Category** — PDF Utilities

Accept up to five PDFs on desktop or three on mobile. Inspect and compress them sequentially using shared settings. Combined inputs are limited to 100 / 50 MiB and 300 / 150 pages respectively. Raster Compression is the default under DD124-A, with Balanced selected and grayscale off. Structural Optimization remains available for supported text and vector content. The previous structural default is superseded. Offer custom resolution and JPEG quality, optional grayscale, and these presets.

| Preset | Resolution | JPEG quality |
| --- | --- | --- |
| Light | 150 DPI | 85% |
| Balanced | 110 DPI | 75% |
| Strong | 72 DPI | 65% |

Show Before and After sizes with a percentage badge based on exact bytes. Distinguish unchanged and larger outputs, warn when output is larger and keep the original in memory for another attempt. Use shared segmented controls for mode and preset, with custom inputs below. Show completed-page progress during rendering and indeterminate progress for other stages. Explain before raster processing that selectable text, vectors, links and other features may be lost. Structural rewriting can retain text in supported cases, but savings and preservation are not guaranteed.

Retain current [PDF admission rules](BATCH_3_SPEC.md#pdf-admission-preview-and-export-dd076-dd082), acknowledgment requirements and resource limits. Inputs are capped at 25 MiB mobile and 50 MiB desktop, with 150 and 300 pages, 10 and 16 MP per rendered page, and a 32 MiB decoded-content inspection budget. Preserve the 4,096 and 8,192 pixel side limits, 50,000-object inspection limit, source-image pixel limit and 50 and 100 MiB output limits. Process pages sequentially using visible dimensions, rotation and crop boundaries. Reopen and validate output page count and dimensions, and check visible rendering. Reject unsupported documents and cancel without replacing the source.

The implementation rewrites admitted documents with pdf-lib object streams. When removal is acknowledged, it uses the existing page reconstruction policy. Raster mode renders visible page bounds in order, optionally converts to grayscale and embeds JPEGs. Custom settings accept 72–300 DPI and 1–100% JPEG quality. Both modes reopen and render bounded output previews and compare page geometry before offering a download. Raster output loses selectable text and navigation. Raster mode rejects visible link borders because PDF.js draws them in its HTML annotation layer, outside the canvas. Structural Optimization can preserve supported links. Structural rewriting can leave size unchanged or increase it. Rendering and preservation of arbitrary documents remain subject to the existing admission limits.

## PDF Editor

**Category** — PDF Utilities

Provide text and image placement, highlights, whiteout, shapes and freehand drawing. Select, move, resize and delete added objects. Support undo and redo within the session. Rotate, reorder and delete pages, insert blank pages and import pages from another admitted PDF. Export a new PDF.

Reuse the existing preview, coordinate transforms and page-copying foundations. Keep Sign PDF independent. For vector text overlays, the proposed baseline is standard PDF Helvetica and Helvetica Bold using WinAnsi encoding, consistent with the invoice font boundary. Confirm the font choice during implementation review. Validate text before export and identify unsupported characters. Existing signature text uses an image placement path. Support keyboard adjustment and accessible alternatives for object and page operations. Freehand drawing remains subject to manageable complexity and accessibility. Report material blockers before changing its scope.

Retain current admission and acknowledgment rules. Bound object counts, drawing paths, imported pages, undo history and output size during implementation validation. Preserve source files and validate the exported PDF. Whiteout conceals content visually and may leave underlying data recoverable.

Exclude native-content text editing, cropping, secure redaction, metadata editing, headers, footers and page numbering. Verify rotated and cropped coordinates, page operations, undo and redo, and visible export rendering. A full editor was not prototyped.

## PDF-to-Word Converter

**Category** — PDF Utilities

Offer Editable Text and Preserve Appearance modes. Editable Text extracts PDF text and reconstructs simplified paragraphs and headings with basic formatting where reliable. Allow page-break preservation and Copy, TXT and DOCX output. Warn about ambiguous reading order and pages without extractable text. Never silently omit those pages.

Preserve Appearance renders pages at a bounded, user-selected resolution and embeds page images in DOCX. Preserve page ordering, dimensions and aspect ratios within supported limits. Image-based documents have limited editability.

Retain PDF admission and resource rules. Bound rendered pixels, cumulative image bytes and DOCX output during validation. Cancel safely and preserve the original. Reject malformed or unsupported documents and report output failures. Keep documents and generated files temporary.

Verify single-column, multicolumn, table, figure, mixed-size and image-only inputs. The prototype's editable output lost column and table layout. Microsoft Word opened the ten generated documents. Check actual Word rendering again during implementation. Exclude scanned-page OCR integration and exact reconstruction of arbitrary PDF layout, tables or equations.

## Dependency and asset review

The feasibility record below documents the initial DD115-A review. The approved dependencies and selected models are now integrated under DD120-A–DD128-A. The [distribution inventory](../THIRD_PARTY_NOTICES.md) records the integrated assets and notices.

| Candidate | Evaluated or identified version | License and boundary |
| --- | --- | --- |
| Tesseract.js and Tesseract.js Core | 7.0.0 each | Apache-2.0. Load the API, worker and selected core variant on OCR use. |
| Tesseract language data | Pinned fast and full revisions below | Apache-2.0. Load only the selected language. Filipino is selected under DD126-A. |
| docx | 9.17.0 | MIT. Load when preparing DOCX output. |
| qrcode-generator | 2.0.4 | MIT. Load for QR generation. |
| jsQR | 1.4.0 | Apache-2.0. Load for scanning fallback. |
| jsdiff | diff 9.0.0 | Approved under DD120-A, BSD-3-Clause. Bounded worker integration is complete. |
| Passphrase word list | EFF Long Wordlist | Approved under DD121-A, CC BY 4.0. The pinned local list is loaded on demand. |

The OCR prototype used [tessdata_fast](https://github.com/tesseract-ocr/tessdata_fast/tree/87416418657359cb625c412a48b6e1d6d41c29bd) at `87416418657359cb625c412a48b6e1d6d41c29bd` for eng, fil, spa, fra, deu and por. The [full tessdata](https://github.com/tesseract-ocr/tessdata/tree/ced78752cc61322fb554c280d13360b35b8684e4) revision `ced78752cc61322fb554c280d13360b35b8684e4` supplied tgl. Short clean samples did not establish which Filipino model is more accurate.

The isolated Chromium trial served about 6.0 MB of English API, worker, selected core and language response bodies without HTTP compression. The selected variant and transfer size can differ by browser and hosting compression. Record actual production assets and lazy-load behavior during integration.

Before integration, pin exact package versions and lockfile integrity, model revisions and artifact hashes. Review upstream licenses, transitive dependencies, model provenance and redistribution notices. Include applicable notices in the distribution inventory and public licenses. Verify same-origin loading, worker CSP, cancellation and supported browsers. Review bundle and hosting costs. Obtain the required dependency approval before changing manifests. ONNX Runtime and segmentation models are excluded.

## Deferred and excluded work

Background Remover, Internet Speed Test and Grammar Checker are deferred. Website Palette Extractor is discarded. Salary and Pay Calculator is removed from the standalone candidate backlog. No ONNX segmentation runtime or model is approved for Batch 4.

## M19B implementation status

Device Information, Microphone Tester, Webcam Tester and QR Code Generator and Scanner are implemented. DD122-A approved the pinned QR dependencies. The [dependency assessment](../THIRD_PARTY_NOTICES.md#qr-dependency-candidates) records the review.

Microphone and webcam launch separate documents. They request access only after Start, stop tracks on exit or device changes, and retain recordings and images in memory. Webcam mirroring applies to the preview only. Browser-reported device values can be reduced or unavailable.

## Image-to-Text and PDF implementation boundaries

Image-to-Text uses the six pinned fast models under DD125-A and DD126-A. The designated worker runs with a worker-scoped WebAssembly policy. Recognition owns the native worker so cancellation can terminate initialization as well as recognition. Models are loaded individually without persistent caching. Reset restores English, Whole Image and line-break preservation.

PDF-to-Word uses docx 9.17.0 on demand. Editable Text groups simple lines into paragraphs and infers larger headings. Missing-text pages receive markers. Preserve Appearance renders ordered page images at 96, 150 or 200 DPI, with 150 as the default. Word page sizes are bounded to 36–1,584 points per side. Image and output budgets follow DD128-A. Read-only admission permits supported signed sources and warns about feature loss. Existing restrictions remain in force.

PDF Editor stores overlays in PDF coordinates and associates them with stable page IDs. Page operations and overlays share bounded session history. Standard Helvetica fonts follow DD129-A. Whiteout is visual concealment and may leave recoverable content. Freehand requires pointer input. Shapes and numeric controls provide keyboard alternatives. Limits follow DD130-A, including retained source and image budgets. Export reopens the PDF and renders representative pages. The original files remain unchanged.

## Automatic OCR and Word previews

Image-to-Text starts after a valid image is decoded. Language, preprocessing and committed region changes schedule a new recognition job after a short pause. Pointer movement updates the region preview and commits on release. Formatting changes reuse recognized text. Replacing manually edited text requires confirmation. Cancel pauses recognition until inputs change or Retry is selected. Reset and navigation release the worker and image resources.

PDF-to-Word previews the admitted source immediately and starts conversion after feature-loss acknowledgment. Changing mode requires fresh acknowledgment. DPI and page-break changes update the conversion. Retry resumes a cancelled or failed conversion. The source and Word previews share page navigation. The editable document preview uses the reconstructed blocks and supports a plain-text editing mode. Appearance previews render the selected page on demand. The Word preview is approximate and may differ from Word pagination and formatting.

PDF Editor places editing controls beside the larger page workspace on wider screens. Page operations sit above the preview. Narrow layouts stack the panels. Preview resizing leaves PDF-space coordinates unchanged.

Editable Text prepares DOCX output automatically after conversion and after edits settle. Changes immediately invalidate the previous download. Preparation can be cancelled or retried, and downloading requires an explicit action. PDF Editor replaces Export PDF with Download PDF after validation. Document changes invalidate that download. Page navigation preserves it.

## Tool reference refinements

Text Comparison is displayed as Text Diff. Its route and stored tool ID remain unchanged. Keyboard Shortcut Directory includes additional platform and application references. Availability can vary by desktop environment, application and system settings. Follow the source links in the directory for the applicable platform.

The development catalog contains 95 entries, up from 45. Windows has 30, macOS has 28 and Linux has 37. Linux entries identify GNOME, KDE Plasma, application-specific or common-app shortcuts where applicable.

## Workspace refinements

Typing Speed Test retains the 1,024 px shell cap and uses larger passage text when space permits. Keyboard Shortcut Directory abbreviates navigation keys while preserving searchable key names and accessible shortcut notes. Keyboard Tester disables capture on detected mobile devices. Browser device identification can be inaccurate.

PDF Compressor shows the active original first page and, after compression, compares it with the first page of the exact output bytes. Preview failures leave a valid download available. PDF Editor expands the preview within its column while keeping overlay coordinates in PDF space. Add PDF retains the existing staged page selection and loss acknowledgments. Clear cancels and resets the editor immediately. PDF-to-Word hides conversion controls until a source is accepted and uses workspace Reset to select another document.

## Workspace refinements

PDF Compressor places results below its controls and displays actual before and after sizes, including unchanged or larger outputs. PDF-to-Word centers page controls over the source preview.

QR generation also supports SMSTO SMS content, vCard 3.0, compact VEVENT fragments and Bitcoin mainnet URI content. Bitcoin checks address syntax only. Checksum, ownership and payment are unverified. The in-app scanner displays non-web content as inert text. Native app handling varies by device. Keyboard Tester hides the capture area until Start focuses it. Communication Templates cancels unsaved edits immediately and retains confirmation for deleting saved templates. Settings aligns data actions and Licenses groups the complete third-party notices in expandable sections.

SMS uses `SMSTO:number:message`, preserving the literal optional body. Events use SUMMARY, optional LOCATION, DTSTART and DTEND with LF line endings. Dates and times are floating wall-clock values without a zone or offset. The same clock time may represent different instants in different time zones. The fragment is intended for scanner recognition and is not a complete iCalendar document.

The active display names are Keyboard Shortcuts, Image to Text, PDF to Word and PDF to Image. Existing routes and saved IDs remain unchanged.

At wide panel widths, Settings data actions use the left half of the panel in two equal columns. Narrow panels use the available width.
