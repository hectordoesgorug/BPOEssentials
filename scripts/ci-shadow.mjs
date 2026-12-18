import { execFileSync } from "node:child_process";
import { appendFileSync, readFileSync } from "node:fs";
import { posix } from "node:path";
import process from "node:process";
import console from "node:console";
import { pathToFileURL } from "node:url";

// Explicitly reviewed documentation paths; new paths and policy changes fail closed.
const docs = new Set([
  "README.md", "CHANGELOG.md", "PROGRESS.md", "SECURITY.md",
  "docs/ARCHITECTURE.md", "docs/BATCH_1_SPEC.md", "docs/BATCH_2_SPEC.md",
  "docs/BATCH_3_SPEC.md", "docs/BATCH_4_SPEC.md", "docs/DEPLOYMENT.md",
  "docs/DESIGN_DECISIONS.md", "docs/DEVELOPMENT_GUIDELINES.md",
  "docs/FEATURE_CATALOG.md", "docs/FEATURE_DISCOVERY.md", "docs/FILE_SAFETY.md",
  "docs/FOUNDATION_SPEC.md", "docs/HOLIDAY_CALENDAR_DATA.md",
  "docs/PROJECT_SPEC.md", "docs/ROADMAP.md", "docs/TEST_PLAN.md",
]);
// Only these documents have verified Tailwind build isolation (DD134-A).
const activeDocs = new Set(["README.md", "CHANGELOG.md", "PROGRESS.md", "docs/ROADMAP.md"]);
const isSha = value => typeof value === "string" && /^[0-9a-f]{40}$/.test(value) && !/^0+$/.test(value);
export const git = (cwd, ...args) => execFileSync("git", args, {
  cwd, encoding: "utf8", maxBuffer: 16 * 1024 * 1024, timeout: 15_000,
  stdio: ["ignore", "pipe", "pipe"],
});
const commit = (cwd, sha) => isSha(sha) && git(cwd, "rev-parse", "--verify", sha + "^{commit}").trim() === sha;
const ancestor = (cwd, a, b) => {
  try { git(cwd, "merge-base", "--is-ancestor", a, b); return true; }
  catch { return false; }
};

// Parse NUL-delimited status and paths, including both old and new rename/copy paths.
export function diffEntries(raw) {
  if (!raw) return [];
  if (!raw.endsWith("\0")) throw new Error("Incomplete diff");
  const tokens = raw.slice(0, -1).split("\0");
  const entries = [];
  for (let i = 0; i < tokens.length;) {
    const status = tokens[i++];
    if (!/^(?:[AMDTUXB]|[RCM]\d{1,3})$/.test(status)) throw new Error("Unknown diff status");
    const count = /^[RC]/.test(status) ? 2 : 1;
    const paths = tokens.slice(i, i + count);
    if (paths.length !== count || paths.some(p => !p)) throw new Error("Incomplete diff entry");
    i += count;
    entries.push({ status, paths });
  }
  return entries;
}

const diff = (cwd, old, head) => diffEntries(git(cwd, "diff", "--name-status", "-z", "--find-renames", old, head, "--"));

