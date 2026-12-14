# Feature catalog

**Status:** Batch 1 scope approved for the first public release (DD007); all nine tool scopes and technical baselines are documented. Version 0.0.6 implements all nine utilities. Batch 1 has passed acceptance. Public release remains pending. The 33-tool initial candidate inventory is recorded in [Feature discovery](FEATURE_DISCOVERY.md). The categories below include additional brainstorming candidates.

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

## Provisional difficulty-based implementation queue (DD002)

The 33 initial candidates are distributed across four batches. Batch 1 is approved for the first public release under DD007; Batches 2–4 remain provisional. Difficulty is relative and may change after scope and dependency review. These assignments are not implementation authorization.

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

### Batch 2 — Daily work utilities (7)

Difficulty: Moderate.

- Time zone converter
- Work hours calculator
- Email templates
- Focus timer
- Daily checklist
- Notes
- Bulk file renamer

Considerations: Time/date edge cases, saved records, timer lifecycle and safe batch export. No silent filesystem overwrite.

### Batch 3 — File and design utilities (10)

Difficulty: Moderate to high.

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
