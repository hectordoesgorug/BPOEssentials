import { TimerTool } from "@/components/timer";
import { TextWorkspace } from "@/components/text-workspace";
import { toolMetadata } from "@/lib/tools";

export const metadata = toolMetadata("focus-break-timer");

export default function Page() {
  return <TextWorkspace id="focus-break-timer"><TimerTool /></TextWorkspace>;
}
