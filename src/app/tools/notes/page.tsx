import { Notes } from "@/components/notes";
import { TextWorkspace } from "@/components/text-workspace";
import { toolMetadata } from "@/lib/tools";

export const metadata = toolMetadata("notes");

export default function Page() {
  return <TextWorkspace id="notes"><Notes /></TextWorkspace>;
}
