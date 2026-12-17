import { KeyboardTester } from "@/components/batch4/keyboard";
import { TextWorkspace } from "@/components/text-workspace";
import { toolMetadata } from "@/lib/tools";
export const metadata = toolMetadata("keyboard-tester");
export default function Page() { return <TextWorkspace id="keyboard-tester"><KeyboardTester /></TextWorkspace>; }
