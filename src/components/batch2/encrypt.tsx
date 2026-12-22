"use client";

import { useEffect, useRef, useState } from "react";
import { Eye, EyeOff, FileLock } from "lucide-react";
import { TextWorkspace } from "../text-workspace";
import { Panel } from "../workbench";
import { Segmented, SegmentedTabs } from "../segmented";
import { useToolReset } from "../batch4/use-tool-reset";
import { IconCopy } from "../batch1/polish-controls";
import { downloadFile, portableName } from "@/lib/batch3/files";
import { cryptoAvailable, encrypt, decrypt, fileLimit, textLimit, toBase64, fromBase64, decodeText } from "@/lib/batch2/crypto";

export default function EncryptTool() {
  const [tab, setTab] = useState<"File" | "Text">("File");
  const [mode, setMode] = useState<"Encrypt" | "Decrypt">("Encrypt");
  const [file, setFile] = useState<File>();
  const [input, setInput] = useState(""), [password, setPassword] = useState(""), [confirm, setConfirm] = useState("");
  const [visible, setVisible] = useState(false), [visibleConfirm, setVisibleConfirm] = useState(false);
  const [result, setResult] = useState(""), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  const generation = useRef(0), running = useRef(false), picker = useRef<HTMLInputElement>(null);
  function invalidate() { generation.current++; setResult(""); setError(""); }
  function reset() {
    invalidate(); setFile(undefined); setInput(""); setPassword(""); setConfirm(""); setVisible(false); setVisibleConfirm(false);
    if (picker.current) picker.current.value = "";
  }
  useToolReset("file-text-encrypt-decrypt", () => { reset(); setTab("File"); setMode("Encrypt"); });
  useEffect(() => () => { generation.current++; }, []);
  function select(files: FileList | File[]) {
    invalidate();
    if (files.length !== 1 || files[0].size > fileLimit + 1062) { setFile(undefined); setError("Choose one file within the 20 MiB input limit."); return; }
    setFile(files[0]);
  }
  async function run() {
    if (running.current) return;
    invalidate();
    if (!password || (mode === "Encrypt" && password !== confirm)) { setError("Enter a password and confirm it when encrypting."); return; }
    if (tab === "File" && !file) { setError("Choose a file first."); return; }
    const id = generation.current;
    running.current = true; setBusy(true);
    try {
      const bytes = tab === "File" ? new Uint8Array(await file!.arrayBuffer()) :
        mode === "Encrypt" ? new TextEncoder().encode(input) : fromBase64(input);
      if (mode === "Encrypt") {
        if (!bytes.length) throw Error("Enter content to encrypt.");
        const output = await encrypt(bytes, password, tab === "File" ? file!.name : "", tab === "File" ? fileLimit : textLimit);
        if (id !== generation.current) return;
        if (tab === "Text") setResult(toBase64(output));
        else downloadFile({ name: portableName(file!.name) + ".enc", file: new Blob([output]) });
      } else {
        const output = await decrypt(bytes, password, tab === "File" ? fileLimit : textLimit);
        if (id !== generation.current) return;
        if (tab === "Text") setResult(decodeText(output.data));
        else {
          if (!output.name) throw Error("This container has no filename.");
          downloadFile({ name: output.name, file: new Blob([output.data]) });
        }
      }
    } catch (e) { if (id === generation.current) setError(e instanceof Error ? e.message : "Operation failed."); }
    finally { running.current = false; setBusy(false); }
  }
  function passwordField(label: string, value: string, show: boolean, update: (v: string) => void, toggle: () => void) {
    return <div><label>{label}<input type={show ? "text" : "password"} autoComplete="off" value={value}
      onChange={e => { invalidate(); update(e.target.value); }} />
      </label><button type="button" aria-label={(show ? "Hide " : "Show ") + label} onClick={toggle}>{show ? <EyeOff size={18}/> : <Eye size={18}/>}</button></div>;
  }
  return <TextWorkspace id="file-text-encrypt-decrypt">
    <Panel>
      <SegmentedTabs label="Content type" options={["File", "Text"]} value={tab} id="crypto-tab" panel="crypto-panel" ribbon
        onChange={v => { reset(); setTab(v); }}/>
      <div id="crypto-panel" role="tabpanel" aria-labelledby={"crypto-tab" + (tab === "File" ? 0 : 1)} className="grid gap-4">
        <Segmented label="Operation" options={["Encrypt", "Decrypt"]} value={mode} onChange={v => { reset(); setMode(v); }}/>
        {tab === "File" ? <div className="panel grid justify-items-center gap-3 p-8 text-center"
          onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); select(e.dataTransfer.files); }}
          onPaste={e => { if (e.clipboardData.files.length) { e.preventDefault(); select(e.clipboardData.files); } }}>
          <FileLock size={32} aria-hidden/><strong>{file ? file.name : "Drop any file"}</strong>
          <input ref={picker} type="file" className="sr-only" tabIndex={-1} onChange={e => { if (e.target.files) select(e.target.files); e.target.value = ""; }}/>
          <button onClick={() => picker.current?.click()}>Choose file</button><small>Your files stay on this device.</small>
        </div> : <label>{mode === "Encrypt" ? "Text to encrypt" : "Encrypted text (Base64)"}
          <textarea rows={7} value={input} onChange={e => { invalidate(); setInput(e.target.value); }}/></label>}
        <div className="grid gap-3 sm:grid-cols-2">
          {passwordField("Password", password, visible, setPassword, () => setVisible(!visible))}
          {mode === "Encrypt" && passwordField("Confirm password", confirm, visibleConfirm, setConfirm, () => setVisibleConfirm(!visibleConfirm))}
        </div>
        <button className="primary justify-self-start" disabled={busy || !cryptoAvailable()} onClick={() => void run()}>{busy ? "Processing…" : mode}</button>
        {!cryptoAvailable() && <p role="alert">Web Crypto requires a supported secure browser context.</p>}
        {error && <p role="alert" className="text-error">{error}</p>}
        {result && <div><label>Result<textarea readOnly rows={5} value={result}/></label><IconCopy value={result} label="Copy result"/></div>}
      </div>
      <aside className="panel p-4 text-sm"><strong>How it works</strong><p>Local AES-256-GCM encryption uses PBKDF2-SHA-256 with 600,000 iterations, a random 16-byte salt and 12-byte nonce. Use a long passphrase. Encrypted copies allow offline password guessing. Lost passwords cannot be recovered.</p></aside>
    </Panel>
  </TextWorkspace>;
}
