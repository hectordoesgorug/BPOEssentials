# BPO Essentials

<p align="center">
  <a href="https://bpo-essentials.vercel.app/">
    <img src="docs/assets/readme-banner.svg" alt="BPO Essentials — browser tools for BPO teams, virtual assistants and remote workers" width="100%">
  </a>
</p>

<p align="center">
  <a href="https://github.com/hectordoesgorug/BPOEssentials/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/hectordoesgorug/BPOEssentials?style=flat-square&amp;label=release"></a>
  <a href="https://github.com/hectordoesgorug/BPOEssentials/actions/workflows/ci.yml"><img alt="Main branch CI" src="https://img.shields.io/github/actions/workflow/status/hectordoesgorug/BPOEssentials/ci.yml?branch=main&amp;style=flat-square&amp;label=CI"></a>
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/github/license/hectordoesgorug/BPOEssentials?style=flat-square"></a>
  <a href="docs/FEATURE_CATALOG.md"><img alt="61 tools and resources" src="https://img.shields.io/badge/tools%20%26%20resources-61-087f75?style=flat-square"></a>
  <a href="https://bpo-essentials.vercel.app/privacy"><img alt="Browser-local processing" src="https://img.shields.io/badge/processing-browser%20local-087f75?style=flat-square"></a>
  <a href="https://www.virustotal.com/gui/url/91cfc69bc165c99509e33961c13c68c2c327e3f3207146e95b4ae7d84e1ebd99/detection"><img alt="VirusTotal URL scan report" src="https://img.shields.io/badge/VirusTotal-view%20scan-394eff?style=flat-square&amp;logo=virustotal"></a>
</p>

<p align="center">
  A toolkit for your workday, all in one tab.
  <br>
  Free, account-free tools for BPO professionals, virtual assistants, freelancers and remote workers.
</p>

<p align="center">
  <strong><a href="https://bpo-essentials.vercel.app/">Open BPO Essentials ↗</a></strong>
  &nbsp;·&nbsp; <a href="https://bpo-essentials.hectordoesgorug.workers.dev/">Cloudflare mirror</a>
  &nbsp;·&nbsp; <a href="#screenshots">Screenshots</a>
  &nbsp;·&nbsp; <a href="#features">Features</a>
  &nbsp;·&nbsp; <a href="#privacy--security">Privacy &amp; Security</a>
  &nbsp;·&nbsp; <a href="#run-locally">Run locally</a>
</p>

## Screenshots

<table>
  <tr>
    <td width="50%" align="center">
      <a href="docs/assets/screenshots/home.jpg"><img src="docs/assets/screenshots/home.jpg" alt="BPO Essentials homepage in dark mode, tool search and category cards" width="100%"></a>
      <br><strong><a href="https://bpo-essentials.vercel.app/">Home</a></strong><br>Find the right tool in seconds.
    </td>
    <td width="50%" align="center">
      <a href="docs/assets/screenshots/qa-scorecard.jpg"><img src="docs/assets/screenshots/qa-scorecard.jpg" alt="QA Scorecard in dark mode with a fictional contact audit and a 98 percent score" width="100%"></a>
      <br><strong><a href="https://bpo-essentials.vercel.app/tools/qa-call-chat-audit-scorecard">QA Scorecard</a></strong><br>Weighted contact audits and feedback.
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <a href="docs/assets/screenshots/pdf-editor.jpg"><img src="docs/assets/screenshots/pdf-editor.jpg" alt="PDF Editor in dark mode with editing controls and a fictional customer support document" width="100%"></a>
      <br><strong><a href="https://bpo-essentials.vercel.app/tools/pdf-editor">PDF Editor</a></strong><br>Edit and organize PDFs locally.
    </td>
    <td width="50%" align="center">
      <a href="docs/assets/screenshots/resume-builder.jpg"><img src="docs/assets/screenshots/resume-builder.jpg" alt="Résumé Builder in dark mode with section navigation and a fictional résumé preview" width="100%"></a>
      <br><strong><a href="https://bpo-essentials.vercel.app/tools/resume-builder">Résumé Builder</a></strong><br>Compose a résumé with live preview and PDF or DOCX export.
    </td>
  </tr>
</table>

<sub>Actual v0.6.0 screenshots in dark mode with fictional demonstration content. Select an image to enlarge it.</sub>

## Features

**61 tools and resources in 12 categories.**

