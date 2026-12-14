import { Metrics } from "@/components/metrics";
import { TextWorkspace } from "@/components/text-workspace";
import { toolMetadata } from "@/lib/tools";

export const metadata = toolMetadata("performance-metrics-calculator");

export default function Page() {
  return <TextWorkspace id="performance-metrics-calculator"><Metrics /></TextWorkspace>;
}
