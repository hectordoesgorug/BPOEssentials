import { MediaLaunch } from "@/components/batch4/media-session";
import { TextWorkspace } from "@/components/text-workspace";
import { toolMetadata } from "@/lib/tools";
export const metadata = toolMetadata("microphone-tester");
export default function Page() { return <TextWorkspace id="microphone-tester"><MediaLaunch kind="microphone" /></TextWorkspace>; }
