import { AudioTester } from "@/components/batch4/audio";
import { TextWorkspace } from "@/components/text-workspace";
import { toolMetadata } from "@/lib/tools";
export const metadata = toolMetadata("speaker-headphone-tester");
export default function Page() { return <TextWorkspace id="speaker-headphone-tester"><AudioTester /></TextWorkspace>; }
