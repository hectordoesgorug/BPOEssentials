# Third-party distribution inventory

## English phone region labels

The 245 [frozen labels](src/lib/batch2/phone-country-names.json) were generated with Node 26.13.0 (ICU 78.3, CLDR 48.0, Unicode 17.0) using English Intl.DisplayNames for the country codes supported by libphonenumber-js. The [CLDR 48 license](https://github.com/unicode-org/cldr/blob/release-48/LICENSE) is Unicode-3.0; the copyright and permission notice is included in the [public notices](public/third-party-notices.txt). Review catalog coverage and labels when updating numbering or locale data.

## NANP geographic prefixes

The bundled English prefix data is derived from [Google libphonenumber v9.0.46](https://github.com/google/libphonenumber/blob/15ae408750dccae67aad8a4ecae13a014da7d3d2/resources/geocoding/en/1.txt). Copyright (C) 2011 The Libphonenumber Authors. Licensed under Apache-2.0. The generated file retains the source notices and serializes the prefix records. The source checksum and transformation are documented in the [data contract](docs/ROADMAP.md#geographic-area-data-feasibility). The license text is included in the [public notices](public/third-party-notices.txt).

## Phone numbering metadata

Phone Number Formatter uses `libphonenumber-js@1.13.19` under MIT with Google libphonenumber metadata under Apache-2.0. The [public notices](public/third-party-notices.txt) include both license texts from the installed package.

BPO Essentials uses the [MIT license](LICENSE) for original work. The [public notice file](public/third-party-notices.txt) records the relevant copyright lines, conditions and disclaimers. The static `/licenses` page reads the notices during the build. Settings links directly to each section. The original inventory describes version 0.2.1. The published v0.3.0 distribution additions are recorded below.

## Batch 3 development distribution

For version 0.3.0, resolved dependency versions are unchanged from 0.3.0-rc.1 and the post-DD091 development build. Local checks matched 190 PDF.js files, including eight licenses, to the lockfile-verified archive. The catalog and family notices match the reviewed copies. The dependency graph and production artifact scan found no bundled fontkit payload.

| Component | Terms | Distribution evidence |
| --- | --- | --- |
| `fflate@0.8.4` | MIT | `node_modules/fflate/LICENSE` |
| `pdf-lib@1.17.1` | MIT | `node_modules/pdf-lib/LICENSE.md` |
| `@pdf-lib/standard-fonts@1.0.0`, `@pdf-lib/upng@1.0.1` | MIT | Licenses in the installed packages |
| Adobe Core 14 font metrics in `@pdf-lib/standard-fonts` | Adobe Core 14 AFM terms | [Original Adobe notice](public/adobe-core14-afm-notice.html) and the 14 copyright records in the [public notices](public/third-party-notices.txt) |
| `base64-arraybuffer` routines in `@pdf-lib/standard-fonts` | MIT | `node_modules/@pdf-lib/standard-fonts/es/utils.js` and the [public notices](public/third-party-notices.txt) |
| `pako@1.0.11` | MIT and Zlib | `node_modules/pako/LICENSE` |
| `tslib@1.14.1` | 0BSD | License and copyright notice under `node_modules/pdf-lib/node_modules/tslib` |
| `pdfjs-dist@6.5.438` display and worker | Apache-2.0 | `/batch-3-pdf/LICENSE` and the worker headers |
| Adobe CMaps | BSD redistribution terms | `/batch-3-pdf/cmaps/LICENSE` |
| ICC profile | CC0-1.0 | `/batch-3-pdf/iccs/LICENSE` |
| Foxit Type 1 fallback fonts | BSD redistribution terms | `/batch-3-pdf/standard_fonts/LICENSE_FOXIT` |
| OpenJPEG and JavaScript wrapper | BSD-2-Clause and upstream OpenJPEG BSD terms | `/batch-3-pdf/decoder/LICENSE_OPENJPEG` and `LICENSE_PDFJS_OPENJPEG` |
| JBIG2 decoder and JavaScript wrapper | PDFium BSD terms and Apache-2.0 | `/batch-3-pdf/decoder/LICENSE_JBIG2` and `LICENSE_PDFJS_JBIG2` |
| Browser font catalog | OFL-1.1 | [Catalog manifest](src/lib/batch3/font-catalog.json) and individual notices in [public/batch-3-fonts](public/batch-3-fonts/) |

[The PDF.js asset script](scripts/prepare-pdf.mjs) selects the same-version assets for the client. The application uses native browser Canvas. PDF.js lists a native Node canvas package as optional in the install graph. Initial PDF.js rendering uses JavaScript decoders with WASM disabled and uses browser system substitution in place of the packaged Liberation fonts.

The catalog contains 35 Sans Serif, 25 Serif, 15 Display, 15 Handwriting and 10 Monospace families. The directory occupies 3,686,004 bytes including licenses and the additional preview faces. Its four largest preview files total 284,912 bytes before transfer encoding. The manifest records exact upstream copy URLs, file sizes and SHA-256 checksums. Atkinson Hyperlegible Bold and Italic use the [pinned upstream font directory](https://github.com/google/fonts/tree/5e5a3e04a1af8effa6e5708e4e963a49faff93ab/ofl/atkinsonhyperlegible).

### Invoice font redistribution

The earlier custom invoice build used `@pdf-lib/fontkit@1.1.1`. Its exact tarball lacked a root copyright notice and a complete attribution chain for the embedded code. The earlier review remains in [Git history](https://github.com/hectordoesgorug/BPOEssentials/blob/408e5f0/THIRD_PARTY_NOTICES.md#fontkit-artifact-review). [Upstream discussion](https://github.com/Hopding/pdf-lib/discussions/1791) · [Upstream notice request](https://github.com/Hopding/pdf-lib/issues/1793).

[DD091](docs/DESIGN_DECISIONS.md#dd091--standard-pdf-fonts-for-invoices) removes that bundle. The invoices reference Helvetica and Helvetica Bold as standard PDF fonts. Keep the Adobe Core 14 notice, the underlying metric copyright records and the `base64-arraybuffer` notice for code still included through `@pdf-lib/standard-fonts`. PDF.js fallback assets and the application’s font catalog retain their separate notices.

## Coverage

The table records materials included for attribution. Paths start under `node_modules`, with `compiled/` standing for `next/dist/compiled/`. Bundled versions come from package metadata or the [Next.js build manifest](https://github.com/vercel/next.js/blob/v16.5.1/packages/next/package.json). A parent version identifies the container when the component lacks an independent pin. The production React marker is `19.3.0-canary-89d7b2b4-20261123`. Meta's MIT notice also covers the React marker packages `client-only` and `server-only` 0.0.1 identified in `next/dist/compiled`.

- **Client** includes runtime libraries, SVG icons, generated Tailwind CSS and helper code. The logo and favicon are original. Fonts come from the system. Lucide includes Cole Bemis's Feather license. The shadcn/ui credit covers conventions such as the class name helper.
- **Framework** covers shared and vendored implementations conservatively, including alternate renderers. **Polyfill** covers the [legacy browser chunk](https://github.com/vercel/next.js/tree/v16.5.1/packages/next-polyfill-nomodule) even when modern browsers skip it.
- **Server** covers runtime and potential trace dependencies. Inclusion in a trace does not establish execution on every request. **Scripts** covers cross-env used by npm commands. Tests, type definitions, compilers, linters and browser binaries are development tools. Recheck any generated helpers or assets they contribute.

| Component and version | Scope | Terms | License evidence |
| --- | --- | --- | --- |
| next 16.5.1 | client | MIT | `next/license.md` |
| react 19.3.1 | client | MIT | `react/LICENSE` |
| react-dom 19.3.1 | client | MIT | `react-dom/LICENSE` |
| scheduler 0.28.0 | client | MIT | `scheduler/LICENSE` |
| clsx 2.1.1 | client | MIT | `clsx/license` |
| tailwind-merge 3.7.3 | client | MIT | `tailwind-merge/LICENSE.md` |
| lucide-react 1.91.0 | client | ISC + MIT | `lucide-react/LICENSE` |
| tailwindcss 4.3.5 | client | MIT | `tailwindcss/LICENSE` |
| @swc/helpers 0.5.24 | client | Apache-2.0 | `@swc/helpers/LICENSE` |
| react (Next 16.5.1) | framework | MIT | `compiled/react/LICENSE` |
| react-dom (Next 16.5.1) | framework | MIT | `compiled/react-dom/LICENSE` |
| react-is 19.3.0-canary-89d7b2b4-20261123 | framework | MIT | `compiled/react-is/LICENSE` |
| scheduler (Next 16.5.1) | framework | MIT | `compiled/scheduler/LICENSE` |
| react-server-dom-turbopack (Next 16.5.1) | framework | MIT | `compiled/react-server-dom-turbopack/LICENSE` |
| react-server-dom-webpack (Next 16.5.1) | framework | MIT | `compiled/react-server-dom-webpack/LICENSE` |
| strip-ansi 6.0.0 | framework | MIT | `compiled/strip-ansi/LICENSE` |
| web-vitals 6.2.1 | framework | Apache-2.0 | `compiled/web-vitals/LICENSE` |
| core-js 3.38.1 | polyfill | MIT | [core-js](https://github.com/zloirock/core-js/blob/v3.38.1/LICENSE) |
| object-assign 4.1.1 | polyfill | MIT | [object-assign](https://github.com/sindresorhus/object-assign/blob/v4.1.1/license) |
| whatwg-fetch 3.0.0 | polyfill | MIT | [fetch](https://github.com/JakeChampion/fetch/blob/v3.0.0/LICENSE) |
| shadcn/ui conventions | attribution | MIT | [shadcn/ui](https://github.com/shadcn-ui/ui/blob/main/LICENSE.md) |
| cross-env 10.1.0 | scripts | MIT | `cross-env/LICENSE` |
| @next/env 16.5.1 | server | MIT | `@next/env/license.md` |
| styled-jsx 5.1.6 | server | MIT | `styled-jsx/license.md` |
| sharp 0.35.6 | server | Apache-2.0 | `sharp/LICENSE` |
| @img/colour 1.1.0 | server | MIT | `@img/colour/LICENSE.md` |
| detect-libc 2.1.2 | server | Apache-2.0 | `detect-libc/LICENSE` |
| semver 6.3.2 | server | ISC | `semver/LICENSE` |
| @hapi/accept 5.0.2 | server | BSD-3-Clause | `compiled/@hapi/accept/LICENSE` |
| @mswjs/interceptors 0.45.9 | server | MIT | `compiled/@mswjs/interceptors/ClientRequest/LICENSE` |
| @opentelemetry/api 1.6.0 | server | Apache-2.0 | `compiled/@opentelemetry/api/LICENSE` |
| busboy 1.6.0 | server | MIT | `compiled/busboy/LICENSE` |
| bytes 3.1.1 | server | MIT | `compiled/bytes/LICENSE` |
| content-disposition 0.5.3 | server | MIT | `compiled/content-disposition/LICENSE` |
| content-type 1.0.4 | server | MIT | `compiled/content-type/LICENSE` |
| cookie 0.4.1 | server | MIT | `compiled/cookie/LICENSE` |
| debug 4.1.1 | server | MIT | `compiled/debug/LICENSE` |
| edge-runtime 4.0.1 | server | MIT | `compiled/edge-runtime/LICENSE` |
| fast-jwt 6.3.5 | server | Apache-2.0 | `compiled/fast-jwt/LICENSE` |
| fresh 0.5.2 | server | MIT | `compiled/fresh/LICENSE` |
| hash.js 1.1.7 | server | MIT | `compiled/hash.js/sha256/LICENSE` |
| image-size 1.2.1 | server | MIT | `compiled/image-size/LICENSE` |
| ipaddr.js 2.2.0 | server | MIT | `compiled/ipaddr.js/LICENSE` |
| is-animated (Next 16.5.1) | server | MIT | `compiled/is-animated/LICENSE` |
| nanoid 3.1.32 | server | MIT | `compiled/nanoid/LICENSE` |
| p-queue 6.6.2 | server | MIT | `compiled/p-queue/LICENSE` |
| path-browserify 1.0.1 | server | MIT | `compiled/path-browserify/LICENSE` |
| path-to-regexp 6.3.0 | server | MIT | `compiled/path-to-regexp/LICENSE` |
| picomatch 4.0.1 | server | MIT | `compiled/picomatch/LICENSE` |
| send 0.18.0 | server | MIT | `compiled/send/LICENSE` |
| source-map 0.6.1 | server | BSD-3-Clause | `compiled/source-map/LICENSE` |
| stacktrace-parser 0.1.10 | server | MIT | `compiled/stacktrace-parser/LICENSE` |
| ws 8.2.3 | server | MIT | `compiled/ws/LICENSE` |
| @edge-runtime/cookies 6.0.0 | server | MIT | [Edge Runtime](https://github.com/vercel/edge-runtime/blob/440c123a37284d6a852ce453af810ad484ecfc01/LICENSE.md) |
| string-hash 1.1.3 | framework | CC0-1.0 | The Dark Sky Company, [dedication](https://creativecommons.org/publicdomain/zero/1.0/) |

## Review before distribution

Preserve copyright, permission and warranty text for MIT and ISC, and the conditions and endorsement restrictions for BSD. Keep Apache 2.0 text, applicable attribution and NOTICE material, and identify modified files if applicable. Keep embedded notices such as those in @img/colour. Preserve the supplied license where it gives no individual copyright line.

### Browser-hosted distribution

The engineering review accepted the current hosting model with [DD041 limitations](docs/DESIGN_DECISIONS.md#dd041--first-release-verification-limitations). This assessment does not provide formal legal clearance.

- The [Next.js build task](https://github.com/vercel/next.js/blob/v16.5.1/packages/next/taskfile.js) compiles `image-detector` from `image-size/dist/detector.js`. The existing image-size 1.2.1 notice covers it. The cookies 6.0.0 license matched the pinned Edge Runtime revision linked above.
- The eight package archives inspected contained no separate NOTICE file. Existing Apache attribution was adequate for the material reviewed. Preserve applicable notices when updating packages.
- No browser redistribution of Sharp, libvips or native codecs was identified. The Windows installation includes `@img/sharp-win32-x64` 0.35.6 (Apache-2.0 AND LGPL-3.0-or-later) with libvips 8.18.8. Build dependencies and local server traces cannot establish hosted runtime contents. Vercel listed function identifiers but returned 404 for the packaged function. Exact native inventory and the split between packaged and provider-supplied components remain unknown.

Reopen the native review before distributing downloadable server bundles, containers or self-hosted packages. Check the target binaries, codecs in `versions.json`, licenses, corresponding source and any relinking obligations.

The llhttp WebAssembly file in Next.js matches the [MSW Interceptors 0.45.9 binary](https://github.com/mswjs/interceptors/tree/v0.45.9/src/interceptors/http/http-parser/llhttp) introduced in [PR 781](https://github.com/mswjs/interceptors/pull/781). The original compilation revision and hosted inclusion remain unverified. Retain the [upstream llhttp license](https://github.com/nodejs/llhttp/blob/main/LICENSE) below.

```text
MIT License

Copyright © 2018 Fedor Indutny

Permission is hereby granted, free of charge, to any person obtaining a
copy of this software and associated documentation files (the
"Software"), to deal in the Software without restriction, including
without limitation the rights to use, copy, modify, merge, publish,
distribute, sublicense, and/or sell copies of the Software, and to permit
persons to whom the Software is furnished to do so, subject to the
following conditions:

The above copyright notice and this permission notice shall be included
in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS
OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN
NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM,
DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE
USE OR OTHER DEALINGS IN THE SOFTWARE.
```

## Updating the inventory

1. Compare manifests, lockfile and `npm ls --all` with the installed package metadata, license files, NOTICE files and upstream tags. Review assets and copied code independently.
2. Run `npm run build`. Inspect HTML, CSS, JavaScript including polyfills, public assets, `.next/next-server.js.nft.json`, route traces and framework production source maps. Compare the actual target artifact before shipping.
3. Update this table and copy applicable texts into the public file, preserving all attributions and grouping identical texts only. Record missing evidence here. Rebuild and run `npm run test:e2e -- distribution.spec.ts`. Compare the served plain text and both Settings links against the source files.


## M19A development distribution

`diff@9.0.0` is the kpdecker/jsdiff package, distributed under BSD-3-Clause. Its exact license is reproduced in the [public notices](public/third-party-notices.txt). The package has built-in TypeScript declarations and browser ESM exports. The production npm audit reported zero vulnerabilities on 2026-12-17. The GitHub advisory review found no affected range for 9.0.0. Comparison runs in a bounded same-origin worker.

The unchanged [EFF Long Wordlist](public/data/eff-large-wordlist.txt) is from [EFF](https://www.eff.org/deeplinks/2016/07/new-wordlists-random-passphrases) and is distributed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), per the [EFF copyright policy](https://www.eff.org/copyright). SHA-256: `ADDD35536511597A02FA0A9FF1E5284677B8883B83E986E43F15A3DB996B903E`. The file contains 7,776 distinct entries and is loaded on demand.

## QR dependency candidates

DD122-A approved the following exact versions on 2026-12-17. Both are integrated in the development application and loaded on demand. The published npm tarballs were inspected before installation.

| Package | License and upstream | Registry SHA-512 integrity |
| --- | --- | --- |
| qrcode-generator 2.0.4 | MIT, [upstream](https://github.com/kazuhikoarase/qrcode-generator) | `sha512-mZSiP6RnbHl4xL2Ap5HfkjLnmxfKcPWpWe/c+5XxCuetEenqmNFf1FH/ftXPCtFG5/TDobjsjz6sSNL0Sr8Z9g==` |
| jsqr 1.4.0 | Apache-2.0, [upstream](https://github.com/cozmo/jsQR) | `sha512-dxLob7q65Xg2DvstYkRpkYtmKm2sPJ9oFhrhmudT1dZvNFFTlroai3AWSpLey/w5vMcLBXRgOJsbXpdN9HzU/A==` |

Both manifests list no runtime dependencies. The generator supplies ESM, CommonJS and TypeScript declarations. Its source carries Kazuhiko Arase's MIT attribution. The decoder supplies a UMD bundle, declarations and an Apache license file. The [public notices](public/third-party-notices.txt) include the MIT and Apache license texts.

The generator ESM file is 51,907 bytes and the decoder bundle is 256,885 bytes before compression. These are artifact sizes, not measured application bundle increases. An isolated TypeScript bundler-resolution check passed for both packages. A local Unicode round trip succeeded using explicit UTF-8 byte encoding and a four-module quiet zone. The [OSV](https://osv.dev/) batch query returned no matching advisories for the pinned versions. The production audit after installation returned zero vulnerabilities. Generation and local decoding are lazy-loaded. Native browser detection is optional and falls back to jsqr.

## OCR and DOCX development distribution

DD125-A through DD128-A approve tesseract.js 7.0.0, tesseract.js-core 7.0.0 and docx 9.17.0. Exact npm integrity values and transitive versions are recorded in the lockfile. The OCR worker and three LSTM variants are copied from the pinned packages. The model manifest in assets/ocr records raw and gzip SHA-256 values for the six tessdata_fast files. The preparation script verifies these values before serving the files.

The [public notices](public/third-party-notices.txt) include the worker's bundled JavaScript notices and the licenses for Tesseract, Leptonica, giflib, JPEG, PNG, TIFF, WebP, openlibm and zlib from the core's pinned submodules. DOCX and nanoid use MIT. The application already includes fflate. Type declarations and Node-only dependencies are not served as OCR assets.

The runtime worker and model files load only on OCR activation. Browser selection determines the core variant. The DOCX module loads for export. Registry advisory checks report known advisories at the time of review and do not establish a comprehensive security audit.
