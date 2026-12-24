import Tool from "@/components/batch2/encrypt";
import { toolMetadata } from "@/lib/tools";

export const metadata = toolMetadata("file-text-encrypt-decrypt");

export default function Page() { return <Tool/>; }
