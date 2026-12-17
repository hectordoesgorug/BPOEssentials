import { NumberGenerator } from "@/components/batch4/generators";
import { TextWorkspace } from "@/components/text-workspace";
import { toolMetadata } from "@/lib/tools";
export const metadata = toolMetadata("random-number-generator");
export default function Page() { return <TextWorkspace id="random-number-generator"><NumberGenerator /></TextWorkspace>; }
