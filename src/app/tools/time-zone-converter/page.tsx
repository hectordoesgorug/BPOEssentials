import { Converter } from "@/components/zone-tools";
import { TextWorkspace } from "@/components/text-workspace";
import { toolMetadata } from "@/lib/tools";

export const metadata = toolMetadata("time-zone-converter");

export default function Page() {
  return <TextWorkspace id="time-zone-converter"><Converter /></TextWorkspace>;
}
