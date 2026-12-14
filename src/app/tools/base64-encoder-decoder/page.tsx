import { EncodingWorkspace } from "@/components/encoding-workspace";
import { toolMetadata } from "@/lib/tools";

export const metadata = toolMetadata("base64-encoder-decoder");

export default function Base64Converter() {
  return <EncodingWorkspace id="base64-encoder-decoder" />;
}
