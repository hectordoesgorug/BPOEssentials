"use client";

import { useMemo, useState } from "react";
import { OutputText, SourceText, TextWorkspace } from "@/components/text-workspace";
import { formatCaption, presets, type Preset } from "@/lib/social";

export default function CaptionFormatter() {
  const [source, setSource] = useState("");
  const [preset, setPreset] = useState<Preset>(presets[0]);
  const { output, characters } = useMemo(() => formatCaption(source, preset), [source, preset]);

  return (
    <TextWorkspace id="caption-formatter">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <label className="flex min-w-0 flex-wrap items-center gap-3 font-medium">
          Preset
          <span className="preset-field min-w-0">
            <select className="tool-field" value={preset}
              onChange={(event) => setPreset(event.target.value as Preset)}>
              {presets.map((name) => <option key={name}>{name}</option>)}
            </select>
            <span aria-hidden="true" className="hidden">{preset}</span>
          </span>
        </label>
        <p className="text-sm text-muted-foreground">Output characters <strong className="text-foreground">{characters}</strong></p>
      </div>
      <div className="text-columns">
        <SourceText value={source} onChange={setSource} onClear={() => {
          setSource("");
          setPreset(presets[0]);
        }} />
        <OutputText value={output} hint="Your formatted caption appears here" />
      </div>
    </TextWorkspace>
  );
}
