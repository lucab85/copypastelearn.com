import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { PrismaClient } from "@prisma/client";
import { seedTenancyCourse } from "../../prisma/seeds/tenancy-course";
import { seedTalosCourse } from "../../prisma/seeds/talos-course";
import { seedKamajiCourse } from "../../prisma/seeds/kamaji-course";
import { seedOpenFeatureCourse } from "../../prisma/seeds/openfeature-course";
import { seedGraphqlMcpCourse } from "../../prisma/seeds/graphql-mcp-course";
import { seedCodexCliCourse } from "../../prisma/seeds/codex-cli-course";
import { seedK8sTroubleshootingCourse } from "../../prisma/seeds/k8s-troubleshooting-course";
import { seedK8sGitopsCourse } from "../../prisma/seeds/k8s-gitops-course";
import { seedK8sCorpnetCourse } from "../../prisma/seeds/k8s-corpnet-course";
import { seedK8sTrafficCourse } from "../../prisma/seeds/k8s-traffic-course";
import { seedK8sZeroDowntimeCourse } from "../../prisma/seeds/k8s-zero-downtime-course";
import { seedDockerTroubleshootingCourse } from "../../prisma/seeds/docker-troubleshooting-course";
import { seedHermesProductionCourse } from "../../prisma/seeds/hermes-production-course";
import { seedScanSbomSignCourse } from "../../prisma/seeds/scan-sbom-sign-course";

/**
 * The five courses of November 2026 and "Codex CLI for Engineers" (December 2026, seven lessons) are seeded as DRAFT.
 * These tests pin the rules that keep a re-run of the seed from publishing, announcing or overwriting anything, and
 * the shape the lesson pages rely on.
 */

type Call = { where: unknown; update: Record<string, unknown>; create: Record<string, unknown> };

function fakePrisma() {
  const courses: Call[] = [];
  const lessons: Call[] = [];
  const prisma = {
    course: {
      aggregate: async () => ({ _max: { sortOrder: 12 } }),
      upsert: async (args: Call) => {
        courses.push(args);
        return { id: "course-id", title: String(args.create.title) };
      },
    },
    lesson: {
      upsert: async (args: Call) => {
        lessons.push(args);
        return {};
      },
    },
  } as unknown as PrismaClient;
  return { prisma, courses, lessons };
}

const SEEDS = [
  { name: "tenancy", seed: seedTenancyCourse, track: "AI_HOMELAB", count: 6 },
  { name: "talos", seed: seedTalosCourse, track: "AI_HOMELAB", count: 6 },
  { name: "kamaji", seed: seedKamajiCourse, track: "AI_HOMELAB", count: 6 },
  { name: "openfeature", seed: seedOpenFeatureCourse, track: "FOUNDATIONS", count: 6 },
  { name: "graphql-mcp", seed: seedGraphqlMcpCourse, track: "AI_AGENTS", count: 6 },
  { name: "codex-cli", seed: seedCodexCliCourse, track: "AI_AGENTS", count: 7 },
  { name: "k8s-troubleshooting", seed: seedK8sTroubleshootingCourse, track: "AI_HOMELAB", count: 9 },
  { name: "k8s-gitops", seed: seedK8sGitopsCourse, track: "AI_HOMELAB", count: 8 },
  { name: "k8s-corpnet", seed: seedK8sCorpnetCourse, track: "AI_HOMELAB", count: 8 },
  { name: "k8s-traffic", seed: seedK8sTrafficCourse, track: "AI_HOMELAB", count: 7 },
  { name: "k8s-zero-downtime", seed: seedK8sZeroDowntimeCourse, track: "AI_HOMELAB", count: 6 },
  { name: "docker-troubleshooting", seed: seedDockerTroubleshootingCourse, track: "FOUNDATIONS", count: 8 },
  { name: "hermes-production", seed: seedHermesProductionCourse, track: "AI_HOMELAB", count: 4 },
  { name: "scan-sbom-sign", seed: seedScanSbomSignCourse, track: "FOUNDATIONS", count: 6 },
];

