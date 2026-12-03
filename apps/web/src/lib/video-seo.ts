/**
 * Helpers for video search: VideoObject JSON-LD and the video sitemap.
 *
 * Two kinds of video are exposed to search engines:
 * - the course trailer, whose Mux playback ID is public by design, so the
 *   Mux thumbnail and stream URLs are used as they are;
 * - the free lesson of each course (the only lesson anyone can watch without
 *   an account). Lesson playback is signed, so the free lesson gets two
 *   stable URLs on this site that sign on demand: `thumbnail.jpg` and
 *   `video.m3u8` next to the lesson page. They answer 404 for every other
 *   lesson.
 */

export const SITE_URL =
  process.env.NEXT_PUBLIC_APP_URL ?? "https://www.copypastelearn.com";

export function muxPublicThumbnailUrl(playbackId: string): string {
  return `https://image.mux.com/${playbackId}/thumbnail.jpg`;
}

export function muxPublicStreamUrl(playbackId: string): string {
  return `https://stream.mux.com/${playbackId}.m3u8`;
}

/** Stable, crawlable URLs of a free lesson's video (see the module comment). */
export function freeLessonVideoUrls(courseSlug: string, lessonSlug: string) {
  const base = `${SITE_URL}/courses/${courseSlug}/lessons/${lessonSlug}`;
  return { thumbnailUrl: `${base}/thumbnail.jpg`, contentUrl: `${base}/video.m3u8` };
}

/** ISO 8601 duration ("PT4M5S") from seconds; undefined when unknown. */
export function isoDuration(seconds?: number | null): string | undefined {
  if (!seconds || seconds <= 0 || !Number.isFinite(seconds)) return undefined;
  const total = Math.round(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `PT${h ? `${h}H` : ""}${m ? `${m}M` : ""}${s || (!h && !m) ? `${s}S` : ""}`;
}

/** Collapse whitespace and cap the length (search engines cut long text anyway). */
export function videoDescription(text: string, max = 300): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).trimEnd()}…`;
}

export interface VideoObjectInput {
  name: string;
  description: string;
  thumbnailUrl: string;
  contentUrl?: string;
  uploadDate: string;
  durationSeconds?: number | null;
  isAccessibleForFree?: boolean;
}

export function videoObjectJsonLd(v: VideoObjectInput) {
  const duration = isoDuration(v.durationSeconds);
  return {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: v.name,
    description: videoDescription(v.description),
    thumbnailUrl: [v.thumbnailUrl],
    uploadDate: v.uploadDate,
    ...(v.contentUrl && { contentUrl: v.contentUrl }),
    ...(duration && { duration }),
    ...(v.isAccessibleForFree !== undefined && {
      isAccessibleForFree: v.isAccessibleForFree,
    }),
    inLanguage: "en",
  };
}

/** Text for a CDATA section: "]]>" would end it early. */
export function cdata(text: string): string {
  return `<![CDATA[${text.replace(/]]>/g, "]]]]><![CDATA[>")}]]>`;
}

export function xmlEscape(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}
