# Feature catalog

## Career and Resources

The directory lists Job Search, On the Job, Learning & Certificates, Suggested Reading, Résumé Builder and Cover Letter Builder in that order. All six use the expanded workspace when space permits.

Job Search contains 23 job boards and 50 interview questions with individual guidance and a STAR guide. On the Job contains 154 glossary terms and 33 software resources. Learning & Certificates contains 24 individual courses and modules plus six provider resources. Suggested Reading contains 14 articles and 15 books. The smaller external-resource collections remain below the initial coverage targets.

| Collection | Category counts |
| --- | --- |
| Job boards | General employment 8, Philippine employment 5, remote employment 6, virtual assistance and freelance 4 |
| Glossary | Contact center operations 24, performance metrics 23, workforce management 21, quality assurance 19, sales 17, virtual assistance 15, freelancing 15, technical support 20 |
| Software | CRM 2, help desk 3, communication 7, project management 4, time tracking 2, office productivity 2, scheduling 1, design 5, password management 2, remote support 4 |
| Learning | Sales and marketing 9, IT and technical support 9, data and analytics 4, AI and automation 2, customer service 1, communication 1, professional development 4 |
| Articles | Technology 4, customer experience 3, productivity 3, communication 4 |
| Books | Productivity 4, psychology 2, communication 4, leadership 2, sales and negotiation 1, customer experience 2 |

Resource links and verification dates are bundled in `src/lib/career-resources.ts`. Review official pages manually before adding or updating an entry. Check availability, pricing, certificate requirements and regional restrictions individually. Update the date after review and remove entries that cannot be verified. Some sites restrict access, and terms can change.

