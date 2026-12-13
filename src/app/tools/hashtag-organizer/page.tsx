"use client";

import { useMemo, useState } from "react";
import { OutputText, SourceText, TextWorkspace } from "@/components/text-workspace";
import { organizeHashtags, separators, type Separator } from "@/lib/social";

export default function HashtagOrganizer() {
  const [source, setSource] = useState("");
  const [sorted, setSorted] = useState(false);
  const [separator, setSeparator] = useState<Separator>("Space");
  const { output, candidates, unique, duplicates } = useMemo(
    () => organizeHashtags(source, sorted, separator), [source, sorted, separator]);

  return (
    <TextWorkspace id="hashtag-organizer">
      <div className="panel mb-5 p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <label className="flex min-h-11 items-center gap-2 font-medium">
            <input type="checkbox" className="size-4 accent-accent" checked={sorted}
              onChange={(event) => setSorted(event.target.checked)} />
            Sort alphabetically
          </label>
          <label className="flex flex-wrap items-center gap-2 font-medium">
            Output separator
            <select className="tool-field" value={separator}
              onChange={(event) => setSeparator(event.target.value as Separator)}>
              {Object.keys(separators).map((name) => <option key={name}>{name}</option>)}
            </select>
          </label>
          <dl className="flex flex-wrap gap-3 text-sm">
            {Object.entries({ Candidates: candidates, Unique: unique, Duplicates: duplicates }).map(([label, count]) => (
              <div className="flex gap-1" key={label}>
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-semibold">{count}</dd>
              </div>
            ))}
          </dl>
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          Separate tags with spaces or commas. Punctuation stays in place. Check each platform’s rules before posting.
        </p>
      </div>
      <div className="text-columns">
        <SourceText value={source} onChange={setSource} onClear={() => {
          setSource("");
          setSorted(false);
          setSeparator("Space");
        }} />
        <OutputText value={output} hint="Your organized hashtags appear here" />
      </div>
    </TextWorkspace>
  );
}
