import { NextResponse, type NextRequest } from "next/server";
import { signMuxToken } from "@/lib/mux";
import { muxPublicStreamUrl } from "@/lib/video-seo";
import { getFreeLessonVideo } from "@/server/queries/video-seo";

export const dynamic = "force-dynamic";

/**
 * Stable stream URL of a FREE lesson's video, for video search (VideoObject
 * contentUrl and the video sitemap). Redirects to the Mux HLS playlist with a
 * fresh signed token, so the URL never expires. The free lesson can already be
 * watched without an account on its page; any other lesson answers 404.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string; lessonSlug: string }> }
) {
  const { slug, lessonSlug } = await params;
  const video = await getFreeLessonVideo(slug, lessonSlug);
  if (!video) return new NextResponse("Not found", { status: 404 });

  const base = muxPublicStreamUrl(video.playbackId);
  const token = signMuxToken(video.playbackId, "v", 6 * 3600);
  let target = base;
  if (token) {
    const signed = `${base}?token=${token}`;
    // A public playback ID rejects a token: fall back to the unsigned URL.
    const check = await fetch(signed, { cache: "no-store" });
    target = check.ok ? signed : base;
  }
  return NextResponse.redirect(target, {
    status: 302,
    headers: { "Cache-Control": "no-store" },
  });
}
