import { PasswordGenerator } from "@/components/batch4/generators";
import { TextWorkspace } from "@/components/text-workspace";
import { toolMetadata } from "@/lib/tools";
export const metadata = toolMetadata("password-generator");
export default function Page() { return <TextWorkspace id="password-generator"><PasswordGenerator /></TextWorkspace>; }
