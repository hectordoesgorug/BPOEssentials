import { Star } from "lucide-react";
import { EmptyState } from "@/components/empty-state";

export const metadata = { title: "Favorites" };

export default function Favorites() {
  return (
    <>
      <h1 className="mb-7">Favorites</h1>
      <EmptyState icon={Star} title="No favorites yet">
        Saving tools to Favorites isn’t available yet.
      </EmptyState>
    </>
  );
}