// Only the exact tested revision and a complete, verifiable diff can qualify.
export function classify({ cwd, eventName, event, githubSha, active = false }) {
  const result = { event: eventName, base: null, head: null, tested: null, branch: null,
    classification: "full", reason: "", changes: [] };
  const full = reason => ({ ...result, reason });
  try {
    const checked = git(cwd, "rev-parse", "HEAD").trim();
    result.tested = checked;
    if (!isSha(githubSha) || checked !== githubSha) return full("Checkout does not match event SHA");
    if (eventName === "push") {
      result.branch = event.ref;
      result.base = event.before;
      result.head = event.after;
      if (event.ref !== "refs/heads/develop") return full("Destination is not develop");
      if (event.created || event.deleted || event.forced) return full("Created, deleted or forced branch");
      if (event.after !== checked || !commit(cwd, event.before) || !ancestor(cwd, event.before, checked))
        return full("Push revisions or ancestry unavailable");
      result.changes = diff(cwd, event.before, checked);
    } else if (eventName === "pull_request") {
      const pr = event.pull_request;
      result.branch = pr?.base?.ref;
      result.base = pr?.base?.sha;
      result.head = pr?.head?.sha;
      if (result.branch !== "develop") return full("Destination is not develop");
      if (!commit(cwd, result.base) || !commit(cwd, result.head)) return full("PR revisions unavailable");
      // Default pull_request checkout is the synthetic merge commit. Require its exact parents.
      const parents = git(cwd, "rev-list", "--parents", "-n", "1", checked).trim().split(" ");
      if (parents.length !== 3 || parents[1] !== result.base || parents[2] !== result.head)
        return full("Tested merge commit does not match PR base and head");
      const mergeBase = git(cwd, "merge-base", "--all", result.base, result.head).trim();
      if (!isSha(mergeBase)) return full("PR merge base unavailable");
      // Consider both the source changes and the effective changes in the tested merge tree.
      const source = diff(cwd, mergeBase, result.head);
      const effective = diff(cwd, result.base, checked);
      if (!source.length || !effective.length) return full("Empty source or effective PR diff");
      result.changes = [...source, ...effective];
    } else {
      return full("Unsupported event or manual full run");
    }
    if (!result.changes.length) return full("No verified changes");
    if (result.changes.some(e => e.status !== "M" || e.paths.length !== 1 || !(active ? activeDocs : docs).has(e.paths[0])))
      return full("Non-allowlisted path, addition, rename, deletion or type change");
    // A mode change can be reported as M. Only regular, non-executable Markdown qualifies.
    for (const path of new Set(result.changes.flatMap(e => e.paths))) {
      for (const ref of [result.base, result.head, checked]) {
        if (!/^100644 blob [0-9a-f]{40}\t/.test(git(cwd, "ls-tree", ref, "--", path)))
          return full("Non-regular or missing documentation file");
      }
    }
    return { ...result, classification: "documentation", reason: "Only reviewed Markdown files modified" };
  } catch {
    return full("Diff or revision inspection failed");
  }
}

