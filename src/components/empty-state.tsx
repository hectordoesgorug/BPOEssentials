import type { LucideIcon } from "lucide-react";

function Toolbox() {
  return (
    <svg width="168" height="104" viewBox="0 0 168 104" fill="none" aria-hidden className="text-accent">
      <ellipse cx="84" cy="92" rx="62" ry="4" fill="var(--hover)" />
      <g stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M39 48v-9q0-6 6-6h78q6 0 6 6v9" fill="var(--selected)" />
        <path d="M68 33v-8a5 5 0 0 1 5-5h22a5 5 0 0 1 5 5v8h-6v-7H74v7z" fill="var(--selected)" />
        <rect x="38" y="46" width="92" height="44" rx="7" fill="var(--selected)" />
        <rect x="34" y="43" width="100" height="19" rx="5" fill="var(--surface)" />
        <path d="M48 71v9h12M115 80h5" />
        <rect x="76" y="55" width="16" height="16" rx="3" fill="var(--surface)" />
        <path d="M81 61h6" />
        <path d="M22 31h10m-5-5v10m110-12h14m-7-7v14M14 66h6m-3-3v6" />
        <circle cx="150" cy="69" r="3" />
        <path d="M50 14l4 5m64-6-4 5" />
      </g>
    </svg>
  );
}

export function EmptyState({ icon: Icon, title, children }: {
  icon?: LucideIcon;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="panel flex min-h-80 flex-col items-center justify-center px-6 py-12 text-center sm:min-h-96">
      {Icon ? (
        <div className="rounded-2xl bg-selected p-5 text-accent"><Icon size={32} aria-hidden /></div>
      ) : <Toolbox />}
      <h2 className="mt-5 text-xl font-semibold tracking-tight">{title}</h2>
      <div className="mt-2 max-w-sm text-[0.95rem] leading-6 text-muted-foreground">{children}</div>
    </div>
  );
}
