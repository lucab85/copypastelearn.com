import { describe, expect, it } from "vitest";
import {
  cdata,
  freeLessonVideoUrls,
  isoDuration,
  videoDescription,
  videoObjectJsonLd,
  xmlEscape,
} from "../../src/lib/video-seo";

describe("isoDuration", () => {
  it("formats minutes and seconds", () => {
    expect(isoDuration(245)).toBe("PT4M5S");
  });
  it("formats hours without empty parts", () => {
    expect(isoDuration(3600)).toBe("PT1H");
    expect(isoDuration(3725)).toBe("PT1H2M5S");
  });
  it("is undefined when the duration is unknown", () => {
    expect(isoDuration(null)).toBeUndefined();
    expect(isoDuration(0)).toBeUndefined();
  });
});

describe("videoDescription", () => {
  it("collapses whitespace", () => {
    expect(videoDescription("a\n\n  b")).toBe("a b");
  });
  it("cuts long text at a word boundary", () => {
    const out = videoDescription("word ".repeat(100), 50);
    expect(out.length).toBeLessThanOrEqual(50);
    expect(out.endsWith("…")).toBe(true);
  });
});

describe("videoObjectJsonLd", () => {
  it("has the fields search engines require", () => {
    const v = videoObjectJsonLd({
      name: "Lesson",
      description: "About the lesson",
      thumbnailUrl: "https://example.com/t.jpg",
      contentUrl: "https://example.com/v.m3u8",
      uploadDate: "2026-11-23T00:00:00.000Z",
      durationSeconds: 840,
      isAccessibleForFree: true,
    });
    expect(v["@type"]).toBe("VideoObject");
    expect(v.thumbnailUrl).toEqual(["https://example.com/t.jpg"]);
    expect(v.duration).toBe("PT14M");
    expect(v.isAccessibleForFree).toBe(true);
  });
  it("omits optional fields that are unknown", () => {
    const v = videoObjectJsonLd({
      name: "Trailer",
      description: "x",
      thumbnailUrl: "https://example.com/t.jpg",
      uploadDate: "2026-11-23T00:00:00.000Z",
    });
    expect("duration" in v).toBe(false);
    expect("contentUrl" in v).toBe(false);
  });
});

describe("free lesson URLs and XML helpers", () => {
  it("builds stable URLs next to the lesson page", () => {
    const u = freeLessonVideoUrls("course", "lesson");
    expect(u.thumbnailUrl).toMatch(/\/courses\/course\/lessons\/lesson\/thumbnail\.jpg$/);
    expect(u.contentUrl).toMatch(/\/courses\/course\/lessons\/lesson\/video\.m3u8$/);
  });
  it("escapes XML and keeps CDATA closed", () => {
    expect(xmlEscape(`a&b<"'>`)).toBe("a&amp;b&lt;&quot;&apos;&gt;");
    expect(cdata("x]]>y")).toBe("<![CDATA[x]]]]><![CDATA[>y]]>");
  });
});
