"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const writer = path.join(__dirname, "writer-worktree.cjs");

function setup(t) {
  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), "writer-worktree-"));
  t.after(() => fs.rmSync(sandbox, { recursive: true, force: true }));
  const main = path.join(sandbox, "site");
  const remote = path.join(sandbox, "remote.git");
  fs.mkdirSync(main);
  const env = { ...process.env, GIT_CONFIG_NOSYSTEM: "1", GIT_CONFIG_GLOBAL: path.join(sandbox, "empty-gitconfig"), GIT_TERMINAL_PROMPT: "0" };
  // Do not inherit checkout/CI overrides into the temporary repositories.
  for (const key of ["GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE", "GIT_COMMON_DIR", "GIT_CONFIG_COUNT", "GIT_CONFIG_PARAMETERS", "FULL_BUILD"]) delete env[key];
  fs.writeFileSync(env.GIT_CONFIG_GLOBAL, "");
  const invoke = (cmd, args, cwd = main, ok = true) => {
    const r = spawnSync(cmd, args, { cwd, env, encoding: "utf8" });
    if (r.error) throw r.error;
    if (ok) assert.equal(r.status, 0, r.stderr || r.stdout);
    else assert.notEqual(r.status, 0, r.stdout);
    return r;
  };
  const git = (args, cwd = main, ok = true) => invoke("git", args, cwd, ok).stdout.trim();
  const task = (args, cwd = main, ok = true) => invoke(process.execPath, [writer, ...args], cwd, ok);
  git(["init", "--bare", "--initial-branch=main", remote], sandbox);
  git(["init", "--initial-branch=main"]);
  git(["config", "user.name", "Worktree Test"]);
  git(["config", "user.email", "test@example.invalid"]);
  fs.writeFileSync(path.join(main, "article.md"), "original\n");
  fs.writeFileSync(path.join(main, ".gitignore"), ".env\nnode_modules/\npublic/\n");
  git(["add", "--", "article.md", ".gitignore"]);
  git(["commit", "-m", "initial"]);
  git(["remote", "add", "origin", remote]);
  git(["push", "-u", "origin", "main"]);
  return { main, remote, git, task, env, sandbox, dir: slug => path.join(sandbox, "site-writers", slug) };
}

test("independent branches, indexes, and safe cleanup", t => {
  const { main, git, task, dir } = setup(t);
  fs.writeFileSync(path.join(main, "article.md"), "primary dirty\n");
  git(["add", "--", "article.md"]);
  const primaryIndex = git(["write-tree"]);
  const head = git(["rev-parse", "HEAD"]);
  task(["create", "first"]);
  task(["create", "second"]);
  assert.match(task(["list"]).stdout, /content\/first/);
  assert.match(task(["list"]).stdout, /content\/second/);
  assert.equal(git(["write-tree"]), primaryIndex);
  assert.equal(git(["rev-parse", "HEAD"]), head);
  assert.equal(fs.readFileSync(path.join(dir("first"), "article.md"), "utf8"), "original\n");
  task(["create", "first"], main, false);
  task(["create", "../escape"], main, false);
  fs.writeFileSync(path.join(dir("first"), "article.md"), "first change\n");
  git(["add", "--", "article.md"], dir("first"));
  assert.equal(git(["diff", "--cached", "--name-only"], dir("second")), "");
  assert.equal(fs.readFileSync(path.join(dir("second"), "article.md"), "utf8"), "original\n");
  assert.match(task(["finish", "first"], main, false).stderr, /changes|ignored/);
  git(["commit", "-m", "first change"], dir("first"));
  assert.match(task(["finish", "first"], main, false).stderr, /not verified/);
  git(["push", "-u", "origin", "content/first"], dir("first"));
  fs.writeFileSync(path.join(dir("first"), ".env"), "LOCAL_ONLY=test\n");
  assert.match(task(["finish", "first"], main, false).stderr, /non-disposable/);
  fs.unlinkSync(path.join(dir("first"), ".env"));
  fs.mkdirSync(path.join(dir("first"), "node_modules"));
  fs.writeFileSync(path.join(dir("first"), "node_modules", "disposable"), "test");
  assert.match(task(["finish", "first"], dir("first"), false).stderr, /another checkout/);
  task(["finish", "first"]);
  assert.equal(fs.existsSync(dir("first")), false);
  assert.equal(git(["rev-parse", "content/first"]), git(["rev-parse", "origin/content/first"]));
  assert.equal(git(["write-tree"]), primaryIndex);
  task(["finish", "second"]); // unchanged origin/main commit
  assert.equal(fs.existsSync(dir("second")), false);
});
