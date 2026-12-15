import { ImageTools } from "@/components/batch3/image-tools";
import { TextWorkspace } from "@/components/text-workspace";
import { toolMetadata } from "@/lib/tools";

export const metadata = toolMetadata("image-resizer");

export default function Page() {
  return <TextWorkspace id="image-resizer"><ImageTools mode="resize" /></TextWorkspace>;
}
