import { ColorAnalysis } from "@/components/batch3/color-analysis";
import { TextWorkspace } from "@/components/text-workspace";
import { toolMetadata } from "@/lib/tools";

export const metadata = toolMetadata("image-color-analysis");

export default function Page() {
  return <TextWorkspace id="image-color-analysis"><ColorAnalysis /></TextWorkspace>;
}
