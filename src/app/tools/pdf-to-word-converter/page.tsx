import { PdfToWord } from "@/components/batch4/pdf-to-word";
import { TextWorkspace } from "@/components/text-workspace";
import { toolMetadata } from "@/lib/tools";
export const metadata=toolMetadata("pdf-to-word-converter");
export default function Page(){return <TextWorkspace id="pdf-to-word-converter"><PdfToWord/></TextWorkspace>;}
