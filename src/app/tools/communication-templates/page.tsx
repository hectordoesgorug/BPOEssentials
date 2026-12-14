import { Templates } from "@/components/communication";
import { TextWorkspace } from "@/components/text-workspace";
import { toolMetadata } from "@/lib/tools";

export const metadata = toolMetadata("communication-templates");

export default function Page() {
  return <TextWorkspace id="communication-templates"><Templates /></TextWorkspace>;
}
