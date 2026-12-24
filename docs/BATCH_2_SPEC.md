# Batch 2 — Daily work utility specifications

**Status:** Scope approved on 2026-12-14 under [DD042–DD054](DESIGN_DECISIONS.md#dd042--revised-batch-2-scope). [DD055–DD057](DESIGN_DECISIONS.md#dd055--storage-limits-and-compatibility-safeguards) finalized limits and behavior on 2026-12-15. All ten utilities shipped in 0.2.0 with the [DD058 limitations](DESIGN_DECISIONS.md#dd058--release-acceptance-limitations). See the [catalog](FEATURE_CATALOG.md) for categories and the [roadmap](ROADMAP.md) for delivery.

## Shared requirements

Each utility gets a dedicated route, page title, searchable registry entry, favorite control and visit tracking. Use the shared responsive shell, themes, keyboard controls, visible focus and labeled validation. Explain empty results, preserve rejected edits for correction where possible and invalidate stale outputs. Confirm destructive changes except the two actions in [DD141-A](DESIGN_DECISIONS.md#dd141-a--immediate-note-deletion-and-checklist-cleanup). Explicit copy and download actions must report failures and offer selectable text where possible.

Process locally. Keep all inputs, results and searches temporary except the fields listed in the [storage specification](FOUNDATION_SPEC.md#batch-2-storage-and-backup). Never put content in URLs, logs or external requests. Render user text literally. The same privacy rules apply to imports and exports.

Preserve calculation precision until display and round ties away from zero. Implementation defaults below apply from 0.1.1 onward. See [verification results and limitations](TEST_PLAN.md#batch-2-local-verification) for executed checks. Acceptance examples describe expected behavior.

## Time Zone Converter (DD043)

Choose one reference location and multiple destinations by searching city names and IANA zones. Reuse the World Clock catalog. Automatically convert edits to reference date, time or location. Show each local date and time, UTC offset, signed offset difference from the reference at that instant and relative day (including previous and next day). Offer 12h/24h and individual or combined copying. Save only locations and display format. No history or saved conversions.

Provide a Now action beside the date that captures the current instant rounded to a minute, converts it into the selected reference zone and refreshes destinations. Reset clears the date and time. On a repeated reference time, select the occurrence matching the captured instant. Never use device-zone wall time for a different reference zone.

Reject nonexistent wall times. For a repeated time show both offsets and instants and require a choice before conversion. Clear that choice when the source changes. Never silently substitute the device zone.

- Both tools support dates in 2000–2099 and up to 20 locations including the source or reference. Input precision is one minute. Start with catalog cities and recognized named zones. Flag unsupported zones without changing stored selections. Use the [architecture feasibility checks](ARCHITECTURE.md#batch-2-integration).
- Acceptance — New York on 2026-03-08 at 02:30 has no result. On 2026-11-01 at 01:30 offer 05:30Z and 06:30Z. Verify Kathmandu (+05:45), year rollover, both formats, copy scopes and absence of source dates in backups.

## Meeting Planner (DD044)

Compare a reference location and date with multiple participant locations in a local-time timetable. Use the [meeting planner](https://www.timeanddate.com/worldclock/meeting.html) as a functional reference only. Use the app’s own layout, code, artwork and branding. Provide previous/next reference date controls, 15-, 30- and 60-minute rows, meeting duration and per-location working days and hours.

Present a schedule grid with the reference location first in the columns and chronological candidate starts in rows. Keep the header and time-slot column visible while scrolling. Show local times in 12-hour format and date transitions as needed. Distinguish a start that fits the entire meeting from ordinary working-hour cells. Clear removes the date, selected slot, duration draft, results and feedback. It keeps participants, weekly schedules, interval and saved duration. Reset confirms clearing saved locations and transient selection and result state, preserving unrelated preferences.

- Show working, sleeping and remaining non-working periods with a compact color legend and accessible cell descriptions. Default work is Monday–Friday 09:00–17:00. Sleeping hours are 22:00–07:00. Configured work takes priority. Distinguish repeated times. Skip nonexistent times and explain skipped dates.
- Highlight a start only when **every minute** of the meeting fits work for every location including the reference. Evaluate the actual interval across rows, midnight, offset changes and the edge of the displayed day. Mark partial rows accurately. Copy a summary with dates, zones, offsets, start and end for each location and elapsed duration.
- Generate starts from the reference day’s real instants, one row per selected elapsed interval. Use half-open intervals including start and excluding end. An overnight window belongs to its starting weekday. Monday 22:00–06:00 covers Tuesday until 06:00 even if Tuesday is unchecked. Reject equal endpoints. Defaults are 30-minute rows and a 30-minute meeting. Allow 1–1,440 elapsed minutes independent of row size. Recalculate on edits. Keep only locations, weekly windows, row interval and preferred duration. Exclude date, selected slot and summary. No saved meetings, participant profiles, invitations, calendar APIs or cloud scheduling.

Generate a local UTF-8 `.ics` download per selected slot following [RFC 5545](https://www.rfc-editor.org/rfc/rfc5545) §§3.1, 3.3.11, 3.6.1 and 3.8. Write BEGIN/END pairs for VCALENDAR (VERSION:2.0 and PRODID) and one nested VEVENT. Use a globally unique UID per event (random UUID), UTC DTSTAMP at generation and UTC DTSTART and exclusive DTEND in `YYYYMMDDTHHMMSSZ` without TZID. Include SUMMARY and DESCRIPTION. Escape backslash, comma, semicolon and logical line breaks in TEXT as `\\`, `\,`, `\;` and `\n`. Reject other control characters. Use CRLF including the final terminator, fold at 75 octets including continuation whitespace without splitting UTF-8 characters and start continuations with a space. Never interpolate raw property lines.

Acceptance — a 16:00 reference start that maps to 16:30 for a participant fails that participant’s 17:00 cutoff for a 45-minute meeting, even in 60-minute rows. Friday 22:00–06:00 covers Saturday 02:00. Test both DST transitions, a half-hour transition, quarter-hour offsets and no common opening. Parse the export independently, verify UTC duration and UID uniqueness, and round-trip multiline text with delimiters and long Unicode lines.

## Work Hours Calculator (DD045)

Enter one or more shifts with local start/end times, optional dates, paid and unpaid break durations and a configurable regular-hour threshold. Calculate gross, net, regular and overtime durations per shift and in total. Include decimal hours, an optional earnings estimate, a copyable summary and CSV export. Wall-clock arithmetic ignores DST, so elapsed time over a transition may differ. No statutory pay, currency conversion or saved attendance.

New and reset workspaces start with five undated weekday shifts, 09:00–17:00 with 60 unpaid minutes and zero paid minutes. The default total is 40 gross and 35 net regular hours. Rows can all be removed, and calculation and export require a valid nonempty result. Optional dates remain available for each row.

The latest valid calculation can be explicitly imported into Invoice Generator during the current tab session. Editing or resetting Work Hours invalidates the snapshot. The snapshot is held in application memory across internal navigation and is excluded from storage and backups.

- Allow 1–100 shifts. A 24-hour shift requires explicit dates. Input conventions are calculation on request, minute precision and dates in 1900–2199. Require both dates or neither. With no dates, infer next day only for an earlier end. Reject equal undated times. With dates use the entered difference, strictly positive and at most 24 hours. Reject overlapping dated shifts. Undated rows cannot establish overlap. Flag that limitation.
- Gross starts with end minus start. Reject negative breaks or combined breaks above gross. Net excludes unpaid breaks and includes paid breaks. Offer per-shift and total-period thresholds. Allocate regular minutes from the originally entered net time, in row order for total-period mode. The Overtime field uses minutes. Optional additional overtime extends the end by whole paid minutes and adds to gross, net and overtime after threshold allocation. The effective shift cannot exceed 24 hours or overlap another dated shift. Sum exact integer minutes before displaying decimal hours rounded to two decimals, nearest with ties away from zero.
- An optional bounded hourly rate, selected currency and overtime multiplier (default 1.5) estimate regular, overtime and total earnings. Reuse the supported currency catalog; currency selection only labels the entered rate and never converts it. Rates and multipliers use scaled decimal integer math. Round regular and overtime components separately to the currency's minor unit; round total earnings once from unrounded components, so the displayed component sum can differ from the displayed total by one minor unit. Empty rate leaves hour calculations available. These estimates do not calculate taxes, statutory pay or legal overtime.
- Copy summary and CSV include the applicable shift details and calculated totals; earnings are included when a rate is entered. CSV fields are quoted, embedded quotes escaped, line endings use CRLF, and user-supplied task labels beginning with spreadsheet formula characters are prefixed to reduce formula execution risk. Export occurs only after an explicit user action. Inputs and results remain temporary.
- Acceptance — 22:00–07:00 with 30 unpaid and 15 paid minutes gives 9 gross, 8.50 net and 0.50 overtime at 480. Adding a separate 4-hour shift leaves per-shift overtime unchanged. Five 9-hour rows with a 2,400-minute total-period threshold give 40 regular and 5 overtime hours. Test row-order allocation, mode changes, earnings rounding, malformed rates, formula-like CSV labels, stale results, reversed dates, excessive breaks and a DST night.

## Date and Working Days Calculator (DD046)

Offer Date Difference, Add/Subtract Calendar Days and Add/Subtract Working Days. Show calendar days, weeks and remaining days, working days and the resulting date where applicable. Use Gregorian date arithmetic independent of the device zone. Apply selected excluded weekdays and manually entered holiday dates once each. Persist only preferred excluded weekdays. No holiday service or history.

Present the date, calendar days and working days in distinct result blocks. Keep the plain-text summary available for copying.

- Calculate on request for valid dates in 1900–2199. Distinguish missing start and required end dates from out-of-range dates. Require the end date only for Date Difference. Reject reversed difference ranges, invalid dates, fractional steps, results outside range and all seven days excluded for working-day calculations. Bound signed steps to ±100,000 and holidays to 1,000. Default exclusions are Saturday and Sunday. Collapse duplicate holidays and ignore holidays on excluded weekdays.
- Date Difference includes both endpoints in inclusive mode. Exclusive mode includes the start and excludes the end. Apply weekday and holiday exclusions to that same interval. For both arithmetic modes the start is day zero. Count calendar days or eligible working days strictly after the start when adding and strictly before it when subtracting. Zero returns the input date unchanged. Weeks use complete groups of seven calendar days.
- Acceptance — 2024-02-28 to 2024-03-01 gives 2 exclusive or 3 inclusive days. With weekends excluded, Friday 2026-01-02 to Saturday Jan 3 gives one exclusive working day. An identical pair of dates gives zero exclusive days. From Monday 2026-01-05 subtract one working day with both weekend days excluded and Friday Jan 2 listed twice. Expect Thursday Jan 1. Repeat across device zones and test identical endpoints and month rollover.

## Communication Templates (DD047)

Provide read-only, original or appropriately licensed templates for email, live chat, customer support, call scripts and general professional communication. Exclude employer secrets. Search and categorize templates. Create, edit, duplicate or delete custom definitions. Duplicate a built-in to customize it. Display editable fields and a live plain-text preview with explicit copy. Save only custom definitions. Never save field values or generated replies. No AI, rich text, CRM or email delivery.

Show categories as independently expandable sections with counts and theme-aware accents. Use blue for email, teal for live chat, orange for customer support, purple for call scripts, green for general professional communication and neutral for custom categories. Start with all categories collapsed and no template selected. Expanding a category does not select a template. Show the preview placeholder until a template is selected. Expand matching categories during search and include custom categories. Reset follows the existing saved-template reset rules.

The bank contains 39 templates across the five categories. An optional subject of up to 200 UTF-16 units shares named values with the body and has a separate copy action. Validate the combined set of up to 50 placeholders. Existing records without a subject remain valid. The optional field uses the existing version 4 store and backup format. Older builds with strict record validation may reject records or backups containing subjects. Export and retain a compatible backup before downgrading.

- Use named placeholders, for example `Hello {{customer_name}}, thank you for contacting {{company_name}}.` Repeated names share one input. Keep unfilled names visible in preview. Never evaluate expressions, execute templates or render HTML. Allow up to 250 custom definitions with bodies of up to 20,000 UTF-16 units and 50 distinct placeholders each.
- Inside `{{` and `}}`, start the name with a case-sensitive ASCII letter followed by up to 39 letters, digits or underscores. Escape delimiters with `\{{` and `\}}`, and backslashes with `\\`. Reject unpaired, nested or invalid delimiters before save. Insert values literally in one pass. Mark blank or missing values in preview and block copy until complete. Reset substitutions on template change. Require a nonblank title, category and body. Search titles and bodies case-insensitively and filter by category. Limits are 2,000 UTF-16 units per value and 200,000 units of expanded text. Check size before expansion.
- Acceptance — two occurrences of `{{name}}` update together. A value containing another token or HTML stays literal. Test escaped tokens, missing fields, expansion limits, independent copies, deletion cancellation and backup exclusions.

## Phonetic Alphabet (DD048)

Provide a responsive searchable grid by letter or word using the [NATO spelling alphabet](https://www.nato.int/content/dam/nato/webready/news/2010-2019/2017/12/21/20180111_nato-alphabet-sign-signal.pdf). In A–Z order use Alfa, Bravo, Charlie, Delta, Echo, Foxtrot, Golf, Hotel, India, Juliett, Kilo, Lima, Mike, November, Oscar, Papa, Quebec, Romeo, Sierra, Tango, Uniform, Victor, Whiskey, X-Ray, Yankee, Zulu. Use [ICAO’s hyphenation](https://www.icao.int/sites/default/files/postalhistory/annex_10_aeronautical_telecommunications.htm) for X and match Xray in search. Convert automatically. Copy a single word or the full conversion. No retention, audio, quizzes or external lookup.

- Limit input to 20,000 UTF-16 units. Map ASCII letters case-insensitively and digits to Zero, One, Two, Three, Four, Five, Six, Seven, Eight, Nine. Separate output tokens with spaces. Emit [space], [tab] or [newline] per whitespace unit after normalizing line endings. Preserve ASCII punctuation literally. Identify every other code point as [U+XXXX] with at least four hex digits.
- Acceptance — `Aj 2!` gives `Alfa Juliett [space] Two !`. Check all letters and digits, emoji, repeated whitespace, narrow layouts, search and copy.

## Focus & Break Timer (DD049)

| Mode | Approved default |
| --- | --- |
| Countdown | 15 minutes |
| Pomodoro focus | 25 minutes |
| Short Break | 5 minutes |
| Long Break | 15 minutes |
| Lunch | 60 minutes for new installations |

Countdown, Short Break, Long Break and Lunch run independently. Only Pomodoro shows cycle progress and advances through its phases. The legacy `workplace` preference retains its saved duration and supplies the Lunch duration.

Configure durations, audible completion and optional automatic Pomodoro transitions. After four completed focuses use a long break and start the next cycle. Supply start, pause, resume and reset. Show remaining time, expected local completion while running and a global active indicator across internal navigation. One active timer per tab. Save preferences only. Reload or tab closure loses active state and cycle progress. No session history, service workers, notification permissions or external dependencies.

- Allow 1–180 minutes per duration. Controls use whole minutes with sound and automatic transitions off initially. Use a completion timestamp minus current time, clamped at zero. Pause freezes remaining time, resume sets a new target. Reset cancels the current cycle. Confirm before replacing an active timer. Apply duration edits on the next start. Recompute on visibility, focus and page return. Device clock adjustments can move the result.
- Show a native accessible horizontal progress indicator derived from the same active phase deadline and duration used by the timer. Pause freezes its value; resume continues from the saved remainder; a manually completed phase reaches 100%; an automatic successor starts at 0%. Reset returns to 0%. Do not add a separate progress interval or persist active progress.
- On late wake, complete the elapsed phase once. Start the next automatic phase at wake without credit for unseen cycles. Otherwise wait for Start. Browser suspension delays updates and alerts. User activation, mute settings and autoplay restrictions can prevent sound. Provide visible completion regardless.
- Acceptance — navigate while running, suspend beyond deadline and resume. Verify progress through start, pause, resume, reset, completion, background recovery and automatic transition, with one completion, no duplicate alerts, a long break after four actual focuses, independent tabs and no restoration after reload.

## Daily Checklist (DD050)

Create, rename, duplicate and delete named lists. Add, edit, reorder and delete tasks with keyboard support. Toggle completion both ways. Show completed/total and percentage. Save definitions, order, completion and reset settings. Offer manual reset and optional daily reset at a configurable local time for overnight workers. No history, deadlines, reminders, subtasks or collaboration.

Render independently collapsible cards with accent, count and progress. Keep each card's unsaved input when collapsed. Use a compact add button for recurring tasks and accessible swatches for accents.

- Show 0% for an empty list, otherwise round completed ÷ total × 100 to nearest integer, ties up. Duplicate with new IDs and unchecked tasks. Confirm manual reset and deletion. Automatic reset starts disabled. When enabled, set the baseline to the latest local scheduled boundary at or before now. Changing settings establishes a new baseline without clearing tasks.
- Each list may use one of the shared neutral, teal, blue, green, orange, purple, pink or amber accents. Existing lists default to neutral. A duplicate retains its accent, copies recurring tasks with new IDs and unchecked completion, and starts without one-off tasks. Deleting a list confirms that both its recurring and associated one-off tasks will be removed.
- Keep one-off tasks in the owning checklist's separate `oneOffTasks` array. Show recurring and one-off completion totals separately. Users can add, edit, reorder, complete, uncomplete, delete and explicitly clear completed one-off tasks. Clear immediately removes completed one-off tasks from the selected checklist without confirmation or undo. Daily and manual recurring resets never change one-off completion; clearing completed one-off tasks preserves unfinished items and every recurring task.
- Use device-local time and each checklist’s configured reset time. Reset at most once per period, including a repeated hour. While open, check every 15 seconds, on focus and page return, and before task edits. On startup or return from inactivity, compare the latest due boundary to the saved one. Apply one reset for all missed periods, clearing only completion flags and advancing the marker atomically. No execution while closed. Recalculate periods when the device time zone changes without repeatedly clearing tasks. Use the first valid minute after a gap and first occurrence in a fold. On device zone change recalculate locally, advancing only for a newer local boundary date **and** later instant. Never move the marker backward or reset twice for one date. Explain delayed resets after moving west.
- Acceptance — for 04:00 keep checks at 03:59 and clear at 04:00. Reopen after three days in two tabs and reset once. Test DST, east/west travel, failed writes, disabled reset, manual reset and order preservation.

## Notes (DD051)

Create, edit, pin and delete plain-text notes. Search titles and bodies. Sort by title, creation or modification date. Show both timestamps and live word and character counts using [Batch 1 conventions](BATCH_1_SPEC.md#word-and-character-counter-dd019). Provide pin, download, copy and delete icons in the editor toolbar with accessible labels and tooltips. Delete note removes the selected saved note immediately without confirmation or undo. Keep the note available if the write fails. Discarding unsaved edits still needs separate confirmation. Use separate list and editor views on constrained screens. No attachments, nested folders, revision history or sync.

- Allow up to 500 notes with bodies of up to 200,000 UTF-16 units. Autosave after 500 ms idle. Flush pending edits before internal navigation or editor exit where possible. Preserve unsaved edits across navigation and failed writes. Show unsaved, saving, saved, conflict or failed according to transaction state. Offer retry, copy and export after failure. Warn before leaving with unsaved changes where supported. Forced closure may lose them.
- Each note may use the shared accent swatches. Existing notes default to neutral. Accent changes use the same draft and autosave path as title and body edits. Accents are included in validated backup export and restore.
- Pin first then selected sort with stable ID tie-break. New explicitly creates a note, allowing an empty body and untitled display. Opening the tool creates nothing. Search case-insensitively. Copy and download the plain-text body unchanged. Name the download `<title>.txt` using the portable filename rules. A blank title uses `Untitled.txt` and a title reduced to nothing by sanitization uses `file.txt`.

The editor area shows the shared empty state when no draft is active. With no saved notes it reads 'No notes yet' and 'Create a note to get started.' With saved notes it reads 'No note selected' and 'Select a note to view or edit it.' Loading and unavailable storage remain separate states. Opening or creating a note replaces the placeholder immediately, and an unsaved draft remains visible.

The formatting toolbar edits the selected text or lines using Markdown heading prefixes, asterisks for bold and italic, and hyphens for bullets. Normal text removes a heading or bullet prefix. Underline uses the application-specific `++text++` marker. Preview renders only these supported constructs as text and semantic elements. Raw HTML, links and embedded resources remain literal text. Edit the markers directly in the textarea.

The body string and autosave path remain unchanged. Existing notes and older backups remain readable. Older builds, text exports and copies show the markers literally, and search matches them literally.

- Acceptance — edit during an in-flight save and confirm the newer text remains dirty. Exercise concurrent edits, quota failure, retry, reload, pin and sort, Unicode counts, immediate deletion, failed deletion and mobile list return without losing draft text.

## Performance Metrics Calculator (DD052)

Provide sixteen calculators in one utility. On Calculate, show the formula with substituted values, labeled result and a plain-language interpretation. Define every input before entry. Use one reporting period, population and channel per calculation. Count each contact once within its population. Users supply aggregates and eligibility rules. Keep inputs and results temporary. No dashboards, ranking, performance records or external integrations.

Each metric has an independently collapsible card. Inputs and results remain available when a card is collapsed. Results show the value and unit, formula, interpretation and a copy action.

Use two columns on suitable screens and one on narrow screens. Align cards to the start so expanded cards do not stretch adjacent cards.

| Metric | Approved calculation | Output and interpretation |
| --- | --- | --- |
| AHT | (Total talk + hold + after-contact work time) ÷ handled contacts | Seconds spent handling each contact on average |
| ATT | Total talk time ÷ handled contacts | Seconds of conversation per handled contact, excluding hold and wrap-up |
| Average Hold Time | Total hold time ÷ contacts placed on hold | Seconds per held contact, all holds combined, excluding queue time |
| Average ACW | Total after-contact work time ÷ handled contacts | Seconds of wrap-up per handled contact, including zero-work contacts |
| CSAT | Satisfied responses ÷ valid responses × 100 | % of valid survey responses meeting the stated satisfaction cutoff |
| FCR | First-contact resolutions ÷ eligible contacts × 100 | % resolved at first contact under the stated repeat-contact policy |
| NPS | (Promoters − detractors) ÷ total valid responses × 100 | Score in points from −100 to +100, including passives in total |
| Service Level | Eligible contacts answered within threshold ÷ eligible offered contacts × 100 | % answered by the stated wait limit, with consistent exclusions |
| Abandonment Rate | Abandoned contacts ÷ offered contacts × 100 | % of offers ended by the customer before answer |
| ASA | Total queue waiting time of answered contacts ÷ answered contacts | Seconds to answer on average, excluding abandoned waits |
| Occupancy | Handling time ÷ (handling time + available idle time) × 100 | % of available plus handling time spent handling, without double-counting concurrent work |
| Schedule Adherence | Time in adherence ÷ scheduled measured time × 100 | % of measured schedule spent in the expected activity |
| Shrinkage | Unavailable scheduled time ÷ total scheduled time × 100 | % of scheduled time unavailable for contact work |
| QA Score | Earned points ÷ applicable maximum points × 100 | % of possible points earned after excluding inapplicable questions |
| Contacts per Hour | Handled contacts ÷ productive hours | Contacts per productive hour under the stated productive-time policy |
| Conversion Rate | Successful conversions ÷ eligible opportunities × 100 | % of eligible opportunities converted |

Promoters score 9–10, passives 7–8 and detractors 0–6. Count only valid integer ratings. Derive total from all three disjoint counts. Never round the two component percentages separately.

### Numeric conventions (DD056)

Show the application formula and define the denominator for each metric. Do not offer employer-specific presets. Count at most one successful conversion per eligible opportunity. Reject successes above opportunities before rounding. Conversion Rate cannot exceed 100%.

- Require finite nonnegative inputs, counts as integers up to 1,000,000,000 per field and a QA limit of 1,000,000 with two decimal places. Reject blanks, malformed numbers, unsupported precision and every zero denominator, including zero handling plus zero idle. Permit zero numerators where consistent.
- Enter durations as whole seconds or H:MM:SS (minutes and seconds 00–59), with a maximum of 1,000,000 hours per field. Convert using 3,600 seconds/hour and 60 seconds/minute. For productive hours divide total seconds by 3,600 without intermediate rounding. Display results to two decimal places, nearest with ties away from zero. Use exact scaled integers for rounding and normalize negative zero.
- Reject subset counts, durations or points above their parent. Require positive hold time for a positive held population. Use a positive threshold in seconds and count answers exactly at threshold. Disclose that preaggregated inputs cannot verify individual eligibility. Percentages must be 0–100. The QA validation excludes bonus points. Time averages and productivity have no percentage cap. Reject totals outside the selected reporting population where the entered data permits that check.
- Acceptance — 600 talk, 120 hold and 180 ACW seconds over 10 contacts yield AHT 90, ATT 60 and ACW 18 seconds. Four held contacts give 30 seconds. With 2 promoters, 1 passive and 5 detractors expect −37.50 points. One contact in 90 minutes gives 0.67 per hour. For every formula test a known result, zero divisor, bounds and invalid input. Test 100% occupancy with zero idle, excluded QA items, over-counted conversions and negative rounding ties.

### Industry cross-check and differences

These are DD052 conventions. Employers can define different populations, timing boundaries and exclusions. Show the applicable distinction beside the calculator and request review before adopting any alternate formula.

- [NiCE on AHT](https://www.nice.com/glossary/what-is-contact-center-average-handle-time-aht) supports the voice calculation. [Amazon Connect metric definitions](https://docs.aws.amazon.com/connect/latest/adminguide/metrics-definitions.html) distinguish talk, wrap-up, queue answer time, held-only and all-contact averages. Use handled contacts for ATT and ACW even when an activity has no duration. ASA depends on when the platform ends queue timing. Occupancy depends on which states count as available or handling.
- **Material differences.** Amazon’s Service level X counts queue removals, which can include abandons. DD052 counts qualifying answers only. Amazon measures adherence against adherent plus non-adherent time, potentially beyond scheduled time. DD052 uses scheduled measured time. Abandonment against queued contacts can differ from all offers. [ICMI’s service level examples](https://www.icmi.com/files/StudentResourcePage/CCMetrics/Service_Level_Calculations_Handout.pdf) illustrate the impact of abandonment policy. Never infer exclusions or substitute vendor totals silently.
- [Qualtrics on CSAT](https://www.qualtrics.com/articles/customer-experience/what-is-csat/), [Zendesk on FCR](https://www.zendesk.com/blog/ccaas/call-center/call-center-management/) and [Bain on NPS](https://www.netpromotersystem.com/about/measuring-your-net-promoter-score/) support the response and resolution ratios. Satisfaction cutoffs, reopened cases and transfer rules require local definitions.
- [NiCE on shrinkage](https://www.nice.com/glossary/shrinkage) covers planned and unplanned unavailability. [CXone quality metrics](https://help.nice-incontact.com/content/metrics/qmmetrics.htm) distinguish raw points from averaged scores. DD052 does not implement critical-failure overrides. [RingCentral’s calls per hour](https://www.ringcentral.com/contact-center-metrics.html) excludes idle time. Define productive hours consistently. [Google Ads conversion rate](https://support.google.com/google-ads/answer/2684489) can exceed 100% when multiple actions count per interaction. DD056 counts each eligible opportunity at most once.

## Workspace refinements

Time-zone selectors order locations by their offset at the reference instant, then by name. Converter cards show the local date, time and UTC offset. Meeting Planner labels chronological rows as meeting starts and retains the reference date and duration calculation.

Opening a saved note shows its text preview. Edit opens the existing editor and its autosave workflow. Creating a note opens the editor directly. Timer controls use a compact central workspace while duration settings remain available below.

The Work Hours Calculator emphasizes total duration, decimal hours and estimated earnings in its summary. Individual shift details remain available. Copy summary and CSV export use the latest valid calculation.

## Workspace layout refinements

Work Hours uses compact desktop rows and labeled narrow rows. Changing a weekday recalculates the sequence relative to that row, cycling through the week. Add, duplicate and delete preserve the first remaining weekday anchor where possible. Calendar dates remain independent. Copy, CSV and session imports use the current row labels and dates. Editing inputs invalidates the calculation.

Date and Working Days uses separate mode options. Time Zone Converter keeps its 1,024 px cap and adapts result cards to the available width. Notes keeps Preview in the editor toolbar and places Edit in the saved note actions. Timer duration fields wrap according to available space.
