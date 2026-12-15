import { ImageTools } from "@/components/batch3/image-tools";
import { TextWorkspace } from "@/components/text-workspace";
import { toolMetadata } from "@/lib/tools";

export const metadata = toolMetadata("image-compressor");

export default function Page() {
  return <TextWorkspace id="image-compressor"><ImageTools mode="compress" /></TextWorkspace>;
}
