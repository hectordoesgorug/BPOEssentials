"use client";
import { ClearButton } from "@/components/clear-button";

import { useEffect, useRef, useState } from "react";
import { button, primary, Panel } from "./shared";
import { MediaDeviceSelect, useMediaSession, mediaError } from "./media-session";

const formats = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus", "audio/mp4"];
export function recordingFormat() {
  if (typeof MediaRecorder === "undefined") return null;
  const mime = formats.find(type => MediaRecorder.isTypeSupported(type));
  if (!mime) return null;
  return { mime, extension: mime.includes("ogg") ? "ogg" : mime.includes("mp4") ? "m4a" : "webm" };
}

export function MicrophoneTester() {
  const session = useMediaSession("audio");
  const canvas = useRef<HTMLCanvasElement>(null), recorder = useRef<MediaRecorder | null>(null);
  const url = useRef(""), blob = useRef<Blob | null>(null), extension = useRef("webm");
  const mounted = useRef(false), discard = useRef(false), timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [level, setLevel] = useState<number | null>(null), [analysisError, setAnalysisError] = useState("");
  const [recording, setRecording] = useState(false), [elapsed, setElapsed] = useState(0);
  const [playback, setPlayback] = useState(""), [recordStatus, setRecordStatus] = useState("");
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false; discard.current = true;
      if (timeout.current) clearTimeout(timeout.current);
      if (recorder.current && recorder.current.state !== "inactive") recorder.current.stop();
      if (url.current) URL.revokeObjectURL(url.current);
    };
  }, []);
  useEffect(() => {
    if (!session.stream) return;
    let context: AudioContext | undefined, frame = 0, last = 0;
    try {
      context = new AudioContext();
      const analyser = context.createAnalyser(); analyser.fftSize = 1024;
      const source = context.createMediaStreamSource(session.stream); source.connect(analyser);
      const wave = new Uint8Array(analyser.fftSize), bins = new Uint8Array(analyser.frequencyBinCount);
      const draw = (time: number) => {
        if (time - last >= 100) {
          last = time; analyser.getByteTimeDomainData(wave); analyser.getByteFrequencyData(bins);
          let sum = 0; for (const sample of wave) sum += ((sample - 128) / 128) ** 2;
          const rms = Math.sqrt(sum / wave.length);
          setLevel(rms ? Math.max(-100, 20 * Math.log10(rms)) : -100);
          const ctx = canvas.current?.getContext("2d");
          if (ctx) {
            ctx.clearRect(0, 0, 320, 80); ctx.fillStyle = "#168578";
            for (let i = 0; i < 32; i++) { const h = bins[i * 2] / 255 * 80; ctx.fillRect(i * 10, 80 - h, 8, h); }
          }
        }
        frame = requestAnimationFrame(draw);
      };
      void context.resume().catch(() => setAnalysisError("Audio analysis could not start."));
      frame = requestAnimationFrame(draw);
      return () => { cancelAnimationFrame(frame); source.disconnect(); analyser.disconnect(); void context?.close().catch(() => {}); };
    } catch {
      void context?.close().catch(() => {});
      frame = requestAnimationFrame(() => setAnalysisError("Audio analysis is unavailable."));
      return () => cancelAnimationFrame(frame);
    }
  }, [session.stream]);
  useEffect(() => {
    return () => {
      if (recorder.current && recorder.current.state !== "inactive") recorder.current.stop();
    };
  }, [session.stream]);
  useEffect(() => {
    if (!recording) return;
    const start = Date.now();
    const timer = setInterval(() => setElapsed(Math.min(60, (Date.now() - start) / 1000)), 200);
    return () => clearInterval(timer);
  }, [recording]);
  function stopRecording() {
    if (timeout.current) clearTimeout(timeout.current);
    timeout.current = null;
    if (recorder.current && recorder.current.state !== "inactive") recorder.current.stop();
  }
  function clear() {
    discard.current = true; stopRecording();
    if (url.current) URL.revokeObjectURL(url.current);
    url.current = ""; blob.current = null; setPlayback(""); setElapsed(0); setRecordStatus("");
  }
  function record() {
    if (!session.stream) return;
    const format = recordingFormat();
    if (!format) { setRecordStatus("No supported recording format is available."); return; }
    try {
      const next = new MediaRecorder(session.stream, { mimeType: format.mime });
      const chunks: Blob[] = []; discard.current = false;
      next.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
      next.onerror = () => { discard.current = true; setRecordStatus("Recording failed."); stopRecording(); };
      next.onstop = () => {
        if (timeout.current) clearTimeout(timeout.current);
        if (!mounted.current) return;
        setRecording(false);
        if (discard.current) return;
        const result = new Blob(chunks, { type: next.mimeType || format.mime });
        if (!result.size) { setRecordStatus("Recording contained no audio."); return; }
        if (url.current) URL.revokeObjectURL(url.current);
        blob.current = result; extension.current = format.extension;
        url.current = URL.createObjectURL(result); setPlayback(url.current); setRecordStatus("Recording ready.");
      };
      next.start(); recorder.current = next; setRecording(true); setElapsed(0); setRecordStatus("Recording…");
      timeout.current = setTimeout(stopRecording, 60000);
    } catch (error) { setRecordStatus(mediaError(error)); }
  }
  function saveRecording() {
    if (!blob.current) return;
    const a = document.createElement("a"); a.href = url.current; a.download = "microphone." + extension.current; a.click();
  }
  return <>
    <h1 className="mb-4">Microphone Tester</h1>
    <Panel title="Microphone">
      <MediaDeviceSelect session={session} kind="Microphone" />
      <div className="flex flex-wrap gap-2">
        <button className={primary} disabled={!!session.stream || session.pending} onClick={() => void session.start()}>Start</button>
        <button className={button} disabled={!session.stream && !session.pending} onClick={() => { stopRecording(); session.stop(); session.setStatus("Capture stopped."); }}>Stop</button>
      </div>
      <p role="status">{session.status}</p>
      <div className="grid gap-2"><label htmlFor="level">Digital level {level === null || !session.stream ? "Unavailable" : level.toFixed(1) + " dBFS"}</label>
        <meter id="level" min={-100} max={0} value={session.stream ? level ?? -100 : -100} />
        <canvas ref={canvas} width={320} height={80} className="w-full max-w-sm rounded border" aria-label="Frequency spectrum" />
        <p className="text-sm text-muted-foreground">dBFS measures digital signal level, not calibrated acoustic loudness.</p>
        {session.stream && analysisError && <p role="status">{analysisError}</p>}
      </div>
    </Panel>
    <Panel title="Recording">
      <p>Record up to 60 seconds. Playback is local and starts only when you choose Play.</p>
      <p>Duration {Math.floor(elapsed / 60)}:{String(Math.floor(elapsed % 60)).padStart(2, "0")} / 1:00</p>
      <div className="flex flex-wrap gap-2">
        <button className={primary} disabled={!session.stream || recording} onClick={record}>Record</button>
        <button className={button} disabled={!recording} onClick={stopRecording}>Stop recording</button>
        <button className={button} disabled={!playback} onClick={saveRecording}>Download audio</button>
        <ClearButton description={"Clear the recording and playback. Keep microphone settings."} className={button} disabled={!playback && !recording} onClick={clear}>Clear recording</ClearButton>
      </div>
      {playback && <audio controls src={playback} onLoadedMetadata={e => { e.currentTarget.volume = 0.5; }} />}
      <p role="status">{recordStatus}</p>
    </Panel>
  </>;
}
