import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtempSync, mkdirSync, writeFileSync, renameSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { classify, diffEntries, evaluate, git, validateMarkdown } from "./ci-shadow.mjs";

function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), "bpo-ci-shadow-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const run = (...args) => git(cwd, ...args).trim();
  const write = (path, body) => {
    mkdirSync(dirname(join(cwd, path)), { recursive: true });
    writeFileSync(join(cwd, path), body);
  };
  const commit = () => {
    run("add", "-A");
    run("-c", "commit.gpgsign=false", "commit", "-m", "fixture");
    return run("rev-parse", "HEAD");
  };
  run("init", "--initial-branch=develop");
  run("config", "user.name", "CI fixture");
  run("config", "user.email", "ci@example.invalid");
  write("README.md", "# Toolkit\n\n[Guide](docs/ROADMAP.md#plan)\n");
  write("docs/ROADMAP.md", "# Roadmap\n\n## Plan\n");
  write("AGENTS.md", "# Instructions\n");
  write("LICENSE", "fixture\n");
  write("src/tool.ts", "export const value = 1;\n");
  const base = commit();
  const push = (before = base, extras = {}) => {
    const after = run("rev-parse", "HEAD");
    return classify({ cwd, eventName: "push", githubSha: after,
      event: { ref: "refs/heads/develop", before, after, ...extras } });
  };
  return { cwd, run, write, commit, base, push };
}

test("documentation edits qualify and validate", t => {
  const f = fixture(t);
  f.write("README.md", "# Toolkit\n\n[Guide](docs/ROADMAP.md#plan)\n\nUpdated.\n");
  f.commit();
  const route = f.push();
  assert.equal(route.classification, "documentation");
  assert.deepEqual(route.changes, [{ status: "M", paths: ["README.md"] }]);
  assert.deepEqual(evaluate(f.cwd, route), { status: "passed", linksChecked: 1, errors: [] });
});

test("multi-commit push includes earlier changes and fails closed", t => {
  const f = fixture(t);
  f.write("src/tool.ts", "export const value = 2;\n");
  f.commit();
  f.write("README.md", "# Updated\n");
  f.commit();
  const route = f.push();
  assert.equal(route.classification, "full");
  assert(route.changes.some(e => e.paths.includes("src/tool.ts")));
  assert.equal(evaluate(f.cwd, route).status, "not-applicable");
});

for (const [name, path] of [
  ["policy", "AGENTS.md"], ["license", "LICENSE"], ["new document", "docs/NEW.md"],
  ["workflow", ".github/workflows/ci.yml"], ["unknown", "other.txt"],
]) {
  test(name + " selects full CI", t => {
    const f = fixture(t);
    f.write(path, "# Changed\n");
    f.commit();
    assert.equal(f.push().classification, "full");
  });
}

test("renames and removals select full CI", t => {
  const f = fixture(t);
  renameSync(join(f.cwd, "docs/ROADMAP.md"), join(f.cwd, "docs/NEW.md"));
  f.commit();
  const route = f.push();
  assert.equal(route.classification, "full");
  assert.deepEqual(route.changes[0].paths, ["docs/ROADMAP.md", "docs/NEW.md"]);
  rmSync(join(f.cwd, "README.md"));
  f.commit();
  assert.equal(f.push().classification, "full");
});

test("mode changes select full CI", t => {
  const f = fixture(t);
  f.run("update-index", "--chmod=+x", "README.md");
  f.run("-c", "commit.gpgsign=false", "commit", "-m", "mode");
  assert.equal(f.push().classification, "full");
});

test("missing, forced, mismatched, empty and main changes select full CI", t => {
  const f = fixture(t);
  assert.equal(f.push().classification, "full");
  f.write("README.md", "# Changed\n");
  const head = f.commit();
  assert.equal(f.push("1".repeat(40)).classification, "full");
  assert.equal(f.push(f.base, { forced: true }).classification, "full");
  assert.equal(f.push(f.base, { ref: "refs/heads/main" }).classification, "full");
  assert.equal(f.push(f.base, { after: f.base }).classification, "full");
  assert.equal(classify({ cwd: f.cwd, eventName: "workflow_dispatch", event: {}, githubSha: head }).classification, "full");
});