| Category | Highlights |
| --- | --- |
| Text | Word counts, text cleaning, case conversion, Markdown and text comparison |
| Time & Scheduling | World Clock, time zone conversion, meeting planning, dates and holidays |
| Work & Billing | Work hours, KPIs, QA scorecards, sales tracking and invoices |
| Productivity | Focus timers, daily checklists, notes, typing practice and shortcuts |
| Communication | Reply templates, phone formatting, EOD/handover reports and phonetic alphabet |
| PDF | Merge, split, compress, edit, sign and convert PDFs |
| Image | Resize, compress, convert, recognize text and add captions |
| Design | Font browsing, color picking and image color analysis |
| File | Bulk renaming and password-based local encryption/decryption |
| Developer | JSON, encoding, random numbers, passwords, unit conversion and QR codes |
| Diagnostics | Device information, keyboard, speaker, microphone and webcam checks |
| Career & Resources | Job search, workplace references, learning, reading and document builders |

Explore the [complete feature catalog](docs/FEATURE_CATALOG.md), or use search, Favorites and Recently Used in the application.

## Privacy & Security

BPO Essentials processes user content in the browser. There is no account, remote document-processing service, cloud synchronization or application analytics. Ordinary requests to the website and its hosting infrastructure still occur.

```mermaid
flowchart LR
    H["Vercel or Cloudflare hosting"] -->|"App assets via HTTPS"| B
    subgraph D["Your device • Browser"]
        I["Files and text"] --> B["BPO Essentials<br/>Local processing"]
        B --> O["Copy or download results"]
        B <-->|"Supported saved records"| S[("Browser storage")]
    end
```

- **Open source:** inspect the implementation and [release history](https://github.com/hectordoesgorug/BPOEssentials/releases).
- **External URL reputation:** review the [VirusTotal report](https://www.virustotal.com/gui/url/91cfc69bc165c99509e33961c13c68c2c327e3f3207146e95b4ae7d84e1ebd99/detection). A URL scan is a point-in-time indicator, not a guarantee of security or privacy.
- **Responsible disclosure:** see [SECURITY.md](SECURITY.md) for reporting vulnerabilities privately.

### Data and file safety

- Most work is temporary. Copy or download results before leaving; explicit career-builder drafts can be exported to JSON.
- Saved notes, preferences, checklists and other supported records remain in the browser profile and do not automatically transfer between the primary site and mirror. They are not encrypted by the application. Invoice drafts and logos are stored locally but excluded from application backups.
- Backup restoration replaces supported saved data instead of merging. Export a backup before upgrading or restoring.
- Keep original files. Some PDF operations can alter or remove document features. PDF Editor whiteout is **not secure redaction**; visual signatures are not cryptographic digital signatures.
- Follow your organization's data-handling policies when processing confidential information.

Read the [privacy policy](https://bpo-essentials.vercel.app/privacy), [file and data safety guide](docs/FILE_SAFETY.md) and [release verification record](docs/DEPLOYMENT.md#version-061-publication) before relying on the toolkit for sensitive workflows.

## Run locally

Requirements: **Node.js 26.13.0** and **npm 11.20.0**.

```sh
git clone https://github.com/hectordoesgorug/BPOEssentials.git
cd BPOEssentials
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). See the [development guide](docs/DEVELOPMENT_GUIDELINES.md) for setup and verification commands.

The application targets modern desktop and mobile browsers. Some native Safari, device and accessibility checks remain unverified; browser capabilities and permissions affect clipboard, media and storage access. Offline availability is not guaranteed. See the [test plan](docs/TEST_PLAN.md) for verification scope.

## Documentation & Support

| Project | Reference |
| --- | --- |
| [Changelog](CHANGELOG.md) · [Releases](https://github.com/hectordoesgorug/BPOEssentials/releases) | [Feature catalog](docs/FEATURE_CATALOG.md) · [Roadmap](docs/ROADMAP.md) |
| [Architecture](docs/ARCHITECTURE.md) · [Development guide](docs/DEVELOPMENT_GUIDELINES.md) | [File safety](docs/FILE_SAFETY.md) · [Deployment](docs/DEPLOYMENT.md) |
| [Report an issue](https://github.com/hectordoesgorug/BPOEssentials/issues) · [Contact](https://bpo-essentials.vercel.app/about#contact) | [Security](SECURITY.md) · [Third-party notices](THIRD_PARTY_NOTICES.md) |

## License

Original project source and documentation are licensed under the [MIT License](LICENSE). Third-party materials retain their respective licenses.
