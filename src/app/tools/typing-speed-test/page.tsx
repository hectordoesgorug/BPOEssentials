import { TypingTest } from "@/components/batch4/typing-test";
import { TextWorkspace } from "@/components/text-workspace";
import { toolMetadata } from "@/lib/tools";
export const metadata = toolMetadata("typing-speed-test");
export default function Page() { return <TextWorkspace id="typing-speed-test"><TypingTest /></TextWorkspace>; }
