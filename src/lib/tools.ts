import {
  TextCursorInput, CaseSensitive, Eraser, Globe, Captions, Hash, Braces, Binary, Link2,
  type LucideIcon,
} from "lucide-react";

export type Tool = {
  id: string;
  name: string;
  description: string;
  category: "Text Tools" | "Time & Scheduling" | "Social Media" | "Developer Tools";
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
    category: "Text Tools",
    route: "/tools/word-character-counter",
    icon: TextCursorInput,
    keywords: ["length", "statistics", "reading time", "lines", "sentences", "paragraphs"],
    available: true,
  },
  {
    id: "case-converter",
    name: "Case Converter",
    description: "Change the capitalization of text. Choose from seven formats.",
    category: "Text Tools",
    route: "/tools/case-converter",
    icon: CaseSensitive,
    keywords: ["uppercase", "lowercase", "title case", "sentence case", "toggle", "snake_case", "kebab-case"],
    available: true,
  },
  {
    id: "text-cleaner",
    name: "Text Cleaner",
    description: "Trim whitespace, remove duplicate lines and clean up line breaks.",
    category: "Text Tools",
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
    id: "caption-formatter",
    name: "Caption Formatter",
    description: "Format paragraph spacing in social captions.",
    category: "Social Media",
    route: "/tools/caption-formatter",
    icon: Captions,
    keywords: ["posts", "line breaks"],
    available: true,
  },
  {
    id: "hashtag-organizer",
    name: "Hashtag Organizer",
    description: "Sort tags and remove duplicates.",
    category: "Social Media",
    route: "/tools/hashtag-organizer",
    icon: Hash,
    keywords: ["social", "deduplicate"],
    available: true,
  },
  {
    id: "json-formatter-validator",
    name: "JSON Formatter and Validator",
    description: "Format, compact and validate JSON.",
    category: "Developer Tools",
    route: "/tools/json-formatter-validator",
    icon: Braces,
    keywords: ["minify", "syntax"],
    available: true,
  },
  {
    id: "base64-encoder-decoder",
    name: "Base64 Encoder/Decoder",
    description: "Convert UTF-8 text to and from Base64.",
    category: "Developer Tools",
    route: "/tools/base64-encoder-decoder",
    icon: Binary,
    keywords: ["encode", "decode"],
    available: true,
  },
  {
    id: "url-encoder-decoder",
    name: "URL Encoder/Decoder",
    description: "Encode or decode URI components and complete URLs.",
    category: "Developer Tools",
    route: "/tools/url-encoder-decoder",
    icon: Link2,
    keywords: ["percent", "escape"],
    available: true,
  },
];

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
  return groups;
}
