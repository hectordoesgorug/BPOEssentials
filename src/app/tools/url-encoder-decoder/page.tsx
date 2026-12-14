import { EncodingWorkspace } from "@/components/encoding-workspace";
import { toolMetadata } from "@/lib/tools";

export const metadata = toolMetadata("url-encoder-decoder");

export default function UrlConverter() {
  return <EncodingWorkspace id="url-encoder-decoder" />;
}
