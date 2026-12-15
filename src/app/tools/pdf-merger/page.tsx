import { PdfTools } from "@/components/batch3/pdf-tools";
import { TextWorkspace } from "@/components/text-workspace";
import { toolMetadata } from "@/lib/tools";

export const metadata = toolMetadata("pdf-merger");

export default function Page() {
  return <TextWorkspace id="pdf-merger"><PdfTools mode="merge" /></TextWorkspace>;
}
