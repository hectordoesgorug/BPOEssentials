export const staticMirror = process.env.NEXT_PUBLIC_BPO_STATIC_MIRROR === "cloudflare";
export const routePath = (path: string) => path.replace(/\/$/, "") || "/";
export const pagePath = (path: string) => staticMirror && path !== "/" ? path + "/" : path;
