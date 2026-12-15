"use client";

import type { Accent } from "@/lib/records";

export const accentChoices: { id: Accent; label: string }[] = [
  { id: "neutral", label: "Default" },
  { id: "teal", label: "Teal" },
  { id: "blue", label: "Blue" },
  { id: "green", label: "Green" },
  { id: "orange", label: "Orange" },
  { id: "purple", label: "Purple" },
  { id: "pink", label: "Pink" },
  { id: "amber", label: "Amber" },
];

export function accentClass(accent?: Accent) {
  return `record-accent-${accent ?? "neutral"}`;
}

export function AccentSelector({ value, name, onChange }: {
  value?: Accent;
  name: string;
  onChange: (accent: Accent) => void;
}) {
  const selected = accentChoices.find(choice => choice.id === value) ?? accentChoices[0];
  return <fieldset className="accent-selector">
    <legend>Accent color</legend>
    <div className="flex flex-wrap gap-2">
      {accentChoices.map(choice => <label key={choice.id} className={`accent-choice ${accentClass(choice.id)}`}>
        <input
          className="sr-only"
          type="radio"
          name={name}
          value={choice.id}
          checked={selected.id === choice.id}
          onChange={() => onChange(choice.id)} />
        <span className="accent-swatch" aria-hidden="true" />
        <span>{choice.label}</span>
      </label>)}
    </div>
    <p className="mt-1 text-sm text-muted-foreground" aria-live="polite">Selected: {selected.label}</p>
  </fieldset>;
}