// The repository uses ATX headings and inline links. Ignore fenced and inline code.
// This intentionally small validator is not a general Markdown renderer.
function markdown(text) {
  const headings = [];
  const links = [];
  const issues = [];
  let fence = null;
  for (const [i, line] of text.split(/\r?\n/).entries()) {
    const marker = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    if (fence) {
      if (marker && marker[1][0] === fence[0] && marker[1].length >= fence.length && !marker[2].trim()) fence = null;
      continue;
    }
    if (marker) { fence = marker[1]; continue; }
    const heading = line.match(/^ {0,3}(#{1,6})\s+(.+?)\s*#*\s*$/);
    if (heading) headings.push({ level: heading[1].length, text: heading[2] });
    const prose = line.replace(/(`+)[^`]*\1/g, "");
    // Inline links/images, with simple destinations or angle-bracketed paths.
    for (const m of prose.matchAll(/\]\(\s*(?:<([^>\n]+)>|([^\s()]+))(?:\s+["'][^"'\n]*["'])?\s*\)/g)) {
      links.push({ line: i + 1, destination: m[1] ?? m[2] });
    }
    // Unsupported constructs are advisory failures for modified documents, never silent passes.
    const remainder = prose.replace(/\]\(\s*(?:<([^>\n]+)>|([^\s()]+))(?:\s+["'][^"'\n]*["'])?\s*\)/g, "");
    if (/\]\(|^\s*\[[^\]]+\]:|\]\[[^\]]*\]/.test(remainder)) {
      issues.push("line " + (i + 1) + ": unsupported Markdown link syntax");
    }
  }
  if (fence) issues.push("unclosed code fence");
  const anchors = new Set();
  for (const h of headings) {
    const base = h.text.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      .toLowerCase().replace(/[`*]/g, "").replace(/[^\p{L}\p{N}\p{M}\s_-]/gu, "").replace(/ /g, "-");
    let slug = base;
    for (let n = 1; anchors.has(slug); n++) slug = base + "-" + n;
    anchors.add(slug);
  }
  return { h1: headings.filter(h => h.level === 1).length, anchors, links, issues };
}

function resolveLink(source, destination) {
  if (/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(destination)) return null;
  const [raw, ...fragments] = destination.split("#");
  const path = decodeURIComponent(raw);
  const anchor = decodeURIComponent(fragments.join("#"));
  if (path.includes("\\") || path.startsWith("/") || path.includes("?") || path.includes("\0"))
    throw new Error("Unsupported internal path");
  const target = path ? posix.normalize(posix.join(posix.dirname(source), path)).replace(/\/$/, "") : source;
  if (target === ".." || target.startsWith("../")) throw new Error("Link leaves repository");
  return { target, anchor };
}

// Inspect modified documents and inbound links to them from tracked Markdown files.
export function validateMarkdown(changed, files, read) {
  const modified = new Set(changed);
  const tracked = new Set(files);
  const parsed = new Map();
  const errors = [];
  let linksChecked = 0;
  const get = path => {
    if (!parsed.has(path)) parsed.set(path, markdown(read(path)));
    return parsed.get(path);
  };
  for (const source of files.filter(p => p.endsWith(".md"))) {
    const doc = get(source);
    if (modified.has(source)) {
      if (doc.h1 !== 1) errors.push(source + ": expected exactly one H1");
      errors.push(...doc.issues.map(issue => source + ": " + issue));
    }
    for (const link of doc.links) {
      let resolved;
      try { resolved = resolveLink(source, link.destination); }
      catch {
        if (modified.has(source)) errors.push(source + ":" + link.line + ": unsupported link " + link.destination);
        continue;
      }
      if (!resolved || (!modified.has(source) && !modified.has(resolved.target))) continue;
      linksChecked++;
      const { target, anchor } = resolved;
      if (!tracked.has(target) && target !== "." && !files.some(p => p.startsWith(target + "/"))) {
        errors.push(source + ":" + link.line + ": missing target " + target);
      } else if (anchor && tracked.has(target) && target.endsWith(".md") && !get(target).anchors.has(anchor)) {
        errors.push(source + ":" + link.line + ": missing heading " + target + "#" + anchor);
      }
    }
  }
  return { linksChecked, errors };
}

export function evaluate(cwd, classification) {
  if (classification.classification !== "documentation") return { status: "not-applicable" };
  const head = classification.tested;
  const files = git(cwd, "ls-tree", "-r", "--name-only", "-z", head).split("\0").filter(Boolean);
  const paths = [...new Set(classification.changes.flatMap(e => e.paths))];
  const result = validateMarkdown(paths, files, path => git(cwd, "show", head + ":" + path));
  try { git(cwd, "diff", "--check", classification.base, head, "--"); }
  catch { result.errors.push("git diff --check failed"); }
  return { status: result.errors.length ? "failed" : "passed", ...result };
}

export function checkGate({ active, helper, route, lane, full }) {
  if (!active) return full ? null : "Required full checks did not all pass";
  if (helper !== "success") return "Classifier self-tests did not pass; full checks required";
  if (lane === "documentation")
    return route === "success" ? null : "Required documentation validation did not pass";
  if (route === "success" && lane !== "full")
    return "CI routing did not return an expected result";
  if (route !== "success" && route !== "failure")
    return "CI routing was unexpectedly skipped or cancelled";
  return full ? null : "Required full checks did not all pass";
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode] = process.argv.slice(2);
  const active = process.env.DOCS_FAST_PATH === "true";
  if (mode === "--gate") {
    const error = checkGate({ active,
      helper: process.env.CI_HELPER_OUTCOME, route: process.env.CI_ROUTE_OUTCOME,
      lane: process.env.CI_LANE, full: process.env.CI_FULL_PASSED === "true" });
    if (error) {
      console.error(error);
      process.exitCode = 1;
    }
  } else {
    const routing = mode === "--route" && active;
    const label = routing ? "CI active" : "CI shadow";
    try {
      const result = classify({ cwd: process.cwd(), eventName: process.env.GITHUB_EVENT_NAME,
        event: JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, "utf8")),
        githubSha: process.env.GITHUB_SHA, active: routing });
      console.log(label + " classification:", JSON.stringify(result));
      // Publish the selected lane before validation. A docs failure must not be
      // reinterpreted as an unavailable classifier and hidden by a passing full run.
      if (routing) appendFileSync(process.env.GITHUB_OUTPUT, "lane=" + result.classification + "\n");
      const validation = evaluate(process.cwd(), result);
      console.log(label + " documentation validation:", JSON.stringify(validation));
      if (!routing) console.log("Full CI remains mandatory in shadow mode.");
      if (validation.status === "failed") process.exitCode = 1;
    } catch (error) {
      console.error(label + " evaluation failed:", JSON.stringify(String(error)));
      process.exitCode = 1;
    }
  }
}
