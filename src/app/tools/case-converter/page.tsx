"use client";

import { useState } from "react";
import { OutputText, SourceText, TextWorkspace } from "@/components/text-workspace";
import { convertCase, formats, type CaseFormat } from "@/lib/text";

export default function CaseConverter() {
  const [source, setSource] = useState("");
  const [format, setFormat] = useState<CaseFormat>("Uppercase");

  return (
    <TextWorkspace id="case-converter">
      <label className="mb-5 flex flex-wrap items-center gap-3 font-medium">
        Case format
        <select className="min-h-11 rounded-lg border border-control bg-surface px-3"
          value={format} onChange={(event) => setFormat(event.target.value as CaseFormat)}>
          {formats.map((name) => <option key={name}>{name}</option>)}
        </select>
      </label>
      <div className="text-columns">
        <SourceText value={source} onChange={setSource} onClear={() => setSource("")} />
        <OutputText value={convertCase(source, format)} hint="Converted text appears here" />
      </div>
    </TextWorkspace>
  );
}
