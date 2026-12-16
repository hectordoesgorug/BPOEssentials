"use client";

import { useMemo, useState } from "react";
import { fresh, limits, type HashtagCollection } from "@/lib/records";
import { normalizeHashtagCollection, organizeHashtags, separators, type Separator } from "@/lib/social";
import { usePreferences } from "@/components/preferences";
import { OutputText, SourceText, TextWorkspace } from "@/components/text-workspace";
import { Panel } from "@/components/workbench";

type CollectionDraft = { id: string; name: string; tags: string };

export default function HashtagOrganizer() {
  const { snapshot, save, pending } = usePreferences();
  const [source, setSource] = useState("");
  const [sorted, setSorted] = useState(false);
  const [separator, setSeparator] = useState<Separator>("Space");
  const [newName, setNewName] = useState("");
  const [edit, setEdit] = useState<CollectionDraft>();
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState("");
  const collections = snapshot?.records?.hashtagCollections ?? [];
  const durable = snapshot?.status === "ready";
  const { output, candidates, unique, duplicates } = useMemo(
    () => organizeHashtags(source, sorted, separator), [source, sorted, separator]);

  function reportError(error: unknown) {
    setMessage(error instanceof Error ? error.message : "Check the collection and try again.");
  }

  async function write(item: HashtagCollection, remove = false) {
    const ok = await save({ action: "record", store: "hashtagCollections", item, remove, generation: snapshot?.generation ?? 0 });
    if (ok) setMessage("");
    return ok;
  }

  async function createCollection(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const name = newName.trim();
      if (!name) throw Error("Enter a name for the collection.");
      if (name.length > 80) throw Error("Collection names can contain up to 80 characters.");
      if (collections.length >= limits.hashtagCollections) throw Error("You can save up to 100 collections. Nothing was saved.");
      const tags = normalizeHashtagCollection(source);
      if (await write({ ...fresh(), name, tags })) {
        setNewName("");
        setMessage("Collection saved.");
      }
    } catch (error) { reportError(error); }
  }

  async function saveEdit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!edit) return;
    try {
      const current = collections.find(collection => collection.id === edit.id);
      if (!current) throw Error("This collection changed or was deleted. Reload to review the latest copy.");
      const name = edit.name.trim();
      if (!name) throw Error("Enter a name for the collection.");
      if (name.length > 80) throw Error("Collection names can contain up to 80 characters.");
      const tags = normalizeHashtagCollection(edit.tags);
      if (await write({ ...current, name, tags })) {
        setEdit(undefined);
        setMessage("Collection updated.");
      }
    } catch (error) { reportError(error); }
  }

  function duplicate(collection: HashtagCollection) {
    if (collections.length >= limits.hashtagCollections) {
      setMessage("You can save up to 100 collections. Nothing was duplicated.");
      return;
    }
    if (collection.name.length + 5 > 80) {
      setMessage("Rename this collection to 75 characters or fewer before duplicating it.");
      return;
    }
    void write({ ...fresh(), name: `${collection.name} copy`, tags: [...collection.tags] }).then(ok => {
      if (ok) setMessage("Collection duplicated.");
    });
  }

  async function copyCollection(collection: HashtagCollection) {
    const value = organizeHashtags(collection.tags.join(" "), sorted, separator).output;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(collection.id);
      setMessage("");
    } catch {
      setCopied("");
      setMessage("Clipboard unavailable. Select the collection text and copy it manually.");
    }
  }

  return <TextWorkspace id="hashtag-organizer">
    <Panel>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <label className="check font-medium">
          <input type="checkbox" checked={sorted} onChange={event => setSorted(event.target.checked)} />
          Sort alphabetically
        </label>
        <label className="flex flex-wrap items-center gap-2 font-medium">
          Output separator
          <select value={separator} onChange={event => setSeparator(event.target.value as Separator)}>
            {Object.keys(separators).map(value => <option key={value}>{value}</option>)}
          </select>
        </label>
        <dl className="flex flex-wrap gap-3 text-sm">
          {Object.entries({ Candidates: candidates, Unique: unique, Duplicates: duplicates }).map(([label, count]) => (
            <div className="flex gap-1" key={label}><dt className="text-muted-foreground">{label}</dt><dd className="font-semibold">{count}</dd></div>
          ))}
        </dl>
      </div>
      <p className="text-sm text-muted-foreground">
        Separate tags with spaces or commas. Punctuation stays in place. Check each platform’s rules before posting.
      </p>
      <div className="text-columns">
        <SourceText value={source} onChange={value => { setSource(value); setMessage(""); }} onClear={() => {
          setSource("");
          setSorted(false);
          setSeparator("Space");
          setMessage("");
        }} />
        <OutputText value={output} hint="Your organized hashtags appear here" />
      </div>
    </Panel>

    <Panel>
      <h2 className="text-lg font-semibold">Saved collections</h2>
      <p className="text-sm text-muted-foreground">Save explicitly. Working input and output stay temporary. Up to 100 collections, 500 tags each, and 100 characters per normalized tag.</p>
      {!snapshot ? <p>Loading collections…</p> : !durable ? <p>Storage unavailable. Saved collections cannot be changed.</p> : null}
      {message && <p role="status" aria-live="polite" className={message.endsWith(".") && !message.startsWith("Collection") ? "text-error" : "text-success"}>{message}</p>}
      <form className="grid items-end gap-2 sm:grid-cols-[minmax(0,1fr)_auto]" onSubmit={createCollection}>
        <label>Collection name
          <input value={newName} maxLength={100} onChange={event => setNewName(event.target.value)} />
        </label>
        <button className="h-11" disabled={!durable || !!pending}>Save</button>
      </form>
      {!collections.length && <p className="rounded-lg border border-dashed p-4 text-muted-foreground">No saved collections yet. Enter hashtags and save a named collection.</p>}
      <div className="grid gap-3 md:grid-cols-2">
        {collections.map(collection => <article key={collection.id} aria-label={`Saved collection: ${collection.name}`} className="min-w-0 rounded-xl border bg-background p-4">
          {edit?.id === collection.id ? <form className="grid gap-3" onSubmit={saveEdit}>
            <label>Collection name
              <input value={edit.name} maxLength={100} onChange={event => setEdit({ ...edit, name: event.target.value })} />
            </label>
            <label>Hashtags
              <textarea className="text-editor min-h-28" value={edit.tags} onChange={event => setEdit({ ...edit, tags: event.target.value })} />
            </label>
            <div className="actions">
              <button disabled={!!pending}>Save changes</button>
              <button type="button" disabled={!!pending} onClick={() => setEdit(undefined)}>Cancel edit</button>
            </div>
          </form> : <>
            <h3 className="font-semibold">{collection.name}</h3>
            <p className="my-2 break-words text-sm text-muted-foreground">{collection.tags.join(" · ")}</p>
            <p className="text-xs text-muted-foreground">{collection.tags.length} saved hashtags</p>
            <div className="actions mt-3">
              <button onClick={() => { setSource(collection.tags.join(" ")); setMessage("Collection loaded into working input."); }}>Use</button>
              <button onClick={() => {
                const merged = [source, collection.tags.join(" ")].filter(Boolean).join(" ");
                setSource(organizeHashtags(merged, false, "Space").output);
                setMessage("Collection added to working input.");
              }}>Add</button>
              <button onClick={() => void copyCollection(collection)}>Copy</button>
              <button disabled={!durable || !!pending} onClick={() => {
                setEdit({ id: collection.id, name: collection.name, tags: collection.tags.join(" ") });
                setCopied("");
                setMessage("");
              }}>Edit</button>
              <button disabled={!durable || !!pending} onClick={() => duplicate(collection)}>Duplicate</button>
              <button disabled={!durable || !!pending} className="text-error" onClick={() => {
                if (confirm(`Delete saved collection “${collection.name}”?`)) void write(collection, true);
              }}>Delete</button>
            </div>
            {copied === collection.id && <p role="status">Collection copied using {separator.toLowerCase()} separators{sorted ? " and alphabetical order" : ""}.</p>}
          </>}
        </article>)}
      </div>
    </Panel>
  </TextWorkspace>;
}
