import { LocalData } from "@/components/local-data";
import { Info } from "lucide-react";
import Link from "next/link";
import { ThemePicker } from "@/components/theme";

export const metadata = { title: "Settings" };

export default function Settings() {
  return (
    <>
      <h1>Settings</h1>
      <p className="page-intro">Manage appearance and data on this device.</p>
      <section className="panel mb-5 p-5 sm:p-7">
        <h2 className="mb-2 text-lg font-semibold text-accent">Appearance</h2>
        <p className="mb-5 text-muted-foreground">System follows your device’s color preference.</p>
        <ThemePicker />
      </section>
      <LocalData />
      <Link className="data-action mt-5 hover:bg-hover" href="/about">
        <Info size={18} aria-hidden /> About BPO Essentials
      </Link>
    </>
  );
}
