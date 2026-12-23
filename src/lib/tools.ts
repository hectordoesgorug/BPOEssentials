import {
  Copy, FileText, TextCursorInput, CaseSensitive, Eraser, Globe, Captions, Braces, Binary, Link2,
  Clock3, CalendarClock, ClockArrowUp, CalendarDays, MessagesSquare, Radio, Timer, ListChecks, NotebookPen, ChartNoAxesCombined, FileDiff, Keyboard, Shuffle, KeyRound, Volume2,
  FileCode, Palette, Type, TextSelect, Ruler, ClipboardList, Monitor, Mic, Webcam, QrCode, ScanText, FilePenLine, FileType, Target, ClipboardCheck, Captions as CaptionIcon, FileLock, Phone, BriefcaseBusiness, BookOpen, GraduationCap, Library, FileUser, Mail, type LucideIcon,
} from "lucide-react";

export type Tool = {
  id: string;
  name: string;
  description: string;
  category: "Text Utilities" | "Time & Scheduling" | "Productivity" | "Communication" | "Work & Billing" | "PDF Utilities" | "Image Utilities" | "Design Utilities" | "File Utilities" | "Developer Utilities" | "Diagnostics" | "Career & Resources";
  route: `/tools/${string}`;
  icon: LucideIcon;
  keywords: string[];
  available: boolean;
};

