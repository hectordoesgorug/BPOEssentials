import Tool from "@/components/batch1/handoff";
import { toolMetadata } from "@/lib/tools";

export const metadata = toolMetadata("shift-handoff-generator");

export default function Page() {
  return <Tool/>;
}
