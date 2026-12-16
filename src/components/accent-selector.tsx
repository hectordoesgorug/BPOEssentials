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
  return <fieldset className="accent-selector">
    <legend className="sr-only">Accent color</legend>
    <div className="flex flex-wrap gap-2">
      {accentChoices.map(choice => <label key={choice.id} title={choice.label} className={`accent-choice ${accentClass(choice.id)}`}>
        <input
          className="sr-only"
          type="radio"
          name={name}
          value={choice.id}
          checked={(value ?? "neutral") === choice.id}
          onChange={() => onChange(choice.id)} />
        <span className="accent-swatch" aria-hidden="true" />
        <span className="sr-only">{choice.label}</span>
      </label>)}
    </div>
  </fieldset>;
}
