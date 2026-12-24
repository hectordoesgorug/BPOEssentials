"use client";
import { ClearButton } from "@/components/clear-button";

import { useEffect, useRef, useState } from "react";
import { playSignal, signals, type Signal, type PlayingSignal } from "@/lib/audio-test";
import { button, primary, Panel, message } from "./shared";
import { Segmented } from "@/components/segmented";
export function AudioTester() {
  const [volume, setVolume] = useState(20), [balance, setBalance] = useState(0), [playing, setPlaying] = useState(false), [status, setStatus] = useState("");
  const [observations, setObservations] = useState<Record<string, string>>({});
  const context = useRef<AudioContext | null>(null), node = useRef<PlayingSignal | null>(null), generation = useRef(0), mounted = useRef(false);
  function stop() { generation.current++; node.current?.stop(); node.current = null; setPlaying(false); }
  useEffect(() => {
    const generationRef = generation;
    mounted.current = true;
    function hidden() { if (document.hidden) { generation.current++; node.current?.stop(); node.current = null; setPlaying(false); } }
    document.addEventListener("visibilitychange", hidden);
    return () => {
      mounted.current = false; generationRef.current++; document.removeEventListener("visibilitychange", hidden);
      node.current?.stop(); node.current = null;
      const audio = context.current; context.current = null;
      if (audio && audio.state !== "closed") void audio.close().catch(() => {});
    };
  }, []);
  async function play(signal: Signal) {
    stop();
    const token = generation.current;
    setPlaying(true); setStatus("Starting audio…");
    try {
      if (typeof AudioContext === "undefined") throw new Error("Web Audio is unavailable in this browser.");
      const audio = context.current ?? new AudioContext();
      context.current = audio;
      await audio.resume();
      if (!mounted.current || token !== generation.current) return;
      if (audio.state !== "running") throw new Error("Audio playback was blocked.");
      node.current = playSignal(audio, signal, balance / 100, volume / 100, () => {
        if (mounted.current && token === generation.current) { node.current = null; setPlaying(false); setStatus("Playback complete."); }
      });
      setPlaying(true); setStatus("Playing " + signal + ".");
    } catch (error) { if (mounted.current && token === generation.current) { setPlaying(false); setStatus(message(error)); } }
  }
  return <>
    <Panel title="Playback controls">
      <p className="text-sm text-muted-foreground">Start at a comfortable volume. Your browser cannot identify your physical output device or calibrate hearing. No microphone access is required.</p>
      <label className="grid gap-1">Volume {volume}%<input type="range" min={0} max={100} value={volume} onChange={e => { const v = Number(e.target.value); setVolume(v); node.current?.volume(v / 100); }} /></label>
      <label className="grid gap-1">Balance {balance === 0 ? "Center" : balance < 0 ? "Left " + -balance : "Right " + balance}
        <input type="range" min={-100} max={100} value={balance} onChange={e => { const v = Number(e.target.value); setBalance(v); node.current?.balance(v / 100); }} /></label>
      <div className="flex flex-wrap gap-2">{signals.map(signal => <button key={signal} className={button} onClick={() => void play(signal)}>{signal}</button>)}
        <button className={primary} disabled={!playing} onClick={() => { stop(); setStatus("Stopped."); }}>Stop</button></div>
      <p role="status">{status}</p>
    </Panel>
    <Panel title="Listening observations">
      <p className="text-sm text-muted-foreground">Record what you heard during this visit.</p>
      {["Left channel", "Right channel", "Both channels", "Sweep", "Phase comparison"].map(label =>
        <Segmented key={label} label={label} value={observations[label] ?? "Not checked"} options={["Not checked", "As expected", "Unexpected", "Unsure"]}
          onChange={v => setObservations(s => ({ ...s, [label]: v }))} />)}
      <ClearButton description={"Clear listening observations. Keep audio settings."} className={button + " justify-self-start"} onClick={() => setObservations({})}>Clear observations</ClearButton>
    </Panel>
  </>;
}