test("PR requires actual merge parents and checks both trees", t => {
  const f = fixture(t);
  f.run("checkout", "-b", "feature");
  f.write("README.md", "# Updated\n");
  const head = f.commit();
  f.run("checkout", "develop");
  f.write("docs/ROADMAP.md", "# Roadmap\n\n## Plan\n\nUpdated.\n");
  const base = f.commit();
  f.run("-c", "commit.gpgsign=false", "merge", "--no-ff", "--no-edit", "feature");
  const tested = f.run("rev-parse", "HEAD");
  const event = { pull_request: { base: { ref: "develop", sha: base }, head: { sha: head } } };
  const input = { cwd: f.cwd, eventName: "pull_request", githubSha: tested, event };
  assert.equal(classify(input).classification, "documentation");
  assert.equal(classify({ ...input, githubSha: head }).classification, "full");
  event.pull_request.base.ref = "main";
  assert.equal(classify(input).classification, "full");
  event.pull_request.base.ref = "develop";
  event.pull_request.base.sha = f.base;
  assert.equal(classify(input).classification, "full");
});

test("PR source code change selects full CI", t => {
  const f = fixture(t);
  f.run("checkout", "-b", "feature");
  f.write("src/tool.ts", "export const value = 2;\n");
  const head = f.commit();
  f.run("checkout", "develop");
  f.run("-c", "commit.gpgsign=false", "merge", "--no-ff", "--no-edit", "feature");
  const result = classify({ cwd: f.cwd, eventName: "pull_request", githubSha: f.run("rev-parse", "HEAD"),
    event: { pull_request: { base: { ref: "develop", sha: f.base }, head: { sha: head } } } });
  assert.equal(result.classification, "full");
});

test("NUL diff parsing preserves unusual paths and rejects incomplete output", () => {
  assert.deepEqual(diffEntries("R100\0old name\0new\nname\0M\0README.md\0"), [
    { status: "R100", paths: ["old name", "new\nname"] }, { status: "M", paths: ["README.md"] },
  ]);
  assert.throws(() => diffEntries("R100\0old\0"));
  assert.throws(() => diffEntries("M\0README.md"));
});

test("validator detects broken inbound heading, missing file and malformed structure", t => {
  const f = fixture(t);
  f.write("docs/ROADMAP.md", "# Roadmap\n# Duplicate H1\n\n[Broken](missing.md)\n");
  f.commit();
  const verdict = evaluate(f.cwd, f.push());
  assert.equal(verdict.status, "failed");
  assert(verdict.errors.some(e => e.includes("missing heading")));
  assert(verdict.errors.some(e => e.includes("missing target")));
  assert(verdict.errors.some(e => e.includes("exactly one H1")));
});

test("validator ignores code and external links, resolves encoded links and duplicate anchors", () => {
  const files = {
    "README.md": "# Toolkit\n\n[duplicate](docs/A%20B.md#plan-1)\n[web](https://example.com)\n[folder](docs/)\n\n```md\n# Fake\n[broken](missing.md)\n```\n`[ignored](no.md)`\n",
    "docs/A B.md": "# Guide\n## Plan\n## Plan\n",
  };
  assert.deepEqual(validateMarkdown(["README.md"], Object.keys(files), p => files[p]), { linksChecked: 2, errors: [] });
});

test("validator rejects unsupported syntax, escaping paths and unfinished code fence", () => {
  const files = { "README.md": "# Guide\n[bad](../missing.md)\n[ref][x]\n```\n" };
  const r = validateMarkdown(["README.md"], Object.keys(files), p => files[p]);
  assert.equal(r.errors.length, 3);
});

test("diff whitespace check reports failure without changing classification", t => {
  const f = fixture(t);
  f.write("README.md", "# Updated\n\nTrailing whitespace \n");
  f.commit();
  const route = f.push();
  assert.equal(route.classification, "documentation");
  assert(evaluate(f.cwd, route).errors.includes("git diff --check failed"));
});
