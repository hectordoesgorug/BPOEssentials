import CareerReference from "@/components/career-reference";
import { toolMetadata } from "@/lib/tools";

export const metadata = toolMetadata("suggested-reading");
export default function Page() { return <CareerReference id="suggested-reading"/>; }
