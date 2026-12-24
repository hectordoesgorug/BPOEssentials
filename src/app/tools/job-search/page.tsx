import CareerReference from "@/components/career-reference";
import { toolMetadata } from "@/lib/tools";

export const metadata = toolMetadata("job-search");
export default function Page() { return <CareerReference id="job-search"/>; }
