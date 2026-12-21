import { readFile } from "node:fs/promises";
import Link from "next/link";
import { noticeSections } from "@/lib/notice-sections";

export const metadata = { title: "Licenses" };

export default async function Licenses() {
  const [project, notices] = await Promise.all([
    readFile("LICENSE", "utf8"),
    readFile("public/third-party-notices.txt", "utf8"),
  ]);
  return (
    <>
      <h1>Licenses</h1>
      <nav aria-label="License sections" className="mb-5 flex flex-wrap gap-x-5 text-accent underline">
        <a tabIndex={0} className="py-3" href="#project">Project license</a>
        <a tabIndex={0} className="py-3" href="#third-party">Third-party notices</a>
        <Link tabIndex={0} className="py-3" href="/settings">Back to Settings</Link>
      </nav>
      <section className="panel mb-5 p-5 sm:p-7">
        <h2 id="project" tabIndex={-1} className="mb-4 scroll-mt-4 text-lg font-semibold">BPO Essentials · MIT License</h2>
        <pre className="font-sans text-sm leading-6 whitespace-pre-wrap">{project}</pre>
      </section>
      <section className="panel mb-5 p-5 sm:p-7">
        <h2 id="third-party" tabIndex={-1} className="mb-4 scroll-mt-4 text-lg font-semibold">Third-party notices</h2>
        <a href="/third-party-notices.txt" className="text-accent underline">View complete notices file</a>
        <ol className="mt-4 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2">{noticeSections(notices).map(({heading,text},index)=>
          <li key={heading} className="min-w-0"><details className="min-w-0 rounded-lg border p-3">
            <summary className="cursor-pointer [overflow-wrap:anywhere] font-medium">{index+1}. {heading}</summary>
            <pre className="mt-3 whitespace-pre-wrap [overflow-wrap:anywhere] font-sans text-sm leading-6">{text}</pre>
          </details></li>)}</ol>
      </section>
    </>
  );
}
