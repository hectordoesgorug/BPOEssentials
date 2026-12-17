"use client";
import { usePathname } from "next/navigation";
import { Shell } from "./shell";
import { MediaFrame } from "./batch4/media-session";

export function ApplicationFrame({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  if (path === "/media/microphone" || path === "/media/webcam" || path === "/media/qr") return <MediaFrame>{children}</MediaFrame>;
  return <Shell>{children}</Shell>;
}
