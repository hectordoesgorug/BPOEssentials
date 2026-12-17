export type Signal = "Left" | "Right" | "Both" | "Sweep" | "In phase" | "Out of phase";
export const signals: Signal[] = ["Left", "Right", "Both", "Sweep", "In phase", "Out of phase"];
export function signalPlan(signal: Signal, balance: number) {
  if (!Number.isFinite(balance) || balance < -1 || balance > 1) throw new Error("Invalid balance.");
  return { left: signal === "Right" ? 0 : 1 - Math.max(0, balance),
    right: signal === "Left" ? 0 : (signal === "Out of phase" ? -1 : 1) * (1 + Math.min(0, balance)),
    startHz: signal === "Sweep" ? 200 : 440, endHz: signal === "Sweep" ? 4000 : 440, seconds: signal === "Sweep" ? 3 : 2 };
}

export type PlayingSignal = { stop: () => void; volume: (value: number) => void; balance: (value: number) => void };
export function playSignal(context: AudioContext, signal: Signal, balance: number, volume: number, ended: () => void): PlayingSignal {
  const plan = signalPlan(signal, balance), now = context.currentTime;
  const oscillator = context.createOscillator(), envelope = context.createGain(), master = context.createGain();
  const left = context.createGain(), right = context.createGain(), merger = context.createChannelMerger(2);
  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(plan.startHz, now);
  if (plan.startHz !== plan.endHz) oscillator.frequency.exponentialRampToValueAtTime(plan.endHz, now + plan.seconds);
  left.gain.value = plan.left; right.gain.value = plan.right;
  master.gain.value = Math.max(0, Math.min(1, volume)) * 0.2;
  envelope.gain.setValueAtTime(0, now);
  envelope.gain.linearRampToValueAtTime(1, now + 0.04);
  envelope.gain.setValueAtTime(1, now + plan.seconds - 0.04);
  envelope.gain.linearRampToValueAtTime(0, now + plan.seconds);
  oscillator.connect(envelope); envelope.connect(master);
  master.connect(left); master.connect(right);
  left.connect(merger, 0, 0); right.connect(merger, 0, 1); merger.connect(context.destination);
  let stopped = false, cleaned = false;
  function cleanup() {
    if (cleaned) return;
    cleaned = true;
    for (const node of [oscillator, envelope, master, left, right, merger]) node.disconnect();
    ended();
  }
  oscillator.onended = cleanup;
  oscillator.start(now); oscillator.stop(now + plan.seconds);
  return {
    stop() {
      if (stopped || cleaned) return;
      stopped = true;
      const t = context.currentTime;
      envelope.gain.cancelScheduledValues(t);
      envelope.gain.setTargetAtTime(0, t, 0.005);
      try { oscillator.stop(t + 0.02); } catch { cleanup(); }
    },
    balance(value) {
      if (cleaned) return;
      const next = signalPlan(signal, value);
      left.gain.setTargetAtTime(next.left, context.currentTime, 0.01);
      right.gain.setTargetAtTime(next.right, context.currentTime, 0.01);
    },
    volume(value) {
      if (!cleaned) master.gain.setTargetAtTime(Math.max(0, Math.min(1, value)) * 0.2, context.currentTime, 0.01);
    },
  };
}
