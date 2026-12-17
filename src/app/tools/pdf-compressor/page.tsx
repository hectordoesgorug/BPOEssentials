import { PdfCompressor } from "@/components/batch3/pdf-compressor";
import { TextWorkspace } from "@/components/text-workspace";
import { toolMetadata } from "@/lib/tools";

export const metadata = toolMetadata("pdf-compressor");

export default function Page() {
  return <TextWorkspace id="pdf-compressor"><PdfCompressor /></TextWorkspace>;
}
