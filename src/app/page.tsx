import { Directory } from "@/components/directory";

export default function Home() {
  return (
    <>
      <h1>Tool directory</h1>
      <p className="page-intro">
        A browser-based toolkit for BPO professionals, virtual assistants and remote workers.
      </p>
      <Directory />
    </>
  );
}
