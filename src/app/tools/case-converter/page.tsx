"use client";

import { useState } from "react";
import { OutputText, SourceText, TextWorkspace } from "@/components/text-workspace";
import { convertCase, formats, type CaseFormat } from "@/lib/text";

export default function CaseConverter() {
  const [source, setSource] = useState("");
  const [format, setFormat] = useState<CaseFormat>("Sentence case");
  const examples: Record<CaseFormat, string> = {
    "Sentence case": "Your next great idea", lowercase: "your next great idea", UPPERCASE: "YOUR NEXT GREAT IDEA",
    "Title Case": "The Art of Clear Communication", "Capitalize Each Word": "The Art Of Clear Communication",
    camelCase: "yourNextGreatIdea", PascalCase: "YourNextGreatIdea", snake_case: "your_next_great_idea", "kebab-case": "your-next-great-idea", "dot.case": "your.next.great.idea",
  };

  return (
    <TextWorkspace id="case-converter">
      <section className="panel mb-5 p-5"><h2 className="mb-3 font-semibold">Convert to</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 @3xl:grid-cols-5">
          {formats.map((name) => <button key={name} type="button" aria-pressed={format === name}
            className={`rounded-xl border p-3 text-left ${format === name ? "border-accent bg-selected text-accent" : "border-control hover:bg-hover"}`}
            onClick={() => setFormat(name)}><span className="block font-semibold">{name}</span><span className="mt-1 block truncate text-sm text-muted-foreground">{examples[name]}</span></button>)}
        </div>
      </section>
      <div className="text-columns">
        <SourceText value={source} onChange={setSource} onClear={() => setSource("")} />
        <OutputText value={convertCase(source, format)} hint="Converted text appears here" />
      </div>
    </TextWorkspace>
  );
}
