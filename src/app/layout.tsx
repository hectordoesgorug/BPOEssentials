import type { Metadata } from "next";
import { ApplicationFrame } from "@/components/application-frame";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "BPO Essentials", template: "%s · BPO Essentials" },
  description: "A browser-based toolkit for BPO professionals, virtual assistants and remote workers.",
  icons: { icon: "/mark.svg" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-background text-foreground">
        <ApplicationFrame>{children}</ApplicationFrame>
      </body>
    </html>
  );
}
