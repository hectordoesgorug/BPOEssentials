import { readFile } from "node:fs/promises";
import Link from "next/link";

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
      {[
        { id: "project", title: "BPO Essentials · MIT License", text: project },
        { id: "third-party", title: "Third-party notices", text: notices },
      ].map(({ id, title, text }) => (
        <section key={id} className="panel mb-5 p-5 sm:p-7">
          <h2 id={id} tabIndex={-1} className="mb-4 scroll-mt-4 text-lg font-semibold">{title}</h2>
          <pre className="font-sans text-sm leading-6 whitespace-pre-wrap">{text}</pre>
        </section>
      ))}
    </>
  );
}
