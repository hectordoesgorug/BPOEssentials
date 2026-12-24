# BPO Essentials

![BPO Essentials: Browser tools for BPO teams, virtual assistants, and remote workers.](docs/assets/readme-banner.svg)

A free, account-free browser toolkit for BPO professionals, virtual assistants, freelancers and remote workers.

**[Open BPO Essentials](https://bpo-essentials.vercel.app/)** — the published site remains v0.5.0 with 44 utilities across eleven categories. The prepared v0.6.0 build registers 61 entries across 12 categories and is not yet published. See the [latest release](https://github.com/hectordoesgorug/BPOEssentials/releases/latest) and [changelog](CHANGELOG.md).

## Get started

1. Open the website and search or browse the tool directory.
2. Select a utility and process your content in the browser.
3. Copy or download the results before leaving the workspace.

Use Favorites and Recently Used for quick access. Settings provides appearance controls, backup and restore, and local data management.

## Features

- **Time & scheduling:** world clocks, time zone conversion, meeting planning, working days and holiday calendars.
- **Productivity & communication:** notes, checklists, timers, typing practice, keyboard shortcuts, reusable communication templates, phonetic alphabet and phone formatting.
- **Work & billing:** work hours, performance metrics, QA scorecards, sales tracking and invoice generation.
- **Text utilities:** word and character counts, text cleaning, case conversion and comparison.
- **PDF tools:** merge, split, sign, compress, convert to images or Word, and add visual edits or organize pages.
- **Image, design & file tools:** image resizing, compression, format conversion, captions, OCR, color picking and analysis, font preview, bulk renaming and local file/text encryption.
- **Developer tools:** JSON formatting and validation, Base64 and URL conversion, random numbers, passwords, unit conversion and QR codes.
- **Career & resources:** curated job, workplace, learning and reading references, plus local résumé and cover letter builders.
- **Diagnostics:** device information, keyboard, speaker and headphone, microphone and webcam testing.

See the [complete utility inventory](docs/FEATURE_CATALOG.md) for individual features and specifications.

## Privacy and local data

User content is processed in the browser. There is no account or cloud synchronization, and the application does not include analytics or telemetry. Microphone and webcam capture require explicit activation and browser permission.

Uploaded files, most tool inputs, generated results and editing sessions are temporary. Download results before closing or resetting a workspace.

Preferences, favorites, visit history, saved notes, checklists, custom templates and legacy saved hashtag collections are stored in this browser profile for this site. Legacy collections remain available in backup exports. Clear All Data removes them. They share a 10 MiB serialized data budget; browser quotas may be lower. Saved data is not encrypted by the application.

- **Export backup** downloads a JSON file containing saved application data, not temporary work. Keep it private.
- **Restore backup** validates a local backup (up to 12 MiB) before confirmed full replacement; there is no merge. Export current data first.
- **Clear All Data** removes saved application records and resets preferences after confirmation. Tool-specific Reset also requires confirmation for saved data.
- Wait for pending saves to finish before closing or reloading. If saving fails, keep the tab open and copy or download the draft.

The prepared v0.6.0 build retains IndexedDB version 5, preference schema 4 and backup format 4, and reads backup formats 1–4. Export a backup and close older tabs before upgrading. Older versions may not open the upgraded database or restore the newer backup. Preserve site data if rolling back; use a compatible build for recovery.

The invoice draft and logo remain in a separate local IndexedDB store, are not encrypted by the app and are excluded from backups. Download any invoice PDF you need to keep. Restoring a backup leaves the draft untouched, while Clear All Data removes it. Career builder drafts remain in memory within the same tab, are excluded from backups and require an explicit JSON download to retain after leaving the application.

See [file and data safety](docs/FILE_SAFETY.md) for details.

## Compatibility and limitations

The app targets current Chrome, Edge, Firefox and Safari, including mobile browsers. Native Safari and some physical-device and accessibility scenarios remain unverified. Clipboard, media and storage capabilities depend on the browser and its permissions. An internet connection may be needed to load assets; offline use is not guaranteed.

- PDF processing has document and resource limits. Some operations remove or alter text, annotations, links, bookmarks or vectors; retain the original. PDF Editor whiteout is not secure redaction.
- PDF to Word editable mode may change complex layouts. Image to Text recognition quality varies.
- Holiday Calendar bundles 2026–2027 data where available; [coverage and jurisdiction limits](docs/HOLIDAY_CALENDAR_DATA.md) are documented.
- Base64 is encoding, not encryption.

See the [release acceptance record](docs/TEST_PLAN.md#v040-release-acceptance) and [file and data safety](docs/FILE_SAFETY.md) for verification scope and processing limits.

## Run locally

Use Node.js 26.13.0 and npm 11.20.0. From the repository root:

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). See the [development guide](docs/DEVELOPMENT_GUIDELINES.md) for setup, commands and verification.

## Documentation and support

- [Feature catalog](docs/FEATURE_CATALOG.md) · [Architecture](docs/ARCHITECTURE.md) · [Development guide](docs/DEVELOPMENT_GUIDELINES.md)
- [File and data safety](docs/FILE_SAFETY.md) · [Roadmap](docs/ROADMAP.md) · [Changelog](CHANGELOG.md)
- [Security reporting](SECURITY.md) · [Issues](https://github.com/hectordoesgorug/BPOEssentials/issues)
- [License](LICENSE) · [Third-party notices](THIRD_PARTY_NOTICES.md)

Original project source and documentation are licensed under the MIT License. Third-party materials retain their respective licenses.
