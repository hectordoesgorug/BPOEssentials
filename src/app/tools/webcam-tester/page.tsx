import { MediaLaunch } from "@/components/batch4/media-session";
import { TextWorkspace } from "@/components/text-workspace";
import { toolMetadata } from "@/lib/tools";
export const metadata = toolMetadata("webcam-tester");
export default function Page() { return <TextWorkspace id="webcam-tester"><MediaLaunch kind="webcam" /></TextWorkspace>; }
