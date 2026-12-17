import { QrTool } from "@/components/batch4/qr";
import { TextWorkspace } from "@/components/text-workspace";
import { toolMetadata } from "@/lib/tools";
export const metadata = toolMetadata("qr-code-generator-scanner");
export default function Page() { return <TextWorkspace id="qr-code-generator-scanner"><QrTool /></TextWorkspace>; }
