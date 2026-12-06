"use server";

import { labsAvailable } from "@/lib/labs-availability";
import { db } from "@/lib/db";
import { hasCourseSubscription } from "@/lib/billing";
import { getCurrentUser, NotFoundError, ForbiddenError } from "@/lib/auth";
import type { LessonDetail } from "@copypastelearn/shared";
import { freeLessonId } from "@/lib/free-lesson";
import { getPublicCourse } from "./public-courses";

/** Public, non-gated lesson facts (the same ones listed on the course page). */
export interface LessonPublicMeta {
  title: string;
  description: string | null;
  durationSeconds: number | null;
  courseTitle: string;
  /** The course's free lesson: anyone can watch it without an account. */
  isFree: boolean;
}

/**
 * Resolve a lesson's public metadata WITHOUT applying subscription gating or
 * writing progress records. Used by `generateMetadata` so that paywalled
 * lessons stay indexable: a lesson page is only `noindex` when the lesson does
 * not exist, never merely because the current visitor (e.g. Googlebot) is
 * unauthenticated.
 *
 * Returns `null` when the lesson (or its course) is missing/unpublished.
 *
 * Read from the cached public course (one hour, dropped when an admin edits a
 * course or lesson), so a lesson page does not query the database for facts
 * the catalog already holds. A lesson the cache does not know is looked up in
 * the database, so a lesson published by a seed or import is never reported
 * as missing.
 */
export async function getLessonPublicMeta(
  courseSlug: string,
  lessonSlug: string
): Promise<LessonPublicMeta | null> {
  const course = await getPublicCourse(courseSlug);
  const cached = course?.lessons.find((l) => l.slug === lessonSlug);
  if (course && cached) {
    return {
      title: cached.title,
      description: cached.description ?? null,
      durationSeconds: cached.durationSeconds,
      courseTitle: course.title,
      isFree: cached.isFree,
    };
  }

  const lesson = await db.lesson.findFirst({
    where: {
      slug: lessonSlug,
      course: { slug: courseSlug, status: "PUBLISHED" },
      status: "PUBLISHED",
    },
    select: {
      id: true,
      title: true,
      description: true,
      durationSeconds: true,
      course: {
        select: {
          title: true,
          lessons: {
            where: { status: "PUBLISHED" },
            select: { id: true, sortOrder: true },
          },
        },
      },
    },
  });

  return lesson
    ? {
        title: lesson.title,
        description: lesson.description,
        durationSeconds: lesson.durationSeconds,
        courseTitle: lesson.course.title,
        isFree: freeLessonId(lesson.course.lessons) === lesson.id,
      }
    : null;
}

/**
 * Get a single lesson with full content.
 * The free lesson (the first published lesson of the course) is accessible without authentication.
 * All others require an active subscription.
 */
export async function getLesson(
  courseSlug: string,
  lessonSlug: string
): Promise<LessonDetail> {
  const user = await getCurrentUser();

  // A visitor without an account can only open the free lesson. When the
  // cached public course already lists this lesson as a paid one, refuse here,
  // before the database is asked for content that would be thrown away. The
  // cache is only used to refuse: a free or unknown lesson takes the full
  // path below, where the database decides.
  if (!user) {
    const course = await getPublicCourse(courseSlug);
    const known = course?.lessons.find((l) => l.slug === lessonSlug);
    if (known && !known.isFree) {
      throw new ForbiddenError("Sign in to access this lesson");
    }
  }

  const lesson = await db.lesson.findFirst({
    where: {
      slug: lessonSlug,
      course: { slug: courseSlug, status: "PUBLISHED" },
      status: "PUBLISHED",
    },
    include: {
      course: {
        select: {
          id: true,
          slug: true,
          lessons: {
            where: { status: "PUBLISHED" },
            orderBy: { sortOrder: "asc" },
            select: { id: true, slug: true, title: true, sortOrder: true },
          },
        },
      },
      labDefinition: { select: { id: true } },
      lessonProgress: user
        ? {
            where: { userId: user.id },
            select: {
              videoPositionSeconds: true,
              completed: true,
              lastAccessedAt: true,
            },
          }
        : false,
    },
  });

  if (!lesson) {
    throw new NotFoundError("Lesson not found");
  }

  // Subscription gating: first lesson is free, others require auth + subscription
  const isFree = freeLessonId(lesson.course.lessons) === lesson.id;
  if (!isFree) {
    if (!user) {
      throw new ForbiddenError(
        "Sign in to access this lesson"
      );
    }

    if (!(await hasCourseSubscription(user.id))) {
      throw new ForbiddenError(
        "An active subscription is required to access this lesson"
      );
    }
  }

  // Find next/previous lessons in the course
  const orderedLessons = lesson.course.lessons;
  const currentIndex = orderedLessons.findIndex((l: any) => l.id === lesson.id);
  const prevLesson = currentIndex > 0 ? orderedLessons[currentIndex - 1] : null;
  const nextLesson =
    currentIndex < orderedLessons.length - 1
      ? orderedLessons[currentIndex + 1]
      : null;

  // Track progress for authenticated users
  if (user) {
    await db.lessonProgress.upsert({
      where: {
        userId_lessonId: { userId: user.id, lessonId: lesson.id },
      },
      create: {
        userId: user.id,
        lessonId: lesson.id,
        lastAccessedAt: new Date(),
      },
      update: {
        lastAccessedAt: new Date(),
      },
    });

    // Ensure CourseProgress exists (creates on first lesson access)
    await db.courseProgress.upsert({
      where: {
        userId_courseId: { userId: user.id, courseId: lesson.course.id },
      },
      create: {
        userId: user.id,
        courseId: lesson.course.id,
        percentComplete: 0,
        startedAt: new Date(),
      },
      update: {}, // no-op if already exists
    });
  }

  const progressList = Array.isArray(lesson.lessonProgress)
    ? lesson.lessonProgress
    : [];
  const progress = progressList[0] ?? null;

  return {
    id: lesson.id,
    title: lesson.title,
    courseSlug: lesson.course.slug,
    videoPlaybackId: lesson.videoPlaybackId,
    transcript: lesson.transcript,
    codeSnippets: lesson.codeSnippets as LessonDetail["codeSnippets"],
    resources: lesson.resources as LessonDetail["resources"],
    labDefinitionId: labsAvailable ? lesson.labDefinition?.id ?? null : null,
    userProgress: progress
      ? {
          videoPositionSeconds: progress.videoPositionSeconds,
          completed: progress.completed,
          lastAccessedAt: progress.lastAccessedAt.toISOString(),
        }
      : null,
    nextLesson: nextLesson
      ? { slug: nextLesson.slug, title: nextLesson.title }
      : null,
    previousLesson: prevLesson
      ? { slug: prevLesson.slug, title: prevLesson.title }
      : null,
  };
}
