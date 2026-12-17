import type { NextConfig } from "next";

const config: NextConfig = {
  // Keep development startup from rewriting repository instructions.
  agentRules: false,
  experimental: { agentUpgrade: false },
  devIndicators: false,
  poweredByHeader: false,
  async headers() {
    const policy = [
      "base-uri 'none'", "object-src 'none'", "frame-ancestors 'none'", "frame-src 'none'",
      "form-action 'self'", "script-src-attr 'none'",
    ];
    if (process.env.NODE_ENV === "production") {
      // Static App Router documents include inline hydration scripts and styles.
      policy.push("default-src 'self'", "script-src 'self' 'unsafe-inline'",
        "style-src 'self' 'unsafe-inline'", "img-src 'self' data:", "connect-src 'self'");
    }
    const common = [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "no-referrer" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
        { key: "Content-Security-Policy", value: policy.join("; ") },
      ],
    }];
    const mediaPolicy = [...policy.filter(directive => !directive.startsWith("img-src ")),
      "media-src 'self' blob:", "img-src 'self' data: blob:"];
    return [...common, {
      source: "/batch-4-ocr/worker.min.js",
      headers: [{ key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'; object-src 'none'" }],
    }, ...["microphone", "webcam"].map(kind => ({
      source: "/media/" + kind,
      headers: [
        { key: "Permissions-Policy", value: kind === "microphone"
          ? "camera=(), microphone=(self), geolocation=(), payment=(), usb=()"
          : "camera=(self), microphone=(), geolocation=(), payment=(), usb=()" },
        { key: "Content-Security-Policy", value: mediaPolicy.join("; ") },
      ],
    }))];
  },
};

export default config;
