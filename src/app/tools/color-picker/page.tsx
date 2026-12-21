import Tool from "@/components/batch1/color-picker";
import { toolMetadata } from "@/lib/tools";

export const metadata = toolMetadata("color-picker");

export default function Page() {
  return <Tool/>;
}
