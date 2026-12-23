import Link from "next/link";
import { Mail } from "lucide-react";
import { version } from "../../../package.json";

export const metadata = { title: "About" };

export default function About() {
  return <>
    <h1>About BPO Essentials</h1>
    <p className="page-intro">Free browser tools for BPO professionals, virtual assistants, freelancers and remote workers.</p>
    <article className="panel grid gap-6 p-5 sm:p-7 [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-semibold">
      <section>
        <h2>Why BPO Essentials exists</h2>
        <p>Everyday tasks like coordinating shifts, cleaning up text and preparing documents often mean switching between sites. BPO Essentials brings those tools together in one searchable directory. You can use them without an account.</p>
      </section>
      <section>
        <h2>Files and local data</h2>
        <p>Tools process your files in the browser. Saved records and preferences stay in this browser profile, with no cloud sync. Clearing site data can erase them. The app does not encrypt saved records. Use Settings to back up supported data. Save invoice drafts and logos separately.</p>
      </section>
      <section>
        <h2>Development and quality assurance</h2>
        <p>BPO Essentials is developed with the assistance of artificial intelligence. Every utility undergoes systematic testing with the aim of meeting the quality and reliability standards expected of commercial software.</p>
        <p className="mt-3">While considerable effort is made to ensure accuracy and reliability, errors may still occur. Users are encouraged to report issues and independently verify results when used for critical tasks.</p>
      </section>
      <section>
        <h2>Version and licensing</h2>
        <p>Current version <strong>v{version}</strong>. Original code and documentation use the MIT License. Third-party materials retain their own licenses.</p>
        <div className="flex flex-wrap gap-x-5 text-accent underline">
          <a className="py-3" href="https://github.com/hectordoesgorug/BPOEssentials">GitHub repository</a>
          <Link tabIndex={0} className="py-3" prefetch={false} href="/licenses#project">MIT License</Link>
          <Link tabIndex={0} className="py-3" prefetch={false} href="/licenses#third-party">Third-party notices</Link>
        </div>
      </section>
      <a className="data-action justify-self-start" href="mailto:rom.areola@gmail.com"><Mail size={18} aria-hidden />Contact</a>
    </article>
  </>;
}
