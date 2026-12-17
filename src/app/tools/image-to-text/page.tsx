import { ImageToText } from "@/components/batch4/image-to-text";
import { TextWorkspace } from "@/components/text-workspace";
import { toolMetadata } from "@/lib/tools";
export const metadata=toolMetadata("image-to-text");
export default function Page(){return <TextWorkspace id="image-to-text"><ImageToText/></TextWorkspace>;}
