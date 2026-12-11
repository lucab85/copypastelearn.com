import fs from "fs";
import path from "path";
import matter from "gray-matter";

// On Vercel serverless, process.cwd() may not include content/.
// Use __dirname to resolve relative to the compiled output, or fall back to cwd.
function getPostsDir(): string {
  // Try cwd first (works in dev and during build)
  const cwdPath = path.join(process.cwd(), "content/blog");
  if (fs.existsSync(cwdPath)) return cwdPath;

  // Fallback: resolve from this file's location (serverless bundles)
  const dirPath = path.resolve(__dirname, "../../../../content/blog");
  if (fs.existsSync(dirPath)) return dirPath;

  return cwdPath; // Return default even if missing (will return [])
}

export interface BlogPost {
  slug: string;
  title: string;
  description: string;
  date: string;
  author: string;
  tags: string[];
  category: string;
  image?: string;
  content: string;
  seoTitle?: string;
  seoDescription?: string;
  excerpt?: string;
}

// Opt in only around next build, where checked-in blog sources are immutable.
// Keep dev and ordinary runtime reads fresh, and never cache a synthesized date.
let buildSnapshot: { dir: string; posts: BlogPost[] } | undefined;

export function getAllPosts(): BlogPost[] {
  const dir = getPostsDir();
  const canSnapshot = process.env.BLOG_BUILD_SNAPSHOT === "1" && process.env.NODE_ENV === "production";
  if (canSnapshot && buildSnapshot?.dir === dir) return structuredClone(buildSnapshot.posts);
  if (!fs.existsSync(dir)) return [];
  let stableDates = true;

  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".md") || f.endsWith(".mdx"));

  const posts = files
    .map((filename) => {
      const slug = filename.replace(/\.mdx?$/, "");
      const raw = fs.readFileSync(path.join(dir, filename), "utf-8");
      const { data, content } = matter(raw);

      // Skip drafts
      if (data.draft) return null;
      if (data.date == null) stableDates = false;

      return {
        slug,
        title: data.title ?? slug,
        description: data.description ?? "",
        date: data.date ?? new Date().toISOString(),
        author: data.author ?? "Luca Berton",
        tags: data.tags ?? [],
        category: data.category ?? "General",
        image: data.image,
        content,
        seoTitle: data.seoTitle,
        seoDescription: data.seoDescription,
        excerpt: data.excerpt,
      } satisfies BlogPost;
    })
    .filter(Boolean) as BlogPost[];

  // Sort by date descending
  posts.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  if (canSnapshot && stableDates) buildSnapshot = { dir, posts: structuredClone(posts) };
  return posts;
}

export function getPost(slug: string): BlogPost | null {
  const mdPath = path.join(getPostsDir(), `${slug}.md`);
  const mdxPath = path.join(getPostsDir(), `${slug}.mdx`);
  const filePath = fs.existsSync(mdPath)
    ? mdPath
    : fs.existsSync(mdxPath)
      ? mdxPath
      : null;

  if (!filePath) return null;

  const raw = fs.readFileSync(filePath, "utf-8");
  const { data, content } = matter(raw);

  if (data.draft) return null;

  return {
    slug,
    title: data.title ?? slug,
    description: data.description ?? "",
    date: data.date ?? new Date().toISOString(),
    author: data.author ?? "Luca Berton",
    tags: data.tags ?? [],
    category: data.category ?? "General",
    image: data.image,
    content,
    seoTitle: data.seoTitle,
    seoDescription: data.seoDescription,
    excerpt: data.excerpt,
  };
}
