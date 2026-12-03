import {
  SITE_URL,
  cdata,
  freeLessonVideoUrls,
  muxPublicStreamUrl,
  muxPublicThumbnailUrl,
  videoDescription,
  xmlEscape,
} from "@/lib/video-seo";
import { getVideoSitemapCourses } from "@/server/queries/video-seo";

export const revalidate = 3600;

interface Entry {
  loc: string;
  thumbnail: string;
  title: string;
  description: string;
  contentLoc: string;
  durationSeconds?: number | null;
  publicationDate: string;
}

function videoBlock(e: Entry): string {
  const duration =
    e.durationSeconds && e.durationSeconds > 0
      ? `\n      <video:duration>${Math.round(e.durationSeconds)}</video:duration>`
      : "";
  return `    <video:video>
      <video:thumbnail_loc>${xmlEscape(e.thumbnail)}</video:thumbnail_loc>
      <video:title>${cdata(e.title)}</video:title>
      <video:description>${cdata(videoDescription(e.description, 2000))}</video:description>
      <video:content_loc>${xmlEscape(e.contentLoc)}</video:content_loc>${duration}
      <video:publication_date>${e.publicationDate}</video:publication_date>
      <video:family_friendly>yes</video:family_friendly>
      <video:live>no</video:live>
    </video:video>`;
}

/**
 * Video sitemap: each course page with its public trailer, and each free
 * lesson page with its video. Paid lessons are never listed.
 */
export async function GET() {
  const courses = await getVideoSitemapCourses();
  const urls: string[] = [];
  for (const c of courses) {
    if (c.trailerPlaybackId) {
      urls.push(`  <url>
    <loc>${xmlEscape(`${SITE_URL}/courses/${c.slug}`)}</loc>
${videoBlock({
  loc: `${SITE_URL}/courses/${c.slug}`,
  thumbnail: muxPublicThumbnailUrl(c.trailerPlaybackId),
  title: `${c.title}: course trailer`,
  description: c.description,
  contentLoc: muxPublicStreamUrl(c.trailerPlaybackId),
  publicationDate: c.uploadDate,
})}
  </url>`);
    }
    if (c.freeLesson) {
      const loc = `${SITE_URL}/courses/${c.slug}/lessons/${c.freeLesson.slug}`;
      const { thumbnailUrl, contentUrl } = freeLessonVideoUrls(c.slug, c.freeLesson.slug);
      urls.push(`  <url>
    <loc>${xmlEscape(loc)}</loc>
${videoBlock({
  loc,
  thumbnail: thumbnailUrl,
  title: `${c.freeLesson.title} (free lesson, ${c.title})`,
  description:
    c.freeLesson.description ||
    `${c.freeLesson.title}: the free video lesson of the ${c.title} course on CopyPasteLearn.`,
  contentLoc: contentUrl,
  durationSeconds: c.freeLesson.durationSeconds,
  publicationDate: c.uploadDate,
})}
  </url>`);
    }
  }
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
${urls.join("\n")}
</urlset>
`;
  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
