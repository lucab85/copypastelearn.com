/**
 * Length of a course as the catalog shows it, in whole minutes.
 *
 * The course page adds up the lessons' video durations. The catalog card used
 * the hand-typed `estimatedDuration` column instead, so the two disagreed
 * (a card said "8 h" for a course whose page said "2h 40m"). Both now use the
 * lesson data; the typed estimate is only the fallback for a course whose
 * lessons have no duration yet.
 *
 * Minutes are floored, like the hours-and-minutes figure on the course page.
 */
export function catalogDurationMinutes(
  lessons: readonly { durationSeconds: number | null }[],
  estimatedMinutes: number | null | undefined
): number | null {
  const seconds = lessons.reduce((sum, l) => sum + (l.durationSeconds ?? 0), 0);
  const minutes = Math.floor(seconds / 60);
  if (minutes > 0) return minutes;
  return estimatedMinutes ?? null;
}
