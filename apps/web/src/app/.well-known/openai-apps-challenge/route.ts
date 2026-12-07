export const dynamic = "force-dynamic";

// OpenAI verifies domain control with an anonymous GET of this exact token.
export function GET() {
  const token = process.env.OPENAI_APP_DOMAIN_CHALLENGE;
  const headers = {
    "Content-Type": "text/plain; charset=utf-8",
    "Cache-Control": "no-store",
  };
  if (!token || /[^A-Za-z0-9_-]/.test(token)) {
    return new Response(null, { status: 404, headers });
  }
  return new Response(token, { headers });
}
