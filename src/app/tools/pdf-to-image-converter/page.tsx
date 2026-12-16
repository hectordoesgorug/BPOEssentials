import { PdfTools } from "@/components/batch3/pdf-tools";
import { TextWorkspace } from "@/components/text-workspace";
import { toolMetadata } from "@/lib/tools";

export const metadata = toolMetadata("pdf-to-image-converter");

export default function Page() {
  return <TextWorkspace id="pdf-to-image-converter"><PdfTools mode="raster" /></TextWorkspace>;
}
