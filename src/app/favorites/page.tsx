import { SavedTools } from "@/components/directory";

export const metadata = { title: "Favorites" };

export default function Favorites() {
  return (
    <>
      <h1 id="favorites-title" tabIndex={-1} className="mb-7">{metadata.title}</h1>
      <SavedTools list="favorites" />
    </>
  );
}
