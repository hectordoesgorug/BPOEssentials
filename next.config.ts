import type { NextConfig } from "next";

const config: NextConfig = {
  // Keep development startup from rewriting repository instructions.
  agentRules: false,
  experimental: { agentUpgrade: false },
  devIndicators: false,
};

export default config;
