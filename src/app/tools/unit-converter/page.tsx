import Tool from "@/components/batch1/unit-converter";
import { toolMetadata } from "@/lib/tools";

export const metadata = toolMetadata("unit-converter");

export default function Page() {
  return <Tool/>;
}
