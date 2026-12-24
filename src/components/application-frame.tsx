"use client";
import { usePathname } from "next/navigation";
import { Shell } from "./shell";
import { SiteFooter } from "./site-footer";
import { MediaFrame } from "./batch4/media-session";
import { CareerSessionProvider } from "./career-session";

export function ApplicationFrame({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return <CareerSessionProvider>{path === "/media/microphone" || path === "/media/webcam" ? <>
    <MediaFrame>{children}</MediaFrame>
    <SiteFooter fullNavigation />
  </> : <Shell>{children}</Shell>}</CareerSessionProvider>;
}
