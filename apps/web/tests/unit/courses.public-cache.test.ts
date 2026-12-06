import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * A course page for a visitor without an account is the public course: no
 * progress and no subscription. It must come from the cached public course,
 * not from the database. A signed-in visitor still gets the database path
 * with their own progress and access.
 */

const getCurrentUser = vi.fn();
vi.mock("@/lib/auth", () => ({ getCurrentUser: () => getCurrentUser() }));

const hasCourseSubscription = vi.fn();
vi.mock("@/lib/billing", () => ({
  hasCourseSubscription: (id: string) => hasCourseSubscription(id),
}));

const courseFindUnique = vi.fn();
vi.mock("@/lib/db", () => ({
  db: { course: { findUnique: (args: unknown) => courseFindUnique(args) } },
}));

const getPublicCourse = vi.fn();
vi.mock("@/server/queries/public-courses", () => ({
  getPublicCourse: (slug: string) => getPublicCourse(slug),
}));

import { getCourse } from "@/server/queries/courses";

const publicCourse = { id: "c1", slug: "demo", title: "Demo", lessons: [], userProgress: null };

beforeEach(() => {
  getCurrentUser.mockReset();
  hasCourseSubscription.mockReset().mockResolvedValue(false);
  courseFindUnique.mockReset();
  getPublicCourse.mockReset().mockResolvedValue(publicCourse);
});

describe("getCourse", () => {
  it("serves a visitor without an account from the cached public course", async () => {
    getCurrentUser.mockResolvedValue(null);

    expect(await getCourse("demo")).toBe(publicCourse);
    expect(getPublicCourse).toHaveBeenCalledWith("demo");
    expect(courseFindUnique).not.toHaveBeenCalled();
    expect(hasCourseSubscription).not.toHaveBeenCalled();
  });

  it("returns null for an anonymous visitor when the course is not public", async () => {
    getCurrentUser.mockResolvedValue(null);
    getPublicCourse.mockResolvedValue(null);

    expect(await getCourse("missing")).toBeNull();
    expect(courseFindUnique).not.toHaveBeenCalled();
  });

  it("reads a signed-in visitor's course from the database, with progress and access", async () => {
    getCurrentUser.mockResolvedValue({ id: "u1" });
    hasCourseSubscription.mockResolvedValue(true);
    courseFindUnique.mockResolvedValue({
      id: "c1",
      title: "Demo",
      slug: "demo",
      description: "",
      outcomes: [],
      prerequisites: [],
      difficulty: "BEGINNER",
      estimatedDuration: 60,
      thumbnailUrl: null,
      track: null,
      trailerPlaybackId: null,
      contentUpdatedAt: null,
      publishedAt: null,
      assessment: null,
      labGuide: null,
      companionProducts: [],
      lessons: [
        {
          id: "l1",
          title: "First",
          slug: "first",
          sortOrder: 1,
          description: null,
          moduleNumber: 1,
          moduleTitle: null,
          durationSeconds: 60,
          labDefinition: null,
          lessonProgress: [{ completed: true, videoPositionSeconds: 60 }],
        },
        {
          id: "l2",
          title: "Second",
          slug: "second",
          sortOrder: 2,
          description: null,
          moduleNumber: 1,
          moduleTitle: null,
          durationSeconds: 60,
          labDefinition: null,
          lessonProgress: [],
        },
      ],
      courseProgress: [
        { percentComplete: 50, startedAt: new Date("2026-12-01T00:00:00Z"), completedAt: null },
      ],
    });

    const course = await getCourse("demo");

    expect(getPublicCourse).not.toHaveBeenCalled();
    expect(courseFindUnique).toHaveBeenCalledTimes(1);
    expect(course?.userProgress?.percentComplete).toBe(50);
    expect(course?.lessons[0].userProgress?.completed).toBe(true);
    expect(course?.lessons.every((l) => l.isAccessible)).toBe(true);
  });
});