The December 23, 2026 review used official platform, pricing, course and publisher pages. The supplied BossJob, OnlineJobs.ph and Kalibrr links could not be checked directly. Provider information was reviewed through [BossJob](https://bossjob.com/blog/terms-and-conditions/), [OnlineJobs.ph](https://www.onlinejobs.ph/aboutus) and [Kalibrr](https://neo-blog.kalibrr.com/blog/id/faqs-for-jobseekers-filipino-jobseekers-guide-to-the-kalibrr-digital-career-fair). The supplied links are labeled accordingly. PhilJobNet remains excluded. Subscription courses and paid certificates are labeled separately from free learning. Provider catalogs and assessments use variable or unavailable classifications where appropriate. The supplied Resume.io courses page could not be verified. [Resume.io support](https://help.resume.io/en/articles/3785920) describes related career tools.

Software reviews included the [ArtCraft pricing page](https://getartcraft.com/pricing), [Proton Mail plans](https://proton.me/mail/pricing), [Inkicity](https://inkicity.com/), [WhatsApp](https://www.whatsapp.com/), [Viber support](https://help.viber.com/hc/en-us/articles/8805819863837-Is-Rakuten-Viber-free), [Discord Nitro](https://discord.com/nitro) and [Iriun pricing guidance](https://iriun.net/ufaq/is-iriun-webcam-free/). The learning directory also links to [LinkedIn certificate guidance](https://www.linkedin.com/help/learning/answer/a705867/learning-certificates-of-completion-overview?lang=en) and [TestDome pricing](https://www.testdome.com/pricing).

Reference sections use keyboard-accessible ribbons, category-tinted cards and compact filter menus. Glossary retains keyword and acronym search. External links are blue and underlined. Interview cards expand independently, and the STAR guide uses separate colors for its four steps. Resource cards use generic Lucide icons. No third-party logos, covers or thumbnails are bundled because redistribution permission was not established. The MIT license covers original project material.

Both builders retain independent drafts in memory across internal navigation in the same application tab and export PDF and editable DOCX. Write mode opens individual sections in the editing pane. Select a section on the document canvas to return to its editor. Wide workspaces use a taller preview canvas, allowing the page to scroll. The résumé editing pane matches the preview height and scrolls independently. The cover-letter editor retains its viewport-sized height. Short viewports retain a smaller canvas. Narrow workspaces provide Edit and Preview navigation. Fit page fits a sheet within the canvas, Fit width allows vertical scrolling, and manual zoom affects the preview only. Cover letters include a live body word count, optional writing prompts and an advisory multipage notice.

Contact details include email, phone, location, LinkedIn, website and optional additional information. A name and meaningful contact information are required for export. Work entries include the employer, location, month and year dates, a current-position option and one accomplishment bullet per line. Education supports a qualification, institution, field, dates and honors. Certifications include the credential, issuer and award month. Empty fields are omitted. Entry cards provide separate controls for reordering and removal.

Design mode provides template, typography, color and page controls. Résumés also support section ordering and visibility. Personal details remain visible. Hidden sections retain their entries and are excluded from exports. Reset design restores the default settings and section layout while preserving entries and their order. Confirmed tool Reset clears the draft and settings.

Classic and Standard Professional use a single column with restrained headings. Modern and Modern Professional add a header rule, larger title and more paragraph spacing. Contemporary uses two columns and a header rule. Minimalist uses a smaller title and tighter paragraph spacing. Preview template candidates using synthetic samples before applying them. Design summaries show applied settings. Two-column résumés may be less suitable for automated parsing.

Defaults are A4, 11 pt body, 13 pt headings, 1.35 line spacing, 48 pt margins, Normal spacing and BPO blue. Body size ranges from 9–14 pt, headings from 12–22 pt and line spacing from 1.1–1.8. Margins are 36, 48 or 64 pt. Paper may be A4 or US Letter. Custom accent colors are adjusted for contrast on white paper.

Documents are limited to 30,000 characters and résumés to 12 entries per section. PDF uses selectable text with standard Helvetica and rejects unsupported characters. DOCX retains Unicode and editable paragraphs, using Arial. Editor-controlled pagination and column flow may differ from the PDF preview. Preview rendering is approximate for unsupported PDF characters. Neither template guarantees automated parsing compatibility.

Save Draft and Load Draft use a browser-local JSON file with format `bpo-career-draft`, version 1 and a résumé or cover-letter type. The résumé toolbar places each label beside its icon. Files retain entered fields, section order and visibility, and applied design settings. Hidden entries are included. Preview zoom and navigation are excluded. Incomplete drafts can be saved. Imports validate the entire file, including allowed fields, limits, dates and settings, before offering replacement of an existing draft. Invalid or cancelled imports leave the editor unchanged. Files are limited to 4 MiB and 30,000 field characters. Saved JSON contains personal information and is not encrypted. The builders do not automatically save drafts or include them in application backups.

Changes since the last loaded draft or successful draft-file preparation are marked unsaved. If either draft has unsaved changes, the tab requests a native departure warning when reloading, closing or leaving the application document. Browser support and prior interaction determine whether a warning appears. Save Draft explicitly to retain work after departure; browsers may not notify the app whether the prepared file was saved. Confirmed Reset clears the selected draft, including its unsaved state. See [DD142-A](DESIGN_DECISIONS.md#dd142-a--career-draft-retention-within-a-tab).

## Document preview controls

The builders, Invoice Generator, PDF Editor, Sign PDF and PDF to Word share zoom controls. Zoom out and in show the current percentage. Fit page fits the selected sheet within the preview area, while Fit width permits vertical scrolling. Page navigation remains separate. Fit settings respond to the available space and selected page dimensions.

Invoice Generator places its labeled download icon in the preview header. Page navigation is centered independently below it.

Zoom changes the display only. Invoice downloads use the generated PDF, PDF Editor and Sign PDF retain document-relative placement, and PDF to Word conversion keeps its selected mode and DPI. PDF previews remain subject to existing rendering limits. Word previews can differ from the final document.

## Version 0.6.0 additions

The published v0.6.0 registry contains 61 entries across 12 categories. The v0.5.0 recovery inventory contains 44 utilities across eleven categories. Since v0.5.0, the registry adds six text/developer tools, five work, communication, image and file utilities, and six Career & Resources entries. These additions keep transient inputs and results in memory unless a documented save or export action is used.

Date Calculator, KPI Calculators, EOD/Handover Generator, Font Browser, QR Generator and Scanner, and JSON Formatter retain their existing routes and IDs. Search also recognizes their previous names.

Sales tracks converted and non-converted contacts, independent quotas and exports. Quotas show remaining amounts or surpluses. Edit a conversion's amount and notes with its row action. Clear removes entries while retaining quotas and currency. Currency changes the denomination without conversion. Downloads use the local calendar date in the filename. PDF and DOCX exports contain tables for the dashboard, quotas and contacts.

QA Scorecard starts with Resolution (70%), Communication (10%) and Compliance (20%). Metrics use Passed and N/A selections. An unchecked applicable metric receives zero credit and requires feedback. Failed rows show `Leave feedback*` and a visible marker when feedback is missing. Passed and N/A rows show `Optional`. Changing status keeps the feedback. Download stays disabled while required feedback is blank or whitespace only. The count beside Download tracks those rows. Contact ID, Channel, Contact Date, Evaluator and Agent are required for downloads. Department/Team remains optional. The table keeps fixed column widths. Feedback wraps and scrolls vertically, and can be resized vertically by the user. Invalid feedback is indicated in the field and the validation summary below the table. Category performance is passed divided by applicable metrics. Categories with no applicable metrics are excluded from the weight denominator. An all-N/A assessment is unscorable. Critical triggers and manual Auto-Fail set the effective score to zero and retain the raw score when available.

Save Form validates category weights and definitions. Clear removes audit details, outcomes and feedback while retaining the definition and passing rate. Reports include the local audit date at download time, category results and metric feedback. The metric breakdown and assessment use labeled, colored statuses. PDF and DOCX filenames use the contact ID or QA-Scorecard when empty. Reports repeat table headings across pages. PDF export renders pages as images and stops with an error above 40 pages.

Add Caption supports Meme, Caption Bar, Text and Custom modes with JPG and PNG downloads. Custom captions can be selected, edited, dragged or moved with arrow keys. Clear removes captions and restores defaults while retaining the image. Reset clears the whole workspace. Encryption uses the [EVRY v1 format](FILE_SAFETY.md#local-encryption-format). Phone Number Formatter uses the package numbering metadata for number validation and formatting and the [pinned NANP geographic prefixes](ROADMAP.md#geographic-area-data-feasibility) for partial geographic labels. Search geographic labels by city, region or code. A label can describe part of an area code. The finder shows the calling prefix beside the subscriber or national-number field and copies validated E.164 numbers. A separate copy action beside the prefix copies the calling code. The bundled geographic mapping is not complete NANP coverage.

## Workspace controls

Keyboard Shortcuts places search before the operating system, application or desktop, and command category menus. Changing systems updates the available applications. Controls wrap on narrow screens.

Sign PDF offers Draw, Type and Upload in a single control. PDF to Image places Resolution and DPI side by side when space permits.

Image Compressor reports each source filename, before and after sizes, percentage change, dimensions and output format. Failed files show an error. Successful downloads remain available when another file fails.

## Clear controls

Clear buttons expose the following descriptions on hover and keyboard focus. Shared controls apply to each named tool. Settings data management and workspace Reset retain their existing behavior.

| Tool or control | Description |
| --- | --- |
| Word and Character Counter, Case Converter | Clear the source text. |
| Text Cleaner | Clear source text and restore cleaning options. |
| JSON Formatter | Clear JSON and results. Restore two-space indentation. |
| Base64 Encoder/Decoder, URL Encoder/Decoder | Clear source text and restore encoding options. |
| Markdown Editor, Stylized Text | Clear the source text. Keep the workspace settings. |
| Sales & Conversion Tracker | Clear all contacts. Keep quotas and currency. |
| QA Scorecard | Clear audit entries, scores and feedback. Keep the current form and passing rate. |
| Add Caption | Clear captions and caption settings. Keep the image. |
| Phonetic Alphabet | Clear the text to spell. Keep the alphabet search. |
| Daily Checklist | Clear completed one-off tasks. Keep unfinished and recurring tasks. |
| Meeting Planner | Clear the date, meeting selection and duration draft. Keep participants, schedules and saved settings. |
| Phone Number Formatter, phone panel | Clear the phone number, country context and formatted results. |
| Phone Number Formatter, finder | Clear country and area searches, selections, subscriber number and completed number. |
| EOD/Handover Generator | Clear both form tabs, the handoff preview and status. Keep the current tab. |
| Image to Text | Cancel loading and recognition. Clear the image, region and text. Keep recognition and formatting settings. |
| Date Calculator | Clear dates and holidays. Keep the mode and excluded weekdays. |
| KPI Calculators | Clear calculation inputs and results. |
| Time Zone Converter | Clear the reference location, date and time. Keep destinations and display settings. |
| Image Compressor, Image Resizer, Image Converter | Clear selected images, results and image settings. |
| Bulk File Renamer | Clear selected files and rename results. |
| PDF Compressor | Clear selected PDFs, results and compression settings. |
| PDF Merger, PDF Splitter, Sign PDF, PDF to Image | Clear selected PDFs, edits and results. |
| Sign PDF signature control | Clear the drawn signature. Keep the PDF. |
| PDF Editor | Clear the PDF and all edits. |
| Text Diff | Clear both texts and comparison results. |
| Speaker and Headphone Tester | Clear listening observations. Keep audio settings. |
| Password Generator | Clear generated passwords and status. Keep generator settings. |
| Microphone Tester | Clear the recording and playback. Keep microphone settings. |
| Webcam Tester | Clear the captured image. Keep camera settings. |

**Status:** Nine Batch 1 utilities shipped in 0.1.0. Ten Batch 2 utilities shipped in 0.2.0. Version 0.3.0 adds eleven Batch 3 utilities and Holiday Calendar, for 31 utilities across eleven categories. M16 acceptance is complete within the [recorded limitations](TEST_PLAN.md#release-preparation-and-acceptance). The inventory counts the tools named in each batch.

| Candidate category | Example candidates |
| --- | --- |
| Time and scheduling | World clock, time zone conversion, shift duration, break timer, working days, schedule planner |
| Salary and compensation | Salary, hourly rate, overtime, night differential, estimated take-home pay, currency conversion |
| Text utilities | Word/character count, case conversion, duplicate line removal, whitespace cleanup, comparison |
| Communication | Email templates, canned responses, phonetic alphabet, call scripts |
| Performance metrics | AHT, CSAT, FCR, service level, occupancy, schedule adherence |
| Productivity | Notes, tasks, time tracking, Pomodoro, work logs |
| Career and training | Typing test, interview questions, terminology, call handling exercises |
| Technical utilities | Connectivity checks, keyboard and microphone testing, file conversion, screen resolution |

## Version 0.6.0 development

At the first v0.6.0 batch checkpoint, the directory contained 50 utilities across 11 categories. The additions at that checkpoint were ordered as follows within their categories.

| Category | Position |
| --- | --- |
| Text Utilities | Text Cleaner, Markdown Editor, Text Diff, Stylized Text, Lorem Ipsum Generator |
| Design Utilities | Font Browser and Preview, Color Picker, Image Color Analysis |
| Developer Utilities | Random Number Generator, Unit Converter, JSON Formatter and Validator |
| Communication | Communication Templates, End-of-Day & Shift Handoff Generator |

Markdown Editor supports headings, emphasis, underline, lists and tasks, quotes, code, rules, links, image descriptions, tables, strike, highlight, super- and subscripts, common emoji shortcodes, heading IDs, footnotes and definition lists. HTML is displayed as text except for supported underline tags. Images are never fetched. TXT exports rendered text and MD exports the source. PDF exports contain rendered page images, with font coverage dependent on the browser. DOCX exports use editable text and document structures. Complex formatting and typography can differ between applications. PDF export is limited to 40 pages. Side-by-side panes synchronize by relative scroll position. Stacked panes scroll independently.

Notes uses the shared formatting controls and renderer. Existing stored text remains unchanged. Stylized Text previews Unicode styles in its selector and preserves unsupported characters. Font and assistive-technology support varies. Lorem Ipsum Generator limits paragraphs to 50, sentences to 200 and words to 2,000.

Color Picker converts HSL and RGB values, generates hue relationships and lightness scales, and supports locked palette colors. Scale swatches copy their HEX values without changing the base color. Screen sampling depends on browser support. Unit Converter uses 96 CSS pixels per inch and configurable font sizes for rem and em. Displayed numbers use grouping where appropriate, while copying and swapping use the underlying numeric values. Average years use 365.25 days and months use one twelfth of that year. Data prefixes distinguish decimal and binary sizes. Number bases use exact integer arithmetic with a 1,024-character input limit.

The shift handoff form retains values across its two pages. The preview and plain-text copy include only populated fields. Email Format copies an email-ready note to the clipboard and uses “Dear team,” when no responsible person is entered. Print opens the browser print dialog for the current note, including Save as PDF where available. All six new tools keep inputs and results in memory. Invoice draft storage and backup exclusions remain unchanged.

## Evaluation criteria

For each candidate, record purpose, user need and rationale, priority, inputs and outputs, formulas and assumptions, validation, privacy, persistence, dependencies, accessibility and acceptance tests. Compensation and performance metrics require documented definitions and accuracy checks. Technical diagnostics must account for browser limitations and permissions.

Candidate status progression: proposed → approved or deferred → specified → implemented → verified → released. These are separate states.

## Utility inventory (DD002 and DD042)

The [original 33](FEATURE_DISCOVERY.md) plus Meeting Planner, Date and Working Days Calculator, Phonetic Alphabet and Performance Metrics Calculator give **37 batched utilities** (9 + 10 + 11 + 7). Communication Templates replaces Email Templates. Focus & Break Timer expands Focus Timer. Bulk File Renamer moves to Batch 3. These changes add no other entries.

The earlier queue left Salary and Pay Calculator, Typing Speed Test and Text Comparison unassigned, for 40 named utilities. DD094–DD118 supersede that planning state. The approved Batch 4 inventory appears below.

### Batch 1 — Foundational utilities (9)

Difficulty: Low. First-release scope approved (DD007). See [Batch 1 specifications](BATCH_1_SPEC.md) for approved tool-level scope and technical baselines.

- Word and Character Counter (DD019 — extended statistics, implemented)
- Case Converter (DD020 — seven formats, implemented)
- Text Cleaner (DD021 — selectable operations, implemented)
- World Clock (DD022 — customizable cities, implemented)
- Caption Formatter (DD023 — presets and preview, implemented)
- Hashtag Organizer (DD024 — extended organization, implemented)
- JSON Formatter and Validator (DD025 — extended formatting, implemented)
- Base64 Encoder/Decoder (DD026 — UTF-8 text only, implemented)
- URL Encoder/Decoder (DD027 — component and complete URI modes, implemented)

Considerations: Mostly deterministic text operations and basic browser time APIs; Base64 is limited to UTF-8 text; file processing is deferred under DD026.

### Batch 2 — Daily work utilities (10)

The [Batch 2 tools](BATCH_2_SPEC.md) bring 0.2.0 to 19 tools across seven categories. [DD058](DESIGN_DECISIONS.md#dd058--release-acceptance-limitations) records the scope of acceptance. The sixteen metrics share one utility.

| Utility | Category | Decision |
| --- | --- | --- |
| Time Zone Converter | Time & Scheduling | DD043 |
| Meeting Planner | Time & Scheduling | DD044 |
| Work Hours Calculator | Time & Scheduling | DD045 |
| Date and Working Days Calculator | Time & Scheduling | DD046 |
| Communication Templates | Communication | DD047 |
| Phonetic Alphabet | Communication | DD048 |
| Focus & Break Timer | Productivity | DD049 |
| Daily Checklist | Productivity | DD050 |
| Notes | Productivity | DD051 |
| Performance Metrics Calculator | Performance Metrics | DD052 |

Version 0.3.0 also includes Holiday Calendar in Time & Scheduling. The historical batch queue counts above predate this addition. It uses [bundled dates and coverage notes](HOLIDAY_CALENDAR_DATA.md), including partial and unavailable country years.

### Batch 3 — File, image, design and document utilities (11)

The [specification](BATCH_3_SPEC.md) covers eleven utilities implemented in M14–M15. Version 0.3.0 contains 31 utilities across eleven categories. The candidate passed [CI](https://github.com/hectordoesgorug/BPOEssentials/actions/runs/49840400063), and the [published revision](DEPLOYMENT.md#version-030-publication) passed main CI.

| Utility | Category | Decision |
| --- | --- | --- |
| Bulk File Renamer | File Utilities | DD060 |
| Image Compressor | Image Utilities | DD061 |
| Image Resizer | Image Utilities | DD062 |
| Image Converter | Image Utilities | DD063 |
| Font Browser and Preview | Design Utilities | DD064 |
| Image Color Analysis | Design Utilities | DD065 |
| PDF Merger | PDF Utilities | DD066 |
| PDF Splitter | PDF Utilities | DD067 |
| Sign PDF | PDF Utilities | DD068 |
| PDF to Image | PDF Utilities | DD069 |
| Invoice Generator | Work & Billing | DD070 |

### Batch 4 — Additional utilities (15 implemented)

The [Batch 4 specification](BATCH_4_SPEC.md) defines the approved scope under DD094–DD123. All fifteen tools are included in the published 0.4.0 release, bringing the inventory to 46 utilities across twelve categories. The preceding 0.3.0 release contained 31 utilities across eleven categories.

| Utility | Category | Decision |
| --- | --- | --- |
| Text Comparison | Text Utilities | DD104-A |
| Typing Speed Test | Productivity | DD105-A |
| Keyboard Shortcuts | Productivity | DD106-A |
| Random Number Generator | Developer Utilities | DD112-A |
| Password Generator | Developer Utilities | DD113-A |
| Keyboard Tester | Diagnostics | DD110-A |
| Webcam Tester | Diagnostics | DD109-A |
| Device Information | Diagnostics | DD111-A |
| Microphone Tester | Diagnostics | DD107-A |
| Speaker and Headphone Tester | Diagnostics | DD108-A |
| QR Code Generator and Scanner | Developer Utilities | DD114-A |
| Image to Text | Image Utilities | DD100-A |
| PDF Compressor | PDF Utilities | DD101-A |
| PDF Editor | PDF Utilities | DD102-A |
| PDF to Word | PDF Utilities | DD103-A |

| Category | 0.3.0 baseline | Batch 4 additions | Planned total |
| --- | ---: | ---: | ---: |
| Text Utilities | 3 | 1 | 4 |
| Time & Scheduling | 5 | 0 | 5 |
| Productivity | 3 | 2 | 5 |
| Communication | 2 | 0 | 2 |
| Work & Billing | 3 | 0 | 3 |
| PDF Utilities | 4 | 3 | 7 |
| Image Utilities | 3 | 1 | 4 |
| Social Media | 2 | 0 | 2 |
| Design Utilities | 2 | 0 | 2 |
| File Utilities | 1 | 0 | 1 |
| Developer Utilities | 3 | 3 | 6 |
| Diagnostics | 0 | 5 | 5 |
| Total | 31 | 15 | 46 |

Background Remover, Internet Speed Test and Grammar Checker are deferred. Website Palette Extractor is discarded. Salary and Pay Calculator is removed from the standalone backlog. See DD097-A. The historical discovery queue above predates these decisions.

### M19A development inventory

Version 0.4.0-dev.1 added Text Comparison, Typing Speed Test, Keyboard Shortcut Directory, Random Number Generator, Password Generator, Keyboard Tester, and Speaker and Headphone Tester. At M19A completion the development registry contained 38 utilities across twelve categories. The published 0.3.0 inventory contains 31 utilities across eleven categories.

### M19B development inventory

At M19B completion, Device Information, Microphone Tester, Webcam Tester and QR Code Generator and Scanner brought the development inventory to 42 utilities across twelve categories.

Device Information reports browser-exposed graphics information locally. QR scanning accepts uploaded or dropped images. Microphone and webcam capture remain in dedicated tabs.

### PDF Compressor development inventory

At the PDF Compressor checkpoint, one PDF utility brought the development inventory to 43 utilities across twelve categories. It offers structural rewriting and acknowledged raster compression. The published inventory remains 31 utilities across eleven categories.

### Release candidate inventory

The v0.4.0 registry contains 46 utilities across twelve categories. Image Utilities includes Image-to-Text. PDF Utilities includes PDF Compressor, PDF-to-Word Converter and PDF Editor. The v0.3.0 inventory contained 31 utilities across eleven categories.

## Current development inventory

The published v0.6.0 registry contains 61 entries across 12 categories. The v0.5.0 recovery inventory contains 44 utilities across eleven categories. Caption Formatter and Hashtag Organizer remain retired, removing the Social Media category; legacy hashtag collections remain in IndexedDB and backup exports.
