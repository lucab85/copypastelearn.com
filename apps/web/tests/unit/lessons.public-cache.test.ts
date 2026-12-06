import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * A lesson page must not ask the database for facts the cached public course
 * already holds. The cache may only refuse a visitor without an account; it
 * never grants access and never reports a published lesson as missing.
 */

const getCurrentUser = vi.fn();
vi.mock("@/lib/auth", async () => {
  class ForbiddenError extends Error {
    readonly statusCode = 403;
  }
  class NotFoundError extends Error {
    readonly statusCode = 404;
  }
  return { getCurrentUser: () => getCurrentUser(), ForbiddenError, NotFoundError };
});
vi.mock("@/lib/billing", () => ({ hasCourseSubscription: vi.fn(async () => false) }));

const lessonFindFirst = vi.fn();
vi.mock("@/lib/db", () => ({
  db: { lesson: { findFirst: (args: unknown) => lessonFindFirst(args) } },
}));

const getPublicCourse = vi.fn();
vi.mock("@/server/queries/public-courses", () => ({
  getPublicCourse: (slug: string) => getPublicCourse(slug),
}));

import { getLesson, getLessonPublicMeta } from "@/server/queries/lessons";

const course = {
  title: "Demo Course",
  lessons: [
    { id: "l1", slug: "first", title: "First", description: "The start.", durationSeconds: 120, sortOrder: 1, isFree: true },
    { id: "l2", slug: "second", title: "Second", description: null, durationSeconds: null, sortOrder: 2, isFree: false },
  ],
};

beforeEach(() => {
  getCurrentUser.mockReset().mockResolvedValue(null);
  lessonFindFirst.mockReset();
  getPublicCourse.mockReset().mockResolvedValue(course);
});

describe("getLessonPublicMeta", () => {
  it("answers from the cached course without a database query", async () => {
    expect(await getLessonPublicMeta("demo", "second")).toEqual({
      title: "Second",
      description: null,
      durationSeconds: null,
      courseTitle: "Demo Course",
      isFree: false,
    });
    expect(lessonFindFirst).not.toHaveBeenCalled();
  });

  it("asks the database for a lesson the cache does not know", async () => {
    lessonFindFirst.mockResolvedValue({
      id: "l3",
      title: "Third",
      description: "New.",
      durationSeconds: 60,
      course: { title: "Demo Course", lessons: [{ id: "l1", sortOrder: 1 }, { id: "l3", sortOrder: 3 }] },
    });
    expect(await getLessonPublicMeta("demo", "third")).toEqual({
      title: "Third",
      description: "New.",
      durationSeconds: 60,
      courseTitle: "Demo Course",
      isFree: false,
    });
    expect(lessonFindFirst).toHaveBeenCalledTimes(1);
  });

  it("is null only when the database has no such lesson either", async () => {
    getPublicCourse.mockResolvedValue(null);
    lessonFindFirst.mockResolvedValue(null);
    expect(await getLessonPublicMeta("demo", "nope")).toBeNull();
  });
});

describe("getLesson, visitor without an account", () => {
  it("refuses a paid lesson from the cache, without reading its content", async () => {
    await expect(getLesson("demo", "second")).rejects.toMatchObject({ statusCode: 403 });
    expect(lessonFindFirst).not.toHaveBeenCalled();
  });

  it("lets the database decide for the lesson the cache calls free", async () => {
    // The cache is stale: the lesson is no longer the first one.
    lessonFindFirst.mockResolvedValue({
      id: "l1",
      course: { id: "c1", slug: "demo", lessons: [{ id: "l0", sortOrder: 0 }, { id: "l1", sortOrder: 1 }] },
    });
    await expect(getLesson("demo", "first")).rejects.toMatchObject({ statusCode: 403 });
    expect(lessonFindFirst).toHaveBeenCalledTimes(1);
  });

  it("lets the database decide for a lesson the cache does not know", async () => {
    lessonFindFirst.mockResolvedValue(null);
    await expect(getLesson("demo", "nope")).rejects.toMatchObject({ statusCode: 404 });
    expect(lessonFindFirst).toHaveBeenCalledTimes(1);
  });
});

describe("getLesson, signed-in visitor", () => {
  it("does not use the cache to decide", async () => {
    getCurrentUser.mockResolvedValue({ id: "u1" });
    lessonFindFirst.mockResolvedValue({
      id: "l2",
      course: { id: "c1", slug: "demo", lessons: [{ id: "l1", sortOrder: 1 }, { id: "l2", sortOrder: 2 }] },
    });
    await expect(getLesson("demo", "second")).rejects.toMatchObject({ statusCode: 403 });
    expect(getPublicCourse).not.toHaveBeenCalled();
    expect(lessonFindFirst).toHaveBeenCalledTimes(1);
  });
});
