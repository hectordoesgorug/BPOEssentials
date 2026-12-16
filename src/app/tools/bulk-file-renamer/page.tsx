import { Renamer } from "@/components/batch3/rename";
import { TextWorkspace } from "@/components/text-workspace";
import { toolMetadata } from "@/lib/tools";

export const metadata = toolMetadata("bulk-file-renamer");

export default function Page() {
  return <TextWorkspace id="bulk-file-renamer"><Renamer /></TextWorkspace>;
}
