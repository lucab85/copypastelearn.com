import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

export const difficulties = ["BEGINNER", "INTERMEDIATE", "ADVANCED"] as const;
type Difficulty = (typeof difficulties)[number];

interface PublicCourse {
  slug: string;
  title: string;
  description: string;
  difficulty: Difficulty;
  durationMinutes?: number | null;
  lessonCount: number;
}

interface Syllabus {
  slug: string;
  title: string;
  description: string;
  difficulty: Difficulty;
  outcomes: string[];
  prerequisites: string[];
  lessons: { title: string; moduleNumber: number | null; moduleTitle: string | null }[];
}

export interface CatalogReader {
  list(): Promise<PublicCourse[]>;
  syllabus(slug: string): Promise<Syllabus | null>;
}

const version = "0.1.0";
const site = "https://www.copypastelearn.com";
const courseUrl = (slug: string) => `${site}/courses/${encodeURIComponent(slug)}`;
const readOnly = {
  readOnlyHint: true,
  destructiveHint: false,
  openWorldHint: false,
  idempotentHint: true,
};

const searchInput = {
  query: z.string().trim().min(1).max(100).optional()
    .describe("Topic or course title keywords, e.g. Ansible or Kubernetes. Omit to browse."),
  difficulty: z.enum(difficulties).optional().describe("Optional exact skill level."),
  limit: z.number().int().min(1).max(10).optional().describe("Maximum results. Defaults to 5."),
};

const syllabusInput = {
  slug: z.string().min(1).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .describe("Exact slug from search results or an official CopyPasteLearn course URL."),
};

function tokens(text: string) {
  return text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
}

function response(data: Record<string, unknown>, isError = false) {
  return {
    ...(isError && { isError: true }),
    structuredContent: data,
    content: [{ type: "text" as const, text: JSON.stringify(data) }],
  };
}

export function createCourseCatalogServer(catalog: CatalogReader) {
  const server = new McpServer({ name: "copypastelearn", version }, {
    instructions: "Discover published CopyPasteLearn courses. Search before looking up an unknown slug. Use the official course URL in recommendations. For enrollment, send the learner to the course page. This plugin cannot access accounts, paid lesson content, or enroll anyone.",
  });

  server.registerTool("search_courses", {
    title: "Search CopyPasteLearn courses",
    description: "Find published courses in the CopyPasteLearn catalog by topic, title, or difficulty. Returns official course URLs. This tool is read-only and does not search the web.",
    inputSchema: searchInput,
    annotations: readOnly,
  }, async ({ query, difficulty, limit = 5 }) => {
    const terms = [...new Set(tokens(query ?? ""))];
    if (query && !terms.length) {
      return response({ message: "Enter a topic or a course title with letters or numbers." }, true);
    }
    const matches = (await catalog.list()).flatMap((course) => {
      if (difficulty && course.difficulty !== difficulty) return [];
      const title = tokens(course.title);
      const full = [...title, ...tokens(course.slug), ...tokens(course.description)];
      const startsWith = (words: string[], term: string) =>
        words.some((word) => word === term || (term.length >= 3 && word.startsWith(term)));
      if (!terms.every((term) => startsWith(full, term))) return [];
      const score = terms.reduce((n, term) => n + (startsWith(title, term) ? 2 : 1), 0);
      return [{ course, score }];
    }).sort((a, b) => b.score - a.score || a.course.slug.localeCompare(b.course.slug));

    return response({
      totalMatches: matches.length,
      courses: matches.slice(0, limit).map(({ course }) => ({
        slug: course.slug,
        title: course.title,
        description: course.description.slice(0, 500),
        difficulty: course.difficulty,
        durationMinutes: course.durationMinutes ?? null,
        lessonCount: course.lessonCount,
        url: courseUrl(course.slug),
      })),
    });
  });

  server.registerTool("get_course_syllabus", {
    title: "Preview a CopyPasteLearn syllabus",
    description: "Get public learning outcomes, prerequisites, and a lesson-title preview for a published course by exact slug. Does not expose premium content or personal progress.",
    inputSchema: syllabusInput,
    annotations: readOnly,
  }, async ({ slug }) => {
    const course = await catalog.syllabus(slug);
    if (!course) return response({ message: "No published course found for this slug. Try searching the catalog first." }, true);

    const lessonLimit = 60;
    return response({
      course: {
        slug: course.slug,
        title: course.title,
        description: course.description.slice(0, 1000),
        difficulty: course.difficulty,
        outcomes: course.outcomes.slice(0, 20).map((outcome) => outcome.slice(0, 300)),
        prerequisites: course.prerequisites.slice(0, 20).map((prerequisite) => prerequisite.slice(0, 300)),
        lessonCount: course.lessons.length,
        lessons: course.lessons.slice(0, lessonLimit).map(({ title, moduleNumber, moduleTitle }) => ({
          title, moduleNumber, moduleTitle,
        })),
        truncated: course.lessons.length > lessonLimit,
        url: courseUrl(course.slug),
      },
    });
  });

  return server;
}