export const tools: readonly Tool[] = [
  {
    id: "word-character-counter",
    name: "Word and Character Counter",
    description: "Count words and characters, and estimate reading and speaking time.",
    category: "Text Utilities",
    route: "/tools/word-character-counter",
    icon: TextCursorInput,
    keywords: ["length", "statistics", "reading time", "lines", "sentences", "paragraphs"],
    available: true,
  },
  {
    id: "case-converter",
    name: "Case Converter",
    description: "Convert text to nine capitalization and identifier formats.",
    category: "Text Utilities",
    route: "/tools/case-converter",
    icon: CaseSensitive,
    keywords: ["uppercase", "lowercase", "title case", "sentence case", "camelCase", "PascalCase", "snake_case", "kebab-case"],
    available: true,
  },
  {
    id: "text-cleaner",
    name: "Text Cleaner",
    description: "Trim whitespace, remove duplicate lines and clean up line breaks.",
    category: "Text Utilities",
    route: "/tools/text-cleaner",
    icon: Eraser,
    keywords: ["spaces", "tabs", "blank lines"],
    available: true,
  },
  {
    id: "world-clock",
    name: "World Clock",
    description: "Compare local times across cities.",
    category: "Time & Scheduling",
    route: "/tools/world-clock",
    icon: Globe,
    keywords: ["time zone", "offset"],
    available: true,
  },
  {
    id: "time-zone-converter",
    name: "Time Zone Converter",
    description: "Convert a local date and time across cities and time zones.",
    category: "Time & Scheduling",
    route: "/tools/time-zone-converter",
    icon: Clock3,
    keywords: ["DST","offset","world time"],
    available: true,
  },
  {
    id: "meeting-planner",
    name: "Meeting Planner",
    description: "Find shared working hours and export a calendar event.",
    category: "Time & Scheduling",
    route: "/tools/meeting-planner",
    icon: CalendarClock,
    keywords: ["schedule","ics","availability"],
    available: true,
  },
  {
    id: "work-hours-calculator",
    name: "Work Hours Calculator",
    description: "Calculate shifts, breaks, additional overtime and estimated earnings.",
    category: "Work & Billing",
    route: "/tools/work-hours-calculator",
    icon: ClockArrowUp,
    keywords: ["duration","overnight","paid"],
    available: true,
  },
  {
    id: "date-working-days-calculator",
    name: "Date Calculator",
    description: "Compare dates or add and subtract calendar or working days.",
    category: "Time & Scheduling",
    route: "/tools/date-working-days-calculator",
    icon: CalendarDays,
    keywords: ["business days","working days","holidays","weeks","Date and Working Days Calculator"],
    available: true,
  },
  {
    id: "holiday-calendar",
    name: "Holiday Calendar",
    description: "View public holidays by country with dates, sources and coverage notes.",
    category: "Time & Scheduling",
    route: "/tools/holiday-calendar",
    icon: CalendarDays,
    keywords: ["public holidays", "calendar", "countries", "days off"],
    available: true,
  },
  {
    id: "communication-templates",
    name: "Communication Templates",
    description: "Browse categorized templates and prepare replies.",
    category: "Communication",
    route: "/tools/communication-templates",
    icon: MessagesSquare,
    keywords: ["email","chat","call scripts","placeholders"],
    available: true,
  },
  { id: "shift-handoff-generator", name: "EOD/Handover Generator", description: "Prepare a structured shift handoff note.", category: "Communication", route: "/tools/shift-handoff-generator", icon: ClipboardList, keywords: ["handover", "shift", "end of day", "End-of-Day & Shift Handoff Generator"], available: true },
  {
    id: "phonetic-alphabet",
    name: "Phonetic Alphabet",
    description: "Spell letters and numbers using a searchable reference.",
    category: "Communication",
    route: "/tools/phonetic-alphabet",
    icon: Radio,
    keywords: ["NATO","ICAO","Alfa"],
    available: true,
  },
  {
    id: "focus-break-timer",
    name: "Focus & Break Timer",
    description: "Run a countdown, Pomodoro session, break or lunch timer.",
    category: "Productivity",
    route: "/tools/focus-break-timer",
    icon: Timer,
    keywords: ["productivity","minutes"],
    available: true,
  },
  {
    id: "daily-checklist",
    name: "Daily Checklist",
    description: "Organize reusable tasks and reset completion on your schedule.",
    category: "Productivity",
    route: "/tools/daily-checklist",
    icon: ListChecks,
    keywords: ["tasks","todo","progress"],
    available: true,
  },
  {
    id: "notes",
    name: "Notes",
    description: "Write, pin and export plain-text notes in this browser.",
    category: "Productivity",
    route: "/tools/notes",
    icon: NotebookPen,
    keywords: ["memo","writing","txt"],
    available: true,
  },
  {
    id: "performance-metrics-calculator",
    name: "KPI Calculators",
    description: "Calculate sixteen contact center metrics with explained formulas.",
    category: "Work & Billing",
    route: "/tools/performance-metrics-calculator",
    icon: ChartNoAxesCombined,
    keywords: ["AHT","ATT","ACW","CSAT","FCR","NPS","ASA","QA","occupancy","adherence","shrinkage","service level","conversion","Performance Metrics Calculator"],
    available: true,
  },
  {
    id: "json-formatter-validator",
    name: "JSON Formatter",
    description: "Format, compact and validate JSON.",
    category: "Developer Utilities",
    route: "/tools/json-formatter-validator",
    icon: Braces,
    keywords: ["minify", "syntax", "validator", "JSON Formatter and Validator"],
    available: true,
  },
  {
    id: "base64-encoder-decoder",
    name: "Base64 Encoder/Decoder",
    description: "Convert UTF-8 text to and from Base64.",
    category: "Developer Utilities",
    route: "/tools/base64-encoder-decoder",
    icon: Binary,
    keywords: ["encode", "decode"],
    available: true,
  },
  {
    id: "url-encoder-decoder",
    name: "URL Encoder/Decoder",
    description: "Encode or decode URI components and complete URLs.",
    category: "Developer Utilities",
    route: "/tools/url-encoder-decoder",
    icon: Link2,
    keywords: ["percent", "escape"],
    available: true,
  },
  {
    id: "bulk-file-renamer",
    name: "Bulk File Renamer",
    description: "Rename file copies with patterns and preview collisions.",
    category: "File Utilities",
    route: "/tools/bulk-file-renamer",
    icon: ListChecks,
    keywords: ["file","rename","numbering","zip"],
    available: true,
  },
  {
    id: "image-compressor",
    name: "Image Compressor",
    description: "Adjust image format and quality while preserving dimensions.",
    category: "Image Utilities",
    route: "/tools/image-compressor",
    icon: Copy,
    keywords: ["compress","JPEG","PNG","WebP"],
    available: true,
  },
  {
    id: "image-resizer",
    name: "Image Resizer",
    description: "Resize images by pixels, percentage or preset.",
    category: "Image Utilities",
    route: "/tools/image-resizer",
    icon: Copy,
    keywords: ["resize","fit","fill","crop"],
    available: true,
  },
  {
    id: "image-format-converter",
    name: "Image Converter",
    description: "Convert still images to JPEG, PNG, WebP, SVG or ICO.",
    category: "Image Utilities",
    route: "/tools/image-format-converter",
    icon: Copy,
    keywords: ["convert","format","jpeg","png","webp","svg","ico"],
    available: true,
  },
  {
    id: "font-browser-preview",
    name: "Font Browser",
    description: "Preview a local font catalog with your own text.",
    category: "Design Utilities",
    route: "/tools/font-browser-preview",
    icon: CaseSensitive,
    keywords: ["font","typography","typeface","Font Browser and Preview"],
    available: true,
  },
  { id: "color-picker", name: "Color Picker", description: "Convert colors and generate palettes and scales.", category: "Design Utilities", route: "/tools/color-picker", icon: Palette, keywords: ["hex", "rgb", "hsl", "palette"], available: true },
  {
    id: "image-color-analysis",
    name: "Image Color Analysis",
    description: "Sample image pixels and export representative color palettes.",
    category: "Design Utilities",
    route: "/tools/image-color-analysis",
    icon: Captions,
    keywords: ["color","palette","hex","rgb","hsl"],
    available: true,
  },
  {
    id: "pdf-merger",
    name: "PDF Merger",
    description: "Combine selected pages from multiple PDFs.",
    category: "PDF Utilities",
    route: "/tools/pdf-merger",
    icon: FileText,
    keywords: ["pdf","merge","combine","pages"],
    available: true,
  },
  {
    id: "pdf-splitter",
    name: "PDF Splitter",
    description: "Extract or split selected PDF pages into separate files.",
    category: "PDF Utilities",
    route: "/tools/pdf-splitter",
    icon: FileText,
    keywords: ["pdf","split","range","extract"],
    available: true,
  },
  {
    id: "pdf-signature-placement",
    name: "Sign PDF",
    description: "Place a visual signature on PDF pages. This does not create a cryptographic digital signature.",
    category: "PDF Utilities",
    route: "/tools/pdf-signature-placement",
    icon: FileText,
    keywords: ["pdf","sign","overlay","signature","PDF signature placement"],
    available: true,
  },
  {
    id: "pdf-to-image-converter",
    name: "PDF to Image",
    description: "Render selected PDF pages as JPEG, PNG or WebP.",
    category: "PDF Utilities",
    route: "/tools/pdf-to-image-converter",
    icon: FileText,
    keywords: ["pdf","image","raster","dpi","PDF-to-Image Converter"],
    available: true,
  },
  {
    id: "invoice-generator",
    name: "Invoice Generator",
    description: "Edit, preview and export a multipage invoice.",
    category: "Work & Billing",
    route: "/tools/invoice-generator",
    icon: FileText,
    keywords: ["invoice","tax","discount","billing"],
    available: true,
  },
  { id: "markdown-editor", name: "Markdown Editor", description: "Edit Markdown with a live preview and local exports.", category: "Text Utilities", route: "/tools/markdown-editor", icon: FileCode, keywords: ["markdown", "preview", "docx", "pdf"], available: true },
  { id: "text-comparison", name: "Text Diff", description: "Compare original and modified text and export a patch.", category: "Text Utilities", route: "/tools/text-comparison", icon: FileDiff, keywords: ["diff","changes","lines","words"], available: true },
  { id: "stylized-text", name: "Stylized Text", description: "Transform text using Unicode styles.", category: "Text Utilities", route: "/tools/stylized-text", icon: Type, keywords: ["unicode", "font", "style"], available: true },
  { id: "lorem-ipsum-generator", name: "Lorem Ipsum Generator", description: "Generate placeholder paragraphs, sentences or words.", category: "Text Utilities", route: "/tools/lorem-ipsum-generator", icon: TextSelect, keywords: ["placeholder", "lorem", "dummy"], available: true },
  { id: "typing-speed-test", name: "Typing Speed Test", description: "Measure typing speed and accuracy with timed passages.", category: "Productivity", route: "/tools/typing-speed-test", icon: Keyboard, keywords: ["wpm","typing","practice"], available: true },
  { id: "keyboard-shortcut-directory", name: "Keyboard Shortcuts", description: "Search keyboard shortcuts for Windows, macOS and Linux.", category: "Productivity", route: "/tools/keyboard-shortcut-directory", icon: Keyboard, keywords: ["hotkeys","commands","keys","keyboard shortcut directory"], available: true },
  { id: "unit-converter", name: "Unit Converter", description: "Convert units and integer number bases.", category: "Developer Utilities", route: "/tools/unit-converter", icon: Ruler, keywords: ["measurement", "temperature", "base", "css"], available: true },
  { id: "random-number-generator", name: "Random Number Generator", description: "Generate secure random integers or decimals.", category: "Developer Utilities", route: "/tools/random-number-generator", icon: Shuffle, keywords: ["random","numbers","unique","decimal"], available: true },
  { id: "password-generator", name: "Password Generator", description: "Generate secure passwords, passphrases and PINs locally.", category: "Developer Utilities", route: "/tools/password-generator", icon: KeyRound, keywords: ["credentials","passphrase","pin","security"], available: true },
  { id: "keyboard-tester", name: "Keyboard Tester", description: "Test focused keyboard keys and modifier combinations.", category: "Diagnostics", route: "/tools/keyboard-tester", icon: Keyboard, keywords: ["keys","hardware","modifiers"], available: true },
  { id: "webcam-tester", name: "Webcam Tester", description: "Preview a camera and capture a local still image.", category: "Diagnostics", route: "/tools/webcam-tester", icon: Webcam, keywords: ["camera","preview","video"], available: true },
  { id: "device-information", name: "Device Information", description: "Inspect browser-reported device, display and website storage information.", category: "Diagnostics", route: "/tools/device-information", icon: Monitor, keywords: ["system","browser","hardware","storage"], available: true },
  { id: "microphone-tester", name: "Microphone Tester", description: "Inspect microphone levels and record a short local audio sample.", category: "Diagnostics", route: "/tools/microphone-tester", icon: Mic, keywords: ["audio","recording","input","sound"], available: true },
  { id: "speaker-headphone-tester", name: "Speaker and Headphone Tester", description: "Play channel, balance, sweep and phase test signals.", category: "Diagnostics", route: "/tools/speaker-headphone-tester", icon: Volume2, keywords: ["audio","sound","stereo","speakers","headphones"], available: true },
  { id: "qr-code-generator-scanner", name: "QR Generator and Scanner", description: "Generate and scan QR codes locally.", category: "Developer Utilities", route: "/tools/qr-code-generator-scanner", icon: QrCode, keywords: ["qr","barcode","scan","wifi","QR Code Generator and Scanner"], available: true },
  { id: "pdf-compressor", name: "PDF Compressor", description: "Optimize PDF structures or compress pages as images locally.", category: "PDF Utilities", route: "/tools/pdf-compressor", icon: FileText, keywords: ["pdf","compress","optimize","reduce"], available: true },
  { id: "image-to-text", name: "Image to Text", description: "Recognize and edit text from an image locally.", category: "Image Utilities", route: "/tools/image-to-text", icon: ScanText, keywords: ["ocr","recognize","text","image","Image-to-Text"], available: true },
  { id: "pdf-to-word-converter", name: "PDF to Word", description: "Convert PDF text or page images to a Word document locally.", category: "PDF Utilities", route: "/tools/pdf-to-word-converter", icon: FileType, keywords: ["docx","word","convert","pdf","PDF-to-Word Converter"], available: true },
  { id: "pdf-editor", name: "PDF Editor", description: "Add visual overlays and organize PDF pages locally.", category: "PDF Utilities", route: "/tools/pdf-editor", icon: FilePenLine, keywords: ["edit","annotate","pages","draw","pdf"], available: true },
  { id: "qa-call-chat-audit-scorecard", name: "QA Scorecard", description: "Evaluate contacts using an editable weighted scorecard.", category: "Work & Billing", route: "/tools/qa-call-chat-audit-scorecard", icon: ClipboardCheck, keywords: ["quality", "audit", "score", "call", "chat"], available: true },
  { id: "sales-conversion-tracker", name: "Sales & Conversion Tracker", description: "Track contacts, sales and conversion quotas.", category: "Work & Billing", route: "/tools/sales-conversion-tracker", icon: Target, keywords: ["sales", "quota", "conversion"], available: true },
  { id: "file-text-encrypt-decrypt", name: "Encrypt/Decrypt File", description: "Encrypt and decrypt files and text locally with a password.", category: "File Utilities", route: "/tools/file-text-encrypt-decrypt", icon: FileLock, keywords: ["security", "password", "AES", "text encryption", "file text encrypt decrypt"], available: true },
  { id: "add-caption", name: "Add Caption", description: "Add text or caption bars to images locally.", category: "Image Utilities", route: "/tools/add-caption", icon: CaptionIcon, keywords: ["meme", "image", "text"], available: true },
  { id: "phone-number-formatter", name: "Phone Number Formatter", description: "Format phone numbers and find country calling codes.", category: "Communication", route: "/tools/phone-number-formatter", icon: Phone, keywords: ["telephone", "dial", "E.164"], available: true },
  { id: "job-search", name: "Job Search", description: "Explore job boards and practice interview questions.", category: "Career & Resources", route: "/tools/job-search", icon: BriefcaseBusiness, keywords: ["jobs", "interview", "employment"], available: true },
  { id: "on-the-job", name: "On the Job", description: "Explore workplace terms and software resources.", category: "Career & Resources", route: "/tools/on-the-job", icon: BookOpen, keywords: ["glossary", "software", "BPO"], available: true },
  { id: "learning-certificates", name: "Learning & Certificates", description: "Find courses and understand certificate requirements.", category: "Career & Resources", route: "/tools/learning-certificates", icon: GraduationCap, keywords: ["courses", "training", "learning"], available: true },
  { id: "suggested-reading", name: "Suggested Reading", description: "Explore articles and books for professional development.", category: "Career & Resources", route: "/tools/suggested-reading", icon: Library, keywords: ["articles", "books", "reading"], available: true },
  { id: "resume-builder", name: "Résumé Builder", description: "Compose and export a résumé locally.", category: "Career & Resources", route: "/tools/resume-builder", icon: FileUser, keywords: ["resume", "CV", "career", "document"], available: true },
  { id: "cover-letter-builder", name: "Cover Letter Builder", description: "Compose and export a professional cover letter locally.", category: "Career & Resources", route: "/tools/cover-letter-builder", icon: Mail, keywords: ["application", "letter", "career"], available: true },
];

