# Test plan

## Independent static mirror acceptance

The initial isolated Cloudflare proof compiled v0.6.0, passed the existing 378 unit tests and all 13 browser smoke groups, loaded 70 routes, and made 3,059 browser requests without HTTP, external-request or page errors. Eight expected permissions-policy console notices confirmed intentionally denied simulated captures. The local Wrangler runtime served equivalent CSP and Permissions-Policy, including the OCR worker and dedicated camera/microphone pages. The Phone Number Formatter's country names and order are frozen from the pinned English region catalog to prevent Node/browser hydration mismatches. Windows-only nested route payloads are normalized during static preparation.

The review candidate passed ESLint, TypeScript, 381 Vitest tests, the normal production build, the static build (70 application routes and eight header rules), and all four targeted Playwright mirror tests against the local runtime on Windows Chrome. [Develop CI #171](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/51840898538) subsequently passed the full required lint, type-check, unit, build, Chromium and final-check gate for `9948304c05b31e19086d1f21992390bb5dc75c61`. The optional manual GitHub artifact workflow has not been run.

The separate `npm run test:cloudflare` suite requires a running local Wrangler server and checks direct routes, actual HTTP headers, fake-device permission boundaries and representative local tools. Run the full existing required Vercel CI before integration; do not count this targeted local verification as hosted or exhaustive browser acceptance. Verify the exact artifact before public activation and repeat the focused checks against the deployed URL. See the [deployment gates](DEPLOYMENT.md#independent-static-mirror).

On December 26, 2026, the exact-commit archive was rebuilt and all four focused local tests passed. Wrangler deployed version `007d9c28-0f1f-4fbc-a3f8-051c0e8de5b7` to the [public mirror](https://bpo-essentials.hectordoesgorug.workers.dev/). After subdomain TLS provisioning, the same four tests passed on hosted Chrome using an isolated synthetic-data test profile with the base origin changed to the mirror. All 70 direct routes hydrated, navigation and sharing used the mirror origin, sampled security response headers matched the local policy (including OCR, dedicated device documents and 404), ordinary pages denied simulated capture and each dedicated document allowed only its designated device. Passphrase generation, fonts, PDF-to-image, OCR, phone formatting and synthetic notes persistence passed. No unexpected HTTP errors, external application requests or page errors were observed. Dashboard confirmed production route enabled, preview URLs disabled, no bindings and Worker logs/traces disabled. Vercel production alias was independently verified unchanged. Real device capture, native Safari/Firefox, assistive technology and every tool operation were not re-tested on Cloudflare.

## v0.6.1 publication verification

The December 26, 2026 release used exact main revision `3e6c83b99161ed2ccd895fa767f4f3ab9deded2c`. [Main CI #174](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/51854012115) passed lint, type checking, unit tests, normal production build, Chromium end-to-end tests and the final required gate. Develop and release PR CI also passed the full suite.

The exact-revision archive was verified against 611 tracked files. The Cloudflare build produced 70 application routes, eight header rules and 869 files. Four focused Chromium suites passed locally, and the Wrangler dry run passed with no bindings. Vercel staged production displayed v0.6.1 with 61 tools in 12 categories, required authentication, and retained disabled automatic domain assignment.

After authorized publication, both public homepages returned HTTP 200, displayed v0.6.1 and exposed 61 utility links and the five required security headers. Four hosted Cloudflare smoke groups passed in Chrome: all direct routes and navigation; security headers including worker and capture exceptions; simulated device permission isolation; and representative local models, fonts, PDF rendering, phone labels and persisted synthetic notes. Vercel preview requests redirected to SSO. The Cloudflare homepage returned HTTP 403 to a default Python client but succeeded with a browser user agent and isolated Chrome; browser access was verified, not general bot access.

The GitHub artifact workflow was not run; the static artifact was built and checked in an isolated Windows environment. The suites did not constitute exhaustive manual testing on all browsers, physical capture devices or assistive technology. See [deployment record](DEPLOYMENT.md#version-061-publication).

## v0.6.0 publication verification

Hosted main CI [#162](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/51617102057) passed on published revision `f2227e07328db6bc26d708c6892f7b42a33ce631`: 378 Vitest and 1,032 Playwright tests. CI #159 was cancelled at the former 15-minute `checks` job timeout. The job timeout was raised to 30 minutes in commit `7736a6561506d907391ef70ef27bf23676d3e4b9`; CI #160, PR #161 and main #162 subsequently passed. See the [deployment record](DEPLOYMENT.md#version-060-publication).

The public production homepage returned HTTP 200. About displayed v0.6.0 and the directory showed 61 registered entries across 12 categories. Synthetic Word and Character Counter smoke checks passed (3 words and 21 characters). Sampled Playwright console and page inspection reported no errors. An anonymous request to a generated deployment URL redirected to Vercel SSO. These checks do not establish native Safari or Firefox behavior, physical-device or screen-reader acceptance, or DOCX pagination fidelity in every editor. Existing career builder and platform limitations remain documented below.

The published build retains IndexedDB version 5, preference schema 4 and backup format 4. The v0.5.0 recovery deployment remains READY. Keep browser site data intact during rollback; builds predating IndexedDB 5 may not open current data. Invoice drafts and logos remain outside application backups, and career builder drafts remain in memory within the same tab unless explicitly downloaded as JSON.

## Pre-release stabilization

The accepted baseline is `ff4889cafc2a6e64a26663bbfbed0e314b1f4055`. Hosted CI #157 passed with 378 Vitest and 1,032 Playwright tests. The version-and-documentation release-preparation revision reuses this evidence and requires the existing hosted CI gate; the full suites are not repeated locally solely for those changes.

Exercise both career builders with synthetic drafts, including sidebar and homepage navigation, browser history, independent resets, design changes, explicit draft preparation, invalid and cancelled imports, native departure cancellation, accepted reload and storage and backup exclusion. Check PDF and DOCX exports. The native warning depends on browser behavior and cannot guarantee recovery after forced termination.

Verify that each Random Number Generator setting marks previous results stale and disables exports until successful generation. Check missing and out-of-range Date Calculator inputs in all three modes, and the Case Converter registry description. Measure enabled primary workbench text contrast in normal, hover, active and keyboard-focused states, including explicit Light and Dark and System appearance under both schemes. Inspect the affected screens at desktop, tablet and mobile widths.

The baseline reproduced draft loss, stale exports, unreadable primary-button hover text, the obsolete case description and the missing-date range error. [CI #156](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/51567743416) passed on `3b56377bc796b8037d0b14825374bfd5d700b1e7` before the stabilization changes.

Local ESLint, TypeScript, 378 Vitest tests across 39 files and the production build passed. The initial 13 focused desktop tests recorded one Date Calculator locator failure because it matched both the end-date field and inclusive-end checkbox. After scoping the locator to the field and expanding the checks, all 39 focused Chromium tests passed across desktop, tablet and mobile.

The full Chromium run (`npm run test:e2e -- --workers=2 --reporter=dot`) passed all 1,032 tests in 15.5 minutes, with no failures or skips. PDF.js emitted standard-font-data warnings during the run. The Markdown link validator checked 425 links without errors, and `git diff --check` passed.

Representative computed primary-button contrast was 14.99:1 in Light and 16.94:1 in Dark at rest and with keyboard focus. Hover and active contrast measured 9.33:1 in Light and 12.56:1 in Dark. Enabled controls exceeded the 4.5:1 threshold for normal text. The focused suite also checked the disabled appearance and keyboard focus outline. Chromium layout review covered 96 combinations of 12 routes, both color schemes and four viewports (360, 768, 1,440 and 960 CSS pixels, the latter at device scale 2 to approximate 200% zoom). An isolated headless Edge profile additionally checked all 12 route entry layouts in both color schemes at actual 200% browser zoom (948 CSS pixels and device pixel ratio 2). No page-level horizontal overflow was observed. Physical devices, manual screen readers, Firefox and Safari remain unverified.

## About, privacy and immediate actions

Local ESLint, TypeScript, the production build and 378 Vitest tests across 39 files passed. Chromium passed 60 focused checks, six additional record isolation and print checks, and all 1,008 tests in the full two-worker run with no skips.

The route check inspected the footer destinations on 70 application pages, including both capture documents. Browser checks covered category counts and destinations, contact subjects, keyboard access to licenses, the Settings shortcut and print isolation. Synthetic records verified immediate actions and preservation of unrelated data. Forced IndexedDB aborts verified error reporting and retention after reload.

Headless Edge review covered Light and Dark at 360 and 1,440 pixels, both desktop sidebar states and 200% browser zoom at 960 CSS pixels. No page-level horizontal overflow appeared. Native email delivery, physical devices, Safari, Firefox and manual screen-reader use remain unverified.

## Workspace controls

Local lint, TypeScript, production build and all 378 Vitest tests across 39 files passed. The first focused desktop run passed 51 of 53. Phone input needed to wait for initialization and the checklist test needed to wait for the saved completion state. The next run passed 45 of 48. The new partial compression assertion matched both the error and the route announcer. Scoping it to the main content resolved all three failures. The focused rerun passed 48 of 48. The full two-worker Chromium suite passed 996 tests with no skips.

Browser tests cover independent clears, confirmation and cancellation, note filenames and downloaded text, required feedback and audit export, shortcut menus, signature controls, raster dimensions, image size comparisons and OCR cleanup. Tests deliberately abort storage writes, simulate one compression worker failure and delay image decoding. A substitute OCR worker checks termination separately from real local recognition.

Headless Edge review covered all twelve tools in Light and Dark at 360 and 1,440 CSS pixels and at 200% browser zoom (960 CSS pixels). The checklist tooltip overlapped the prompt on mobile. Hiding it during confirmation kept the prompt readable on review. No page-level horizontal overflow appeared. The QA table retains its own horizontal scroll. Physical devices, Safari, Firefox and manual screen-reader testing remain outstanding.

## Directory, navigation and shared actions

Local lint, TypeScript, production build and 378 Vitest tests across 39 files passed. The initial focused Chromium run passed 90 of 93. Three privacy checks expected zero workspace links. They now verify the two exact breadcrumb destinations and still reject injected markup. All nine targeted reruns passed.

The first full run recorded 276 passes, 100 failures and 593 unrun tests. A concurrent dependency reinstall interrupted Playwright. The run also exposed homepage overflow at 320 px with 200% text. After restoring locked dependencies and stacking the banner metadata at narrow widths, all 12 focused checks passed. The next full run passed 968 of 969. The desktop phone test filled its field while the page was loading. Waiting for readiness preserved all assertions and passed nine repeated checks. The final two-worker Chromium run passed 969 with no skips.

All 61 registered routes showed the shared tool header at 360 px. Headless visual review covered Light and Dark at 360, 768, 1,280, 1,700 and 1,920 CSS pixels, reduced motion, both sidebar widths and mobile navigation. Headless Edge also covered 200% browser zoom. Share tests used browser API substitutes for native sharing, cancellation and clipboard fallback. Native share sheets, physical devices, Safari, Firefox and manual screen-reader acceptance remain unverified.

## Résumé editor and invoice controls verification

The baseline was `81d2fec7cf209754fb670339efa8e93e5d082156`, with hosted CI #150 reported passed. Local ESLint, TypeScript and the production build passed. Vitest passed 378 tests across 39 files. Focused preview Chromium tests passed 18.

The first full Chromium run passed 961 tests and failed two unrelated Notes and phone finder tests. Both passed in isolation across all three viewport projects. The full rerun with two workers passed all 963 tests. The browser runs reported Node color-environment and PDF standard-font warnings.

Light and Dark layouts were reviewed at 360, 768, 1,280 and 1,920 CSS pixels. No page-level horizontal overflow was observed. Automated checks cover matching résumé pane heights, inline draft controls and draft round trips, invoice download and centered navigation, and unchanged invoice output after zooming. Physical touch and screen-reader acceptance remain unverified.

## Document preview control verification

The local baseline was `cbe74fcb132af89470b0da30bed8a5fdaa4278a1`. Hosted CI #149 was cancelled during Playwright and provides no completed hosted verification result.

Focused Chromium passed 15 tests covering the taller career canvases, responsive navigation, zoom and fit states, keyboard activation, mixed PDF page dimensions and rotation, editor coordinates and undo/redo, signature placement, and unchanged invoice PDF and Word DOCX downloads after zooming. The full Chromium run passed 960 tests. Local ESLint, TypeScript, Vitest and the production build passed. Vitest passed 378 tests across 39 files. Chromium reported Node color-environment and PDF standard-font warnings.

Local Chromium layouts were reviewed at 360, 768, 1,280, 1,700 and 1,920 CSS pixels in Light and Dark, with expanded and compact sidebars where available. Headless Edge at 200% zoom was also checked in both themes. No page-level horizontal overflow was observed. Physical touch devices, native Safari and screen-reader acceptance remain unverified.

## Document builder refinement verification

At local baseline `bef7533e871aedaa7a0207ae24633773e72aca91`, ESLint, TypeScript and the production build passed. Vitest passed 378 tests across 39 files. Focused Chromium passed 66 tests and the final full Chromium run passed 945, with no failures or skips. The browser run reported Node color-environment and PDF standard-font warnings. The baseline [hosted CI run](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/51329277463) passed before these local changes.

Browser checks covered both builders at 360, 768, 1,280, 1,700 and 1,920 CSS pixels in Light and Dark, including 1,920 × 911 and expanded and compact sidebars where available. No horizontal page overflow was observed. The shared shell can still add outer-page scrolling. Headless Edge at 200% zoom reported a 948 CSS pixel viewport with no horizontal overflow. Physical-device, native screen-reader and manual keyboard acceptance remain unverified.

All six templates were exported to PDF and DOCX with synthetic content. The first two pages of each PDF and Word-rendered DOCX were visually reviewed. Microsoft Word opened all six DOCX files and rendered the résumé samples to three pages and the letters to two. Checks covered structured dates, bullets, reordered and hidden sections, draft round trips and invalid imports. Word pagination and column flow may differ from the preview. PDF rasterization reported missing display fonts for some Word-rendered symbols, although the reviewed pages displayed the bullets.

## Document builder verification

The baseline [CI run](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/51319125363) passed for commit `7b2cff13025019a13fcd8c9673c13f773a3c1e26`. Local lint, type checking and the production build passed after the builder changes. Vitest passed 373 tests across 38 files. Focused Chromium passed 57 tests and the full suite passed 936, with no failures or skips.

Browser checks covered both builders at 360, 768, 1,280, 1,700 and 1,920 CSS pixels in Light and Dark, including expanded and compact sidebars where available. No page-level horizontal overflow was observed. Installed Edge was also tested headlessly at 200% browser zoom using its tab zoom API. Both builders retained Edit/Preview navigation without horizontal page overflow at the resulting 948 CSS px viewport. CSS zoom was checked separately. Manual keyboard and screen-reader acceptance remains open.

Synthetic multipage PDF and DOCX exports were generated for all six templates with reordered and hidden résumé sections. The first two pages of each PDF and Word-rendered DOCX were visually reviewed. All six DOCX files opened in Microsoft Word and each rendered to four pages in the sample. Automated tests check PDF text extraction order, DOCX structure and Unicode, hidden content, reset behavior, long text and heading placement. Word pagination can differ from the PDF preview.

## Career resources visual refinement verification

Local lint, type checking and the production build passed. Vitest passed 368 tests across 37 files. Focused Chromium passed 48 tests and the full Chromium suite passed 927, with no failures or skips. The browser run reported Node color-environment and PDF standard-font warnings.

The seven reference sections were reviewed at 360, 768, 1,280 and 1,700 CSS pixels in Light and Dark. All 56 combinations had no page-level horizontal overflow. Checks covered category tones, blue underlined links, STAR colors, responsive cards and glossary-only search. Browser tests also checked independent interview expansion and mobile filter menu bounds. An initial mobile menu alignment issue was corrected before the final runs.

Markdown validation and `git diff --check` passed. Native Safari, Firefox, physical touch devices and manual screen-reader acceptance remain unverified. Hosted CI has not run for these local changes.

## Career resources interface verification

Local lint, type checking and the production build passed. Vitest passed 368 tests across 37 files. Focused Chromium passed 42 tests and the full Chromium suite passed 921, with no failures or skips. The browser run reported Node color-environment and PDF standard-font warnings.

The seven reference sections were checked at 360, 768, 1,280 and 1,700 CSS pixels in Light and Dark. All 56 combinations had no page-level horizontal overflow. Screenshots were reviewed for card layout, wrapping, headings and controls. A narrow search field was corrected before the final run.

Automated tests cover ribbon navigation, filter menus, reset, resource links and interview guidance. Native Safari, Firefox, physical touch devices and manual screen-reader acceptance remain unverified. Hosted CI has not run for these local changes.

Markdown validation checked 218 links without errors. `git diff --check` passed.

## Career resources verification

Unit tests cover registry counts, data validation, document limits, pagination, Unicode rejection in PDF and Unicode preservation in DOCX. Chromium tests cover reference filtering, reset and builder interactions. Layout checks cover all six routes at 360, 768, 1,280 and 1,700 CSS pixels in Light and Dark.

Synthetic exports for all six templates were rendered as PDF and through Microsoft Word. The first two available pages were visually reviewed for wrapping and clipping. Word controls DOCX pagination. Native Safari, Firefox, physical touch and screen-reader acceptance remain unverified.

Local `npm run lint`, `npm run typecheck`, `npm test` and `npm run build` passed. Vitest passed 368 tests across 37 files. Focused Chromium passed 30 tests. The full Chromium run passed 909 tests with no failures or skips. The run emitted existing Node color and PDF standard-font warnings.

The repository Markdown validator checked 325 links without errors. `git diff --check` passed. Hosted CI has not run for these local changes.

## Batch 2 second polishing verification

Local ESLint, TypeScript and the production build passed. Vitest passed 360 tests in 36 files. Focused Chromium passed 48 tests and the full Chromium suite passed 858, with no failures or skips. Markdown verification checked 255 local links without errors. `git diff --check` passed. The browser run emitted existing Node color-environment and PDF standard-font warnings.

The browser tests cover local-date filenames in all five sales formats, structured PDF and DOCX reports, long notes and feedback, audit fields and overrides, geographic prefixes and territory selection, and the caption empty state. Unit tests cover normalized weights, N/A categories, unscorable assessments and critical overrides. The phone route made no external lookup requests during the tested interactions.

Chromium layout checks covered the four affected tools at 360, 768, 1,280 and 1,700 CSS pixels in Light and Dark. All 32 combinations had the requested theme and no page-level horizontal overflow. The QA table scrolls within its workspace on narrow screens.

Synthetic sales and QA reports were rendered and inspected across multiple PDF pages. The DOCX samples also opened in Microsoft Word and were exported to PDF for visual inspection. Repeated headers, row borders and long text were checked. Native Safari, Firefox and screen-reader acceptance remain unverified. Local evidence is retained outside Playwright's automatically cleared output directory.

## Batch 2 polishing verification

Windows local checks passed ESLint, TypeScript, the production build and 359 Vitest tests across 36 files. The full Chromium suite passed 846 tests with no failures or skips. The focused Batch 2 suite passed 36 cases across desktop, tablet and mobile. Markdown validation checked 319 links without errors.

Browser tests cover quota states and edits, scorecard validation and report downloads, phone search and errors, custom caption selection and movement, PNG preview and export pixel equality, and encryption visibility and file paste. Node crypto tests independently decrypt EVRY v1 output and check authentication failures. The browser suite reported existing PDF standard-font and Node color-environment warnings.

Chromium checks covered all five tools at 360, 768, 1,280 and 1,700 CSS px in Light and Dark. All 40 viewport and theme combinations had no document horizontal overflow. The score placeholder fit at all eight sizes and themes. Local screenshots are in `test-results/b2p-visual-02` and `test-results/b2p-visual-03`. Mobile touch movement was exercised through Chromium input emulation. Native Safari, Firefox, physical touch devices and manual screen-reader acceptance remain unverified.

## Local utility verification

On Windows with Node.js 26.13.0 and npm 11.20.0, lint, type checking and the production build passed. Vitest passed 359 tests in 36 files. The focused Chromium suite passed 21 tests across desktop, tablet and mobile. The full Chromium suite passed 831 tests with no failures or skips.

Commands were `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` and `npm run test:e2e -- --workers=3 --reporter=dot`. The browser runs used separate output directories under `test-results` to preserve existing evidence. Earlier focused runs exposed ambiguous test locators and an invalid image fixture. These were corrected before the passing runs. Existing PDF standard-font and Node color-environment warnings appeared.

Chromium checks at 360, 768, 1,280 and 1,700 CSS px in Light and Dark found no document horizontal overflow on the five new routes. Caption screenshots are in the local `test-results/b2-visual-20261221-02` directory. Keyboard and accessible-name coverage includes the automated controls. Native Safari, Firefox, physical devices and manual screen-reader acceptance remain unverified.

EVRY v1 tests cross-check Web Crypto output using Node PBKDF2 and AES-GCM, and exercise wrong passwords, altered headers, ciphertext and tags, invalid lengths, versions and Base64. Browser tests cover synthetic file and Unicode text round trips. A single desktop Chromium encryption of 20 MiB took 844 ms from click to download. CDP reported approximately 326 MB of JavaScript heap before and 241 MB after, including test harness input transfer effects. These figures do not measure peak process memory. Mobile memory pressure and independent security review remain unverified.

## Batch 1 layout verification

Chromium layout checks cover Markdown and Stylized Text pane alignment and keyboard navigation and value retention in the handoff and invoice form tabs. The form tabs use the same ribbon styling as the color and unit tools.

Responsive inspection sampled 360, 768, 1,280 and 1,700 px in Light and Dark themes. The side-by-side Markdown boxes had matching top and bottom edges, and the Stylized Text boxes shared their top edge. No horizontal page overflow was measured in the four tools. Narrow layouts stack the panes and wrap the ribbon controls as needed.

Local `npm run lint`, `npm run typecheck`, `npm run test -- --reporter=dot` (353 tests), and `npm run build` passed. The focused layout and form suites passed 48 tests. `npm run test:e2e -- --workers=3 --reporter=dot` passed 810 Chromium tests with no failures or skips. The run emitted PDF.js standard-font and Node color-environment warnings. Native Safari and Firefox and manual screen-reader acceptance remain unverified.

## Batch 1 polishing verification

Local checks cover the Markdown Editor, Stylized Text, Color Picker, Unit Converter and shift handoff generator. The focused Chromium suite exercises keyboard menu navigation, pane synchronization, all style labels, clipboard feedback and handoff printing. The full Chromium suite also covers Notes, Lorem Ipsum Generator and Invoice Generator.

The final local run passed `npm run lint`, `npm run typecheck`, `npm run test -- --reporter=dot` (353 tests in 35 files), and `npm run build`. `npm run test:e2e -- --workers=3 --reporter=dot` passed 804 Chromium tests with no failures or skips. The focused `npm run test:e2e -- tests/batch1.spec.ts tests/batch1-polish.spec.ts --workers=2 --reporter=dot` passed 30 tests before the final foreground contrast adjustment. Earlier focused runs exposed ambiguous test selectors, which were corrected. The full run emitted the existing PDF.js standard-font and Node color-environment warnings.

Responsive inspection sampled 360, 768, 1,280 and 1,800 px in Light and Dark themes. No horizontal page overflow was measured. The Markdown panes stack at narrow widths, ribbons wrap, and the handoff form stacks above its preview. A synthetic five-page Chromium print PDF retained the final line and excluded navigation. Keyboard formatting and undo were checked in Chromium.

Native print dialogs, physical printers, screen readers and native Safari and Firefox remain unverified. Clipboard permission behavior depends on the browser and operating system.

## Version 0.6.0 development verification

Local verification used Node.js 26.13.0 and npm 11.20.0. The package version remains 0.5.0.

- `npm run lint`, `npm run typecheck` and `npm run build` passed.
- `npm run test -- --reporter=dot` passed 353 tests in 35 files.
- `npm run test:e2e -- --workers=3 --reporter=dot` passed 792 Chromium tests with no failures or skips. A prior six-worker run passed 789 and failed three timing-sensitive cases. Those cases passed in a single-worker rerun. An earlier run exposed a stale Notes selector, which was updated to target the rendered note.
- Markdown link validation checked 242 links with no errors. `git diff --check` passed.

The browser checks covered desktop, tablet and mobile layouts. Local Chromium measurements checked both sides of the 1,280 px workspace threshold with expanded and collapsed navigation. No page overflow was observed in the sampled layouts. Downloaded Markdown PDF files opened with pdf-lib, and DOCX archives contained editable text and tables.

Native Safari and Firefox, physical devices, screen readers and document applications remain unverified for these additions. PDF output uses browser-rendered page images and depends on installed font coverage. The run emitted the existing PDF.js standard-font and Node color-environment warnings.

## v0.4.0 release acceptance

M20 is complete under [DD131-B](DESIGN_DECISIONS.md#dd131-b--final-release-readiness), which supersedes DD131-A. Version 0.4.0 is published. See the [deployment record](DEPLOYMENT.md#version-040-publication).

[Candidate CI](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/50149570660) passed for `bc64625dd3312461aaf22b65cbb46c15d9ac5fb0`. Protected preview `dpl_7x218K23BE6xth4uMsVcHazRqjSb` was ready at that revision. Production deployment `dpl_78N2CDsPEsYRtjJQbiDcwew4CAmR` served v0.3.0 at candidate acceptance and is retained for recovery.

The consolidated local and release-candidate regressions passed. Supplemental Firefox and Playwright WebKit checks covered the recorded routes and layouts. Protected-preview safeguards were confirmed. Representative hosted smoke checks covered all fifteen Batch 4 utilities. Hosted English OCR succeeded, PDF output was validated, and Microsoft Word opened both generated DOCX modes. Existing storage, backup and recovery checks covered synthetic data.

The hosted document review requested an export and exercised synthetic import, invalid-backup rejection and note persistence. The downloaded backup was not independently inspected. At that checkpoint, a focused attempt could not authenticate to the protected preview, leaving the worker response CSP and the two-language model and lazy-loading network trace unverified. Source configuration alone does not establish hosted headers. The analytics metadata discrepancy was investigated without identifying a tracking integration or sampled analytics traffic.

Physical desktop and Android devices, native media behavior and permissions, further native-browser acceptance, native screen-reader announcements, exhaustive Word visual fidelity, and in-place production upgrade and rollback remain unverified. Playwright WebKit does not establish native Safari acceptance. Production profiles were not modified.

The final local v0.4.0 metadata and documentation preparation passed lint (11.0 s), typecheck (4.8 s), Vitest (320 tests in 31 files, 5.5 s), the production build (9.6 s), Chromium Playwright (681 tests, 491 s) and `git diff --check`. No tests failed or were skipped. Playwright reported that `NO_COLOR` was ignored because `FORCE_COLOR` was set. Git warned about future LF-to-CRLF conversion of the package files.

The fresh build displayed v0.4.0 and contained all 46 utility routes across twelve categories. The lockfile changed only the two root application version fields. Storage and backup formats remain at version 4.

### Final preview and production verification

The [final develop CI](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/50166141188) passed at `84a088afa55f7108c30aa7fabc1d00479653a217`. Authorized access to protected preview `dpl_9LD5djDwmMfXBvn5K4e77Mu5zLAX` succeeded and anonymous access was denied. Settings displayed 0.4.0, the directory listed 46 utilities across twelve categories, and representative navigation and text processing worked.

[PR #9](https://github.com/hectordoesgorug/BPOEssentials/pull/9) merged at `9552afa4875919fbbf9d6f8568bbd8c9e30d6f38`. The committed trees matched and [main CI](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/50172833738) passed. The staged production deployment passed authorized smoke checks for OCR and PDF conversion and export. Sampled responses showed the ordinary document and dedicated media permission policies, and the OCR worker CSP allowed WebAssembly. No processing errors or CSP violations were observed in the sampled workflows.

After promotion, the public domain returned HTTP 200 and displayed v0.4.0 from `dpl_7BLZYa9p8piV4ctW8t8CPEmZ1KsJ`. The [release](https://github.com/hectordoesgorug/BPOEssentials/releases/tag/v0.4.0) and annotated tag were verified. Complete OCR model tracing and independent hosted backup inspection remain unverified, along with the other DD131-B limitations.

## v0.4.0-rc.1 release readiness

The consolidated local audit ran on Windows against `d4433b4668ee558588dfe92e7dd1edf32d14c656` at 0.4.0-dev.1. Lint, typecheck, production build and `git diff --check` passed. Vitest passed 320 tests across 31 files and Chromium passed 681 cases across desktop, tablet and mobile. Supplemental Firefox and Playwright WebKit layout checks passed 32 combinations each across seven routes, two widths and two color schemes. `npm audit --json` reported zero known vulnerabilities at inspection time. A limited credential-pattern scan found no matches in 737 distributed text artifacts. These checks do not establish comprehensive security assurance.

The separate Windows v0.4.0-rc.1 run passed `npm run lint` (9.8 s), `npm run typecheck` (4.1 s), `npm test` (320 tests in 31 files, 5.0 s), `npm run build` (9.2 s), `npm run test:e2e` (681 Chromium cases, 490.5 s) and `git diff --check`. No tests failed or were skipped. Node reported that `NO_COLOR` was ignored because `FORCE_COLOR` was set during Playwright; the build completed without compilation errors. The built Settings page displays the candidate version. Exact protected-preview acceptance, hosted headers and worker CSP, hosted OCR loading and network behavior, native browsers, physical media devices and permissions, manual screen-reader acceptance, candidate-level Microsoft Word validation and applicable hosted recovery checks remain pending. Playwright WebKit does not establish native Safari acceptance.

## Interface and PDF assessment checks

Check category accents and clock status colors in both themes. Verify overtime totals, resize presets and alignment, image clearing during processing, per-file target handling, rename ZIP bytes and JSON actions at desktop and mobile widths.

The [navigation assessment](BATCH_3_SPEC.md#pdf-admission-preview-and-export-dd076-dd082) uses synthetic PDFs only. Compare rendered pixels, selectable text, page operators, geometry and rotation. Reopen reconstructed output with full admission and verify rejection of prohibited content and visible link variants. Production navigation removal remains disabled.

Local Windows verification passed `npm run lint`, `npm run typecheck`, `npm test` (259 tests in 22 files), `npm run build` and `npm run test:e2e -- --workers=3 --reporter=dot` (456 Chromium cases across desktop, tablet and mobile). No cases were skipped in the final run. The focused interface suite passed 24 cases. Chromium screenshots were reviewed at 1280 and 360 pixels in Light and Dark. Physical devices, native Safari and assistive technology were not checked for these refinements.

## PDF compatibility and final interface checks

Exercise stable duplicate-file exclusion, recalculated ZIP entries, consent before PDF navigation removal, and rejection of visible annotations and prohibited content. Test structurally valid and misleading C2PA fixtures for raster-only admission. Verify Clear and page-control alignment at desktop, tablet and mobile widths. Compare rendered pixels and selectable text before and after reconstruction.

Local Windows verification passed `npm run lint`, `npm run typecheck`, `npm test` (262 tests in 23 files), `npm run build` and `npm run test:e2e -- --workers=3 --reporter=dot` (471 Chromium cases across desktop, tablet and mobile).

Two supplied PDFs passed the raster pipeline at 72 DPI on representative first, middle and last pages. At that checkpoint, one contained a recognized Content Credentials manifest and remained blocked for writes. The other was reconstructed with consent. Its three sampled raster pages matched pixel for pixel and all 28 pages matched in extracted text. Source hashes remained unchanged. These checks do not authenticate credentials or establish preservation for arbitrary PDFs.

## Local utility refinement checks

Exercise category expansion and custom template search, additional overtime in both threshold modes, overlap validation, earnings and invoice import. Clear a populated invoice during preview preparation and confirm that the Work Hours session remains available. Check metric card sizing at desktop and mobile widths.

Test PNG transparency, JPEG background compositing, explicit format changes and target-missed consent. Verify preset dimensions and manual edits, compact caption limits, hashtag saving, progressive font requests and filtering, and keyboard navigation for segmented selectors.

Test rename tokens, ordering, sanitization, collisions, input limits and byte-identical downloads and ZIP entries. Reopen PDF copies with simple web links and reject unsafe schemes, internal destinations, unsupported annotations, scripts, forms, attachments and signed modifications. Exercise the 32 MiB decoded budget with shared and distinct streams. Inspect affected screens in Light and Dark at desktop and mobile widths.

Local verification passed lint, typecheck, 256 Vitest tests, the production build and 432 Chromium tests across desktop, tablet and mobile. After a template-selection adjustment, the build and all 15 focused template, compression, font and renamer browser cases passed again. Desktop and mobile layouts were inspected in Light and Dark using Chromium. The original reported PDF and image files remain unavailable for exact reproduction. Physical devices and native Safari were not tested.

**Status:** [Utility polishing verification](#utility-polishing-verification) and [interface refinement verification](#interface-refinement-verification) cover the 0.3.0-rc.1 working tree. [Local candidate verification](#batch-3-local-candidate) and [public verification](#hosted-verification-and-acceptance-for-021) record earlier checks. DD041 and DD058 apply to earlier releases only.

## Utility polishing verification

On Windows, `npm run lint`, `npm run typecheck`, `npm test` and `npm run build` passed. Vitest passed 250 tests across 20 files. The full Chromium `npm run test:e2e -- --workers=3` passed 414 tests across desktop, tablet and mobile. The focused polishing suite passed 15 tests after adding an independent merge-output ordering check.

Unit tests cover restricted note markers, subject validation and backup round trips, work-hour import rounding and overtime, and synthetic PDF admission. PDF fixtures distinguish static annotations and navigation from scripts, forms and attachments. Shared decoded streams count once and distinct streams beyond 32 MiB fail.

Browser checks cover note preview and reload, independent metric cards, session-only invoice imports, currency resolution, stale results and merger ordering and clearing. Firefox and WebKit smoke checks passed for Work Hours and metrics. Desktop and mobile layouts were inspected in Light and Dark. Physical devices and native Safari remain unverified. Original owner-reported PDF failures remain pending reproduction with nonconfidential samples.

## Interface refinement verification

On Windows, the 0.3.0-rc.1 working tree passed `npm run lint`, `npm run typecheck`, `npm test` (244 tests) and `npm run build`. The full `npm run test:e2e` Chromium run passed 399 tests across desktop, tablet and mobile. Focused desktop Firefox and WebKit runs passed 9 tests each. A final selector change was checked with the checklist test on all three Chromium viewports.

Earlier Chromium runs had 15 failures from outdated selectors and expectations, then one intermittent Notes storage-abort failure. The focused Notes rerun and subsequent full runs passed. The first focused WebKit run had one ambiguous checklist selector; the corrected run passed. A later Chromium run was stopped before completion to rebuild after restoring Caption Formatter details.

Inspected desktop and mobile layouts in Light and Dark with synthetic data, including the timetable, calendar, results and checklist controls. Physical devices, native Safari, spoken assistive technology, hosted preview and CI acceptance remain unverified. Playwright WebKit is not native Safari.

## Batch 3 local candidate

On Windows with Node.js 26.13.0 and npm 11.20.0, lint, type checking, 213 Vitest cases and the production build passed. All 318 Chromium cases passed after the PDF fix, including direct loading and refresh of all 30 tools. The production dependency audit reported zero vulnerabilities. The focused Batch 3 suite passed in Chromium (24 across three viewports), Playwright Firefox (8 desktop with the WebP preference below) and WebKit (8 desktop). Earlier independent reopening results below still apply to unchanged outputs.

- The 16 MP source guard previously missed a 4,001 × 4,000 black image with an indirect subtype. The resulting PNG was entirely white. The rebuilt converter rejected both direct and indirect variants before rendering. Unit coverage also checks inline images inside an indirectly typed Form. The desktop splitter admitted 300 pages and rejected 301.
- Chromium verified 100 ZIP entries byte for byte, cancelled a resize, then resized 6,000 × 4,000 to 3,000 × 2,000 and rejected 6,001 × 4,000. The worker terminated and the download URL was revoked. The sampled requests stayed on origin under production CSP. Synthetic filename and preview markers were absent from localStorage and the exported backup.
- A synthetic 10 MiB v2 database migrated with 53 notes and their revisions intact. One byte over budget left v2 and all 53 notes intact. Tests covered blocked upgrades, a rejected v2 open after migration, v1 and v2 imports, v3 restore and the 12 MiB import boundary.
- Installed Chrome 159 and Edge 159 saved WebP matching the ZIP entry and exported a scan to PNG. Default Playwright Firefox 162 saved ZIP but emitted no download event for either direct WebP or a plain download link. This points to browser handling. Native Firefox still needs a default-settings check.

## Batch 3 candidate checklist

Use a fresh profile and the [synthetic fixtures](../tests/fixtures/batch3/). Record build, OS, browser version and actual results, including unavailable checks. Run the workflow once on physical Android Chrome (preferably Poco X6). On native macOS and physical iOS Safari where available, prioritize file selection, downloads, PDF previews and touch or keyboard placement. On native Firefox keep default settings and record whether direct WebP saves, opens or fails, then extract the ZIP.

1. Check the Settings version, find tools via search and the menu, favorite one and return via Recently Used. Check focus, spoken errors, narrow layout and rotation. Cancel a batch, retry and watch for freezes or reloads.
2. Rename two files to colliding names and extract the ZIP. Compress `alpha.webp`, resize `alpha.png` to 50% (40 × 24) and convert `o6.jpg` to upright PNG. Check that `animated.png` gives an error.
3. Compare fonts with accented text and open a license. Sample a pixel in Color Analysis and reopen the exported palette.
4. Merge `office-a.pdf` with `scan.pdf`, split pages 2–3, place a synthetic signature on rotated page 2 of the original and render the scan to PNG. Reopen each file and compare order, placement and visible content. Check rejection of `protected.pdf`.
5. Preview and download an invoice with accented names, quantity 2, unit price 1.2575 and 10% tax. Expect PHP 2.77. Reload and verify files, signature, invoice and custom text are gone. Check a v4 backup for temporary content and restore only in the isolated profile.
6. On the protected preview, verify access protection, commit and version, direct route refresh, response headers, local fonts, worker and decoder requests. Use `scan-jpx.pdf` to exercise decoding. Check for CSP errors, external requests or uploaded content and confirm public production still shows v0.2.1.

## Local release preparation for 0.1.0

The local run on 2026-12-14 used the existing Windows installation with Node.js 26.13.0 and npm 11.20.0. No dependency versions changed.

| Command | Result |
| --- | --- |
| `npm.cmd run lint` and `npm.cmd run typecheck` | Both passed |
| `npm.cmd test` | 170 passed in 9 files |
| `npm.cmd run build` | Next.js 16.5.1 generated 16 static pages, including all nine tool routes |
| `npm.cmd run test:e2e -- --reporter=dot` with `TEST_BROWSER=chromium` | 234 passed across desktop, tablet and mobile viewports in 1.9 minutes |
| `npm.cmd audit` | 0 reported vulnerabilities |

Neither test suite recorded failures or skips. Node warned during Playwright that `FORCE_COLOR` overrides `NO_COLOR`. The warning concerns console formatting. The [three release CI runs](DEPLOYMENT.md#first-public-release) passed.

## Public production inspection

On December 14, 2026, anonymous GET requests to [the permanent domain](https://bpo-essentials.vercel.app/) verified the published 0.1.0 site. HTTP redirected to HTTPS with 308. HTTPS returned 200 for Home, Settings and Licenses. Both license anchors were present.

- All nine sampled HTTPS responses carried one matching value each for Content-Security-Policy, X-Content-Type-Options, Referrer-Policy, X-Frame-Options and Permissions-Policy from [next.config.ts](../next.config.ts).
- The sampled script, stylesheet, SVG mark and notice file returned 200 with `application/javascript`, `text/css`, `image/svg+xml` and `text/plain` respectively. The application documents used `text/html`.
- A synthetic unknown route returned the branded HTML page with HTTP 404. The sampled script contained no source map reference. Its adjacent `.js.map` request returned 403. This verifies denial of public access to that sample only.

The [deployment record](DEPLOYMENT.md#first-public-release) documents the Vercel API discrepancy. This inspection did not rerun the functional suite or device acceptance.

## Approved test tooling (DD003)

Use the [pinned runtime](DEVELOPMENT_GUIDELINES.md#prerequisites-and-setup) from the repository root. On Windows, run

```sh
npm ci
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium --only-shell
npm run test:e2e
```

On Ubuntu CI, use `npx playwright install --with-deps --only-shell chromium` for system libraries and the headless shell.

Vitest checks Tailwind class overrides, registry metadata, unique IDs and routes, availability, grouping and search. Test-only fixtures render populated categories and links, including an uppercase keyword match for Case Converter.

Unit tests also cover schema validation, empty selections, corrupt and future legacy records, revision and history comparisons, reset defaults, favorite controls, visit ordering and limits, and backup round trips. Fixtures supply available tools without changing the production registry.

Playwright starts the production server on 127.0.0.1:3100. Keep the port free and rebuild before testing changes. Chromium runs at 1280×800, 768×1024 and 360×740. Coverage includes branding, version, empty states, search, direct routes, refresh, history, navigation, keyboard focus, drawer dismissal, overflow, 404 recovery and browser errors. Appearance checks cover device changes, explicit overrides, navigation, reload and browser storage. Review the artwork, contrast and keyboard experience separately before acceptance.

Chromium uses isolated profiles and synthetic data to test export contents, restore and cancellation, malformed and oversized files, confirmed clearing, unrelated keys and changes from another tab. Simulated blocked storage, quota and removal errors check recovery paths. Real browser quotas, private browsing policies and interactions with released tools still need separate testing.

### Interface regressions in 0.0.9

[Interface checks](../tests/interface.spec.ts) cover page titles on direct load and refresh, client navigation and browser history. Exercise first, middle, last and only removals on Favorites and World Clock. Include cross-tab removal, failed writes, focus moved during a held transaction, navigation, an empty filter result and tall confirmation dialogs.

Compare the header and workspace at 320, 360, 390, 640, 768, 1024, 1280 and 1920 CSS pixels with normal and doubled root text. Check both the page and its controls. Verify the drawer, visible keyboard focus and reserved status space during delayed initialization, a held update and failure. Check native browser zoom separately from viewport resizing and root font changes.

Compare the saved theme attribute change with first contentful paint over repeated reloads using an opposing system appearance. Record negative offsets as changes before paint. These measurements do not establish how long a flash was visible. Check the live system preference, unavailable storage, recovery and keyboard access while loading.

### Transactional preferences in 0.0.8

[Concurrency tests](../tests/preferences.spec.ts) hold a native read/write transaction open with a chain of requests while initiating edits in other tabs. Release the transaction once the intended operations are pending. Check both tabs and independent reads for unique favorites, competing appearance choices, concurrent visits, city additions, format changes and last-slot contention. Queue ordinary edits before and after restore and reset. Reject stale history confirmation while preserving unrelated edits. Abort after a successful put to verify that only transaction completion counts.

[Migration and lifecycle tests](../tests/migration.spec.ts) exercise simultaneous initialization, retained legacy values, blocked or interrupted storage, incompatible records, confirmed cleanup, notification fallback, rapid selections and version changes. Dismiss a real departure prompt during a held write and verify the listener is removed after completion. Force closure separately and accept only an intact previous or committed record. Check revision-only notifications and export contents.

The appearance and backup regression checks the saved Dark and Light choices through independent IndexedDB reads before each hard navigation. Keep destination appearance, workspace defaults, synthetic content checks and backup assertions. Use the mobile, desktop and tablet projects and repeat with two workers. Keep future, mixed and equal timestamp histories in event order.

## World Clock

Fixed instants cover the four default cities, midnight, noon, day boundaries, date rollover, seasonal offsets and fractional hours. Vitest and Chromium check all 30 zones. Chromium exercises filtering, the 20-city limit, empty selections, restored order and format, reset, failed writes and cross-tab changes. A simulated unsupported zone checks the per-city fallback. A controlled clock and visibility event exercise resumption and an interval check covers navigation away. Real device suspension still needs review.

## Text tools

Vitest covers the [transformation conventions](BATCH_1_SPEC.md), including code points, sentence boundaries, mixed line endings, multiline cleanup, caption presets, hashtag normalization, deterministic sorting, separators and unchanged input when no operations are selected. Chromium exercises actual routes, card and workspace stars, visit ordering, search, stale output, keyboard controls, permitted clipboard writes and simulated denial. A synthetic marker checks observed page requests, console output, URLs, local and session storage and downloaded backups. These checks cover the exercised browser paths only.

### Performance checks

On Windows 11, a repeated ASCII sample with spaces, tabs and line breaks was inserted into the production build in headless Chromium 160.0.8195.19. Timing ran from assigning the textarea value and dispatching input through two animation frames, with an extra frame and button click for cleaning. The repeated lines produced short cleaned output. These single observations include browser layout and are not performance guarantees.

| Input length | Counter | Toggle Case | Default cleaner |
| --- | --- | --- | --- |
| 100,000 | 51 ms | 85 ms | 55 ms |
| 200,000 | 96 ms | 172 ms | 85 ms |
| 500,000 | 216 ms | 438 ms | 199 ms |
| 1,000,000 | 502 ms | 907 ms | 414 ms |

The larger samples were measured before adding the 200,000 UTF-16 unit safeguard. At the limit, verify that the text is accepted. Above it, verify that the previous value remains intact and the warning is visible. See [device acceptance](#protected-preview-and-device-acceptance) for the subsequent phone checks.

In 0.0.5, the same two-frame measurement at 200,000 UTF-16 units used repeated multiline captions with blank lines and descending numbered tags with sorting enabled. Both editors accepted the full input. Chromium rejected 200,001 units without replacing the prior text.

| Chromium viewport | Preserve paragraph spacing | Sorted hashtags |
| --- | --- | --- |
| 1280×800 | 189 ms | 71 ms |
| 768×1024 | 226 ms | 83 ms |
| 360×740 | 161 ms | 88 ms |

These are single Windows desktop measurements with viewport emulation. These runs did not measure physical mobile performance.

### Developer tools in 0.0.6

Vitest checks JSON syntax, original lexemes and escapes, duplicate keys, all indent choices and exact limits. Converter cases cover canonical padding, pad bits, malformed Unicode, a leading byte-order mark, native URI delimiters and single-pass decoding. Chromium exercises explicit actions, live updates, stale output, reset, oversized edits, clipboard success and simulated denial. Synthetic markers cover developer inputs, encoded data and an unused test hostname across storage, backups, page requests, URLs and console messages.

The production build ran in Chromium headless shell 160.0.8195.19 on Windows 11. Each observation includes two animation frames after dispatching an edit for live conversion or clicking the JSON action with the source already loaded. Lengths are UTF-16 units. Times are milliseconds.

| Operation | Input | Output | Desktop | Tablet | Mobile |
| --- | ---: | ---: | ---: | ---: | ---: |
| Format numeric array, two spaces | 199,999 | 299,999 | 244 | 245 | 254 |
| Format numeric array, four spaces | 142,859 | 500,000 | 554 | 645 | 647 |
| Format above output limit | 199,999 | Rejected | 36 | 43 | 48 |
| Minify compact array | 199,999 | 199,999 | 50 | 83 | 100 |
| Format 128 nested arrays, four spaces | 257 | 66,049 | 33 | 35 | 33 |
| Encode Base64 | 200,000 | 800,000 | 229 | 299 | 314 |
| Decode Base64 | 200,000 | 150,000 | 54 | 86 | 71 |
| Encode URI component | 200,000 | 1,800,000 | 335 | 373 | 370 |
| Decode complete URI | 200,000 | 100,000 | 50 | 39 | 43 |

Four-space indentation expanded 257 units to 66,049 at depth 128. The depth bound limits this growth and caps indentation at 512 spaces per line. A separate 500,000-unit ceiling bounds wide arrays as well. Rendering that much multiline output already took over half a second. Depth 129 and output length 500,001 produced no partial result. Live encoding used repeated three-byte characters to exercise maximum expansion. These are single measurements at emulated viewport sizes. Recheck large pastes on physical devices.

## Distribution verification for 0.0.10

Windows 11 Home build 26300, Node.js 26.13.0, Playwright 1.66.0. Use the production build. The default engine is Chromium. With separately approved Firefox and WebKit binaries installed (`npx.cmd playwright install firefox webkit`), select an engine in PowerShell.

```powershell
$env:TEST_BROWSER = "firefox"
npm.cmd run test:e2e -- --timeout=45000 --workers=3
$env:TEST_BROWSER = "webkit"
npm.cmd run test:e2e -- --timeout=45000 --workers=3
Remove-Item Env:TEST_BROWSER
npm.cmd run test:e2e -- --workers=4
```

Each full run exercises 1280×800, 768×1024 and 360×740. Firefox uses viewport dimensions without mobile emulation. Clipboard readback uses the Firefox test profile preference or browser-specific permission grants within isolated contexts. Test ordinary browser permission prompts separately. For installed channels use the Chromium configuration at 1280×800 with `channel` set to `chrome` or `msedge`. Run distribution, interface, migration, preferences, clock, local-data and the appearance and backup case in text-tools.

The first Firefox desktop pass had 75 passes and two failures. One browser closed during resizing. Reload also restored stale enabled states during delayed loading. Verify disabled controls through initialization. The first WebKit pass had 63 passes and 14 failures involving clipboard permissions, early interaction, missing-page observation and focus return. The next had 76 passes and one World Clock failure. Wait for hydration and the enabled Add City button before pressing Enter. A full WebKit run passed 229 checks but skipped over Home on Tab in the tablet and mobile drawer, failing two checks. Explicit zero tab indices preserve natural order for navigation and notice links. Check Tab from Close to Home and from Clear All Data through the three About links. Keep all persistence assertions and departure tests.

| Environment | Coverage | Result |
| --- | --- | --- |
| Chromium 160.0.8195.19 | Full suite at three sizes | 231 passed |
| Chrome 158.0.8127.109 | Installed, desktop integration | 55 passed |
| Edge 159.0.4402.55 | Installed, desktop integration | 55 passed |
| Playwright Firefox 162.0 | Full suite at three sizes, then focused navigation and distribution checks after final link changes | 231 passed, then 9 passed |
| Playwright WebKit 27.2 | Full suite at three sizes | 231 passed |
| Native Safari on macOS | No native environment | Blocked |
| Android Chrome on Poco X6 | No USB ADB transport during automation | Later passed owner acceptance |
| iOS Safari | No iOS device available | Blocked |

170 Vitest passes plus 803 browser passes in the matrix and 9 subsequent focused Firefox passes. No failed or skipped checks in these successful runs. The complete Firefox run preceded the last link traversal change. The focused run verified that change at all three sizes.

### Navigation readiness

At `774196a`, Firefox passed 230 tests and failed one tablet check. Enter on Open navigation left the drawer closed. Ten isolated repetitions passed. The trace did not establish the cause. With scripts held back, both instrumented attempts delivered the click before React attached its handler. Neither called `showModal()`. The initial route effect ran later on an already closed drawer.

Check the server-rendered toggles with JavaScript disabled. With scripts enabled, wait for the visible toggle to become enabled, then press Enter. Verify focus on Close navigation, Tab to Home, Escape back to the opener and closure at desktop width. Navigation must remain usable while IndexedDB is still opening.

After the correction, both delayed-script Firefox checks started with a disabled button and opened the drawer on Enter once enabled. The keyboard test passed five tablet repetitions with one worker and five repetitions per viewport with three workers. The full Firefox and Chromium suites each passed 234 tests, including the new initial-state check at three sizes. WebKit passed all 24 cases in `tests/home.spec.ts`. These local runs had no failures or skips.

### Desktop performance in 0.0.10

Windows 11, Core i5-10300H, headless Chromium 160.0.8195.19, 1280×800, local production build. Three repetitions per case. Times show median / worst milliseconds from a synthetic input event through two animation frames, including an additional click and two frames for Clean Text and Format. Inputs used repeated multiline ASCII, descending tags, numeric JSON arrays or repeated 界. Frame timing includes layout and scheduling. It does not isolate computation or physical display latency.

| Tool | Ordinary units | Large units | Ordinary ms | Large ms | Large result units | Large clear ms |
| --- | --- | --- | --- | --- | --- | --- |
| word-character-counter | 1000 | 200000 | 32 / 33 | 150 / 167 | counts | 34 / 35 |
| case-converter | 1000 | 200000 | 32 / 33 | 253 / 318 | 200000 | 33 / 48 |
| text-cleaner | 1000 | 200000 | 66 / 68 | 150 / 167 | 28 | 33 / 34 |
| caption-formatter | 1000 | 200000 | 33 / 34 | 286 / 300 | 199999 | 34 / 50 |
| hashtag-organizer | 1000 | 200000 | 33 / 34 | 67 / 79 | 199999 | 33 / 33 |
| json-formatter-validator | 997 | 199999 | 67 / 68 | 284 / 334 | 299999 | 34 / 50 |
| base64-encoder-decoder | 1000 | 200000 | 34 / 56 | 216 / 249 | 800000 | 31 / 32 |
| url-encoder-decoder | 1000 | 200000 | 34 / 34 | 330 / 433 | 1800000 | 26 / 36 |

Base64 at 800,000 units took 33 / 34 ms to scroll, 17 / 17 ms to confirm copy and 197 / 204 ms for a one-unit edit. End reached and readback matched in 3 of 3 runs. URL at 1,800,000 units took 32 / 32 ms to scroll, 18 / 22 ms to confirm copy and 320 / 368 ms for a one-unit edit. End reached and readback matched in 3 of 3 runs.

Twenty city cards updated together. After the first update the six measured intervals were 997, 998, 997, 1014, 996, 998 ms.

Formatting exactly 500,000 output units from 142,868 input units took 598 / 626 ms. One additional digit triggered the output warning with no partial result in 66 / 67 ms. Depth 128 formatted successfully in 66 / 67 ms. Depth 129 returned the limit message in 66 / 66 ms. All ordinary and near-limit editor cases cleared successfully. The very short cleaner result reflects repeated lines.

Large live edits can cause perceptible pauses. Keep the existing limits and processing triggers pending physical measurements. The 800,000 and 1,800,000 figures are expansion bounds. Prioritize URI typing and maximum JSON formatting on phones before deciding whether to optimize.

### Response and notice checks

On 2026-12-14, local `next start` initially identified Next.js and lacked the new policies. Verify HTML, SVG, JavaScript, CSS and plain text types, the [configured headers](ARCHITECTURE.md), missing routes and absence of public browser maps. A local Chromium iframe attempt was blocked. A report-only policy allowing same-origin scripts and styles without inline exceptions recorded eight inline script violations on Settings. No reporting endpoint was used.

Use Tab and Enter on the Settings links. Check the development version, both local texts, source destination and absence of external requests. Chromium showed no horizontal overflow in System, Light or Dark at the three sizes. Narrow forced colors and reduced motion were emulated. Verify native high contrast, OS text scaling and spoken announcements separately. Earlier Narrator evidence covers visible focus only.

Both `npm audit --json` and `npm audit --omit=dev --json` reported zero vulnerabilities on 2026-12-14. Review [Next.js advisories](https://github.com/vercel/next.js/security/advisories) and [React advisories](https://github.com/react/react/security/advisories) again for the candidate. Next.js 16.5.1 is above the 16.4.5 fix for [response injection](https://github.com/vercel/next.js/security/advisories/GHSA-pc58-hwjq-p385) and 16.4.1 fix for [image optimization](https://github.com/vercel/next.js/security/advisories/GHSA-2464-fhr4-w9xw). The [RSC advisory](https://github.com/react/react/security/advisories/GHSA-xqc2-xf4c-x3h3) lists 19.3.1 among fixed server packages. The installed React version alone cannot establish the status of Next's bundled canary. Its upstream history includes the [mainline transport change](https://github.com/react/react/pull/37846) corresponding to the [stable change](https://github.com/react/react/pull/37845). Recheck the server artifact before release.

### Protected preview and device acceptance

On the [protected 0.0.10 preview](DEPLOYMENT.md#hosted-evidence) at `079f191`, all nine tools passed representative checks in Windows Chrome 158.0.8127.109. Search, navigation, preference persistence, backup export, cancelled and confirmed restoration, invalid backup rejection and transient editor clearing passed. The backup and sampled URLs contained no test marker. Settled URL and Base64 transformations produced no new observed requests. This sample did not cover all network traffic or provider logs.

The inspected HTML, CSS, cached JavaScript and missing-page responses matched the configured security headers. No duplicates or overrides were observed. The missing route returned the branded 404 page and a sampled script map returned 404.

The owner reported all nine acceptance categories passed on a physical Poco X6 running Android 16, including large inputs and outputs, clipboard use, accessibility and visual review. No defects were reported. Chrome version and quantitative timings were not recorded. Native Safari on macOS and iOS remains untested under [DD041](DESIGN_DECISIONS.md#dd041--first-release-verification-limitations).

At a narrow automated viewport, maximum URI and JSON copies showed the clipboard warning. In an ordinary narrow Chrome window, the app confirmed both copies (1,800,000 URI units and 500,000 formatted JSON units). Exact native clipboard readback at those sizes remains unverified. The automation interference remains unexplained. No application change was justified.

### Native browser retest procedure

For future checks, use current stable Chrome on the Poco X6, Safari on an iPhone and Safari on macOS. Record device, OS, browser version, exact revision, secure origin, orientation, steps, outcomes, redacted screenshots and timings. Use a fresh test profile or private session and synthetic data only. Private sessions can lose data on closure. Use an isolated regular profile for restart persistence.

1. Open Home, search and visit all nine tools. On phones scroll, rotate, open and dismiss the drawer, focus fields with the keyboard visible and try Back, Forward and reload. Verify reachable controls, correct titles, focus return and no clipped content.
2. Count and convert `Team 42`, clean repeated spaces, format a multiline caption and deduplicate `#one #one`. Format `{"a":1}`, reject malformed JSON and round-trip `界 +` in Base64 and URL tools. Check copy by pasting into a blank test field. Check denial feedback where possible. Reload to verify temporary text is absent.
3. Favorite a tool, select Dark, add Kathmandu and choose 24-hour time. Wait for completion, reload and verify all selections and visit order. Test a second tab and 20 clocks after backgrounding. Check loading, pending and failure messages with TalkBack or VoiceOver. Test larger OS text and reduced motion.
4. Export a version 1 backup to Files or Downloads. Change appearance, cancel restore, confirm restore and try malformed JSON. Expect no change on cancellation or invalid input and full replacement on confirmation. Confirm no editor content in the file.
5. Repeat the desktop timing cases three times, including long-output scroll, copy, edit and clear. Record median, worst delay, blocked interaction, crashes or keyboard issues. Confirm 200,001 units leave the previous input intact. Report any unavailable workflow separately.

## Continuous integration (DD008)

The [workflow](../.github/workflows/ci.yml) runs these checks on Ubuntu for pushes and pull requests targeting develop or main. It cancels superseded runs on the same ref and retains failed Playwright traces for seven days. [Initial hosted checks passed](DEPLOYMENT.md). Each new revision needs its own CI result. The verified DD040 ruleset requires the GitHub Actions `checks` job on `main`. CI results support, but do not replace, preview acceptance and production release approval.

## First-release gate (DD007)

The first public release covered the shared foundation and all nine Batch 1 tools. For future releases, verify the affected acceptance criteria, production build, privacy, accessibility and responsive layouts before seeking approval for the exact staged candidate.

## Foundation acceptance cases

See [Foundation specification](FOUNDATION_SPEC.md) for navigation, theme, IndexedDB, migration, backup and reset acceptance cases. Verify a single-record full replacement, failed writes preserving the previous record, confirmation cancellation, no mutation of unrelated storage keys and exclusion of temporary content. Verify separate Favorites and Recently Used views, responsive navigation and original branding across themes.

## Batch 1 tool acceptance cases

See [Batch 1 specifications](BATCH_1_SPEC.md) for tool-specific inputs, outputs, processing triggers and acceptance cases. DD019–DD027 cover all nine approved first-release tools: extended text statistics, seven case transformations, selectable text cleaning, customizable world clocks, caption presets, hashtag organization, extended JSON formatting, UTF-8 Base64 and component/complete URI transformation. Verify original input preservation, Unicode and whitespace behavior, explicit copy actions and temporary-only text content. For World Clock, verify current-instant conversion, daylight-saving changes, date rollover, fractional offsets, background-tab resumption, unsupported zones, persisted city/format preferences and backup coverage. For JSON, verify token preservation, large numbers, duplicate object members, valid top-level values and syntax errors. For Base64 and URI tools, verify Unicode round trips, malformed data rejection, correct encoding semantics, original input preservation and absence of network requests.

## Proposed coverage

| Area | Verification |
| --- | --- |
| Tool logic | Unit tests for valid, invalid, boundary and precision cases; documented expected values |
| Interface | Input validation, tool-specific automatic or explicit processing triggers, reset behavior, keyboard navigation, copy/export where applicable |
| Persistence | Approved local storage, reload/reset/deletion, versioned JSON export, validated full-replacement restore, malformed and incompatible backup rejection, failed writes and preservation of existing/unrelated data; verify temporary content is excluded; test quota errors and migrations where relevant |
| Time calculations | Time zones, daylight saving transitions, overnight shifts and date boundaries where relevant |
| Compensation/metrics | Explicit formulas, units, rounding, assumptions and independently checked sample cases |
| Responsive design | Desktop and mobile viewport checks; collapsible navigation, usable workspace and unobstructed controls |
| Navigation | Registry ID and route uniqueness/consistency, standard categorized homepage without personalized sections, case-insensitive search of names/descriptions/categories/keywords, direct tool URLs, refresh, back/forward, favorites and recents outside the homepage, and absence of unfinished tools from production discovery |
| Accessibility | Semantic controls, focus, contrast, labels, keyboard operation and reduced-motion support |
| Visual consistency | Light, Dark and System themes, theme persistence, readable spacing, component states and contrast across themes |
| Security and privacy | No exposed secrets, unnecessary collection, application analytics or telemetry, unapproved external transmission, sensitive content in logs/URLs, automatic clipboard monitoring or unsafe handling of untrusted inputs |
| Browser compatibility | Current stable Chrome, Edge, Firefox and Safari including relevant mobile browsers; feature availability, disclosed limitations and graceful degradation |
| Deployment | Build verification, preview smoke tests, consistent version metadata and production release checks; offline/PWA tests deferred until that milestone |

Initial automated smoke coverage focuses on Chromium, expanding Firefox and WebKit coverage as appropriate. Record actual browser/platform versions and verification gaps; Playwright WebKit does not establish actual Safari verification. See [Batch 1](BATCH_1_SPEC.md) and [Batch 2](BATCH_2_SPEC.md) for utility acceptance cases. Record actual test results, environment, commit and limitations; do not mark unexecuted checks as passed.

## Post-release lifecycle checks

[PR #4](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49436870631) timed out on Clear Recently Used on desktop and mobile. The second attempt passed without source changes. The [synchronization run](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49439727952) failed on desktop navigation focus and tablet Clear All Data. Each failed attempt passed 280 of 282 Chromium tests.

- **Navigation.** After resizing from 1920 to 320 pixels, Enter could open the drawer before the browser delivered the narrow-layout change. The listener then closed it. It now closes the drawer only when the desktop query matches. Local diagnostics reproduced this sequence. The hosted trace did not establish its precise event order. M7-F014 concerned activation before hydration attached the handler. The [readiness safeguard](#navigation-readiness) remains in place.
- **Confirmations.** Escape could queue a close event that cleared the next confirmation's state, leaving an open dialog without its warning or named action. The close handler now ignores events while the dialog is open. This also protects Restore backup, which uses the same dialog.

The regression tests combine keyboard interaction with deliberately late change and close events. Check drawer focus, Escape, reopening and desktop closure. For Clear Recently Used, Clear All Data and Restore backup, check the warning, accessible action, unchanged storage after cancellation, confirmed result and focus recovery using synthetic data.

Local Chromium results across desktop, tablet and mobile, before and after the fixes on `c6e8723` (passes per run):

| Exercise | Baseline | Corrected |
| --- | ---: | ---: |
| Original two tests, five repetitions per viewport | 30/30 | 30/30 |
| Immediate navigation | 10/45 | 45/45 |
| Immediate Clear Recently Used reopening | 6/30 | 30/30 |
| Immediate Clear All Data reopening | 5/30 | 30/30 |
| Same interactions after two animation frames | 105/105 | 105/105 |

Across 240 executions per run, failures fell from 84 to zero. The same probe recorded 82 late events after correction (31 navigation, 25 Recently Used and 26 Clear All Data). All passed. The two-frame wait applied only to the comparison arm.

Local verification on 2026-12-15 used a fresh production build. Lint, type checking and all 202 Vitest tests passed. The four new cases added 12 Chromium executions across three viewports. All 12 passed separately and the full Chromium suite passed 294/294. The two original tests and four new cases passed across all three viewports in Firefox (18/18) and WebKit (18/18). No failures, skips or retries occurred in these local runs.

[Hosted correction CI](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49448908756) passed on `develop` at `981bb50` before the version change. Lint, type checking, 202 Vitest tests, the production build and 294 Chromium tests passed. DD058 remains unchanged.

### Local 0.2.1 verification

On December 15, 2026, the prepared patch passed lint, type checking, 202 Vitest tests, a production build and all 294 Chromium tests. The local build displayed `v0.2.1` and listed 19 distinct utilities across seven categories.

### Hosted verification and acceptance for 0.2.1

After the correction run above, [versioned development CI](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49450570733) and [PR #5 checks](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49453169348) passed for `1b1ad9c`. [Post-merge CI](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49457048132) passed on `main` at `6acbe25`. The 240 diagnostic executions above were local.

Manual browser acceptance and targeted preview checks were separate from hosted regression tests. The protected preview admitted authenticated access and redirected anonymous requests to sign-in. Live Chrome checks confirmed drawer focus, Escape focus restoration and closure at desktop width. Isolated Chromium used the preview's Settings page and assets with synthetic data. Both clear confirmations retained their warnings and actions after immediate reopening, and cancellation preserved storage.

Staged production and public browser acceptance passed. After [manual promotion](DEPLOYMENT.md#patch-021-publication), the public site served v0.2.1 with 19 utilities across seven categories. All six [DD058 limitations](DESIGN_DECISIONS.md#dd058--release-acceptance-limitations) remain in effect.

## Final 0.2.0 verification

The published version differs from 0.2.0-rc.1 at `8dfa6bf` only in version metadata and documentation. The application reads its version from package.json. The candidate's [migration, rollback and capacity measurements](#migration-and-capacity) still apply. No application code, tests, security policies, dependencies or storage formats changed.

Local checks ran on 2026-12-15 on Windows 11 with Node.js 26.13.0 and npm 11.20.0. All suites finished without failures or skips.

| Command | Result |
| --- | --- |
| `npm.cmd run lint` and `npm.cmd run typecheck` | Both passed |
| `npm.cmd test` | 202 tests passed in 14 files |
| `npm.cmd run build` | Generated 26 static pages, including all 19 utility routes |
| `npm.cmd run test:e2e -- --reporter=dot --output=test-results/final-020` | 282 Chromium tests passed across desktop, tablet and mobile layouts |
| `git diff --check` | Passed |

The directory and Settings displayed v0.2.0. The regression suite covered production response headers, transient data handling, storage upgrades, backups and all 19 utilities. Package comparison confirmed version-only changes in the manifest and lockfile. Local Markdown links and section references resolved.

[Post-merge CI](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49413673867) passed on `7193f54`. After manual promotion, public acceptance confirmed anonymous access and representative functionality. The [deployment record](DEPLOYMENT.md#batch-2-publication) identifies the exact revision, hosted runtime and warnings. The public directory returned HTTP 200 with v0.2.0 and 19 distinct tool links. GitHub listed v0.2.0 as the latest published release and its public page returned HTTP 200.

The following candidate results retain their original scope. [DD058](DESIGN_DECISIONS.md#dd058--release-acceptance-limitations) leaves native macOS and iOS Safari, actual calendar import, genuine quota exhaustion, spoken screen-reader output, physical-device suspension and background alerts, and Android functions beyond the visual review unverified.

## Release candidate verification

On 2026-12-15, [CI for 0565bf7](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49355293958) covered the 0.1.1 baseline. The following checks used local Windows 11 builds, Node.js 26.13.0, npm 11.20.0 and disposable profiles. [Candidate CI](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49361940965) subsequently passed for 0.2.0-rc.1 at `8dfa6bf`. See [owner acceptance](#owner-acceptance) for the manual review.

| Candidate command | Local result |
| --- | --- |
| `npm.cmd run lint` and `npm.cmd run typecheck` | Both passed |
| `npm.cmd test` | 202 passed in 14 files |
| `npm.cmd run build` | Generated 26 static pages |
| `npm.cmd run test:e2e -- --reporter=dot --output=test-results/rc-chromium` | 282 Chromium tests passed across desktop, tablet and mobile |
| `npm.cmd run test:e2e -- batch2 upgrade --project desktop --reporter=dot --output=test-results/rc-$env:TEST_BROWSER` | Set `$env:TEST_BROWSER` to `firefox`, then `webkit` in separate runs. Firefox 162.0 and WebKit 27.2 passed 16 each. |

No final failures or skips. The Chromium suite exercises the nine existing tools alongside all ten additions, navigation, appearance, storage failures and production headers. Firefox and WebKit coverage focuses on Batch 2 and upgrades. A separate Firefox installation was unavailable.

### Corrections

- Choose New York and London in Meeting Planner on 2026-11-01 at 360 CSS pixels. The flexible start column collapsed to a few characters, and each 01:30 button had the same name. A minimum width and a sticky heading keep the column readable. The buttons include the reference UTC offset. The keyboard regression selects both occurrences and checks the summary, control size and page width. A second 360-pixel screenshot confirmed the result.
- Open Average Handle Time at 1280 pixels. A wrapped label displaced its input because the grid stretched each label. Align fields to the bottom so all four inputs share a baseline. The desktop regression compares their top positions. Both cases passed at all three Chromium viewport sizes in the focused run.

### Migration and capacity

Built the tagged v0.1.0 source (`563ad77`) locally with the existing dependencies and webpack. Switched the responses on one Chromium origin between that build and 0.1.1. The upgrade retained System appearance, a World Clock favorite and visit, five cities in order and 24-hour format. New settings matched defaults and all three collections started empty. Reopening left the database unchanged. After saving a note, returning to 0.1.0 reported unavailable storage. The full database snapshot remained identical through rollback and reopening in 0.1.1. The note was readable. Canceling the v1 restore preserved it. Confirming replacement removed it. The candidate retains the same storage code. See [rollback guidance](DEPLOYMENT.md#database-compatibility-during-rollback).

Single elapsed times in milliseconds on headless Chromium 160.0.8195.19, 1280×720, local 0.1.1 production build. Measured browser automation from action to visible result or storage readiness, including navigation, download readback and the 500 ms autosave delay as applicable. These are observations, not performance targets.

| Synthetic operation | ms |
| --- | ---: |
| Validate initial file with 52 notes of 199,980 ASCII characters each | 1,296 |
| Confirm initial restore | 160 |
| Open Notes with list | 335 |
| Filter to one title | 26 |
| Append one character and await Saved | 912 |
| Open Daily Checklist | 329 |
| Complete one task | 174 |
| Open Communication Templates | 468 |
| Save one custom definition | 325 |
| Export populated backup | 382 |
| Validate exported file | 1,576 |
| Confirm replacement | 286 |

The final serialized payload was 10,409,064 bytes. All 52 notes, one list with its task and one template matched after reimport. Validation took longest. No persistent freeze was observed. Chromium reported the isolated origin quota override but allowed 10,514,432 bytes of IndexedDB usage against a 200,000-byte override. Genuine exhaustion remains unverified. Retain the injected quota tests and [exact byte boundaries](#batch-2-local-verification).

### Interface, privacy and lifecycle

Reviewed desktop and mobile screenshots for all 19 routes with alternating light and dark System settings. At 360, 640 and 1280 CSS pixels with reduced motion, each page had one h1, labeled main form fields and no page overflow. The timetable scrolls internally and names working, sleeping and other periods. Sampled text and focus token pairs against their surfaces ranged from 5.34 to 15.95 to one. Tab moved from the metric selector to Total talk with a 3-pixel outline. Empty calculation produced an alert. Clear All Data focused Cancel and Escape restored focus to the original control. The subsequent manual review covered Chrome zoom and the accessibility tree. Spoken output remains unverified.

Installed headless Chrome 158.0.8127.109 and Edge 159.0.4402.55 displayed the candidate version, sorted and filtered inert notes and passed spelling output to a clipboard stub. Synthetic template and calculator markers were absent from sampled URLs, request bodies, console messages, browser storage and exports. The backup contained timer settings without an active deadline. No dependency or production header changes.

In headless Chromium and Chrome, a one-minute Pomodoro with audio refusal and automatic transitions reached one completion, a running short break and a visible blocked-sound warning after 64 seconds. Opening another tab, requesting minimization and freezing the page did not establish actual suspension. The window reported minimized while document visibility remained visible. Simulated late wake is covered separately. A Node time-zone check retained a completed task through New York’s repeated 01:30 and switches to Los Angeles and Manila, then cleared it once at the next eligible Manila boundary.

Four local planner downloads covered New York and Kathmandu, midnight and both New York clock transitions. A fifth fixture used the same serializer directly for punctuation and Unicode. Independent checks found five distinct UIDs, correct UTC endpoints and durations, CRLF lines within 75 bytes and intact escaped text. No isolated calendar client was available.

## Owner acceptance

On 2026-12-15, the reported desktop review of the protected preview at `8dfa6bf` found 19 tools across seven categories. All ten additions worked during manual testing. The reviewer confirmed Meeting Planner reflow and repeated-time identification, Performance Metrics field alignment, saved templates, checklists and notes after reload, timer continuity across internal navigation and Light, Dark and System appearance. Chrome was inspected at 200% zoom and the accessibility tree was reviewed. No reproducible defect was reported.

Android visual acceptance was satisfactory. [DD058](DESIGN_DECISIONS.md#dd058--release-acceptance-limitations) defers unconfirmed Android functions, native Safari, calendar-client import, actual quota exhaustion, spoken screen-reader checks and physical suspension or background alerts.

### Repeatable acceptance scenarios

Use synthetic data in a disposable profile. These scenarios are a checklist for future runs. The report above records the scope actually confirmed.

- [ ] Convert New York 2026-03-08 02:30 and expect a missing time. On 2026-11-01 choose between 01:30 UTC−04:00 and UTC−05:00. In Meeting Planner select each start by keyboard and compare the summary.
- [ ] Enter 22:00–07:00, 30 unpaid minutes and a 480-minute threshold. Expect 8.5 net hours and 30 minutes overtime. Subtract one working day from Monday 2026-01-05 excluding weekends and January 2. Expect January 1.
- [ ] In Work Hours, compare per-shift 480-minute thresholds with a total-period 2,400-minute threshold across five 9-hour rows; expect 45 hours total, 40 regular and 5 overtime. Check row-order allocation, optional earnings and one-minor-unit rounding, empty-rate hour calculation, invalid rate/multiplier/threshold rejection, formula-like CSV labels, CRLF and explicit download, plus stale-result invalidation after any input edit.
- [ ] Save `Hi {{name}}`, enter Alex and copy “Hi Alex”. Reload and check that only the definition persists. Spell `Aj 2!` and expect `Alfa Juliett [space] Two !`. For NPS enter 2 promoters, 1 passive and 5 detractors. Expect −37.50 points.
- [ ] Create and complete one checklist task. Save, search and export a note. Export a backup, change the note, cancel restore and verify the edit remains. Confirm restore and verify the original note, task and template. Check the v1 removal warning before canceling.
- [ ] Start a one-minute Pomodoro, navigate away, return, pause and resume. Expect one completion and one automatic short break when enabled.
- [ ] Check the accessible timer progress at 0%, during a running phase, while paused, after resume, on reset, at manual completion and at an automatic transition. Suspend the page past its deadline and confirm progress reflects the recovered phase without a second progress clock.
- [ ] On a phone, including native Safari where available, use the drawer, search, Favorites and Recent visits. Check touch targets, timetable scrolling, note and task editing after reload, copy and downloads. Background the timer and return after expiry. Record delays, sound behavior and missed daily resets.
- [ ] In a disposable calendar import a 30-minute New York meeting starting 2026-03-08 01:30. Expect 03:00 local end, 06:30–07:00 UTC and Kathmandu 12:15–12:45. Check midnight and autumn events and multiline punctuation in the description.
- [ ] Review Light, Dark and System, layout and readability at 200% browser zoom. Use keyboard and a screen reader for navigation, focus return, validation, status messages and confirmation dialogs. Record device, browser, version and any clipped or confusing controls.

## Batch 2 local verification

On 2026-12-15 the 0.1.1 development build ran on Windows 11 (build 26300), Node.js 26.13.0 and npm 11.20.0. Tests used synthetic data and isolated browser profiles.

| Command | Result |
| --- | --- |
| `npm.cmd run lint` and `npm.cmd run typecheck` | Both passed |
| `npm.cmd test` | 202 passed in 14 files, including fixtures for all 16 metrics and invalid inputs |
| `npm.cmd run build` | 26 static pages generated |
| `npm.cmd run test:e2e -- --reporter=dot` | Chromium 160.0.8195.19 passed 279 tests across 1280×800, 768×1024 and 360×740 |

For each of `chromium`, `firefox` and `webkit`, set `$env:TEST_BROWSER` to the engine name and run `npm.cmd run test:e2e -- batch2 upgrade --project desktop --reporter=dot --output=test-results/$env:TEST_BROWSER`. Each engine passed all 15 focused tests on the final run. There were no skips or failures in the final suites.

The full Chromium run preceded a test-only change to wait for homepage readiness before searching. Earlier failures exposed a stale single-store expectation, ambiguous controls, races with persistence and a Firefox hydration mismatch. The zone selector now loads browser-specific choices after hydration. Navigation tests observe the committed visit before leaving each page.

Headless Chrome 158.0.8127.109 and Edge 159.0.4402.55 opened all 19 tool pages and offered both occurrences of a repeated New York time. Separate probes in Playwright Chromium, Firefox 162.0 and WebKit 27.2 found native Temporal available. Native and forced Intl results agreed for New York’s 2026 spring gap and autumn repeat, the skipped date in Apia and Kathmandu’s fractional offset at New Year. A Node check in America/New_York confirmed checklist resets at the spring gap edge and the first autumn occurrence.

IndexedDB tests cover valid, malformed, aborted and blocked upgrades. The valid fixture preserved its empty city list, theme and clock format. An explicit version 1 open then returned `VersionError`. The other fixtures kept their original version and revision. Tests exercised failed writes, version 1 replacement, version 2 round trips, stale edits after deletion or replacement, and missed daily resets in two tabs. UTF-8 fixtures with multibyte and escaped text accepted exactly 10 MiB of saved content and a 12 MiB backup, then rejected one byte more. Quota and interruption failures were injected.

The calendar tests inspected downloaded UTC values, escaping, folding and line endings. At the time of the local 0.1.1 run, calendar-client import, physical mobile devices, native Safari, background alerts, real quota exhaustion, hosted CI and owner acceptance were pending. WebKit automation covers only the tested engine.

## Batch 2 acceptance plan

Use the following criteria for regression and to revisit deferred checks. Retain Batch 1 regression coverage and [DD041 limitations](DESIGN_DECISIONS.md#dd041--first-release-verification-limitations).

- Compare native Temporal where available and the bounded Intl fallback on supported desktop and mobile browsers. Record versions, capability gaps and consistent results for the same instants across conversion, planner rows and exported events. Test nonexistent and repeated local times, fractional offsets, date boundaries, overnight schedules and meetings spanning both DST transitions. Verify elapsed duration and UTC endpoints in calendar clients. Report failures and alternatives before seeking dependency approval.
- Verify World Clock compares offsets at a shared instant across device zones, applies fixed weekdays and 09:00–17:00 hours, and preserves legacy schedules in backups. For converter Now, use a browser zone different from the reference, include a repeated reference time, and confirm the selected occurrence matches the rounded captured instant. Check planner location columns, chronological rows, date transitions, sticky labels, keyboard selection, selected-slot emphasis and distinct full-duration suitability at desktop and mobile widths. Confirm reset clears locations and selection.
- Verify 24 hours requires dates, paid breaks stay in net time and each shift gets its own threshold. Distinguish Friday-to-Saturday exclusive working days from Saturday-to-Sunday. Test signed arithmetic from day zero, holiday deduplication, exact rounding ties in both directions and conversions exceeding opportunities even when the displayed rate would round to 100%.
- Suspend across several Pomodoro phases and count only one completion on return. Verify automatic restart time and blocked alerts. Test a checklist reset in a repeated hour, recovery after missed days and zone changes without double clearing. Check repeated and missing placeholder names and inert HTML or expressions.
- Translate each [utility acceptance case](BATCH_2_SPEC.md) into Vitest checks for calculations, validation and lifecycle rules plus Playwright coverage of the controls. Independently calculate fixtures for all 16 metrics. Exercise both DST directions, unusual offsets, skipped dates, overlapping shifts, holiday arithmetic, literal substitutions, spelling, suspended timers, missed resets and conflicting note saves. Import generated calendar files in representative clients.
- Verify registry and directory counts of 19 tools across seven categories. Cover every route, metadata, search, sidebar and drawer, favorites, recents, keyboard and focus, themes, zoom and responsive layouts. Verify removal of the development label in the shell and Settings while retaining the version.
- Exercise the [storage specification](FOUNDATION_SPEC.md#batch-2-storage-and-backup) with isolated real IndexedDB profiles. Upgrade fresh, legacy-only and v1 fixtures, including empty selections, decreasing visit times, corrupt records, interrupted upgrades, blocked connections and an old client returning. Confirm repeat opens preserve data. Simulate a deployment rollback with a v2 profile and verify no database downgrade or deletion. Check unavailable storage, quota aborts and failed verification. Compare all stores before and after failures.
- Race two tabs editing the same and unrelated records, deleting, resetting and restoring with and without BroadcastChannel. Expect no lost independent edits, stale resurrection or false save status. Verify draft recovery, exact limits and one unit beyond, escaped Unicode byte sizes, usage and export during writes.
- Verify the 500 ms note autosave delay, navigation flush and draft retention after failure. Measure UTF-8 bytes with multibyte and escaped text. Test the 10 MiB aggregate payload and 12 MiB file boundaries independently, including one byte over each. Verify no eviction and reimport every generated boundary fixture.
- Round-trip v2 including all collections. Import valid v1 over populated v2 with warning, cancellation and confirmation. Reject oversized, invalid UTF-8, unknown versions, extra fields, duplicate IDs and invalid final records before modification. Force mid-restore abort and stale confirmation. Confirm atomic clear, separate legacy cleanup failure and recents-only isolation.
- Use distinct synthetic markers for saved and temporary values. Inspect requests, URLs, logs, browser storage and backups. Verify only approved fields persist. Check mobile suspension, audio refusal, denied clipboard and download failures. Record actual browser versions, timings, failures, skips and native Safari gaps separately from automation.

## Batch 3 feasibility and acceptance

Batch 3 feasibility used isolated prototypes and synthetic fixtures. The results establish implementation paths. The [approved specification](BATCH_3_SPEC.md) records the release scope. [DD041](DESIGN_DECISIONS.md#dd041--first-release-verification-limitations) and [DD058](DESIGN_DECISIONS.md#dd058--release-acceptance-limitations) remain historical limits for their releases.

| Prototype | Observed results and limitations |
| --- | --- |
| File, ZIP and images | All nine JPEG, PNG and WebP conversions passed in the tested configurations. Independent extraction verified 47 archives and 398 entries. Tests verified ordinary EXIF orientations, alpha, metadata stripping and bounded processing. Ambiguous EXIF layouts were rejected. Default Playwright Firefox did not normalize the two tested wide-gamut profiles. Playwright WebKit used a main-thread Canvas fallback. Near-limit workloads ran on a Windows PC, including its mobile viewport. |
| PDFs | Browser tests exercised page copying, split/extract, cropped and rotated signature placement, rasterization and ZIP. Poppler reopened 20 PDFs and rendered 64 pages. The working path used same-origin workers and no WASM. The hyperlink action and text annotation survived a copy probe, while the outline was lost. A renderer-only limit test completed with a blank page after omitting an over-limit source image. A separate declared-image precheck rejected that input. |
| Invoices and fonts | Exact arithmetic and 100-line A4 and Letter fixtures matched independently calculated totals. All six approved languages were sampled. PDF.js reopened the exports and Poppler rendered 15 pages across three PDFs. Chromium exercised browser-local export. The sampled self-hosted fonts loaded locally in Chromium and Playwright WebKit. |
| Storage | Chromium and Playwright WebKit each passed eight isolated scenarios. Version 2 let the older client replace incompatible data through a fresh confirmed reset or restore. IndexedDB version 3 blocked that path and retained all supported records. Probes covered blocked and malformed upgrades, old clients, v1/v2 import, v3 round trips, a fully occupied 10 MiB v2 database and one-byte-over budget checks. |

### Batch 3 development verification

The focused tests in `src/lib/batch3/processing.test.ts` and `tests/batch3.spec.ts` exercise the application implementation. They cover binary exports, the nine image format combinations, target acceptance, resize and palette output, font integrity and lazy loading, PDF admission and rendering, invoice pagination and glyph coverage, and the v3 storage boundary. The storage browser test holds a v2 connection open until Settings reports a blocked upgrade, verifies migration and v2 import, then clears and restores from a v3 export.

Python’s ZIP reader and Pillow independently extracted a rename archive and reopened all nine image conversion outputs. Poppler reopened the merged, split, signed and invoice PDFs. A pixel comparison of the rotated and cropped signature page found a localized change within the original page. Before the DD091 font change, PDF.js extracted all 100 rows, six language samples and the PHP 277.20 total from both invoice layouts. That A4 sample used ten pages and the US Letter sample used nine. Physical device limits, wide-gamut color fidelity and native Safari remain release-readiness checks.

After DD091, both standard-font samples reopened with ten pages, 100 ordered rows, all six language samples and repeating table headers. PDF.js extracted PHP 238.69 for the A4 percentage-discount case and PHP 257.92 for the US Letter fixed-discount case. The first and last pages of each sample rendered with the content inside the intended margins in Poppler. Focused browser coverage compares the bytes read for preview with the downloaded bytes, checks that the invoice route makes no catalog font requests and verifies the unsupported-character error.

With Playwright’s default Firefox profile on Windows, a standalone WebP download link produced no download event. The focused run used an isolated Firefox profile with WebP removed from the internal viewer’s download types. It verified direct save and byte equality with the ZIP entry. Native Firefox’s default-profile save experience remains unverified. Image tools offer ZIP export for single files.

### Work Hours and timer refinement verification

On 2026-12-16, the v0.3.0-rc.1 working tree was checked on Windows with Node.js 26.13.0 and npm 11.20.0. Tests used synthetic shift data and isolated browser profiles.

| Command | Result |
| --- | --- |
| `npm run lint` | Passed |
| `npm run typecheck` | Passed |
| `npm test` | 233 tests passed in 18 files |
| `npm run build` | Passed; 38 static pages generated, including all 31 utility routes |
| `$env:TEST_BROWSER='chromium'; npm run test:e2e` | 360 passed across desktop, tablet and mobile projects |
| `$env:TEST_BROWSER='firefox'; npm run test:e2e -- --grep 'work-hours|timer stays' --project desktop` | 4 passed |
| `$env:TEST_BROWSER='webkit'; npm run test:e2e -- --grep 'work-hours|timer stays' --project desktop` | 4 passed |

Browser coverage includes exact-minute per-shift and entered-period overtime, earnings and currency precision, explicit CSV download and formula-like task labels, stale-output clearing, overlapping dated entries, mobile reflow and timer progress through pause, resume, background recovery and automatic phase changes. A first full Chromium run exposed a strict-selector ambiguity between the calculation error and the empty Next route announcer; the test now selects the exact visible validation message, and the final full suite passed without skips or failures. Native Safari, physical devices, screen-reader output and manual acceptance remain unverified.

### Checklist, notes and hashtag collection verification

The 2026-12-16 v0.3.0-rc.1 working tree used synthetic records and disposable browser contexts. The existing IndexedDB v4, preference schema 4, backup format 4 and five-store persistence tests remained in the run.

| Command | Result |
| --- | --- |
| `npm run lint` | Passed |
| `npm run typecheck` | Passed |
| `npm test` | 237 tests passed in 18 files |
| `npm run build` | Passed; 38 static pages generated, including all 31 utility routes |
| `$env:TEST_BROWSER='chromium'; npm run test:e2e` | 381 passed across desktop, tablet and mobile projects; no skips or failures |
| `$env:TEST_BROWSER='firefox'; npm run test:e2e -- tests/productivity-refinements.spec.ts --grep 'checklists|automatic checklist|note accent|hashtag collections|over-budget collection' --project desktop` | 7 passed |
| `$env:TEST_BROWSER='webkit'; npm run test:e2e -- tests/productivity-refinements.spec.ts --grep 'checklists|automatic checklist|note accent|hashtag collections|over-budget collection' --project desktop` | 7 passed |
| `git diff --check` | Passed |

The new checks cover all eight accent choices, keyboard selection and visible focus styling, reload and backup persistence, checklist duplication and deletion, one-off task editing, ordering, completion, uncompletion, deletion and confirmed clearing, recurring reset isolation, note autosave during an in-flight write, independent note duplication and saved collection create/use/add/copy/edit/rename/duplicate/delete, backup restore, clear, stale cross-tab edits, and a 500-tag collection write rejected at the 10 MiB boundary while preserving prior records. Unit coverage checks accent and one-off validation, hashtag collection normalization, name and count bounds, plus shared serialized storage and backup limits. Evidence screenshots use synthetic content at desktop and mobile viewport sizes in ignored `test-results/evidence/`. Physical devices, native Safari, screen-reader output, real browser quota exhaustion and manual acceptance remain unverified.

### Holiday Calendar

- Verify all 12 approved countries and both supported years against the [coverage record](HOLIDAY_CALENDAR_DATA.md). Confirm jurisdiction notes, coverage status, source links and the Philippines-specific holiday categories.
- Check representative fixed and movable dates, Philippine Eid proclamations, Japanese substitute dates, U.S. federal observed dates, Singapore replacement dates, and New Zealand conditional Mondayisation. Check that two distinct events on one date both appear.
- Navigate across year boundaries, reset to Today, and inspect leap February. Validate a verified month with no listed dates, partial coverage and India’s unavailable state; missing data must not become a verified empty message.
- Run the dataset validator against invalid dates, a missing source, duplicate IDs, unsupported country/year records and valid same-day distinct records. Verify date-only rendering under positive and negative device time zones.
- Check country changes do not persist, source links are keyboard-accessible, markers have accessible names, theme contrast is readable, and the table has no horizontal overflow at 320 CSS pixels. Confirm there are no holiday data network requests.

### Batch 3 acceptance plan

- **File, image and design tools.** Exercise each [tool-specific acceptance case](BATCH_3_SPEC.md#file-image-and-design-utilities), including portable naming, independent ZIP extraction, image signature and MIME checks, animation and ambiguous orientation rejection, transparency, metadata inspection, target-size handling, geometry and palette reproducibility. Measure typical and near-limit workflows on representative devices. Verify font provenance, licenses, approved catalog coverage, cold comparison transfer and lazy loading.
- **Document tools.** Independently reopen copies and verify selectable text, page order, boxes, rotations and scanned content. Exercise admission and static rendering policies with synthetic unsupported documents. Verify rejection of oversized image XObjects, inline images and missing image data. Compare rotated and cropped signature placements, and verify PDF raster dimensions, format and ZIP integrity. Inventory and review every shipped font, decoder and worker asset. Compare invoice preview and export for supported scripts, glyph failure, exact totals and 100-line pagination on both paper sizes. Check the approved 20-currency list and cover rounding for zero, two and three minor units.
- **Storage integration.** Exercise the [current v4 contract](FOUNDATION_SPEC.md#current-persistence-contract-indexeddb-4) through Settings and normal tool routes with isolated profiles. Cover cached old clients, blocked and interrupted upgrade, same-origin rollback and recovery, stale edits and destructive confirmations, full-budget upgrades and v1–v4 imports. Assert all saved records survive failures. Keep temporary work out of storage, backups, requests and logs.
- **M16 release readiness.** Run the existing lint, type, unit, production build and browser regression checks. Verify the registry, direct routes, existing behavior, navigation and themes. Exercise actual file pickers and downloads, progress and cancellation, resources released on exit, keyboard and touch interaction, focus, screen-reader output and responsive reflow. Use representative desktop Chrome, Edge, Firefox and native macOS Safari, and physical Android and iOS devices. Verify same-origin worker/assets and privacy on the protected preview. Record actual browsers, devices, results and unavailable checks. Mobile viewports and Playwright WebKit establish neither physical-device nor native Safari acceptance.

### PDF compatibility and interface verification

Verify separate navigation and credential acknowledgments, including reset after batch changes. Reject ordinary or disguised attachments, scripts, signed modifications, unsupported annotations and over-limit inputs even with consent. Reopen generated PDFs and check page order, selectable text, geometry and the absence of removed catalog references. Exercise automatic downloads and recovery, ZIP names, visual text and date edits, thumbnail selection, cancellation and partial failures. Inspect desktop and mobile layouts in both themes. Source fixtures supplied by the owner stay outside the repository.

Local Chromium checks with the supplied General Science and Biology PDFs covered merge, split, visual signing and first-page raster conversion. Both write outputs preserved extracted text across all pages. First, middle and last pages matched pixel for pixel except for the intentional first-page overlays. Split pages 1 and 2 matched their sources. Credential and outline catalog references were absent from outputs, and source SHA-256 hashes remained unchanged. These samples do not establish support for arbitrary PDFs.

Local verification passed lint, typecheck, production build and 264 Vitest tests in 23 files. The Chromium regression suite passed 486 cases across desktop, tablet and mobile. Six additional cancellation and keyboard cases passed separately across those viewports. The seven focused PDF cases also passed in Playwright Firefox and WebKit on desktop. Light and Dark layouts were inspected at 1280 and 390 CSS pixels with no horizontal overflow. Native Safari, physical devices and screen-reader output remain unverified.

### Final interface refinement verification

On the uncommitted 0.3.0-rc.1 working tree based on `e1b8500`, ESLint, TypeScript typecheck and the production build passed. Vitest passed 264 tests. The full Chromium Playwright suite passed 513 tests across desktop, tablet and mobile. Focused navigation and PDF tests passed 12 cases each in Playwright Firefox and WebKit on desktop. No tests failed or were skipped in the final runs. Earlier focused runs exposed test locator and timing issues, which were corrected before the final runs.

Reviewed Home, Notes and Sign PDF in Light and Dark at 1440, 1024 and 390 CSS pixels. The directory adapted to available width, empty panels remained visible and the signing layout stacked on mobile. No horizontal overflow was observed.

Chromium signing retests used the supplied General Science and Biology PDFs. All 23 and 28 pages respectively retained their extracted text. Middle and final page samples matched the source pixels at half scale, output navigation and credential catalog references were absent, and source hashes were unchanged. The Biology first page showed the intended overlay change. The synthetic rotated and cropped page test checks exported placement separately. These samples do not establish support for arbitrary PDFs.

Native Safari, physical devices and manual screen-reader acceptance remain unverified. Hosted CI has not run for these uncommitted changes.

## Release candidate verification at 3a8e8e4

On 2026-12-16, the Windows checkout at `3a8e8e4` passed ESLint, TypeScript and the production build (38 static pages). Vitest passed 264 tests across 23 files. Chromium Playwright passed 516 tests across desktop, tablet and mobile. No cases failed or were skipped in the completed suites. `npm audit --json` reported zero vulnerabilities and `git diff --check` passed.

[CI passed at 3a8e8e4](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49830078606). The subsequent documentation-only revision [e7af219](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49835021121) also passed CI. The local results above apply to 3a8e8e4.

The protected preview was reported READY at the candidate commit and redirected anonymous access to Vercel authentication. Authenticated preview workflows, native Firefox WebP downloads, native Safari, physical devices, spoken screen-reader output and same-origin recovery with the actual older build remain pending. Playwright viewports and WebKit do not establish physical-device or native Safari acceptance.

## Release preparation and acceptance

[CI passed at 1ac9158](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49840400063), the accepted 0.3.0-rc.1 revision. Earlier Windows validation passed ESLint, TypeScript, 264 Vitest tests in 23 files, the production build with 38 static pages and 516 Chromium tests with no failures or skips. The dependency audit reported zero vulnerabilities.

An isolated same-origin exercise used builds from the v0.2.1 tag and the accepted candidate. Chromium 160.0.8195.19 preserved synthetic preferences, a favorite, a checklist and a note through the IndexedDB v2 to v4 migration. The candidate exported a v4 backup with an additional note. The older build received VersionError and could not clear the database. Returning to the candidate preserved both notes and the checklist. A local JPX export and font load used same-origin assets with no external requests.

The maintainer reported successful authenticated protected-preview acceptance and confirmed deployment protection, disabled automatic production domain assignment and manual promotion. Native-browser and spoken screen-reader limitations were explicitly accepted. Playwright WebKit and emulated mobile viewports do not establish native Safari or physical-device coverage. M16 is complete within these limits. Production remained on v0.2.1 during candidate acceptance.

Local v0.3.0 release preparation passed ESLint, TypeScript, 264 Vitest tests across 23 files, the production build with 38 static pages and all 516 Chromium Playwright tests. No tests failed or were skipped. The build contains all 31 utility routes. The local distribution check matched 100 font files to their catalog hashes and 190 PDF.js assets to the installed package. `git diff --check` passed. These results apply to the uncommitted release preparation.

### Published version 0.3.0

[Main CI](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49860728786) passed at `afc82a1`. Staged Chrome verification rendered the synthetic JPX fixture to a nonblank 750 × 525 PNG. The PDF.js worker, OpenJPEG JavaScript fallback and local font requests returned HTTP 200. The document security headers matched the configured policy, and no external application requests or file-content transmission were observed. The WebAssembly decoder was not exercised in that session.

The approved deployment was promoted and [v0.3.0](https://github.com/hectordoesgorug/BPOEssentials/releases/tag/v0.3.0) was published. Native-browser and spoken screen-reader limitations remain accepted as recorded above.

## Batch 4 verification plan

DD117-A calls for focused development checks during M19A–M19C and full regression at M20. The current CI workflow and required checks remain unchanged. Production acceptance is pending.

| Area | Planned checks |
| --- | --- |
| Text Comparison | Unicode, line endings, filters, counts, large inputs, cancellation and application of the unfiltered patch |
| Typing Speed Test | Fixed scoring sequences, corrections, first input, expiry, completion, restart, paste scope and background-tab timing |
| Keyboard Shortcut Directory | Platform and desktop labels, search, empty results and source accuracy |
| Random Number Generator | Inclusive bounds, decimal precision, unique capacity, unbiased sampling, sorting and secure-random failure |
| Password Generator | Required character types, exclusions, limits, entropy calculation, word-list review and credential privacy |
| Keyboard Tester | Modifiers, simultaneous keys, repeat, focus loss, reset and reserved-key limitations |
| Speaker and Headphone Tester | User activation, channel balance, phase, bounded sweep, volume and immediate stop |
| Device Information | Missing or reduced values, unmasked and fallback graphics renderers, context release, storage query failure, report copy and download |
| Microphone Tester | Permission denial, missing devices, levels, recording limit, playback, download and track cleanup |
| Webcam Tester | Permission denial, switching, mirror, still dimensions, interruption and track cleanup |
| QR Code Generator and Scanner | Payload escaping, capacity, quiet zone, PNG/SVG exports, image upload and drop scanning, retired route permission denial and explicit link validation |
| Image-to-Text | Known transcripts for six languages, broader fil/tgl comparison, regions, preprocessing, cancellation, asset requests and memory |
| PDF Compressor | Structural and raster output reopening, rendering, dimensions, text and navigation losses, size increases and admission failures |
| PDF Editor | Overlay encoding, freehand accessibility, rotated and cropped coordinates, page operations, undo/redo and export validation |
| PDF-to-Word | Text order, missing-text warnings, mixed page sizes, image bounds, DOCX reopening and actual Microsoft Word rendering |

Verify direct entry, internal navigation and browser history across media documents. Confirm ordinary documents deny capture, each media document permits only its required capability, tracks stop on exit, and main-tab timer and Work Hours handoff survive opening a dedicated tab. Check worker-scoped WASM, blocked string evaluation, same-origin assets and unchanged PDF.js behavior. Verify temporary content never enters storage, backups or network requests.

Run focused unit and browser tests for affected tools during development. At M20 run lint, type checking, the complete unit suite, production build and full Playwright regression. Check existing utilities, navigation, themes, responsive layouts and keyboard accessibility. Include current native browsers, physical Android and manual accessibility acceptance where available. Record unavailable checks and obtain acceptance for any remaining limitations. Do not equate Playwright WebKit with native Safari.

### Feasibility evidence

The isolated prototype used seven OCR models across six languages. Short clean synthetic samples had zero character and word errors. Dark synthetic images remained unreliable after preprocessing. Terminating the OCR worker left a pending promise, motivating application-managed cancellation. Broader language accuracy and physical-device limits remain unverified.

Compact background segmentation retained unwanted background and lost fine edges in several samples. It is deferred. The production-like Next.js harness reproduced document-scoped media policies and demonstrated worker-scoped WASM without string evaluation. Fake devices exercised capture and teardown. Native permission prompts and physical interruptions remain unverified.

All 35 synthetic source and output PDFs reopened and rendered without fully blank pages. Structural and raster modes differed in text and link preservation. Ten generated DOCX files opened in Microsoft Word. Editable column and table layout fidelity was limited. The image-only fixture did not establish scanned-text recognition.

Playwright Chromium, Firefox and WebKit completed basic OCR and segmentation trials. Native Safari, Edge and physical devices remain unverified. Process working-set samples covered several operations and did not establish reliable per-operation peak memory. These research results do not replace production acceptance.

## M19A verification

Local checks on 2026-12-17 used Node 26.13.0 and npm 11.20.0.

| Check | Result |
| --- | --- |
| npm run lint | Passed |
| npm run typecheck | Passed |
| npm test | 296 passed across 24 files |
| npm run build | Passed, including 45 static pages |
| npm run test:e2e -- --workers=4 --reporter=line | 540 passed across Chromium desktop, tablet and mobile |
| npm run test:e2e -- tests/batch4.spec.ts --grep "comparison cancels workers|audio reports unavailable" --workers=3 --reporter=line | 6 passed in a separate run |
| npm audit --omit=dev | 0 vulnerabilities |
| git diff --check | Passed |

The full regression initially found two stale directory count assertions. The assertions were updated for the 38-tool inventory and the full regression passed on the next run. The six additional focused checks cover simulated worker cancellation and cleanup, plus unavailable and blocked audio. A real worker and unfiltered patch download were also exercised in Chromium.

Unit tests cover patch application, Unicode and line endings, scoring and delayed deadlines, secure sampling and constrained password space, EFF checksum and entry validation, keyboard state, audio node routing and cleanup, and version 4 favorite and backup round trips. Browser checks cover the seven routes, navigation, temporary results, keyboard interactions and layout in light and dark themes. Visual inspection covered desktop light, tablet dark and mobile dark. Narrow keyboard layouts scroll within their region.

Physical speaker and headphone listening, hardware keyboard behavior, native Safari and spoken screen-reader acceptance remain unverified. Web Audio node tests and browser automation do not establish physical output quality. No CI run or deployment was initiated.

## M19A interface refinement verification

Local checks on 2026-12-17 used Node 26.13.0 and npm 11.20.0.

| Check | Result |
| --- | --- |
| npm run lint | Passed |
| npm run typecheck | Passed |
| npm test | 297 passed across 24 files |
| npm run build | Passed, including 45 static pages |
| npm run test:e2e -- --workers=3 --reporter=line | 558 passed across Chromium desktop, tablet and mobile |
| npm run test:e2e -- tests/batch4.spec.ts --workers=3 --reporter=line | 42 passed, including three additional debounce and stale-response checks |
| git diff --check | Passed |

The first focused run exposed an outdated worker termination count. The assertion was corrected to reflect that empty inputs do not start a worker. An initial full run with concurrent visual capture passed 553 tests and failed two unrelated checks in route metadata and Notes. Both passed in subsequent full runs without concurrent capture. The final run also included the added debounce and stale-response test.

Visual inspection covered all seven utilities in Light and Dark at 1440, 768 and 390 pixels. No page-level horizontal overflow was detected. The keyboard scrolls within its region on narrow screens. Full-size and compact keyboard screenshots were captured for owner review. Long passwords, passphrases and the scrolling typing viewport were also inspected in both themes on mobile.

Physical keyboard behavior, speaker and headphone listening, native Safari and spoken screen-reader acceptance remain unverified. Browser automation and simulated audio checks do not establish physical output quality. No CI run or deployment was initiated.

## M19B development verification

Local verification on 2026-12-17 covered the three implemented diagnostics tools. QR integration remains pending DD122-A approval.

| Check | Result |
| --- | --- |
| npm run lint | Passed |
| npm run typecheck | Passed |
| npm test | 299 passed across 25 files |
| npm run build | Passed, including 50 static pages |
| npm run test:e2e -- --workers=3 --reporter=line | 582 passed in Chromium |
| npm run test:e2e -- tests/batch4-media.spec.ts --workers=3 --reporter=line | 24 passed |
| Firefox and WebKit desktop focused checks | 3 passed and 5 skipped per engine |
| npm audit --omit=dev | 0 vulnerabilities |
| git diff --check | Passed |

Production responses contained the expected route-specific Permissions-Policy and CSP headers. Chromium fake devices verified capture isolation, explicit activation, switching, track stopping, recording and image downloads, the recording limit and original-tab timer and invoice handoff. A synthetic 440 Hz input produced a non-silent dBFS reading and painted the spectrum. The focused tests also simulate permission rejection and unavailable device-report queries.

The initial focused run used the wrong invoice tab and was corrected. Supplemental WebKit testing exposed a DOMException handling difference, which was corrected. Firefox and WebKit checks covered headers, reports and simulated rejection. Five fake-capture checks per engine require Chromium flags and were skipped.

Visual inspection covered the three tools and their media launch documents in Light and Dark at 1440, 768 and 390 pixels. No page-level horizontal overflow was detected. Native permission prompts, physical microphone and camera behavior, native Safari and Edge, physical Android and spoken screen-reader acceptance remain pending. No CI or deployment was initiated.

## M19B QR and consolidated verification

Local checks on 2026-12-17 covered the four M19B utilities after DD122-A approval.

| Check | Result |
| --- | --- |
| npm run lint | Passed without warnings |
| npm run typecheck | Passed |
| npm test | 301 passed across 26 files |
| npm run build | Passed, including 52 static pages |
| npm run test:e2e -- tests/batch4-qr.spec.ts --workers=3 --reporter=line | 9 passed |
| npm run test:e2e -- tests/home.spec.ts tests/distribution.spec.ts --workers=3 --reporter=line | 42 passed |
| npm run test:e2e -- --workers=3 --reporter=line | 591 passed in Chromium |
| Firefox and WebKit desktop QR and media checks | 5 passed and 6 skipped per engine |
| npm audit --omit=dev | 0 vulnerabilities |
| git diff --check | Passed |

QR checks covered structured payloads, Unicode round trips, capacity and quiet zones, SVG geometry, PNG upload and explicit paste, safe link handling, and live scanning with a synthetic camera stream. Production response headers isolate the QR camera document. The first full run had three failures from an outdated Developer Utilities count. Updating the count resolved them. A supplemental WebKit run needed a hydration wait before entering text, and the rerun passed. The six skipped checks per alternate engine require Chromium capture flags or canvas captureStream.

Visual inspection covered the four tools and their media documents in Light and Dark at 1440, 768 and 390 pixels. No page-level horizontal overflow was detected. Physical devices, native Safari and Edge, native permission prompts, physical Android and spoken screen-reader acceptance remain pending.

## M19B polishing verification

Local checks on 2026-12-17 covered the responsive layouts, image-only QR scanning and graphics renderer reporting.

| Check | Result |
| --- | --- |
| npm run lint | Passed |
| npm run typecheck | Passed |
| npm test | 303 passed across 26 files |
| npm run build | Passed, including 51 static pages |
| npm run test:e2e -- tests/batch4-qr.spec.ts tests/batch4-media.spec.ts --workers=3 --reporter=line | 33 passed |
| npm run test:e2e -- --workers=2 --reporter=line | 591 passed in Chromium |
| git diff --check | Passed |

The first full run passed 590 checks and timed out on the route-metadata test. That test passed separately in 16.3 seconds. The full rerun with two workers passed without changing its assertions.

QR checks covered preview placement, PNG and SVG export, upload and drop decoding, safe links and cancellation. Production headers deny capture at the retired QR path. Microphone and webcam checks covered dedicated tabs, capability isolation and track cleanup. Graphics tests covered unmasked, restricted and unavailable results and context release. Device Information report copying and TXT download passed.

Light and Dark layouts were inspected at 1440, 768 and 390 pixels. The two-column layouts stacked on mobile without page overflow. Physical devices, native permission prompts and manual screen-reader acceptance remain unverified.

## Site interface refinement verification

Local checks passed for ESLint, TypeScript, 305 Vitest tests and the production build. The final Chromium regression passed 609 tests across desktop, tablet and mobile. The focused site refinement suite passed 18 tests covering reset confirmation, expiry, Escape, navigation, scoped deletion, cross-tab updates, stale drafts and storage failure. A further three browser checks verified that Reset terminates an active comparison worker. Existing backup tests cover version 4 and legacy imports.

The first full browser run exposed a microphone test locator that matched the new status region and a route metadata timeout. The locator now targets the capture status, and the route enumeration has a longer timeout. A mobile autosave check also timed out in that run and passed on the focused rerun and final regression.

Light and Dark layouts were inspected at 1440, 1024, 768 and 390 pixels using the production build in Chromium. Navigation, reset alignment and segmented controls were reviewed. The inspected pages had no horizontal overflow. Native browsers, physical devices and manual screen-reader acceptance remain unverified.

## Targeted control verification

Check invoice tab arrow, Home and End navigation and the header Reset, including pending preview cleanup and preservation of the hours session. Check all five timer modes and reset confirmation, shortcut category filtering, and preset dimensions and selection after manual edits. Verify keyboard focus and pressed states. Inspect the four controls in Light and Dark at 1440, 1024, 768 and 390 pixels for spacing, contrast, wrapping and page overflow.


## PDF Compressor verification

Synthetic browser checks cover structural text streams, links, crop and rotation, raster presets and grayscale, separate navigation and credential consent, larger outputs, cancellation, navigation and Reset. Unit checks cover malformed, signed and encrypted inputs and resource limits. Raster compression rejects visible link borders that PDF.js does not paint into its canvas.

The following byte counts came from local Chromium runs using generated text and JPEG fixtures. The JPEG fixtures use 900 × 1200 images encoded at two source quality levels. Structural rewriting retained the source size for these pdf-lib-generated inputs.

| Fixture | Original | Structural | Light | Balanced | Strong |
| --- | ---: | ---: | ---: | ---: | ---: |
| Text | 839 | 839 | 84,716 | 43,728 | 23,182 |
| Image | 951,010 | 951,010 | 691,029 | 285,632 | 82,455 |
| Already compressed | 446,546 | 446,546 | 686,820 | 287,139 | 82,912 |
| Mixed | 951,287 | 951,287 | 237,548 | 90,086 | 34,362 |

Local checks passed for ESLint, TypeScript, the production build and 311 Vitest tests. Focused Chromium coverage passed 15 tests across three viewports. The full Chromium suite passed 636 tests. No tests were skipped in the final runs.

Light and Dark layouts were inspected at 1440, 1024, 768 and 390 pixels for input, mode selection, warnings, custom settings, results and Reset confirmation. Keyboard focus, cancellation and local-only requests were checked at each width. Physical devices, native Safari and screen-reader acceptance remain unverified.


## PDF Compressor interface verification

Check Raster Compression and Balanced defaults after Reset, all preset choices, custom settings and grayscale. Verify fresh acknowledgments after mode changes. Check completed-page progress, indeterminate stages, cancellation and stale-result protection. Verify smaller, unchanged and larger result presentation and downloads.

Inspect Light and Dark at 1440, 1024, 768 and 390 pixels. Check selector wrapping, progress, result colors, download placement and page overflow.

Local ESLint, TypeScript and the production build passed. Vitest passed 311 tests. Focused Chromium coverage passed 24 tests and the full Chromium suite passed 645 tests. The final runs had no failures or skips.

The production build was inspected in Light and Dark at all four widths. The selectors shared a row at 1440, 1024 and 768 pixels and stacked at 390 pixels. Progress, Reset confirmation and all three result states were inspected without horizontal page overflow. Native browsers, physical devices and screen-reader acceptance remain unverified.

## OCR and PDF workspace verification

Local checks on 2026-12-18 passed ESLint, TypeScript, the production build and 320 Vitest tests across 31 files. The focused Chromium suite passed 21 checks and the full suite passed 666 checks across desktop, tablet and mobile viewports. The final runs had no failures or skips. Git diff validation passed.

Synthetic transcripts exercised all six OCR models, region selection, preprocessing, cancellation, reset and editable export. Local production requests loaded only the selected language and the detected LSTM core from the same origin. The worker response permits WebAssembly; document policy continues to deny ordinary evaluation and WebAssembly. IndexedDB remained at version 4 with no model database. PDF.js retains its disabled WebAssembly setting.

The production worker is 111,307 bytes. The scalar, SIMD and relaxed-SIMD core files are 3,896,484, 3,899,472 and 3,905,767 bytes. The six compressed models total 6,449,926 bytes. Their raw and compressed hashes are in assets/ocr/manifest.json and runtime hashes are in assets/ocr/runtime-hashes.json. The production chunk containing the lazy DOCX generator measured 242,652 bytes before compression and 70,925 bytes with gzip. These are file sizes, not measured transfer totals.

On one local Chromium run, synthetic 4 MP and 12 MP OCR jobs took approximately 5.8 and 9.5 seconds. Sampled sums of Chromium process working sets peaked at approximately 762 and 969 MB respectively, from baselines of 608 and 679 MB. These figures include browser overhead and shared pages and may miss peaks. They do not establish device memory requirements.

Microsoft Word opened representative editable and appearance DOCX files. The appearance fixture contained three differently sized sections, including a cropped and rotated page. Automated checks also covered all three resolutions and document bounds. Complex reading order, tables and equations remain approximate. Word rendering on other platforms remains unverified.

Editor checks covered page operations, stable overlay ownership, history, font validation, image placement and export reopening. A synthetic alignment check compared rendered overlay centers across cropped pages at 0, 90, 180 and 270 degrees with a non-default user unit and found differences within one pixel. A 1,000-object export reopened successfully; validation also exercised 50,000 freehand points. These checks do not establish sustained performance at every ceiling.

Light and Dark production layouts were inspected at 1440, 1024, 768 and 390 pixels. No page-level horizontal overflow was detected. Native Safari and Edge, physical devices, manual screen-reader acceptance and protected-preview checks remain pending.

## Automatic processing and workspace previews

Local checks passed ESLint, TypeScript, the production build and 320 Vitest tests across 31 files. The focused Chromium run passed 27 checks. The full Chromium regression passed 672 checks with no failures or skips. Git diff validation passed.

Focused Chromium checks cover automatic OCR, formatting without another model load, protection of edited text, cancellation during initialization and reset. Word checks cover acknowledgment, cancellation and retry, synchronized previews, editing and generated DOCX content. The editor checks retain page operations, overlay editing and export validation.

The production layouts were inspected in Light and Dark at 1440, 1024, 768 and 390 pixels. No page-level horizontal overflow was detected. The Word preview is approximate. Physical-device and manual screen-reader acceptance remain unverified.

## Utility interface tuning verification

Local ESLint, TypeScript and the production build passed. Vitest passed 320 tests across 31 files. Focused Chromium checks passed 123 tests. The full Chromium regression passed 681 tests with no failures or skips. Git diff validation passed.

Word checks cover aligned page navigation, automatic DOCX preparation, edited content, stale-download prevention, cancellation, retry and reset. Editor checks cover page controls, focus tooltips, object settings, validated export and invalidation after edits. Template checks cover the initial empty state, explicit selection, custom definitions and reset.

Light and Dark layouts were inspected at 1440, 1024, 768 and 390 pixels. All 24 layout measurements showed no page-level horizontal overflow. Native browsers, physical devices and manual screen-reader acceptance remain unverified.

## Version 0.5.0 workspace development verification

The local production build passed ESLint, TypeScript and 331 Vitest tests across 31 files. The full Chromium run passed 705 tests across the desktop, tablet and mobile projects, with no failures or skips. Focused checks cover the shared width threshold, compact routes, invoice draft migration, navigation, conflicting writes, failed writes and confirmed reset.

Chromium layout measurements covered seven tools at 320, 390, 768, 1,280, 1,520 and 1,920 CSS px in Light and Dark. All 84 measurements showed no page-level horizontal overflow. The desktop and narrow counter and invoice layouts were inspected. Chrome at 200% zoom was also checked on the counter, invoice, holiday calendar and cleaner. Each reported a 950 CSS px viewport and no page-level overflow.

These checks use local synthetic data. Physical devices, native assistive technology, production upgrade and rollback remain unverified. The supplied invoice PDF was unavailable for direct binary comparison. The sample preview and generated PDF were checked by the automated invoice tests.

## Local workspace polish verification

Local ESLint, TypeScript and the production build passed. Vitest passed 332 tests across 31 files. The full Chromium suite passed 720 tests across the desktop, tablet and mobile projects with no failures or skips.

Focused coverage includes weekday sequences and independent dates, CSV and invoice import, responsive controls, keyboard detection, file selection and cancellation, PDF warnings, page selection, placement and compressed output handling. The browser suite uses synthetic files and isolated storage.

Local Chromium layout checks covered 24 affected routes in Light and Dark at 1,916, 1,280, 768 and 390 CSS px. All 192 checks reported no page-level horizontal overflow. Expanded and collapsed sidebar checks at 1,916 px also reported no overflow. Chrome at 200% zoom reported a 950 CSS px viewport without overflow on the counter, invoice, typing test and Sign PDF. Screenshots and measurements were saved locally in the ignored test output directory.

Physical devices, native browser and screen-reader acceptance, and production migration and rollback remain unverified.

## PDF and image workspace verification

Local ESLint, TypeScript and the production build passed. Vitest passed 334 tests across 32 files. The full Chromium suite passed 741 tests across desktop, tablet and mobile with no failures or skips. An earlier run exposed an invoice field locator error, which was corrected and verified in all three projects before the full rerun. Markdown validation and Git diff checks passed.

Vitest covers desktop and mobile PDF batch limits and ZIP overhead without allocating maximum-size files. Chromium checks cover invoice field alignment, merger cardinality, PDF batch downloads and partial failure, comparison controls, image append and resize, and converter output formats. Downloaded PDFs and ZIP entries are reopened. Converter checks inspect the generated formats, embedded PNG payloads, ICO dimensions and transparency.

Local Chromium layout measurements cover 13 routes in Light and Dark at 1,920, 1,916, 1,280, 768 and 390 CSS px. All 130 measurements reported no page-level horizontal overflow. Six routes were checked at Chrome 200% zoom and 12 sidebar state measurements reported no overflow. Screenshots and measurements are retained in the ignored `test-results/visual-batch3` directory.

Physical devices, native Safari and Firefox, manual screen-reader acceptance, production migration and rollback, and direct binary comparison with the supplied invoice sample remain unverified. Maximum-size resource behavior has not been established by the boundary tests.

## Workspace polish and tool retirement verification

Local ESLint, TypeScript and the production build passed. Vitest passed 331 tests across 33 files. The full Chromium suite passed 741 tests across desktop, tablet and mobile with no failures or skips. An earlier run exposed stale browser selectors and a Notes timing failure. The selectors were updated and the final full run passed without relaxing the Notes assertion.

Regression coverage includes safe note rendering, PDF result status and placement, preview navigation, image controls, shell widths, rename reset behavior, legacy backup and preference compatibility, QR payloads and decoded exports, Settings confirmations, mobile keyboard behavior and complete notice disclosure text.

Local Chromium layout checks recorded 90 measurements at 1,916, 1,920, 768 and 390 CSS px in Light and Dark with no page-level horizontal overflow. Expanded and collapsed sidebar layouts were checked on wide desktop. Chrome at 200% zoom reported a 950 CSS px viewport without overflow on six routes. Screenshots and measurements are in the ignored `test-results/visual-final` directory.

Physical devices, native Safari and Firefox, manual screen-reader acceptance, native QR import interoperability, production migration and rollback, and direct binary comparison with the supplied invoice remain unverified. The checks used isolated local test data.

## Native QR scan acceptance

Use a Poco X6 or another physical phone with its native camera or scanner. Generate and display or download each code with a light background and at least four quiet-zone modules.

1. Generate URL with https://example.com/. Scan and record whether the scanner offers a browser action and shows the exact URL.
2. Generate SMS for +12025550123 with message Test. Check for Send SMS and the correct recipient and draft. Do not send.
3. Generate an Event named TEST in Test with a future local start at 01:44 and end at 03:44. Check for Add event and the correct title, location and local times. Do not save the event.

Actions and labels depend on the receiving scanner. SMS uses `SMSTO:number:message` and events use a compact VEVENT fragment with floating times. See [barcode formats](https://github.com/zxing/zxing/wiki/Barcode-Contents) and [floating time semantics](https://www.rfc-editor.org/rfc/rfc5545.html#section-3.3.5). Local decoding alone cannot establish native actions.

## Final workspace and branding verification

Local lint, TypeScript and the production build passed. Vitest passed 335 tests across 34 files. The full Chromium suite passed 768 tests across desktop, tablet and mobile, with no failures or skips. Git diff validation passed.

Focused checks cover the shared renamer picker and replacement confirmation, template cancellation, keyboard focus, Settings geometry and confirmation, two-decimal invoice imports, and URL, SMS and Event QR exports decoded from PNG and SVG. Additional checks cover keyboard file selection, dropped replacements and invalid input retention. The invoice PDF text contains 35.00 for a 7.00-hour line at 5.00 per hour. Manual invoice input retains higher precision. Initial test runs exposed locator and wordmark bounds issues, which were corrected before the full pass.

Chromium recorded 40 layout measurements at 1,916, 1,920, 768 and 390 CSS px in Light and Dark without page overflow. Chrome at 200% zoom reported a 950 CSS px viewport without overflow on six routes. Rendered branding, layout screenshots and measurements are in the ignored test-results/final-polish-visual directory.

Native Poco X6 QR actions remain unverified. Physical devices, native Safari and Firefox, manual screen-reader acceptance, production migration and rollback, and direct invoice sample binary comparison remain unverified. All local workflow checks used isolated synthetic data.

## QR and directory verification

Local lint, type checking and the production build passed. Vitest passed 335 tests across 34 files. The full Chromium suite passed 774 tests across desktop, tablet and mobile with no failures or skips. The focused QR, workspace and display-name specs passed 54 tests.

The browser tests decoded downloaded PNGs and rasterized SVG exports through the local fallback decoder, compared exact content and checked copying. The SMS sample is `SMSTO:+12025550123:Test`. The event reference is shown below with a final LF.

```text
BEGIN:VEVENT
SUMMARY:TEST
LOCATION:Test
DTSTART:20261221T014400
DTEND:20261221T034400
END:VEVENT
```

Unit checks cover invalid dates, ordering, escaping, Unicode and time-zone-independent wall times. Chromium recorded 42 layout measurements at 390, 768 and 1,916 CSS px in Light and Dark with no page overflow. Screenshots and measurements are in the ignored `test-results/fp2-visual` directory. Native scanner actions remain pending manual verification.

## IndexedDB migration and recovery verification

Windows verification used Node.js 26.13.0, npm 11.20.0 and Playwright Chromium. The published v0.4.1 build at `8f743deafc7fc686f30ec9d6ee1ddeae5a331c10` and the development build at `42bf48d6d1ca3b547d0714b9b88e1b9be99e5a05` ran consecutively on the same local origin with an isolated synthetic browser profile.

The v0.4.1 app saved preferences, favorites, recents, a note, a template, a checklist and a hashtag collection. Its format 4 backup was exported and inspected. The development build migrated IndexedDB 4 to 5 and preserved the saved records. Active favorites and recents excluded retired tool IDs. An older connection held open during upgrade produced the blocked message; closing it and reloading allowed migration.

The invoice draft and logo survived reload and navigation. JSON export excluded both, and restoring the v4 backup left the draft intact. A separate profile verified confirmed invoice reset and Clear All Data. The full browser suite also passed stale-tab and failed-write regression checks.

Returning to v0.4.1 on the same origin produced `VersionError`. The database remained at version 5 with its records and draft intact. Returning to the v5-compatible build recovered access to them. Browser data was preserved throughout the recovery sequence.

Local `npm run lint`, `npm run typecheck` and `npm run build` passed. `npm test` passed 335 tests across 34 files. `npm run test:e2e -- --workers=3 --reporter=dot` passed 774 Chromium tests with no failures or skips. `git diff --check` passed. Both revisions built successfully. PDF tests reported standard font configuration warnings.

The exercise used local builds and synthetic data. Production-origin migration and rollback remain unverified. Native browser and physical-device acceptance, native QR scanner actions, manual screen-reader checks and direct comparison with the original invoice sample remain outstanding. Playwright results do not establish native Safari acceptance.

## v0.5.0-rc.1 local candidate verification

The local candidate based on `70e0dd2c11a8dd126771c8952853bbca97797b90` changed package version metadata and release documentation. Settings and the sidebar displayed v0.5.0-rc.1. The registry retained 44 utilities across 11 categories, IndexedDB 5, preference schema 4 and backup format 4.

On Windows with Node.js 26.13.0 and npm 11.20.0, `npm run lint`, `npm run typecheck`, `npm test` and `npm run build` passed. Vitest passed 335 tests across 34 files. `npm run test:e2e -- --workers=3 --reporter=dot` passed all 774 Chromium tests with no failures or skips. PDF tests reported standard font configuration warnings. Markdown link validation and `git diff --check` passed.

These results cover the local candidate. Protected preview acceptance and production promotion remain subject to separate verification and approval.

## v0.5.0 final version verification

The local final version was prepared from accepted candidate `3fa426fcc808b44ad2a3e8c0f87f51d341472a36`. Only version metadata and documentation changed. Settings and the sidebar displayed v0.5.0. The registry contains 44 utilities across 11 categories. IndexedDB remains at 5, with preference schema and backup format 4.

On Windows with Node.js 26.13.0 and npm 11.20.0, `npm run lint`, `npm run typecheck`, `npm test` and `npm run build` passed. Vitest passed 335 tests across 34 files. `npm run test:e2e -- --workers=3 --reporter=dot` passed 774 Chromium tests with no failures or skips. PDF tests reported standard font configuration warnings. Markdown link validation and `git diff --check` passed.

The [same-origin migration exercise](#indexeddb-migration-and-recovery-verification) verified local recovery using synthetic data. Production-origin migration and rollback remain unverified. Final-version hosted CI and staged production verification are recorded in the [publication verification](#v050-publication-verification).

## v0.5.0 publication verification

[Main CI](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/50709225931) passed at `39075a425a0753c1d6f7f8930176b2d1784579ff`. The matching staged production deployment `dpl_EfjpiTHPpnnMbeWPqdzA4jLGNgXr` displayed v0.5.0 and 44 utilities across 11 categories. Synthetic JSON formatting and text counting worked.

After manual promotion on December 21, 2026 at 02:07:10 UTC, the public domain returned HTTP 200 and resolved to the same deployment. The version, inventory and representative workflows were verified again. Sampled browser console and Vercel error logs showed no errors. Automatic domain assignment remained disabled and deployment protection remained enabled.

The [release](https://github.com/hectordoesgorug/BPOEssentials/releases/tag/v0.5.0) was published at 02:12:42 UTC. Native browsers, physical devices, manual screen-reader acceptance, native QR actions and direct invoice sample comparison remain limited as recorded above. Production-origin migration and rollback remain unverified.

## Batch 2 local verification

Local ESLint, TypeScript and the production build passed. Vitest passed 363 tests across 36 files. Focused Chromium passed 60 tests across desktop, tablet and mobile. The full Chromium run passed 867 tests with no failures or skips. Three layout tests were added after the full run and passed in the focused run. Chromium emitted Node color-environment and PDF standard-font warnings.

The QA scorecard retains applicable-metric scoring and category-weight normalization. Regression cases cover 24 pp, 30 pp, 30 pp, 0 pp and N/A for a 30% category, along with all-N/A and Auto-Fail handling. Browser checks cover required audit details, failed-metric feedback, export gating, compact rows, centered checkboxes and multiline feedback.

Local PDF and DOCX samples covered passed, failed, N/A and Auto-Fail outcomes. The PDFs and Word-rendered DOCX files were visually inspected for status colors, prominent final scores, triggered rows and long feedback. The long Auto-Fail sample produced a 19-page PDF and a 10-page Word rendering. PDF export retains the 40-page limit.

Phone checks cover geographic labels, multiple codes for one region, country and territory distinctions, validated subscriber and national numbers, E.164 clipboard output, invalid input, country changes and Reset. Clear descriptions were checked on hover and keyboard focus, with existing actions retained. The [Clear inventory](FEATURE_CATALOG.md#clear-controls) records each description.

Local Chromium layout measurements covered QA and Phone Finder at 360, 768, 1,280 and 1,700 CSS pixels in Light and Dark. All 16 combinations had no page overflow. Checkbox centers were within 0.01 CSS pixels of their cells. Native browser, screen-reader and physical-device acceptance remain unverified.

## QA layout and utility name verification

Local ESLint, TypeScript and the production build passed. Vitest passed 363 tests across 36 files. Focused Chromium passed 156 tests and the final full run passed 879 with no failures or skips. An earlier full run passed 878 and failed one phone test during hydration. The test now waits for the workspace to become ready and passed on all three viewport projects. Chromium reported Node color-environment and PDF standard-font warnings.

Chromium measured QA columns and feedback height before and after unbroken text, validation and outcome changes. All eight viewport and theme combinations retained their dimensions. Desktop testing also exercised manual vertical resizing. Phone completion and QA were inspected at 360, 768, 1,280 and 1,700 CSS pixels in Light and Dark. All 16 layouts had no page overflow.

At 1,280 and 1,700 pixels in both themes, all 55 sidebar utility labels measured 13.5 CSS pixels with no horizontal clipping. Browser tests cover the six renamed tools, their existing routes, previous-name searches and Favorites.
