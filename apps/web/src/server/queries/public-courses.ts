"use server";

import { unstable_cache } from "next/cache";
import { labsAvailable } from "@/lib/labs-availability";
import { db } from "@/lib/db";
import type {
  CourseListItem,
  CourseDetail,
  UpcomingCourse,
} from "@copypastelearn/shared";
import { freeLessonId } from "@/lib/free-lesson";
import { catalogDurationMinutes } from "@/lib/course-duration";

/**
 * Public (no-auth) course catalog query, cached for ISR.
 * Used by marketing pages where user-specific data is not needed.
 */
export const getPublicCourses = unstable_cache(
  async (): Promise<CourseListItem[]> => {
    const courses = await db.course.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { sortOrder: "asc" },
      include: {
        _count: { select: { lessons: { where: { status: "PUBLISHED" } } } },
        // For the card's duration: the same lesson data the course page adds up.
        lessons: {
          where: { status: "PUBLISHED" },
          select: { durationSeconds: true },
        },
      },
    });

    return courses.map((course) => ({
      id: course.id,
      title: course.title,
      slug: course.slug,
      description: course.description,
      difficulty: course.difficulty,
      lessonCount: course._count.lessons,
      thumbnailUrl: course.thumbnailUrl?.trim() || null,
      userProgress: null,
      track: course.track,
      durationMinutes: catalogDurationMinutes(
        course.lessons,
        course.estimatedDuration
      ),
      updatedAt: course.contentUpdatedAt?.toISOString() ?? null,
      publishedAt: course.publishedAt?.toISOString() ?? null,
    }));
  },
  ["public-courses-v8"],
  { revalidate: 3600, tags: ["courses"] }
);

/**
 * DRAFT courses that were announced: listed in the catalog as "coming soon"
 * with title and description only. They have no course page until PUBLISHED.
 */
export const getUpcomingCourses = unstable_cache(
  async (): Promise<UpcomingCourse[]> => {
    const courses = await db.course.findMany({
      where: { status: "DRAFT", announced: true },
      orderBy: { sortOrder: "asc" },
      select: {
        id: true,
        title: true,
        description: true,
        difficulty: true,
        track: true,
      },
    });
    return courses;
  },
  ["upcoming-courses-v1"],
  { revalidate: 3600, tags: ["courses"] }
);

/**
 * Public (no-auth) course detail query, cached for ISR.
 * Returns course data without user progress or subscription gating.
 * All lessons are listed; `isAccessible` marks only the first as free.
 */
export const getPublicCourse = unstable_cache(
  async (slug: string): Promise<CourseDetail | null> => {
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
          },
        },
      },
    });

    if (!course) return null;

    return {
      id: course.id,
      title: course.title,
      slug: course.slug,
      description: course.description,
      outcomes: course.outcomes,
      prerequisites: course.prerequisites,
      difficulty: course.difficulty,
      estimatedDuration: course.estimatedDuration,
      thumbnailUrl: course.thumbnailUrl?.trim() || null,
      track: course.track,
      trailerPlaybackId: course.trailerPlaybackId,
      contentUpdatedAt: course.contentUpdatedAt?.toISOString() ?? null,
      hasAssessment: !!course.assessment,
      hasLabGuide: labsAvailable && !!course.labGuide,
      companionProducts: course.companionProducts,
      lessons: course.lessons.map((lesson) => {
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
          isAccessible: isFree,
          userProgress: null,
        };
      }),
      userProgress: null,
    };
  },
  ["public-course-v5"],
  { revalidate: 3600, tags: ["courses"] }
);
