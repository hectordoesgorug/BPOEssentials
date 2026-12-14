import { Planner } from "@/components/zone-tools";
import { TextWorkspace } from "@/components/text-workspace";
import { toolMetadata } from "@/lib/tools";

export const metadata = toolMetadata("meeting-planner");

export default function Page() {
  return <TextWorkspace id="meeting-planner"><Planner /></TextWorkspace>;
}
