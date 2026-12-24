import Tool from "@/components/batch1/lorem";
import { toolMetadata } from "@/lib/tools";

export const metadata = toolMetadata("lorem-ipsum-generator");

export default function Page() {
  return <Tool/>;
}
