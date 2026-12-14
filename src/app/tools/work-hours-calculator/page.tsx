import { WorkHours } from "@/components/calculators";
import { TextWorkspace } from "@/components/text-workspace";
import { toolMetadata } from "@/lib/tools";

export const metadata = toolMetadata("work-hours-calculator");

export default function Page() {
  return <TextWorkspace id="work-hours-calculator"><WorkHours /></TextWorkspace>;
}
