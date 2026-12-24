"use client";
import { usePathname } from "next/navigation";
import { Shell } from "./shell";
import { SiteFooter } from "./site-footer";
import { MediaFrame } from "./batch4/media-session";

export function ApplicationFrame({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  if (path === "/media/microphone" || path === "/media/webcam") return <>
    <MediaFrame>{children}</MediaFrame>
    <SiteFooter fullNavigation />
  </>;
  return <Shell>{children}</Shell>;
}
