"use client";

import { useMemo, useState } from "react";
import { convertBase64, convertUri, type Operation, type UriMode } from "@/lib/encoding";
import { OutputText, SourceText, TextWorkspace } from "./text-workspace";

export function EncodingWorkspace({ id }: { id: "base64-encoder-decoder" | "url-encoder-decoder" }) {
  const [source, setSource] = useState("");
  const [operation, setOperation] = useState<Operation>("Encode");
  const [mode, setMode] = useState<UriMode>("Component");
  const uri = id === "url-encoder-decoder";
  const { output, error } = useMemo(() => uri
    ? convertUri(source, operation, mode)
    : convertBase64(source, operation), [source, operation, mode, uri]);

  return (
    <TextWorkspace id={id}>
      <div className="panel mb-5 p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <label className="flex flex-wrap items-center gap-2 font-medium">
            Operation
            <select className="tool-field" value={operation}
              onChange={(event) => setOperation(event.target.value as Operation)}>
              <option>Encode</option>
              <option>Decode</option>
            </select>
          </label>
          {uri && (
            <label className="flex flex-wrap items-center gap-2 font-medium">
              URI mode
              <select className="tool-field" value={mode}
                onChange={(event) => setMode(event.target.value as UriMode)}>
                <option>Component</option>
                <option>Complete URI</option>
              </select>
            </label>
          )}
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          {uri ? (
            <>
              {mode === "Component"
                ? "Use Component for a single value. Delimiters such as / and & are treated as text."
                : "Complete URI keeps structural delimiters and leaves reserved escapes such as %2F encoded when decoding."}
              {" "}This tool transforms text without opening or validating URLs.
            </>
          ) : "Base64 encodes UTF-8 text. It does not encrypt or protect your data."}
        </p>
        <p role="status" className="text-sm text-error not-empty:mt-3">{error}</p>
      </div>
      <div className="text-columns">
        <SourceText value={source} onChange={setSource} onClear={() => {
          setSource("");
          setOperation("Encode");
          setMode("Component");
        }} />
        <OutputText value={output} hint={operation === "Encode" ? "Encoded text appears here" : "Decoded text appears here"} />
      </div>
    </TextWorkspace>
  );
}
