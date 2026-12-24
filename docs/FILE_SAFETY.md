# File and data safety

BPO Essentials processes user content in the browser and selectively persists approved records. This guide summarizes the current safety boundaries; the linked specifications define detailed contracts and limits.

## Input and processing

- Treat uploaded files, imported backups, text and URLs as untrusted. Validate formats, sizes, supported content and resource limits before processing.
- Keep user content local. Do not send files, generated results, OCR text or media buffers to external processing services.
- PDF and OCR processing assets are served from the same origin. Media capture is limited to dedicated microphone and webcam documents and requires explicit activation and browser consent.
- Keep temporary files, workspaces, conversion outputs, invoice content, QR payloads and diagnostic/media data in memory rather than persisted stores or backups.

See [architecture](ARCHITECTURE.md), [Batch 3 specifications](BATCH_3_SPEC.md) and [Batch 4 specifications](BATCH_4_SPEC.md).

Markdown Editor and Stylized Text accept UTF-8 TXT, MD and JSON files up to 200,000 UTF-16 units. Failed imports leave the current text intact. Markdown images are represented by alternative text without network requests. Exports are generated locally. PDF pages are rasterized and depend on browser font coverage. Keep the Markdown source for future editing.

## File outputs and recovery

Keep original input files and download the intended output before resetting, leaving or closing a tool. Preview and validate generated results when applicable; inspect actual output rather than assuming a successful preview preserves every original feature.

- Image tools apply admission and output limits. A single image downloads directly; multiple outputs use a ZIP. If a browser opens a WebP instead of saving it, use its save action.
- PDF processing applies document, page, rendering and decoded-content limits. Depending on the operation, navigation, links, annotations, bookmarks, vectors or text may be lost. Acknowledge applicable losses before export.
- PDF Compressor may produce a larger file. Compare sizes and retain the original when appropriate.
- PDF Editor whiteout is a visual overlay, not secure redaction; underlying content can remain recoverable.
- PDF-to-Word editable output can change complex layouts. OCR precision depends on the image and model.

