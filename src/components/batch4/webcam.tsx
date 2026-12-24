"use client";
import { ClearButton } from "@/components/clear-button";

import { useCallback, useEffect, useRef, useState } from "react";
import { button, primary, Panel, Check } from "./shared";
import { MediaDeviceSelect, useMediaSession } from "./media-session";

export function WebcamTester() {
  const session = useMediaSession("video");
  const video = useRef<HTMLVideoElement>(null), captureUrl = useRef(""), generation = useRef(0);
  const [mirror, setMirror] = useState(true), [capture, setCapture] = useState(""), [status, setStatus] = useState("");
  const [ready, setReady] = useState(false);
  const invalidateCapture = useCallback(() => { generation.current++; }, []);
  useEffect(() => {
    const element = video.current;
    if (!element) return;
    element.srcObject = session.stream;
    if (session.stream) void element.play().catch(() => setStatus("Preview playback was blocked."));
    return () => { element.srcObject = null; invalidateCapture(); };
  }, [session.stream, invalidateCapture]);
  useEffect(() => () => { invalidateCapture(); if (captureUrl.current) URL.revokeObjectURL(captureUrl.current); }, [invalidateCapture]);
  function takePhoto() {
    const element = video.current;
    if (!element?.videoWidth || !element.videoHeight) { setStatus("The preview is not ready."); return; }
    const canvas = document.createElement("canvas");
    canvas.width = element.videoWidth; canvas.height = element.videoHeight;
    const context = canvas.getContext("2d");
    if (!context) { setStatus("Image capture is unavailable."); return; }
    const request = ++generation.current;
    try {
      context.drawImage(element, 0, 0);
      canvas.toBlob(blob => {
        if (request !== generation.current) return;
        if (!blob) { setStatus("Image capture failed."); return; }
        if (captureUrl.current) URL.revokeObjectURL(captureUrl.current);
        captureUrl.current = URL.createObjectURL(blob); setCapture(captureUrl.current); setStatus("Image captured.");
      }, "image/png");
    } catch { setStatus("Image capture failed."); }
  }
  function clear() {
    generation.current++;
    if (captureUrl.current) URL.revokeObjectURL(captureUrl.current);
    captureUrl.current = ""; setCapture(""); setStatus("");
  }
  const settings = session.stream?.getVideoTracks()[0]?.getSettings();
  return <>
    <h1 className="mb-4">Webcam Tester</h1>
    <Panel title="Camera preview">
      <MediaDeviceSelect session={session} kind="Camera" />
      <div className="flex flex-wrap gap-2">
        <button className={primary} disabled={!!session.stream || session.pending} onClick={() => void session.start()}>Start</button>
        <button className={button} disabled={!session.stream && !session.pending} onClick={() => { session.stop(); session.setStatus("Capture stopped."); }}>Stop</button>
        {(["user", "environment"] as const).map((facing, i) => <button key={facing} className={button} disabled={!session.stream}
          onClick={() => void session.start("", facing)}>{i ? "Rear camera" : "Front camera"}</button>)}
      </div>
      <p role="status">{session.status}</p>
      <Check label="Mirror preview" checked={mirror} onChange={setMirror} />
      <p className="text-sm text-muted-foreground">Mirroring applies to the preview only. Captured images use the camera orientation.</p>
      <video ref={video} autoPlay muted playsInline aria-label="Live camera preview"
        onLoadStart={() => setReady(false)} onEmptied={() => setReady(false)} onLoadedData={() => setReady(true)}
        className={"w-full rounded-lg bg-background " + (mirror ? "-scale-x-100" : "")} />
      <dl className="grid gap-2 sm:grid-cols-2">
        <div>Reported resolution — {settings?.width && settings.height ? settings.width + " × " + settings.height : "Unavailable"}</div>
        <div>Reported frame rate — {settings?.frameRate ? settings.frameRate.toFixed(1) + " fps" : "Unavailable"}</div>
      </dl>
      <button className={primary + " justify-self-start"} disabled={!session.stream || !ready} onClick={takePhoto}>Capture still image</button>
    </Panel>
    {capture && <Panel title="Captured image">
      {/* Object URLs are created from the local camera frame. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={capture} alt="Captured camera frame" className="max-h-96 max-w-full object-contain" />
      <div className="flex flex-wrap gap-2"><a className={button} href={capture} download="webcam.png">Download image</a>
        <ClearButton description={"Clear the captured image. Keep camera settings."} className={button} onClick={clear}>Clear image</ClearButton></div>
    </Panel>}
    <p role="status">{status}</p>
  </>;
}
