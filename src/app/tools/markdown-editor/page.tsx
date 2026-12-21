import Tool from "@/components/batch1/markdown-editor";
import { toolMetadata } from "@/lib/tools";

export const metadata = toolMetadata("markdown-editor");

export default function Page() {
  return <Tool/>;
}
