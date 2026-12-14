import Link from "next/link";
import { LocalData } from "@/components/local-data";
import { ThemePicker } from "@/components/theme";
import { version } from "../../../package.json";

export const metadata = { title: "Settings" };

export default function Settings() {
  return (
    <>
      <h1>Settings</h1>
      <p className="page-intro">Manage appearance and data on this device.</p>
      <section className="panel mb-5 p-5 sm:p-7">
        <h2 className="mb-2 text-lg font-semibold">Appearance</h2>
        <p className="mb-5 text-muted-foreground">System follows your device’s color preference.</p>
        <ThemePicker />
      </section>
      <LocalData />
      <section className="panel p-5 sm:p-7">
        <h2 className="text-lg font-semibold">About BPO Essentials</h2>
        <p className="my-2 text-muted-foreground">
          A browser-based toolkit for BPO professionals, virtual assistants and remote workers.
        </p>
        <p className="text-sm font-medium text-accent">In development · v{version}</p>
        <div className="mt-2 flex flex-wrap gap-x-5 text-sm text-accent underline">
          <Link tabIndex={0} className="py-3" prefetch={false} href="/licenses#project">MIT License</Link>
          <Link tabIndex={0} className="py-3" prefetch={false} href="/licenses#third-party">Third-party notices</Link>
          <a tabIndex={0} className="py-3" href="https://github.com/hectordoesgorug/BPOEssentials">Source on GitHub</a>
        </div>
      </section>
    </>
  );
}
