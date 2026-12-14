import { SavedTools } from "@/components/directory";

export const metadata = { title: "Recently Used" };

export default function Recent() {
  return (
    <>
      <h1 className="mb-7">{metadata.title}</h1>
      <SavedTools list="recents" />
    </>
  );
}
