import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DELETE, GET, POST } from "@/app/api/mcp/route";

const { list, findUnique, rateLimit } = vi.hoisted(() => ({
  list: vi.fn(),
  findUnique: vi.fn(),
  rateLimit: vi.fn(),
}));

vi.mock("@/server/queries/public-courses", () => ({ getPublicCourses: list }));
vi.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn }));
vi.mock("@/lib/db", () => ({ db: { course: { findUnique } } }));
vi.mock("@/lib/ratelimit", () => ({ rateLimit }));

const url = "https://www.copypastelearn.com/api/mcp";

async function withClient(test: (client: Client) => Promise<void>) {
  const client = new Client({ name: "catalog-test", version: "1.0.0" });
  const transport = new StreamableHTTPClientTransport(new URL(url), {
    fetch: async (input, init) => {
      const request = new Request(input, init);
      if (request.method === "GET") return GET();
      if (request.method === "DELETE") return DELETE();
      return POST(request);
    },
  });
  try {
    await client.connect(transport);
    await test(client);
  } finally {
    await client.close();
  }
}

beforeEach(() => {
  vi.resetAllMocks();
  rateLimit.mockResolvedValue({ success: true });
  list.mockResolvedValue([
    { title: "Ansible Foundations", slug: "ansible-foundations", difficulty: "BEGINNER",
      description: "Learn automation", durationMinutes: 45, lessonCount: 6, id: "internal-id" },
    { title: "Ansible Roles", slug: "ansible-roles", difficulty: "ADVANCED",
      description: "Build reusable roles", durationMinutes: 60, lessonCount: 10 },
    { title: "Docker", slug: "docker", difficulty: "BEGINNER",
      description: "Run containers", durationMinutes: 50, lessonCount: 7 },
  ]);
});

describe("CopyPasteLearn MCP HTTP contract", () => {
  it("initializes and advertises only the two read-only tools", async () => {
    await withClient(async (client) => {
      const { tools } = await client.listTools();
      expect(tools.map((tool) => tool.name).sort()).toEqual(["get_course_syllabus", "search_courses"]);
      for (const { annotations } of tools) {
        expect(annotations).toMatchObject({
          readOnlyHint: true, destructiveHint: false, openWorldHint: false,
        });
      }
    });
  });

  it("filters by topic and level and returns only public fields and official links", async () => {
    await withClient(async (client) => {
      const result = await client.callTool({
        name: "search_courses", arguments: { query: "Ansible", difficulty: "BEGINNER", limit: 1 },
      });
      expect(result.structuredContent).toEqual({ totalMatches: 1, courses: [{
        slug: "ansible-foundations", title: "Ansible Foundations", difficulty: "BEGINNER",
        description: "Learn automation", durationMinutes: 45, lessonCount: 6,
        url: "https://www.copypastelearn.com/courses/ansible-foundations",
      }] });
    });
  });

  it("limits results and reports when nothing matches", async () => {
    await withClient(async (client) => {
      const result = await client.callTool({ name: "search_courses", arguments: { limit: 2 } });
      expect(result.structuredContent).toMatchObject({ totalMatches: 3 });
      expect((result.structuredContent as { courses: unknown[] }).courses).toHaveLength(2);
      const none = await client.callTool({ name: "search_courses", arguments: { query: "unrelated" } });
      expect(none.structuredContent).toEqual({ totalMatches: 0, courses: [] });
    });
  });

  it("selects only published syllabus fields and caps lesson previews", async () => {
    findUnique.mockResolvedValue({
      slug: "ansible-foundations", title: "Ansible Foundations", difficulty: "BEGINNER",
      description: "Learn automation", outcomes: ["Run a playbook"], prerequisites: [],
      lessons: Array.from({ length: 61 }, () => ({
        title: "Playbooks", moduleNumber: 1, moduleTitle: "Basics", transcript: "not public",
      })),
    });
    await withClient(async (client) => {
      const result = await client.callTool({
        name: "get_course_syllabus", arguments: { slug: "ansible-foundations" },
      });
      expect(result.structuredContent).toMatchObject({ course: { lessonCount: 61, truncated: true } });
      const { course } = result.structuredContent as { course: { lessons: unknown[] } };
      expect(course.lessons).toHaveLength(60);
      expect(course.lessons[0]).toEqual({ title: "Playbooks", moduleNumber: 1, moduleTitle: "Basics" });
    });
    expect(findUnique).toHaveBeenCalledWith({
      where: { slug: "ansible-foundations", status: "PUBLISHED" },
      select: {
        slug: true, title: true, description: true, difficulty: true, outcomes: true, prerequisites: true,
        lessons: {
          where: { status: "PUBLISHED" },
          orderBy: [{ sortOrder: "asc" }, { slug: "asc" }],
          select: { title: true, moduleNumber: true, moduleTitle: true },
        },
      },
    });
  });

  it("rejects malformed or unavailable slugs and out-of-range search limits", async () => {
    findUnique.mockResolvedValue(null);
    await withClient(async (client) => {
      const invalid = await client.callTool({
        name: "get_course_syllabus", arguments: { slug: "https://example.com" },
      });
      expect(invalid.isError).toBe(true);
      expect(findUnique).not.toHaveBeenCalled();
      const missing = await client.callTool({
        name: "get_course_syllabus", arguments: { slug: "unpublished-course" },
      });
      expect(missing.isError).toBe(true);
      const invalidSearch = await client.callTool({ name: "search_courses", arguments: { limit: 50 } });
      expect(invalidSearch.isError).toBe(true);
      expect(list).not.toHaveBeenCalled();
    });
  });

  it("applies the endpoint rate limit before serving tool requests", async () => {
    rateLimit.mockResolvedValue({ success: false, reset: Date.now() + 1000 });
    const result = await POST(new Request(url, { method: "POST" }));
    expect(result.status).toBe(429);
    expect(result.headers.get("Retry-After")).not.toBeNull();
    expect(list).not.toHaveBeenCalled();
  });

  it("rejects foreign browser origins and oversized request bodies", async () => {
    const foreign = await POST(new Request(url, {
      method: "POST",
      headers: { origin: "https://unrelated.example" },
    }));
    expect(foreign.status).toBe(403);
    expect(rateLimit).not.toHaveBeenCalled();

    const oversized = await POST(new Request(url, {
      method: "POST",
      headers: { accept: "application/json, text/event-stream", "content-type": "application/json" },
      body: "x".repeat(33 * 1024),
    }));
    expect(oversized.status).toBe(413);
    expect(list).not.toHaveBeenCalled();
  });

  it("does not offer a long-lived SSE or session-deletion endpoint", () => {
    expect(GET().status).toBe(405);
    expect(DELETE().status).toBe(405);
  });
});
