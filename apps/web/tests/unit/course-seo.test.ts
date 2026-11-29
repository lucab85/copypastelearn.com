import { describe, expect, it } from "vitest";
import { COURSE_SEO, courseSeo } from "@/lib/course-seo";
import { TITLE_MAX } from "@/lib/seo";

const len = (s: string) => [...s].length;

describe("course SEO overrides", () => {
  it("keeps titles within the title budget and descriptions within 120 to 160", () => {
    for (const [slug, seo] of Object.entries(COURSE_SEO)) {
      if (seo.title) {
        expect(len(seo.title), slug).toBeLessThanOrEqual(TITLE_MAX);
        expect(len(seo.title), slug).toBeGreaterThanOrEqual(30);
      }
      if (seo.description) {
        expect(len(seo.description), slug).toBeGreaterThanOrEqual(120);
        expect(len(seo.description), slug).toBeLessThanOrEqual(160);
      }
    }
  });

  it("states no price, lesson count or duration (the page prints those from live data)", () => {
    const text = JSON.stringify(COURSE_SEO);
    expect(text).not.toMatch(/[€$]|EUR|USD/);
    expect(text).not.toMatch(/\b\d+ (lessons?|min|minutes|hours?)\b/i);
  });

  it("gives every question a full-sentence answer", () => {
    for (const seo of Object.values(COURSE_SEO)) {
      for (const item of seo.faq ?? []) {
        expect(item.question.endsWith("?")).toBe(true);
        expect(item.answer.length).toBeGreaterThan(40);
        expect(item.answer.endsWith(".")).toBe(true);
      }
    }
  });

  it("returns null for a course without an entry", () => {
    expect(courseSeo("docker-fundamentals")).toBeNull();
    expect(courseSeo("self-host-postiz")?.title).toContain("Postiz");
  });
});
