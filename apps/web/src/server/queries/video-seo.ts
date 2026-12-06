import { unstable_cache } from "next/cache";
import { db } from "@/lib/db";
import { freeLessonId } from "@/lib/free-lesson";

// Not a "use server" module on purpose: these helpers must never become
// client-callable server actions.

export interface FreeLessonVideo {
  playbackId: string;
  title: string;
  description: string | null;
  durationSeconds: number | null;
  uploadDate: string;
  courseTitle: string;
}

/**
 * The video of a lesson, but only when that lesson is the free lesson of a
 * published course (the one anyone can watch without an account). Every other
 * lesson returns null, so the public video URLs never expose a paid lesson.
 */
export async function getFreeLessonVideo(
  courseSlug: string,
  lessonSlug: string
): Promise<FreeLessonVideo | null> {
  const lesson = await db.lesson.findFirst({
    where: {
      slug: lessonSlug,
      status: "PUBLISHED",
      course: { slug: courseSlug, status: "PUBLISHED" },
    },
    select: {
      id: true,
      title: true,
      description: true,
      durationSeconds: true,
      videoPlaybackId: true,
      createdAt: true,
      course: {
        select: {
          title: true,
          publishedAt: true,
          lessons: {
            where: { status: "PUBLISHED" },
            select: { id: true, sortOrder: true },
          },
        },
      },
    },
  });
  if (!lesson?.videoPlaybackId) return null;
  if (freeLessonId(lesson.course.lessons) !== lesson.id) return null;
  return {
    playbackId: lesson.videoPlaybackId,
    title: lesson.title,
    description: lesson.description,
    durationSeconds: lesson.durationSeconds,
    uploadDate: (lesson.course.publishedAt ?? lesson.createdAt).toISOString(),
    courseTitle: lesson.course.title,
  };
}

/**
 * The same facts, cached for an hour (dropped when an admin edits a course or
 * lesson). Only for the structured data printed on the lesson page. The stream
 * and thumbnail routes keep the uncached check: they decide what is public.
 */
export const getFreeLessonVideoForPage = unstable_cache(
  getFreeLessonVideo,
  ["free-lesson-video-v1"],
  { revalidate: 3600, tags: ["courses"] }
);

export interface VideoSitemapCourse {
  slug: string;
  title: string;
  description: string;
  trailerPlaybackId: string | null;
  uploadDate: string;
  freeLesson: {
    slug: string;
    title: string;
    description: string | null;
    durationSeconds: number | null;
  } | null;
}

/** Published courses with their trailer and their free lesson (if it has a video). */
export async function getVideoSitemapCourses(): Promise<VideoSitemapCourse[]> {
  const courses = await db.course.findMany({
    where: { status: "PUBLISHED" },
    orderBy: { sortOrder: "asc" },
    select: {
      slug: true,
      title: true,
      description: true,
      trailerPlaybackId: true,
      publishedAt: true,
      createdAt: true,
      lessons: {
        where: { status: "PUBLISHED" },
        select: {
          id: true,
          slug: true,
          title: true,
          description: true,
          durationSeconds: true,
          videoPlaybackId: true,
          sortOrder: true,
        },
      },
    },
  });
  return courses.map((c) => {
    const freeId = freeLessonId(c.lessons);
    const free = c.lessons.find((l) => l.id === freeId && l.videoPlaybackId);
    return {
      slug: c.slug,
      title: c.title,
      description: c.description,
      trailerPlaybackId: c.trailerPlaybackId,
      uploadDate: (c.publishedAt ?? c.createdAt).toISOString(),
      freeLesson: free
        ? {
            slug: free.slug,
            title: free.title,
            description: free.description,
            durationSeconds: free.durationSeconds,
          }
        : null,
    };
  });
}
