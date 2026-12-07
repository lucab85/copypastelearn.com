import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { rateLimit } from "@/lib/ratelimit";
import { createCourseCatalogServer } from "@/server/mcp/course-catalog";
import { getPluginCourseSyllabus } from "@/server/queries/plugin-courses";
import { getPublicCourses } from "@/server/queries/public-courses";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin && origin !== "https://chatgpt.com") {
    return Response.json({
      jsonrpc: "2.0", error: { code: -32000, message: "Origin is not allowed" }, id: null,
    }, { status: 403 });
  }

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const budget = await rateLimit("mcp:ip", ip);
  if (!budget.success) {
    return Response.json({
      jsonrpc: "2.0", error: { code: -32000, message: "Too many requests" }, id: null,
    }, {
      status: 429,
      headers: { "Retry-After": String(Math.max(1, Math.ceil((budget.reset - Date.now()) / 1000))) },
    });
  }

  // No session state or SSE response to preserve between serverless requests.
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
    maxRequestBodySize: 32 * 1024,
  });
  const server = createCourseCatalogServer({
    list: getPublicCourses,
    syllabus: getPluginCourseSyllabus,
  });

  try {
    await server.connect(transport);
    return await transport.handleRequest(request);
  } finally {
    await server.close();
  }
}

export function GET() {
  return new Response(null, { status: 405, headers: { Allow: "POST" } });
}

export const DELETE = GET;
