import { InvoiceGenerator } from "@/components/batch3/invoice";
import { TextWorkspace } from "@/components/text-workspace";
import { toolMetadata } from "@/lib/tools";

export const metadata = toolMetadata("invoice-generator");

export default function Page() {
  return <TextWorkspace id="invoice-generator"><InvoiceGenerator /></TextWorkspace>;
}
