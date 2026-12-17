import { DeviceInformation } from "@/components/batch4/device-information";
import { TextWorkspace } from "@/components/text-workspace";
import { toolMetadata } from "@/lib/tools";
export const metadata = toolMetadata("device-information");
export default function Page() { return <TextWorkspace id="device-information"><DeviceInformation /></TextWorkspace>; }
