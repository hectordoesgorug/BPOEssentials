import { ShortcutDirectory } from "@/components/batch4/shortcuts";
import { TextWorkspace } from "@/components/text-workspace";
import { toolMetadata } from "@/lib/tools";
export const metadata = toolMetadata("keyboard-shortcut-directory");
export default function Page() { return <TextWorkspace id="keyboard-shortcut-directory"><ShortcutDirectory /></TextWorkspace>; }
