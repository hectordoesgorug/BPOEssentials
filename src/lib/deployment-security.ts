export function deploymentHeaders(production: boolean) {
    const policy = [
      "base-uri 'none'", "object-src 'none'", "frame-ancestors 'none'", "frame-src 'none'",
      "form-action 'self'", "script-src-attr 'none'",
    ];
    if (production) {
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
}

// Cloudflare applies matches in lexical order and combines duplicate headers.
// Explicitly detach the default policy before setting a narrower exception.
export function cloudflareHeaders(rules = deploymentHeaders(true)) {
  const common = rules.find(rule => rule.source === "/:path*");
  if (!common) throw Error("Missing common security headers");
  const serialize = (pattern: string, headers: typeof common.headers, override = false) =>
    [pattern, ...headers.flatMap(({ key, value }) => [
      ...(override ? ["  ! " + key] : []), "  " + key + ": " + value,
    ])].join("\n");
  return [serialize("/*", common.headers), ...rules.filter(rule => rule !== common).flatMap(rule => {
    const paths = rule.source.startsWith("/media/")
      ? [rule.source, rule.source + "/", rule.source + "/index.html"] : [rule.source];
    return paths.map(path => serialize(path, rule.headers, true));
  })].join("\n\n") + "\n";
}
