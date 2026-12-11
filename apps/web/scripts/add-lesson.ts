/**
 * Add ONE lesson (with its video) to an existing course, at a given position,
 * without touching the course or the text of its other lessons.
 *
 *   pnpm course:add-lesson --course <slug> --position <n> --lesson <lesson.json> --video <file.mp4>
 *                          [--upload] [--publish] [--dry-run]
 *
 * lesson.json: { "slug", "title", "description", "durationSeconds", "transcript",
 *                "codeSnippets": [{label, language, code}], "resources": [{title, url}],
 *                "moduleNumber"? }
 *
 * Steps (each re-run is safe):
 *   1. text     create the lesson as DRAFT (out of sight, after the last lesson), or refresh its text
 *   2. --upload send the video to Mux (signed playback) when the lesson has no playback ID yet
 *   3. --publish in ONE transaction: move the lessons at <position> and after one place down, put this
 *               lesson at <position> and set it PUBLISHED. It needs a playback ID. Position 0 makes it
 *               the course's free lesson (the published lesson with the lowest sortOrder).
 * Nothing else changes: not the course (title, duration, status), not the other lessons' text or status.
 * Course.contentUpdatedAt is set, so the course shows as updated.
 */

import fs from "node:fs";
import { PrismaClient, type Prisma } from "@prisma/client";
import { uploadToMux } from "./import-course-package";

export interface LessonInput {
  slug: string;
  title: string;
  description: string;
  durationSeconds: number;
  transcript: string;
  codeSnippets?: { label: string; language: string; code: string }[];
  resources?: { title: string; url: string }[];
  moduleNumber?: number | null;
}

export function validateLesson(x: unknown): LessonInput {
  const l = x as LessonInput;
  const bad = (m: string) => { throw new Error(`lesson.json: ${m}`); };
  if (!l || typeof l !== "object") bad("not an object");
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(l.slug ?? "")) bad("slug must be lowercase words joined by hyphens");
  for (const k of ["title", "description", "transcript"] as const) if (!String(l[k] ?? "").trim()) bad(`${k} is empty`);
  if (!Number.isInteger(l.durationSeconds) || l.durationSeconds <= 0) bad("durationSeconds must be a positive integer");
  for (const s of l.codeSnippets ?? []) if (!s.label || !s.language || !s.code) bad("every code snippet needs label, language and code");
  for (const r of l.resources ?? []) if (!r.title || !/^https:\/\//.test(r.url ?? "")) bad("every resource needs a title and an https URL");
  return l;
}

/**
 * The sortOrder changes that put lesson `id` at `position`: every other lesson at or after
 * `position` moves one place down (in its current order). Pure; exported for tests.
 */
export function placeAt(
  lessons: readonly { id: string; sortOrder: number }[],
  id: string,
  position: number,
): { id: string; sortOrder: number }[] {
  const others = lessons.filter((l) => l.id !== id).sort((a, b) => a.sortOrder - b.sortOrder);
  const target = lessons.find((l) => l.id === id);
  if (!target) throw new Error(`lesson ${id} is not in the list`);
  const changes: { id: string; sortOrder: number }[] = [];
  let next = position + 1;
  for (const l of others) {
    if (l.sortOrder < position) continue;
    const sortOrder = Math.max(l.sortOrder, next);
    if (sortOrder !== l.sortOrder) changes.push({ id: l.id, sortOrder });
    next = sortOrder + 1;
  }
  if (target.sortOrder !== position) changes.push({ id, sortOrder: position });
  return changes;
}

