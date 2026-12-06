"use server";

import { labsAvailable } from "@/lib/labs-availability";
import { db } from "@/lib/db";
import { hasCourseSubscription } from "@/lib/billing";
import { getCurrentUser } from "@/lib/auth";
import type { CourseListItem, CourseDetail } from "@copypastelearn/shared";
import { freeLessonId } from "@/lib/free-lesson";
import { getPublicCourse } from "./public-courses";

/**
 * Get all published courses with lesson count and optional user progress.
 */
export async function getCourses(): Promise<CourseListItem[]> {
  const user = await getCurrentUser();

  const courses = await db.course.findMany({
    where: { status: "PUBLISHED" },
    orderBy: { sortOrder: "asc" },
    include: {
      _count: { select: { lessons: { where: { status: "PUBLISHED" } } } },
      ...(user
        ? {
            courseProgress: {
              where: { userId: user.id },
              select: { percentComplete: true },
            },
          }
        : {}),
    },
  });

  return courses.map((course: any) => ({
    id: course.id,
    title: course.title,
    slug: course.slug,
    description: course.description,
    difficulty: course.difficulty,
    lessonCount: course._count.lessons,
    thumbnailUrl: course.thumbnailUrl,
    userProgress:
      "courseProgress" in course &&
      Array.isArray(course.courseProgress) &&
      course.courseProgress.length > 0
        ? { percentComplete: (course.courseProgress as Array<{ percentComplete: number }>)[0].percentComplete }
        : null,
  }));
}

/**
 * Get a single course by slug with ordered lessons.
 */
export async function getCourse(slug: string): Promise<CourseDetail | null> {
  const user = await getCurrentUser();

  // Without an account there is no progress and no subscription, so the
  // result is exactly the public course: serve it from the one-hour cache
  // (dropped when an admin edits a course or lesson) instead of the database.
  if (!user) return getPublicCourse(slug);

  const course = await db.course.findUnique({
    where: { slug, status: "PUBLISHED" },
    include: {
      assessment: { select: { id: true } },
      companionProducts: {
        where: { status: "PUBLISHED" },
        select: {
          slug: true,
          title: true,
          subtitle: true,
          priceAmount: true,
          currency: true,
        },
      },
      lessons: {
        where: { status: "PUBLISHED" },
        orderBy: { sortOrder: "asc" },
        include: {
          labDefinition: { select: { id: true } },
          ...(user
            ? {
                lessonProgress: {
                  where: { userId: user.id },
                  select: {
                    completed: true,
                    videoPositionSeconds: true,
                  },
                },
              }
            : {}),
        },
      },
      ...(user
        ? {
            courseProgress: {
              where: { userId: user.id },
              select: {
                percentComplete: true,
                startedAt: true,
                completedAt: true,
              },
            },
          }
        : {}),
    },
  });

  if (!course) return null;

  const isSubscribed = user ? await hasCourseSubscription(user.id) : false;

  return {
    id: course.id,
    title: course.title,
    slug: course.slug,
    description: course.description,
    outcomes: course.outcomes,
    prerequisites: course.prerequisites,
    difficulty: course.difficulty,
    estimatedDuration: course.estimatedDuration,
    thumbnailUrl: course.thumbnailUrl,
    track: course.track,
    trailerPlaybackId: course.trailerPlaybackId,
    contentUpdatedAt: course.contentUpdatedAt?.toISOString() ?? null,
    publishedAt: course.publishedAt?.toISOString() ?? null,
    hasAssessment: !!course.assessment,
    hasLabGuide: labsAvailable && !!course.labGuide,
    companionProducts: course.companionProducts,
    lessons: course.lessons.map((lesson: any) => {
      const isFree = lesson.id === freeLessonId(course.lessons);
      return {
        id: lesson.id,
        title: lesson.title,
        slug: lesson.slug,
        sortOrder: lesson.sortOrder,
        description: lesson.description,
        moduleNumber: lesson.moduleNumber,
        moduleTitle: lesson.moduleTitle,
        durationSeconds: lesson.durationSeconds,
        hasLab: labsAvailable && !!lesson.labDefinition,
        isFree,
        isAccessible: isFree || isSubscribed,
        userProgress:
          "lessonProgress" in lesson &&
          Array.isArray(lesson.lessonProgress) &&
          lesson.lessonProgress.length > 0
            ? {
                completed: (lesson.lessonProgress as Array<{ completed: boolean; videoPositionSeconds: number }>)[0].completed,
                videoPositionSeconds: (lesson.lessonProgress as Array<{ completed: boolean; videoPositionSeconds: number }>)[0].videoPositionSeconds,
              }
            : null,
      };
    }),
    userProgress:
      "courseProgress" in course &&
      Array.isArray(course.courseProgress) &&
      course.courseProgress.length > 0
        ? {
            percentComplete: (course.courseProgress as Array<{ percentComplete: number; startedAt: Date; completedAt: Date | null }>)[0].percentComplete,
            startedAt: (course.courseProgress as Array<{ percentComplete: number; startedAt: Date; completedAt: Date | null }>)[0].startedAt.toISOString(),
            completedAt: (course.courseProgress as Array<{ percentComplete: number; startedAt: Date; completedAt: Date | null }>)[0].completedAt?.toISOString() ?? null,
          }
        : null,
  };
}