describe.each(SEEDS)("$name course seed", ({ seed, track, count }) => {
  it("creates one DRAFT, unannounced course with a cover, and a re-run changes nothing on it", async () => {
    const { prisma, courses } = fakePrisma();
    await seed(prisma);
    expect(courses).toHaveLength(1);
    const [c] = courses;
    expect(c.update).toEqual({});
    expect(c.create.status).toBe("DRAFT");
    expect(c.create.announced).toBe(false);
    expect(c.create.track).toBe(track);
    expect(c.create.sortOrder).toBe(13);
    const slug = String(c.create.slug);
    // <slug>.svg, or <slug>-v2.svg when Cloudflare cached a 404 for the first name (generate-course-covers.mjs `file`)
    const thumb = String(c.create.thumbnailUrl);
    expect(thumb).toMatch(new RegExp(`^/images/courses/${slug}(-v\\d+)?\\.svg$`));
    expect(fs.existsSync(path.join(__dirname, "../../public", thumb))).toBe(true);
    // the narration is a synthetic voice of the author: said on the course page (STANDARD.md)
    expect(String(c.create.description)).toMatch(/synthetic voice made from the author's own voice/);
    expect((c.create.outcomes as string[]).length).toBeGreaterThanOrEqual(5);
    expect((c.create.prerequisites as string[]).length).toBeGreaterThanOrEqual(3);
  });

  it("has its DRAFT lessons, which a re-run refreshes by text only", async () => {
    const { prisma, lessons } = fakePrisma();
    await seed(prisma);
    expect(lessons).toHaveLength(count);
    expect(lessons.map((l) => l.create.sortOrder)).toEqual(Array.from({ length: count }, (_, i) => i));
    expect(String(lessons[0].create.description)).toMatch(/synthetic voice/); // and in the first lesson's notes
    expect(new Set(lessons.map((l) => l.create.slug)).size).toBe(count);
    for (const l of lessons) {
      expect(l.create.status).toBe("DRAFT");
      for (const forbidden of ["status", "videoPlaybackId", "durationSeconds", "transcript"]) {
        expect(l.update).not.toHaveProperty(forbidden);
      }
    }
  });

  it("gives every lesson a description, copyable code and checked links, as plain text", async () => {
    const { prisma, lessons, courses } = fakePrisma();
    await seed(prisma);
    expect(String(courses[0].create.description)).not.toMatch(/\]\(http/);
    for (const l of lessons) {
      expect(String(l.create.description).length).toBeGreaterThan(60);
      expect(String(l.create.description)).not.toMatch(/\]\(http/);
      const snippets = l.create.codeSnippets as { label: string; language: string; code: string }[];
      expect(snippets.length).toBeGreaterThanOrEqual(1);
      for (const s of snippets) {
        expect(s.label.length).toBeGreaterThan(0);
        expect(s.language.length).toBeGreaterThan(0);
        expect(s.code.trim().length).toBeGreaterThan(0);
        // a demo home, a host name or a key must never reach a lesson page
        expect(s.code).not.toMatch(/\/Users\/|lberton|luca-lab|BEGIN [A-Z ]*PRIVATE KEY/i);
      }
      const resources = l.create.resources as { title: string; url: string }[];
      expect(resources.length).toBeGreaterThanOrEqual(2);
      for (const r of resources) {
        expect(r.title.length).toBeGreaterThan(0);
        expect(r.url).toMatch(/^https:\/\//);
      }
    }
  });
});

describe("the seeds together", () => {
  it("use a different course slug each", async () => {
    const slugs = new Set<string>();
    for (const { seed } of SEEDS) {
      const { prisma, courses } = fakePrisma();
      await seed(prisma);
      slugs.add(String(courses[0].create.slug));
    }
    expect(slugs.size).toBe(SEEDS.length);
  });
});
