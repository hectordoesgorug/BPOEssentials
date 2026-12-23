import { Type, Clock3, ListChecks, MessagesSquare, BriefcaseBusiness, FileText, Image, Palette, FolderKanban, Code2, Activity, GraduationCap, type LucideIcon } from "lucide-react";
import type { Tool } from "./tools";

export const categoryPresentation: Record<Tool["category"], { icon: LucideIcon; description: string; tone: string }> = {
  "Career & Resources": { icon: GraduationCap, description: "Explore careers, learning and professional resources.", tone: "tone-indigo" },
  "Text Utilities": { icon: Type, description: "Count, convert and refine text.", tone: "tone-teal" },
  "Time & Scheduling": { icon: Clock3, description: "Coordinate time, dates and schedules.", tone: "tone-blue" },
  Productivity: { icon: ListChecks, description: "Plan focused work and keep track of tasks.", tone: "tone-green" },
  Communication: { icon: MessagesSquare, description: "Prepare clear replies and spoken references.", tone: "tone-violet" },
  "Work & Billing": { icon: BriefcaseBusiness, description: "Calculate hours, metrics and invoices.", tone: "tone-amber" },
  "PDF Utilities": { icon: FileText, description: "Combine, extract, sign and export documents.", tone: "tone-rose" },
  "Image Utilities": { icon: Image, description: "Resize, compress and convert images.", tone: "tone-orange" },
  "Design Utilities": { icon: Palette, description: "Explore type and build color palettes.", tone: "tone-indigo" },
  "File Utilities": { icon: FolderKanban, description: "Organize files with predictable results.", tone: "tone-cyan" },
  Diagnostics: { icon: Activity, description: "Test keyboard and audio output.", tone: "tone-blue" },
  "Developer Utilities": { icon: Code2, description: "Format data and encode text locally.", tone: "tone-slate" },
};


export function categoryAnchor(category: string) {
  return "tools-" + category.toLowerCase().replace(/[^a-z]+/g, "-");
}
