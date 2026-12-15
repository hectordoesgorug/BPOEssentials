import { PdfTools } from "@/components/batch3/pdf-tools";
import { TextWorkspace } from "@/components/text-workspace";
import { toolMetadata } from "@/lib/tools";

export const metadata = toolMetadata("pdf-signature-placement");

export default function Page() {
  return <TextWorkspace id="pdf-signature-placement"><PdfTools mode="signature" /></TextWorkspace>;
}
