import { pagePath } from "@/lib/site-path";
import Link from "next/link";

export function SiteFooter({ fullNavigation = false }) {
  // Leave the capture document before returning to the default permissions policy.
  const Item = fullNavigation ? "a" : Link;
  return <footer className="mt-auto flex items-center justify-center gap-2 py-4 text-sm text-muted-foreground print:hidden [&_a]:px-2 [&_a]:py-3 [&_a:hover]:text-accent [&_a:hover]:underline">
    <span>© 2026</span>
    <span aria-hidden>·</span>
    <Item href={fullNavigation ? pagePath("/privacy") : "/privacy"}>Privacy</Item>
    <span aria-hidden>·</span>
    <Item href={fullNavigation ? pagePath("/about") + "#contact" : "/about#contact"}>Contact</Item>
  </footer>;
}
