import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

let root: string | undefined;
function fixture() {
  root = fs.mkdtempSync(path.join(os.tmpdir(), "blog-snapshot-"));
  const dir = path.join(root, "content/blog");
  fs.mkdirSync(dir, { recursive: true });
  vi.spyOn(process, "cwd").mockReturnValue(root);
  return (slug: string, title: string, date = "2026-01-02", draft = false) => {
    fs.writeFileSync(path.join(dir, slug + ".md"), ["---", "title: " + title, ...(date ? ['date: "' + date + '"'] : []), "tags: [AI]", "draft: " + draft, "---", "Body"].join("\n"));
  };
}
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.resetModules();
  if (root) fs.rmSync(root, { recursive: true, force: true });
  root = undefined;
});

describe("immutable build blog snapshot", () => {
  it("preserves ordering and drafts, and isolates callers from cached mutations", async () => {
    const put = fixture();
    put("old", "Old", "2026-01-01");
    put("new", "New");
    put("draft", "Draft", "2026-01-03", true);
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("BLOG_BUILD_SNAPSHOT", "1");
    const { getAllPosts } = await import("@/lib/blog");
    const first = getAllPosts();
    expect(first.map(p => p.slug)).toEqual(["new", "old"]);
    first[0].tags.push("mutated");
    first.reverse();
    const read = vi.spyOn(fs, "readFileSync");
    const second = getAllPosts();
    expect(second.map(p => p.slug)).toEqual(["new", "old"]);
    expect(second[0].tags).toEqual(["AI"]);
    expect(read).not.toHaveBeenCalled();
  });

  it("reads edits normally without the build-only flag", async () => {
    const put = fixture();
    put("post", "Before");
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("BLOG_BUILD_SNAPSHOT", "0");
    const { getAllPosts, getPost } = await import("@/lib/blog");
    expect(getAllPosts()[0].title).toBe("Before");
    put("post", "After");
    expect(getAllPosts()[0].title).toBe("After");
    expect(getPost("post")?.title).toBe("After");
  });

  it("does not snapshot synthesized dates", async () => {
    const put = fixture();
    put("post", "Before", "");
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("BLOG_BUILD_SNAPSHOT", "1");
    const { getAllPosts } = await import("@/lib/blog");
    expect(getAllPosts()[0].title).toBe("Before");
    put("post", "After", "");
    expect(getAllPosts()[0].title).toBe("After");
  });
});
