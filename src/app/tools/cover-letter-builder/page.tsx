import CareerBuilder from "@/components/career-builder";
import { toolMetadata } from "@/lib/tools";
export const metadata = toolMetadata("cover-letter-builder");
export default function Page() { return <CareerBuilder letter/>; }
