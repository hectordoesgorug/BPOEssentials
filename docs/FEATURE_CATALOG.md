# Feature catalog

**Status:** Nine Batch 1 utilities shipped in 0.1.0. Ten Batch 2 utilities are implemented in the local 0.2.0 build. The brainstorming examples below do not count as inventory.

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

## Evaluation criteria

For each candidate, record purpose, user need and rationale, priority, inputs and outputs, formulas and assumptions, validation, privacy, persistence, dependencies, accessibility and acceptance tests. Compensation and performance metrics require documented definitions and accuracy checks. Technical diagnostics must account for browser limitations and permissions.

Candidate status progression: proposed → approved or deferred → specified → implemented → verified → released. These are separate states.

## Utility inventory (DD002 and DD042)

The [original 33](FEATURE_DISCOVERY.md) plus Meeting Planner, Date and Working Days Calculator, Phonetic Alphabet and Performance Metrics Calculator give **37 batched utilities** (9 + 10 + 11 + 7). Communication Templates replaces Email Templates. Focus & Break Timer expands Focus Timer. Bulk File Renamer moves to Batch 3. These changes add no other entries.

Three additional deferred candidates remain unassigned — Salary and Pay Calculator, Typing Speed Test and Text Comparison. Including them gives **40 named utilities**. Batches 3 and 4 remain provisional.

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

The [Batch 2 tools](BATCH_2_SPEC.md) bring 0.2.0 to 19 tools across seven categories. [DD058](DESIGN_DECISIONS.md#dd058--release-acceptance-limitations) records the scope of acceptance. Publication remains pending. The sixteen metrics share one utility.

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

### Batch 3 — File and design utilities (11)

Difficulty: Moderate to high.

- Bulk File Renamer
- Image compressor
- Image resizer
- Image format converter
- Font browser and preview
- Image color analysis
- PDF merger
- PDF splitter
- PDF signature placement
- PDF-to-image converter
- Invoice generator

Considerations: Browser file processing, export quality, memory limits, dependency licenses and rendering. Signature placement is visual, not cryptographic.

### Batch 4 — Advanced utilities (7)

Difficulty: High or uncertain.

- Image-to-text (OCR)
- Background remover
- Website palette extractor
- PDF compressor
- PDF editor
- PDF-to-Word converter
- Grammar checker

Considerations: Feasibility gates for model size, accuracy, conversion fidelity, cross-origin restrictions, privacy, security and hosting cost.

Additional BPO-specific candidates will be assigned to these or later batches once approved. Shared navigation, accessibility, theme, storage and test foundations are prerequisites where applicable, rather than separate utility counts.
