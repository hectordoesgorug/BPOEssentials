import Link from "next/link";
import { Bug, Lightbulb, MessageSquare } from "lucide-react";
import { categoryAnchor, categoryPresentation } from "@/lib/category-presentation";
import { groupTools, tools, type Tool } from "@/lib/tools";
import { version } from "../../../package.json";

export const metadata = { title: "About" };

const contacts = [
  { label: "Report a bug", icon: Bug, tone: "tone-rose" },
  { label: "Suggest a tool", icon: Lightbulb, tone: "tone-amber" },
  { label: "General feedback", icon: MessageSquare, tone: "tone-teal" },
];

export default function About() {
  const groups = groupTools(tools);
  const count = tools.filter(tool => tool.available).length;
  return <article className="grid gap-7 [&_h2]:mb-3 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-accent">
    <div className="rounded-3xl border bg-linear-to-br from-selected to-surface p-6 sm:p-9">
      <p className="text-sm font-semibold text-accent">Free to use · No account required</p>
      <h1 className="my-3 text-3xl sm:text-4xl">About BPO Essentials</h1>
      <p className="max-w-prose">BPO Essentials brings everyday work tools into your browser. It’s built for BPO professionals, virtual assistants, freelancers and remote workers.</p>
      <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 font-medium">
        <span><strong className="text-2xl text-accent">{count}</strong> tools</span>
        <span><strong className="text-2xl text-accent">{groups.size}</strong> categories</span>
      </div>
    </div>
    <section>
      <h2>Overview</h2>
      <div className="card-grid">
        {Array.from(groups, ([category, entries]) => {
          const { icon: Icon, tone, description } = categoryPresentation[category as Tool["category"]];
          return <Link key={category} href={"/#" + categoryAnchor(category)}
            className={"panel p-4 hover:border-accent " + tone}>
            <div className="mb-3 flex items-center">
              <span className="category-icon"><Icon size={21} aria-hidden /></span>
              <span className="category-count">{entries.length} {entries.length === 1 ? "tool" : "tools"}</span>
            </div>
            <h3 className="font-semibold">{category}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{description}</p>
          </Link>;
        })}
      </div>
    </section>
    <div className="grid gap-5 @2xl:grid-cols-2">
      <section className="panel p-5">
        <h2>Why BPO Essentials exists</h2>
        <p>Coordinating a shift, cleaning up text and preparing a handover can mean switching between several sites. One searchable directory keeps those tasks together.</p>
      </section>
      <section className="panel p-5">
        <h2>Privacy</h2>
        <p>Tools process files in your browser. Saved records stay in this browser profile. The app does not encrypt them or sync them across devices.</p>
        <Link className="mt-2 inline-block text-accent underline" href="/privacy">How your data is handled</Link>
      </section>
    </div>
    <div className="panel grid gap-6 p-5 sm:p-7">
      <section>
        <h2>Development and quality assurance</h2>
        <p>BPO Essentials is developed with the assistance of artificial intelligence. Every utility undergoes systematic testing with the aim of meeting the quality and reliability standards expected of commercial software.</p>
        <p className="mt-3">While considerable effort is made to ensure accuracy and reliability, errors may still occur. Users are encouraged to report issues and independently verify results when used for critical tasks.</p>
      </section>
      <section>
        <h2>Version and licensing</h2>
        <p>Current version <strong>v{version}</strong>. Original code and documentation use the MIT License. Third-party materials retain their own licenses.</p>
        <div className="flex flex-wrap gap-x-5 text-accent underline">
          <Link tabIndex={0} className="py-3" prefetch={false} href="/licenses#project">MIT License</Link>
          <Link tabIndex={0} className="py-3" prefetch={false} href="/licenses#third-party">Third-party notices</Link>
        </div>
      </section>
    </div>
    <section id="contact" className="scroll-mt-6">
      <h2>Contact</h2>
      <p>Email <strong className="break-all">rom.areola@gmail.com</strong> or choose a subject to open your email app.</p>
      <div className="card-grid my-4">
        {contacts.map(({ label, icon: Icon, tone }) => <a key={label}
          className={"panel flex items-center gap-3 p-4 font-medium hover:border-accent " + tone}
          href={"mailto:rom.areola@gmail.com?subject=" + encodeURIComponent("BPO Essentials - " + label)}>
          <span className="category-icon"><Icon size={20} aria-hidden /></span>{label}
        </a>)}
      </div>
      <p className="text-sm text-muted-foreground">For bug reports, describe the steps and what went wrong. Do not include confidential client information or sensitive files.</p>
    </section>
  </article>;
}