See [image limits](BATCH_3_SPEC.md#image-admission-and-output-dd075-dd081-dd087dd089), [PDF admission](BATCH_3_SPEC.md#pdf-admission-preview-and-export-dd076-dd082) and the [Batch 4 processing contracts](BATCH_4_SPEC.md).

## Storage and backups

The published v0.6.0 build retains IndexedDB 5, preference schema 4 and backup format 4, introduced or established by earlier releases. Preferences, custom templates, checklists, notes and hashtag collections share a 10 MiB serialized payload budget; browser quota can be lower. Data is tied to the site's origin and browser profile and is not encrypted by the application. Version 0.5.0 added a [separate invoice draft](FOUNDATION_SPEC.md#invoice-draft-storage-indexeddb-5).

- Export backup downloads a dated JSON file containing validated saved application data, excluding temporary inputs, active timers, unsaved drafts and generated results. Keep backups private.
- Résumé and cover letter drafts remain in memory across internal navigation in the same tab. Save Draft prepares an unencrypted JSON file for explicit download. Application backups exclude both drafts. Native departure warnings depend on the browser and cannot guarantee recovery after closure, termination or a crash.
- Import accepts supported formats 1–4, validates a local file up to 12 MiB, then requires confirmation before full atomic replacement. There is no merge.
- Invalid, unsupported, blocked or failed migrations and writes must preserve existing records. Keep an unsaved draft available for copying or downloading if a save fails.
- Clear Recently Used removes only visit history. Clear All Data resets saved application records and preferences after confirmation; downloaded files are not removed.
- Confirmed tool Reset clears only its owning tool's state or records, preserving unrelated records and global settings.

See the [current persistence contract](FOUNDATION_SPEC.md#current-persistence-contract-indexeddb-4) and [tool-specific reset](FOUNDATION_SPEC.md#tool-specific-reset) for exact behavior.

## Upgrade and rollback

Export a compatible backup before upgrading on the same origin, and close older tabs. A website rollback does not downgrade IndexedDB. Older incompatible builds may not open the upgraded database or restore a later backup format.

If recovery is required, preserve the existing site data, return to a compatible build on the same origin or restore a suitable backup in a compatible environment. Do not delete the upgraded database to force an older build to open. See [rollback compatibility](DEPLOYMENT.md#database-compatibility-during-rollback).

## Verification and limitations

Use isolated synthetic files and browser profiles for testing. Do not use private client files, credentials, real user records or signed release material as test data. Record actual results for invalid inputs, processing bounds, storage failures, backups and recovery.

Release verification is representative rather than exhaustive. Hosted backup inspection, physical-device and native media checks, additional native-browser and screen-reader checks, exhaustive Word fidelity, and in-place production upgrade and rollback remain limited or unverified. The [v0.4.0 acceptance record](TEST_PLAN.md#v040-release-acceptance) and [DD131-B](DESIGN_DECISIONS.md#dd131-b--final-release-readiness) define the scope and provenance.

## Invoice draft in v0.5.0

IndexedDB version 5 adds a separate invoice draft store. Preference schema and backup format remain 4. The local draft can contain contact details and a logo of up to 5 MiB. It is not encrypted by the app. The draft and logo are excluded from JSON backups. Restoring a backup leaves the draft untouched. Clear All Data and the confirmed invoice reset remove it. Download the invoice PDF separately if it must be retained.

Close older tabs and export a backup of the existing saved records before upgrading. The backup does not include the invoice draft. In a local same-origin test, v0.4.1 returned `VersionError` after the upgrade. Returning to the v5-compatible build recovered the saved records and draft. Preserve site data during recovery. Production-origin recovery remains unverified. Browser quota and forced closure can prevent the latest draft from saving. See the [verification record](TEST_PLAN.md#indexeddb-migration-and-recovery-verification).

## Retired hashtag collections

Legacy hashtag collections remain in IndexedDB 5 and in version 4 backup exports and restores. They have no active editor. Clear All Data removes these records after confirmation. Keep a backup before clearing data. Retired navigation IDs are removed during validated preference loading and backup import.

## Local encryption format

Encrypt/Decrypt File uses native Web Crypto in a secure context for files and text. EVRY version 1 was defined for this application in `src/lib/batch2/crypto.ts`. Other applications' .enc files are unsupported. Files are limited to 20 MiB of plaintext and text to 1 MiB of UTF-8 plaintext. Processing buffers input and output in memory, with additional temporary copies. Mobile memory pressure can still cause failure. The format is unchanged by the interface refinements. Node crypto tests independently check the byte contract and authentication.

The 38-byte header contains ASCII EVRY at offsets 0–3, version 1 at offset 4, algorithm 1 at offset 5, a random 16-byte salt at 6–21, a random 12-byte nonce at 22–33, and the ciphertext length including the tag as an unsigned big-endian 32-bit integer at 34–37. Algorithm 1 means PBKDF2-SHA-256 with 600,000 iterations deriving an AES-256-GCM key, with a 128-bit authentication tag. The entire header is GCM additional authenticated data. The ciphertext and tag follow the header.

The encrypted payload starts with an unsigned big-endian 16-bit UTF-8 filename byte count, followed by that many filename bytes and the original content. Filename metadata is limited to 1,024 bytes. Text uses an empty filename and UTF-8 content. Text output uses canonical padded standard Base64. Unsupported versions, invalid lengths, malformed Base64 and failed authentication are rejected. Recovered filenames are sanitized for download.

Passwords use UTF-8 encoding with no trimming or normalization. Use a long passphrase because a recipient can attempt offline guessing. Lost passwords cannot be recovered. Downloads never overwrite the selected input through the application. JavaScript cannot guarantee memory erasure. Functional tests do not constitute an independent security audit.

Add Caption accepts JPEG, PNG and WebP inputs up to 25 MiB, using the existing image admission checks and a 4,096-pixel side and 12-megapixel output limit. Caption bars extend the image within those limits. Custom captions must fit within the image. JPEG flattens transparency onto white. PNG preserves transparency where supported.
