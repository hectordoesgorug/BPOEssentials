import { ThemePicker } from "@/components/theme";
import { version } from "../../../package.json";

export const metadata = { title: "Settings" };

export default function Settings() {
  return (
    <>
      <h1>Settings</h1>
      <p className="page-intro">Customize how BPO Essentials looks.</p>
      <section className="panel mb-5 p-5 sm:p-7">
        <h2 className="mb-2 text-lg font-semibold">Appearance</h2>
        <p className="mb-5 text-muted-foreground">System follows your device’s color preference.</p>
        <ThemePicker />
        <p className="mt-5 text-sm text-muted-foreground">Reloading the page resets the theme to System.</p>
      </section>
      <section className="panel p-5 sm:p-7">
        <h2 className="text-lg font-semibold">About BPO Essentials</h2>
        <p className="my-2 text-muted-foreground">
          A browser-based toolkit for BPO professionals, virtual assistants and remote workers.
        </p>
        <p className="text-sm font-medium text-accent">In development · v{version}</p>
      </section>
    </>
  );
}
