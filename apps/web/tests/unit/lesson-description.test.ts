import { describe, expect, it } from "vitest";
import { DESC_MAX, lessonDescription } from "../../src/lib/seo";

const base = {
  title: "BSD sed ignores \\b word boundaries",
  description: "macOS sed silently fails on word boundaries",
  courseTitle: "Lessons Learned Building an AI Studio on a Mac",
  durationSeconds: 130,
  isFree: false,
};

describe("lessonDescription", () => {
  it("starts with the lesson's own description, then says what the page is", () => {
    expect(lessonDescription(base)).toBe(
      "macOS sed silently fails on word boundaries. Video lesson (2 min) in the Lessons Learned Building an AI Studio on a Mac course on CopyPasteLearn."
    );
  });

  it("says that the free lesson needs no account", () => {
    const out = lessonDescription({
      ...base,
      title: "A Talos cluster in Docker",
      description: "Create a Talos cluster in Docker and read its nodes.",
      courseTitle: "Talos Linux on Your Mac",
      durationSeconds: 400,
      isFree: true,
    });
    expect(out).toBe(
      "Create a Talos cluster in Docker and read its nodes. Free video lesson (7 min) of the Talos Linux on Your Mac course: watch it without an account."
    );
  });

  it("never calls a paid lesson free", () => {
    expect(lessonDescription(base)).not.toMatch(/free|without an account/i);
  });

  it("uses the title when the lesson has no description of its own", () => {
    expect(lessonDescription({ ...base, description: null })).toMatch(
      /^BSD sed ignores \\b word boundaries\. Video lesson \(2 min\)/
    );
    expect(lessonDescription({ ...base, description: base.title })).toMatch(
      /^BSD sed ignores \\b word boundaries\. Video lesson/
    );
  });

  it("leaves the length out when it is unknown", () => {
    expect(lessonDescription({ ...base, durationSeconds: null })).not.toMatch(/min\)/);
  });

  it("stays within the limit, also with a long description", () => {
    const long = lessonDescription({ ...base, description: "word ".repeat(80).trim() });
    expect([...long].length).toBeLessThanOrEqual(DESC_MAX);
    expect(long.endsWith("…")).toBe(true);
    for (const isFree of [true, false]) {
      const out = lessonDescription({
        ...base,
        isFree,
        description: "Install the tools, pin their versions and check that the model answers before anything else.",
      });
      expect([...out].length).toBeLessThanOrEqual(DESC_MAX);
    }
  });
});
