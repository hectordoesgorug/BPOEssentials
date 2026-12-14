import { Phonetic } from "@/components/communication";
import { TextWorkspace } from "@/components/text-workspace";
import { toolMetadata } from "@/lib/tools";

export const metadata = toolMetadata("phonetic-alphabet");

export default function Page() {
  return <TextWorkspace id="phonetic-alphabet"><Phonetic /></TextWorkspace>;
}
