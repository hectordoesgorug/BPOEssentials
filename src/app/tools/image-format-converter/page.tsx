import { ImageTools } from "@/components/batch3/image-tools";
import { TextWorkspace } from "@/components/text-workspace";
import { toolMetadata } from "@/lib/tools";

export const metadata = toolMetadata("image-format-converter");

export default function Page() {
  return <TextWorkspace id="image-format-converter"><ImageTools mode="convert" /></TextWorkspace>;
}
