import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/.well-known/openai-apps-challenge/route";

afterEach(() => vi.unstubAllEnvs());

describe("OpenAI domain verification", () => {
  it("returns exactly the configured token with no whitespace or cache", async () => {
    vi.stubEnv("OPENAI_APP_DOMAIN_CHALLENGE", "synthetic-token_123");
    const result = GET();
    expect(result.status).toBe(200);
    expect(result.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    expect(result.headers.get("cache-control")).toBe("no-store");
    expect(await result.text()).toBe("synthetic-token_123");
  });

  it.each([undefined, "", "token\n", "token\nsecond-token"])(
    "does not serve an unset or invalid token (%j)",
    async (token) => {
      vi.stubEnv("OPENAI_APP_DOMAIN_CHALLENGE", token);
      const result = GET();
      expect(result.status).toBe(404);
      expect(await result.text()).toBe("");
    },
  );
});