async function main() {
  const argv = process.argv.slice(2);
  const flag = (n: string) => argv.includes(n);
  const value = (n: string) => (argv.includes(n) ? argv[argv.indexOf(n) + 1] : undefined);
  const courseSlug = value("--course");
  const position = Number(value("--position"));
  const lessonFile = value("--lesson");
  const video = value("--video");
  if (!courseSlug || !Number.isInteger(position) || position < 0 || !lessonFile || !video) {
    console.error("usage: pnpm course:add-lesson --course <slug> --position <n> --lesson <lesson.json> --video <file.mp4> [--upload] [--publish] [--dry-run]");
    process.exit(2);
  }
  const lesson = validateLesson(JSON.parse(fs.readFileSync(lessonFile, "utf8")));
  if (!fs.existsSync(video)) throw new Error(`video missing: ${video}`);
  console.log(`Lesson   ${lesson.slug}: ${lesson.title} (${lesson.durationSeconds} s, ${lesson.transcript.split(/\n\s*\n/).length} transcript paragraphs, ${lesson.codeSnippets?.length ?? 0} snippets, ${lesson.resources?.length ?? 0} links)`);

  const prisma = new PrismaClient();
  try {
    const course = await prisma.course.findUnique({ where: { slug: courseSlug }, select: { id: true, title: true, status: true } });
    if (!course) throw new Error(`no course ${courseSlug}`);
    const lessons = await prisma.lesson.findMany({
      where: { courseId: course.id },
      select: { id: true, slug: true, sortOrder: true, status: true, videoPlaybackId: true },
      orderBy: { sortOrder: "asc" },
    });
    const existing = lessons.find((l) => l.slug === lesson.slug);
    console.log(`Course   ${courseSlug} (${course.status}): ${lessons.length} lessons; this lesson ${existing ? `exists (${existing.status}, sortOrder ${existing.sortOrder}, video ${existing.videoPlaybackId ? "yes" : "no"})` : "is new"}`);
    if (flag("--dry-run")) {
      const fake = existing ? lessons : [...lessons, { id: "(new)", slug: lesson.slug, sortOrder: Number.MAX_SAFE_INTEGER, status: "DRAFT", videoPlaybackId: null }];
      const plan = placeAt(fake, existing?.id ?? "(new)", position);
      for (const c of plan) console.log(`  would set ${fake.find((l) => l.id === c.id)!.slug}: sortOrder ${fake.find((l) => l.id === c.id)!.sortOrder === Number.MAX_SAFE_INTEGER ? "(new)" : fake.find((l) => l.id === c.id)!.sortOrder} -> ${c.sortOrder}`);
      console.log("Dry run: nothing written.");
      return;
    }

    const text = {
      title: lesson.title,
      description: lesson.description,
      durationSeconds: lesson.durationSeconds,
      transcript: lesson.transcript,
      codeSnippets: (lesson.codeSnippets ?? []) as unknown as Prisma.InputJsonValue,
      resources: (lesson.resources ?? []) as unknown as Prisma.InputJsonValue,
      moduleNumber: lesson.moduleNumber ?? null,
    };
    const last = lessons.reduce((m, l) => Math.max(m, l.sortOrder), -1);
    const row = existing
      ? await prisma.lesson.update({ where: { id: existing.id }, data: text })
      : await prisma.lesson.create({ data: { ...text, slug: lesson.slug, courseId: course.id, status: "DRAFT", sortOrder: last + 1 } });
    console.log(`  ✓ text ${existing ? "refreshed" : `created (DRAFT, sortOrder ${last + 1}, not visible)`}`);

    let playbackId = row.videoPlaybackId;
    if (flag("--upload")) {
      if (playbackId) console.log("  - video already set, upload skipped");
      else {
        playbackId = await uploadToMux(video, "signed", `${courseSlug}/${lesson.slug}`, `${course.title} — ${lesson.title}`);
        await prisma.lesson.update({ where: { id: row.id }, data: { videoPlaybackId: playbackId } });
        console.log("  ✓ video uploaded (signed playback)");
      }
    }

    if (flag("--publish")) {
      if (!playbackId) throw new Error("--publish needs the video: run with --upload first");
      const now = await prisma.lesson.findMany({ where: { courseId: course.id }, select: { id: true, sortOrder: true } });
      const plan = placeAt(now, row.id, position);
      // Two steps inside one transaction, so the (courseId, sortOrder) order never has two equal values mid-way
      // if a unique index is added later: first park the moved lessons far above, then set their final places.
      const OFFSET = 100000;
      await prisma.$transaction([
        ...plan.map((c) => prisma.lesson.update({ where: { id: c.id }, data: { sortOrder: c.sortOrder + OFFSET } })),
        ...plan.map((c) => prisma.lesson.update({ where: { id: c.id }, data: { sortOrder: c.sortOrder } })),
        prisma.lesson.update({ where: { id: row.id }, data: { status: "PUBLISHED" } }),
        prisma.course.update({ where: { id: course.id }, data: { contentUpdatedAt: new Date() } }),
      ]);
      console.log(`  ✓ published at position ${position} (${plan.length} sortOrder changes)`);
    }
    console.log("Done.");
  } finally {
    await prisma.$disconnect();
  }
}

if (process.argv[1] && process.argv[1].endsWith("add-lesson.ts")) {
  main().catch((e) => {
    console.error(`ERROR ${e instanceof Error ? e.message : e}`);
    process.exit(1);
  });
}
