import { Construction } from "lucide-react";
import { version } from "../../package.json";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "BPO Essentials",
  description: "A browser-based toolkit for BPO professionals, virtual assistants and remote workers.",
};

export default function Home() {
  return (
    <main className="mx-auto flex min-h-svh max-w-xl flex-col justify-center gap-4 px-6 py-12">
      <p className="flex items-center gap-2 text-sm font-medium text-teal-800">
        <Construction aria-hidden="true" size={18} />
        In development · v{version}
      </p>
      <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
        BPO Essentials
      </h1>
      <p className="text-lg leading-relaxed text-muted-foreground">
        {metadata.description}
      </p>
      <p className="text-sm text-muted-foreground">Tools are not available yet.</p>
    </main>
  );
}
