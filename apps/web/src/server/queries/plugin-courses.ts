import { unstable_cache } from "next/cache";
import { db } from "@/lib/db";

export const getPluginCourseSyllabus = unstable_cache(
  (slug: string) => db.course.findUnique({
    where: { slug, status: "PUBLISHED" },
    select: {
      slug: true,
      title: true,
      description: true,
      difficulty: true,
      outcomes: true,
      prerequisites: true,
      lessons: {
        where: { status: "PUBLISHED" },
        orderBy: [{ sortOrder: "asc" }, { slug: "asc" }],
        select: { title: true, moduleNumber: true, moduleTitle: true },
      },
    },
  }),
  ["plugin-course-syllabus-v1"],
  { revalidate: 3600, tags: ["courses"] },
);
