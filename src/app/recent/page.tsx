import { History } from "lucide-react";
import { EmptyState } from "@/components/empty-state";

export const metadata = { title: "Recently Used" };

export default function Recent() {
  return (
    <>
      <h1 className="mb-7">Recently Used</h1>
      <EmptyState icon={History} title="No recent tools">
        This version doesn’t track tool visits.
      </EmptyState>
    </>
  );
}
