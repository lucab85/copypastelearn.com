import type { Metadata } from "next";

/** Brand suffix appended by the root layout's `%s — CopyPasteLearn` title template. */
export const BRAND_SUFFIX = " — CopyPasteLearn";
export const TITLE_MAX = 60;
export const DESC_MIN = 120;
export const DESC_MAX = 155;

/**
 * Page title that stays within TITLE_MAX characters. When appending the brand
 * suffix would push it over budget, emit an absolute title (no suffix) instead
 * of truncating the page's own words.
 */
export function brandedTitle(title: string): NonNullable<Metadata["title"]> {
  return [...(title + BRAND_SUFFIX)].length <= TITLE_MAX
    ? title
    : { absolute: title };
}

/**
 * Pick the first candidate description that fits DESC_MIN–DESC_MAX; otherwise
 * the longest one that is still within DESC_MAX; otherwise the shortest one.
 */
export function pickDescription(candidates: string[]): string {
  const len = (s: string) => [...s].length;
  const inRange = candidates.find((c) => len(c) >= DESC_MIN && len(c) <= DESC_MAX);
  if (inRange) return inRange;
  const fitting = candidates
    .filter((c) => len(c) <= DESC_MAX)
    .sort((a, b) => len(b) - len(a));
  if (fitting.length) return fitting[0];
  return [...candidates].sort((a, b) => len(a) - len(b))[0];
}

export interface LessonDescriptionInput {
  title: string;
  /** The lesson's own one-line description, as listed on the course page. */
  description: string | null;
  courseTitle: string;
  durationSeconds: number | null;
  /** The course's free lesson: anyone can watch it without an account. */
  isFree: boolean;
}

function cutAtWord(text: string, max: number): string {
  if ([...text].length <= max) return text;
  const cut = [...text].slice(0, max - 1).join("");
  const space = cut.lastIndexOf(" ");
  return (space > max / 2 ? cut.slice(0, space) : cut).replace(/[\s,;:.]+$/, "") + "…";
}

/**
 * Meta description of a lesson page: what the lesson says about itself, then
 * what kind of page it is (video lesson, its length, its course, free or not).
 * Every part comes from the published lesson; nothing is promised that the
 * page does not show. Stays within DESC_MAX characters.
 */
export function lessonDescription(input: LessonDescriptionInput): string {
  const { title, courseTitle, isFree } = input;
  const minutes = input.durationSeconds
    ? Math.max(1, Math.round(input.durationSeconds / 60))
    : null;
  const length = minutes ? ` (${minutes} min)` : "";
  const kind = isFree ? "Free video lesson" : "Video lesson";
  const where = isFree ? "of" : "in";

  const own = (input.description ?? "").replace(/\s+/g, " ").trim();
  // A description that only repeats the title says nothing more than the title.
  const summary =
    own && own.toLowerCase() !== title.toLowerCase()
      ? /[.!?]$/.test(own) ? own : `${own}.`
      : `${title}.`;

  const tails = [
    isFree
      ? `${kind}${length} ${where} the ${courseTitle} course: watch it without an account.`
      : `${kind}${length} ${where} the ${courseTitle} course on CopyPasteLearn.`,
    `${kind}${length} ${where} the ${courseTitle} course.`,
    `${kind}${length}, ${courseTitle}.`,
    `${kind}${length}.`,
  ];
  const picked = pickDescription(tails.map((tail) => `${summary} ${tail}`));
  return cutAtWord(picked, DESC_MAX);
}
