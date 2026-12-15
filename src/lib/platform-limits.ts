export type PlatformLimit = {
  id: string;
  name: string;
  contentType: string;
  limit: number | null;
  kind: "restriction" | "guideline" | "unverified" | "custom";
  source?: string;
  relatedSource?: string;
  verifiedOn: string;
  caveat: string;
};

// Checked against the linked primary documentation on 2026-12-15. Unknown values stay unknown.
export const platformLimits: readonly PlatformLimit[] = [
  { id: "x-post", name: "X / Twitter post", contentType: "Standard post", limit: 280, kind: "restriction", source: "https://help.x.com/en/using-x/how-to-post", verifiedOn: "2026-12-15", caveat: "X applies weighted counting to some content, including URLs; this Unicode code-point count is an estimate. Longer posts require an eligible subscription." },
  { id: "instagram-caption", name: "Instagram caption", contentType: "Post caption", limit: null, kind: "unverified", verifiedOn: "2026-12-15", caveat: "A current authoritative character limit could not be verified. Set a custom limit if needed." },
  { id: "linkedin-post", name: "LinkedIn post", contentType: "Post", limit: 3000, kind: "restriction", source: "https://www.linkedin.com/help/linkedin/answer/a528176", verifiedOn: "2026-12-15", caveat: "Counts Unicode code points here; LinkedIn may apply different counting rules." },
  { id: "facebook-post", name: "Facebook post", contentType: "Text post", limit: null, kind: "unverified", verifiedOn: "2026-12-15", caveat: "A current authoritative character limit could not be verified. Set a custom limit if needed." },
  { id: "tiktok-caption", name: "TikTok caption", contentType: "Video caption", limit: null, kind: "unverified", verifiedOn: "2026-12-15", caveat: "A current authoritative character limit could not be verified. Limits may vary by post type or account. Set a custom limit if needed." },
  { id: "threads-post", name: "Threads post", contentType: "Main post text", limit: 500, kind: "restriction", source: "https://about.fb.com/news/2023/07/introducing-threads-new-app-text-sharing/", relatedSource: "https://about.fb.com/news/2025/09/attach-text-threads-posts-share-longer-perspectives/", verifiedOn: "2026-12-15", caveat: "Long text attachments are a separate feature and can contain up to 10,000 characters; availability and post-body count differ." },
  { id: "pinterest-description", name: "Pinterest description", contentType: "Image or video Pin description", limit: 800, kind: "restriction", source: "https://help.pinterest.com/en/article/review-pin-specs", verifiedOn: "2026-12-15", caveat: "Pinterest lists this limit for Pin descriptions; other Pin fields have separate limits." },
  { id: "youtube-title", name: "YouTube title", contentType: "Video title", limit: 100, kind: "restriction", source: "https://support.google.com/youtubecreatorstudio/answer/57404?co=GENIE.Platform%3DDesktop&hl=en", verifiedOn: "2026-12-15", caveat: "This is a title limit. YouTube descriptions have a separate 5,000-character limit." },
  { id: "youtube-description", name: "YouTube description", contentType: "Video description", limit: 5000, kind: "restriction", source: "https://support.google.com/youtubecreatorstudio/answer/57404?co=GENIE.Platform%3DDesktop&hl=en", verifiedOn: "2026-12-15", caveat: "This is a description limit and differs from the 100-character video title limit." },
  { id: "seo-description", name: "SEO meta description", contentType: "Search description drafting guide", limit: 160, kind: "guideline", source: "https://ahrefs.com/seo/glossary/meta-description", relatedSource: "https://developers.google.com/search/docs/appearance/snippet", verifiedOn: "2026-12-15", caveat: "160 is a common desktop drafting target, not a Google limit; Google truncates snippets to fit the device and query." },
  { id: "sms", name: "SMS message", contentType: "Single-segment GSM-7 reference", limit: 160, kind: "guideline", source: "https://www.twilio.com/docs/glossary/what-sms-character-limit", verifiedOn: "2026-12-15", caveat: "160 applies to one GSM-7 segment; UCS-2 allows 70, and concatenated segments carry fewer characters. Encoding depends on the message and carrier." },
];

export const captionPlatforms = [
  "Instagram", "TikTok", "Facebook", "LinkedIn", "X/Twitter", "Threads", "YouTube description", "Custom",
] as const;
export type CaptionPlatform = typeof captionPlatforms[number];

export function captionLimit(platform: CaptionPlatform, customLimit: number): PlatformLimit | undefined {
  if (platform === "Custom") return {
    id: "custom", name: "Custom", contentType: "Custom text", limit: customLimit || null,
    kind: "custom", verifiedOn: "2026-12-15", caveat: "User-defined character limit.",
  };
  const id = ({
    Instagram: "instagram-caption", TikTok: "tiktok-caption", Facebook: "facebook-post",
    LinkedIn: "linkedin-post", "X/Twitter": "x-post", Threads: "threads-post",
    "YouTube description": "youtube-description",
  } as const)[platform];
  return platformLimits.find((entry) => entry.id === id);
}
