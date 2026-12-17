import { TextComparison } from "@/components/batch4/text-comparison";
import { TextWorkspace } from "@/components/text-workspace";
import { toolMetadata } from "@/lib/tools";
export const metadata = toolMetadata("text-comparison");
export default function Page() { return <TextWorkspace id="text-comparison"><TextComparison /></TextWorkspace>; }
