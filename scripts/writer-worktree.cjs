#!/usr/bin/env node
"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

function git(args, cwd = process.cwd(), allowed = [0]) {
  const result = spawnSync("git", args, { cwd, encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
  if (result.error) throw result.error;
  if (!allowed.includes(result.status)) throw new Error("git " + args[0] + ": " + (result.stderr.trim() || "exit " + result.status));
  return result;
}

function worktrees(cwd) {
  const records = [];
  let record;
  for (const field of git(["worktree", "list", "--porcelain", "-z"], cwd).stdout.split("\0")) {
    if (field.startsWith("worktree ")) {
      record = { dir: field.slice(9) };
      records.push(record);
    } else if (record && field.startsWith("branch ")) record.branch = field.slice(7);
    else if (record && field === "bare") record.bare = true;
    else if (record && field.startsWith("locked")) record.locked = true;
    else if (record && field.startsWith("prunable")) record.prunable = true;
  }
  return records;
}

function context() {
  const root = git(["rev-parse", "--show-toplevel"]).stdout.trim();
  const trees = worktrees(root);
  if (!trees.length || trees[0].bare) throw new Error("Run from a non-bare checkout of the site.");
  const main = fs.realpathSync(trees[0].dir);
  const writers = path.join(path.dirname(main), path.basename(main) + "-writers");
  return { root, main, writers, trees };
}

function task(slug, ctx) {
  if (!slug || slug.length > 100 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new Error("Use a lowercase task slug (letters, digits and hyphens; max 100 characters).");
  }
  return { dir: path.join(ctx.writers, slug), branch: "content/" + slug };
}

function checkWritersRoot(ctx, create) {
  if (create) fs.mkdirSync(ctx.writers, { recursive: true });
  const stat = fs.lstatSync(ctx.writers);
  if (!stat.isDirectory() || stat.isSymbolicLink() || fs.realpathSync(ctx.writers) !== ctx.writers) {
    throw new Error("Writer root must be a real sibling directory, not a symlink.");
  }
}

function remoteBranch(ctx, ref) {
  const result = git(["ls-remote", "--exit-code", "--heads", "origin", ref], ctx.main, [0, 2]);
  if (result.status === 2) return null;
  const lines = result.stdout.trim().split("\n").filter(Boolean);
  if (lines.length !== 1 || lines[0].split("\t")[1] !== ref) {
    throw new Error("Unexpected remote ref response for " + ref);
  }
  return lines[0].split("\t")[0];
}

function fetchMain(ctx) {
  // Fetch explicitly; never reset or change the primary checkout.
  git(["fetch", "--no-tags", "origin", "refs/heads/main:refs/remotes/origin/main"], ctx.main);
}

function create(slug, ctx) {
  const job = task(slug, ctx);
  const ref = "refs/heads/" + job.branch;
  if (ctx.trees.some(w => w.branch === ref || w.dir === job.dir) ||
      git(["show-ref", "--verify", "--quiet", ref], ctx.main, [0, 1]).status === 0) {
    throw new Error("Task already has a local branch/worktree. Resume it or choose a new task slug.");
  }
  if (remoteBranch(ctx, ref)) throw new Error("Task branch already exists on origin. Resume it explicitly or choose another slug.");
  fetchMain(ctx);
  checkWritersRoot(ctx, true);
  // lstat also detects dangling symlinks. Never overwrite an existing path.
  try {
    fs.lstatSync(job.dir);
    throw new Error("Task directory already exists: " + job.dir);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  // Git atomically reserves the new branch; no --force or branch reuse.
  git(["worktree", "add", "-b", job.branch, job.dir, "refs/remotes/origin/main"], ctx.main);
  console.log("Created " + job.branch);
  console.log("Worktree: " + job.dir);
  console.log("Open your agent in that directory. Run pnpm install --frozen-lockfile there if needed.");
  console.log("No changes were made to the primary checkout.");
}

const disposable = new Set([
  "node_modules/", "node_modules", ".astro/", ".astro", "dist/",
  "test-results/", "playwright-report/", ".next/", "out/", "playwright/.cache/", ".turbo/"
]);

function finish(slug, ctx) {
  const job = task(slug, ctx);
  checkWritersRoot(ctx, false);
  const record = ctx.trees.find(w => w.dir === job.dir && w.branch === "refs/heads/" + job.branch);
  if (!record || record.locked || record.prunable || record.bare) throw new Error("No matching removable writer worktree.");
  if (fs.lstatSync(job.dir).isSymbolicLink() || fs.realpathSync(job.dir) !== job.dir) throw new Error("Unexpected writer directory.");
  const current = fs.realpathSync(process.cwd());
  const relative = path.relative(job.dir, current);
  if (relative === "" || (!relative.startsWith(".." + path.sep) && relative !== ".." && !path.isAbsolute(relative))) {
    throw new Error("Run writer:finish from another checkout, not the worktree being removed.");
  }
  const status = git(["status", "--porcelain=v1", "-z", "--untracked-files=normal", "--ignored=matching", "--ignore-submodules=none"], job.dir).stdout;
  for (const entry of status.split("\0").filter(Boolean)) {
    if (!entry.startsWith("!! ") || !disposable.has(entry.slice(3))) {
      throw new Error("Worktree contains changes or non-disposable ignored files. Preserve them before finishing: " + entry);
    }
  }
  fetchMain(ctx);
  const head = git(["rev-parse", "HEAD"], job.dir).stdout.trim();
  const merged = git(["merge-base", "--is-ancestor", head, "refs/remotes/origin/main"], ctx.main, [0, 1]).status === 0;
  if (!merged && remoteBranch(ctx, "refs/heads/" + job.branch) !== head) {
    throw new Error("Commit not verified on origin/main or at the exact origin task branch tip. Push or integrate it first.");
  }
  // Recheck the branch tip immediately before removal. Git itself rejects a
  // dirty worktree. The local branch is intentionally kept, even after merge.
  if (git(["rev-parse", "HEAD"], job.dir).stdout.trim() !== head) throw new Error("Branch changed during finish; retry after stopping the writer.");
  git(["worktree", "remove", job.dir], ctx.main);
  console.log("Removed worktree: " + job.dir);
  console.log("Preserved local branch: " + job.branch + (merged ? " (integrated into main)" : " (published to origin)"));
}

function main() {
  const [command, slug, ...extra] = process.argv.slice(2);
  if (extra.length || !["create", "list", "finish"].includes(command) || (command === "list" && slug) || (command !== "list" && !slug)) {
    throw new Error("Usage: node scripts/writer-worktree.cjs create <slug> | list | finish <slug>");
  }
  const ctx = context();
  if (command === "list") {
    for (const w of ctx.trees) console.log([w.branch?.replace("refs/heads/", "") ?? "(detached)", w.dir, w.locked ? "(locked)" : "", w.prunable ? "(prunable)" : ""].filter(Boolean).join("\t"));
  } else if (command === "create") create(slug, ctx);
  else finish(slug, ctx);
}

try { main(); } catch (error) { console.error("writer: " + error.message); process.exitCode = 1; }
