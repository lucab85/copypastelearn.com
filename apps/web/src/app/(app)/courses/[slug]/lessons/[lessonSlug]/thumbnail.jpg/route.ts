import { NextResponse, type NextRequest } from "next/server";
import { signMuxToken } from "@/lib/mux";
import { muxPublicThumbnailUrl } from "@/lib/video-seo";
import { getFreeLessonVideo } from "@/server/queries/video-seo";

export const dynamic = "force-dynamic";

/**
 * Stable thumbnail URL of a FREE lesson's video, for video search (VideoObject
 * thumbnailUrl and the video sitemap). Lesson playback is signed, so the Mux
 * thumbnail URL alone answers 403; this route signs a short-lived token and
 * streams the image. Any lesson that is not the free lesson answers 404.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string; lessonSlug: string }> }
) {
  const { slug, lessonSlug } = await params;
  const video = await getFreeLessonVideo(slug, lessonSlug);
  if (!video) return new NextResponse("Not found", { status: 404 });

  const base = muxPublicThumbnailUrl(video.playbackId);
  const token = signMuxToken(video.playbackId, "t", 600);
  let upstream = await fetch(token ? `${base}?token=${token}` : base, { cache: "no-store" });
  // A public playback ID rejects a token: retry unsigned, as the player does.
  if (!upstream.ok && token) upstream = await fetch(base, { cache: "no-store" });
  if (!upstream.ok || !upstream.body) {
    return new NextResponse("Thumbnail unavailable", { status: 502 });
  }
  return new NextResponse(upstream.body, {
    headers: {
      "Content-Type": upstream.headers.get("content-type") ?? "image/jpeg",
      "Cache-Control": "public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}
