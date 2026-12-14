import { DateCalculator } from "@/components/calculators";
import { TextWorkspace } from "@/components/text-workspace";
import { toolMetadata } from "@/lib/tools";

export const metadata = toolMetadata("date-working-days-calculator");

export default function Page() {
  return <TextWorkspace id="date-working-days-calculator"><DateCalculator /></TextWorkspace>;
}
