import { Checklists } from "@/components/checklists";
import { TextWorkspace } from "@/components/text-workspace";
import { toolMetadata } from "@/lib/tools";

export const metadata = toolMetadata("daily-checklist");

export default function Page() {
  return <TextWorkspace id="daily-checklist"><Checklists /></TextWorkspace>;
}
