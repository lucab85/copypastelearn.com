import { describe, expect, it } from "vitest";
import { catalogDurationMinutes } from "@/lib/course-duration";
import { formatDuration } from "@/lib/home-catalog";

describe("catalogDurationMinutes", () => {
  it("adds up the lessons instead of trusting the typed estimate", () => {
    // 15 lessons, 9,600 s in total: the course page says "2h 40m".
    const lessons = Array.from({ length: 15 }, () => ({ durationSeconds: 640 }));
    const minutes = catalogDurationMinutes(lessons, 480);
    expect(minutes).toBe(160);
    expect(formatDuration(minutes!)).toBe("2 h 40 min");
  });

  it("floors to whole minutes, like the course page", () => {
    expect(catalogDurationMinutes([{ durationSeconds: 59 }, { durationSeconds: 60 }], null)).toBe(1);
  });

  it("ignores lessons without a duration", () => {
    expect(
      catalogDurationMinutes([{ durationSeconds: 600 }, { durationSeconds: null }], 90)
    ).toBe(10);
  });

  it("falls back to the estimate when no lesson has a duration", () => {
    expect(catalogDurationMinutes([{ durationSeconds: null }], 45)).toBe(45);
    expect(catalogDurationMinutes([], 45)).toBe(45);
  });

  it("returns null when there is nothing to show", () => {
    expect(catalogDurationMinutes([], null)).toBeNull();
    expect(catalogDurationMinutes([{ durationSeconds: null }], undefined)).toBeNull();
  });
});
