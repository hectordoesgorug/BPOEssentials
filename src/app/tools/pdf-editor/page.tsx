import { PdfEditor } from "@/components/batch4/pdf-editor";
import { TextWorkspace } from "@/components/text-workspace";
import { toolMetadata } from "@/lib/tools";
export const metadata=toolMetadata("pdf-editor");
export default function Page(){return <TextWorkspace id="pdf-editor"><PdfEditor/></TextWorkspace>;}
