"use client";
import { pagePath } from "@/lib/site-path";
import { useCallback, useEffect, useRef, useState } from "react";

export function mediaError(error: unknown) {
  const name = typeof error === "object" && error !== null && "name" in error ? String(error.name) : "";
  switch (name) {
    case "NotAllowedError": case "SecurityError": return "Permission was denied. Check browser permissions and try again.";
    case "NotFoundError": case "DevicesNotFoundError": return "No matching device was found.";
    case "NotReadableError": case "TrackStartError": return "The device is unavailable or in use.";
    case "OverconstrainedError": case "ConstraintNotSatisfiedError": return "The requested device or settings are unsupported.";
    default: return typeof error === "object" && error !== null && "message" in error
      ? String(error.message) : "Media capture failed.";
  }
}

export function useMediaSession(kind: "audio" | "video") {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [device, setDevice] = useState("");
  const [status, setStatus] = useState("Select Start to request access.");
  const [pending, setPending] = useState(false);
  const current = useRef<MediaStream | null>(null), generation = useRef(0);
  const dispose = useCallback(() => {
    generation.current++;
    current.current?.getTracks().forEach(track => { track.onended = null; track.stop(); });
    current.current = null;
  }, []);
  const stop = useCallback(() => {
    dispose();
    setStream(null); setPending(false);
  }, [dispose]);
  useEffect(() => {
    const leave = () => { stop(); setStatus("Capture stopped."); };
    const visibility = () => { if (document.hidden) leave(); };
    const restore = (event: PageTransitionEvent) => { if (event.persisted) leave(); };
    window.addEventListener("pagehide", leave);
    window.addEventListener("pageshow", restore);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.removeEventListener("pagehide", leave); window.removeEventListener("pageshow", restore);
      document.removeEventListener("visibilitychange", visibility);
      dispose();
    };
  }, [stop, dispose]);
  async function start(id = device, facing?: "user" | "environment") {
    if (facing && !navigator.mediaDevices?.getSupportedConstraints?.().facingMode) {
      setStatus("Camera facing selection is unavailable in this browser."); return;
    }
    stop();
    const request = ++generation.current;
    if (!navigator.mediaDevices?.getUserMedia) { setStatus("Media capture is unavailable in this browser or context."); return; }
    setPending(true); setStatus("Requesting device access…");
    try {
      const constraints: MediaTrackConstraints = id ? { deviceId: { exact: id } } : facing ? { facingMode: { exact: facing } } : {};
      const next = await navigator.mediaDevices.getUserMedia(kind === "audio" ? { audio: constraints, video: false } : { video: constraints, audio: false });
      if (request !== generation.current) { next.getTracks().forEach(t => t.stop()); return; }
      current.current = next; setStream(next); setDevice(id); setStatus("Capture active.");
      for (const track of next.getTracks()) track.onended = () => { stop(); setStatus("Device stream interrupted."); };
      try {
        const list = await navigator.mediaDevices.enumerateDevices();
        if (request === generation.current) setDevices(list.filter(d => d.kind === (kind === "audio" ? "audioinput" : "videoinput")));
      } catch { /* Capture can work when enumeration is unavailable. */ }
    } catch (error) { if (request === generation.current) setStatus(mediaError(error)); }
    finally { if (request === generation.current) setPending(false); }
  }
  return { stream, devices, device, setDevice, status, setStatus, pending, start, stop };
}

export function MediaLaunch({ kind }: { kind: "microphone" | "webcam" }) {
  return <section className="panel grid gap-4 p-5">
    <h2 className="text-lg font-semibold">Open dedicated tester</h2>
    <p>Capture runs in a separate tab. The browser asks for permission after you select Start there.</p>
    <a className="text-action justify-self-start bg-accent text-surface" href={pagePath("/media/" + kind)} target="_blank" rel="noopener noreferrer">
      Open {kind} tester in new tab
    </a>
  </section>;
}

export function MediaDeviceSelect({ session, kind }: { session: ReturnType<typeof useMediaSession>; kind: string }) {
  return <label className="grid gap-1 font-medium">{kind} device
    <select className="tool-field w-full" value={session.device} onChange={e => {
      const id = e.target.value; session.setDevice(id);
      if (session.stream) void session.start(id);
    }}>
      <option value="">Default device</option>
      {session.devices.filter(d => d.deviceId && d.deviceId !== "default").map((d, i) =>
        <option key={d.deviceId} value={d.deviceId}>{d.label || kind + " " + (i + 1)}</option>)}
    </select>
  </label>;
}

export function MediaFrame({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto max-w-3xl px-4 py-8 sm:px-8">
    {/* Full document navigation restores the ordinary permission policy. */}
    {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
    <a href="/" className="mb-6 inline-block text-accent underline">BPO Essentials home</a>
    {children}
  </main>;
}
