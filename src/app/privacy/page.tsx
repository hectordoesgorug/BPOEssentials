import { staticMirror } from "@/lib/site-path";
import Link from "next/link";

export const metadata = { title: "Privacy" };

export default function Privacy() {
  return <>
    <h1>Privacy</h1>
    <p className="page-intro">What stays in your browser, what you can remove and when other services are involved.</p>
    <article className="panel grid gap-6 p-5 sm:p-7 [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-accent [&_a]:text-accent [&_a]:underline">
      <section>
        <h2>Working in your browser</h2>
        <p>BPO Essentials is free to use without an account. The tools process your files and inputs in your browser. The app does not upload them for processing or collect usage analytics or telemetry.</p>
        <p className="mt-2">Most inputs and results are temporary. Download or copy anything you need before leaving a tool. Downloads remain wherever you save them.</p>
        <p className="mt-2">Résumé and cover letter drafts remain in this tab across internal navigation. Save Draft to keep a file before reloading or closing the tab. The browser may warn about unsaved changes, but warnings cannot prevent every loss of temporary work. Career drafts are excluded from backups.</p>
      </section>
      <section>
        <h2>Saved data on this device</h2>
        {staticMirror && <p>This mirror has separate browser storage from the Vercel site. There is no automatic synchronization between the sites.</p>}
        <p>The app uses IndexedDB in this browser profile to save preferences, favorites, recent tool IDs and visit times, notes, checklists, custom templates and an invoice draft. Older saved hashtag collections may also remain. There is no cloud sync.</p>
        <p className="mt-2">The app does not encrypt these records. Anyone with access to this browser profile may be able to read them. Avoid saving sensitive information on shared devices.</p>
      </section>
      <section>
        <h2>Backups and removal</h2>
        <p>In <Link href="/settings">Settings</Link>, use Export backup to download a JSON copy of supported records and preferences. Keep that file private. Temporary work, the invoice draft and its logo are excluded. Save invoices and logos separately.</p>
        <p className="mt-2">Restore backup validates the file and asks for confirmation before replacing supported data. It does not merge records or change the separate invoice draft.</p>
        <p className="mt-2">Clear Recently Used removes tool history. Clear All Data also removes saved records, preferences and the invoice draft. Clearing site data in your browser can erase local records. Neither action removes files you already downloaded.</p>
      </section>
      <section>
        <h2>Camera and microphone</h2>
        <p>The dedicated test pages start capture only when you request it and the browser grants access to the relevant device. Your browser may remember a previous permission. You can revoke access in its site settings.</p>
      </section>
      <section>
        <h2>Hosting and external links</h2>
        <p>{staticMirror ? "Cloudflare" : "Vercel"} hosts this site. When your browser requests pages or assets, {staticMirror ? "Cloudflare" : "Vercel"} may process technical details such as your IP address, the requested path and response status to deliver and protect the site.</p>
        <p className="mt-2">External sites apply their own privacy practices. Email links open your email app. If you send a message, your email provider and the recipient receive the information you include.</p>
      </section>
      <section>
        <h2>Privacy questions</h2>
        <p>Email <a className="break-all" href="mailto:rom.areola@gmail.com?subject=BPO%20Essentials%20-%20Privacy%20question">rom.areola@gmail.com</a>. Please leave out sensitive files and client information.</p>
      </section>
    </article>
  </>;
}
