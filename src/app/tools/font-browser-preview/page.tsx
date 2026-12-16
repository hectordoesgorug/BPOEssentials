import { FontBrowser } from "@/components/batch3/fonts";
import { TextWorkspace } from "@/components/text-workspace";
import { toolMetadata } from "@/lib/tools";

export const metadata = toolMetadata("font-browser-preview");

export default function Page() {
  return <TextWorkspace id="font-browser-preview"><FontBrowser /></TextWorkspace>;
}
