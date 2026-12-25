import type { NextConfig } from "next";
import { deploymentHeaders } from "./src/lib/deployment-security";

const mirror = process.env.BPO_STATIC_MIRROR === "cloudflare";
const config: NextConfig = {
  ...(mirror ? { output: "export", trailingSlash: true } : {}),
  env: { NEXT_PUBLIC_BPO_STATIC_MIRROR: mirror ? "cloudflare" : "" },
  // Keep development startup from rewriting repository instructions.
  agentRules: false,
  experimental: { agentUpgrade: false },
  devIndicators: false,
  poweredByHeader: false,
  ...(!mirror ? { async headers() { return deploymentHeaders(process.env.NODE_ENV === "production"); } } : {}),
};

export default config;
