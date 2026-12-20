import { describe, expect, it } from "vitest";

import { getEnv } from "@/lib/env";

describe("getEnv", () => {
  it("should apply safe defaults when optional variables are omitted or blank", () => {
    const env = getEnv({
      NODE_ENV: "test",
      OPENROUTER_API_KEY: "   ",
    });

    expect(env.NODE_ENV).toBe("test");
    expect(env.NEXT_PUBLIC_APP_URL).toBe("http://localhost:3000");
    expect(env.AI_MOCK_MODE).toBe(false);
    expect(env.OPENROUTER_API_KEY).toBeUndefined();
    expect(env.DATABASE_URL).toBeUndefined();
  });

  it("should parse AI_MOCK_MODE truthy and falsy string flags accurately", () => {
    expect(
      getEnv({ NODE_ENV: "development", AI_MOCK_MODE: "true" }).AI_MOCK_MODE
    ).toBe(true);
    expect(
      getEnv({ NODE_ENV: "development", AI_MOCK_MODE: "1" }).AI_MOCK_MODE
    ).toBe(true);
    expect(
      getEnv({ NODE_ENV: "development", AI_MOCK_MODE: "false" }).AI_MOCK_MODE
    ).toBe(false);
    expect(
      getEnv({ NODE_ENV: "development", AI_MOCK_MODE: "0" }).AI_MOCK_MODE
    ).toBe(false);
  });

  it("should reject malformed URLs and invalid boolean flags", () => {
    expect(() =>
      getEnv({
        NODE_ENV: "development",
        NEXT_PUBLIC_APP_URL: "not-a-valid-url",
      })
    ).toThrow(/NEXT_PUBLIC_APP_URL/);

    expect(() =>
      getEnv({
        NODE_ENV: "development",
        AI_MOCK_MODE: "definitely",
      })
    ).toThrow(/AI_MOCK_MODE/);
  });
});
