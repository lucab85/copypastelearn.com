import { describe, expect, it } from "vitest";
import { placeAt, validateLesson } from "../../scripts/add-lesson";

const L = (id: string, sortOrder: number) => ({ id, sortOrder });

describe("placeAt", () => {
  it("puts a new lesson first and moves every other lesson one place down", () => {
    const lessons = [L("a", 0), L("b", 1), L("c", 2), L("new", 3)];
    expect(placeAt(lessons, "new", 0)).toEqual([L("a", 1), L("b", 2), L("c", 3), L("new", 0)]);
  });

  it("changes nothing on a re-run (already in place)", () => {
    const lessons = [L("new", 0), L("a", 1), L("b", 2), L("c", 3)];
    expect(placeAt(lessons, "new", 0)).toEqual([]);
  });

  it("leaves lessons before the position alone and keeps gaps after the moved block", () => {
    const lessons = [L("a", 0), L("b", 1), L("c", 5), L("new", 9)];
    expect(placeAt(lessons, "new", 1)).toEqual([L("b", 2), L("new", 1)]);
  });

  it("refuses an id that is not in the list", () => {
    expect(() => placeAt([L("a", 0)], "x", 0)).toThrow(/not in the list/);
  });
});

describe("validateLesson", () => {
  const ok = {
    slug: "install-log-in-and-fix-the-errors-that-stop-you",
    title: "Install, log in, and fix the errors that stop you",
    description: "d",
    durationSeconds: 355,
    transcript: "t",
    codeSnippets: [{ label: "Commands of this lesson", language: "bash", code: "claude --version" }],
    resources: [{ title: "Claude Code: setup", url: "https://code.claude.com/docs/en/setup" }],
  };

  it("accepts a complete lesson", () => {
    expect(validateLesson(ok).slug).toBe(ok.slug);
  });

  it("rejects a bad slug, an empty transcript, a non-integer duration and an http link", () => {
    expect(() => validateLesson({ ...ok, slug: "Install Claude" })).toThrow(/slug/);
    expect(() => validateLesson({ ...ok, transcript: " " })).toThrow(/transcript/);
    expect(() => validateLesson({ ...ok, durationSeconds: 354.9 })).toThrow(/durationSeconds/);
    expect(() => validateLesson({ ...ok, resources: [{ title: "x", url: "http://example.com" }] })).toThrow(/https/);
  });
});
