import Link from "next/link";

export const metadata = { title: "Page Not Found" };

export default function NotFound() {
  return (
    <>
      <h1>Page not found</h1>
      <p className="page-intro">This address doesn’t match an available page.</p>
      <Link href="/" className="inline-flex min-h-11 items-center font-semibold text-accent underline">Return to the tool directory</Link>
    </>
  );
}
