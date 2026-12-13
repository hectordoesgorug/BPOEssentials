# Feature discovery

**Status:** Initial inventory — 2026-12-13. Batch 1 scope approved under DD007; detailed requirements and implementation authorization remain pending. Later batches remain candidates.

## Initial utility baseline

### Text processing (3)

- Word and character counter
- Case converter
- Text cleaner

### Time and billing (4)

- World clock
- Time zone converter
- Work hours calculator
- Invoice generator

### Image utilities (5)

- Image compressor
- Image resizer
- Image format converter
- Image-to-text (OCR)
- Background remover

### Design utilities (3)

- Font browser and preview
- Website palette extractor
- Image color analysis

### PDF utilities (7)

- PDF merger
- PDF splitter
- PDF compressor
- PDF signature placement
- PDF editor
- PDF-to-Word converter
- PDF-to-image converter

### Writing and communication (2)

- Email templates
- Grammar checker

### Productivity (4)

- Focus timer
- Daily checklist
- Notes
- Bulk file renamer

### Social media (2)

- Caption formatter
- Hashtag organizer

### Developer utilities (3)

- JSON formatter and validator
- Base64 encoder/decoder
- URL encoder/decoder

Total: 33 candidate tools. Individual behavior, limitations and acceptance criteria remain to be specified.

## Additional platform candidates

Tool search, favorites, theme options, local data management, backup/import and clear-data controls are part of the approved foundation. Installable web app and offline capability are deferred (DD011). Application analytics and telemetry are excluded initially (DD012).

## Feasibility considerations

Browser-side image and PDF transformations vary in fidelity and memory use. OCR, background removal and grammar checking require separate dependency, licensing, accuracy and performance evaluation. Website palette extraction may encounter cross-origin restrictions; any server fetch would need SSRF protections. PDF-to-Word conversion fidelity must be evaluated separately. A visual signature is not a cryptographic digital signature. File renaming should not silently overwrite local files.