export const batch3ToolIds = new Set(["bulk-file-renamer","image-compressor","image-resizer","image-format-converter",
  "font-browser-preview","image-color-analysis","pdf-merger","pdf-splitter","pdf-signature-placement",
  "pdf-to-image-converter","invoice-generator"]);

export function toolMetadata(id: string) {
  const tool = tools.find(entry => entry.id === id);
  if (!tool) throw new Error("Missing tool registration");
  return { title: tool.name };
}

export function groupTools(registry: readonly Tool[], query = "") {
  const term = query.trim().toLowerCase();
  const groups = new Map<string, Tool[]>();

  for (const tool of registry) {
    if (!tool.available) continue;
    const fields = [tool.name, tool.description, tool.category, ...tool.keywords];
    if (term && !fields.some((field) => field.toLowerCase().includes(term))) continue;

    const group = groups.get(tool.category) ?? [];
    group.push(tool);
    groups.set(tool.category, group);
  }
  const order = ["Text Utilities", "Time & Scheduling", "Work & Billing", "Productivity", "Communication", "PDF Utilities", "Image Utilities", "Design Utilities", "File Utilities", "Developer Utilities", "Diagnostics", "Career & Resources"];
  const priorities: Record<string, string[]> = {
    "Work & Billing": ["work-hours-calculator", "performance-metrics-calculator", "qa-call-chat-audit-scorecard", "sales-conversion-tracker", "invoice-generator"],
    "File Utilities": ["bulk-file-renamer", "file-text-encrypt-decrypt"],
    "PDF Utilities": ["pdf-merger", "pdf-splitter", "pdf-compressor", "pdf-editor", "pdf-signature-placement", "pdf-to-word-converter", "pdf-to-image-converter"],
    "Developer Utilities": ["password-generator", "qr-code-generator-scanner", "random-number-generator", "unit-converter", "json-formatter-validator", "base64-encoder-decoder", "url-encoder-decoder"],
    Diagnostics: ["microphone-tester", "webcam-tester", "speaker-headphone-tester", "keyboard-tester", "device-information"],
  };
  for (const [category, entries] of groups) {
    const priority = priorities[category];
    if (priority) entries.sort((a, b) => priority.indexOf(a.id) - priority.indexOf(b.id));
    if (category === "Image Utilities") entries.sort((a, b) => Number(a.id === "add-caption") - Number(b.id === "add-caption"));
    if (category === "Communication") entries.sort((a, b) => Number(b.id === "phone-number-formatter") - Number(a.id === "phone-number-formatter"));
  }
  return new Map([...groups].sort(([a], [b]) => order.indexOf(a) - order.indexOf(b)));
}
