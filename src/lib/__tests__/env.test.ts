import { describe, expect, it } from "vitest";

import { getEnv } from "@/lib/env";

describe("getEnv", () => {
  it("should apply safe defaults when optional variables are omitted or blank", () => {
    const env = getEnv({
      NODE_ENV: "test",
      DATABASE_URL: "   ",
      OPENROUTER_API_KEY: "   ",
    });

    expect(env.NODE_ENV).toBe("test");
    expect(env.NEXT_PUBLIC_APP_URL).toBe("http://localhost:3000");
    expect(env.AI_MOCK_MODE).toBe(false);
    expect(env.DATABASE_URL).toBe(
      "postgresql://postgres:postgres@localhost:5432/prompt_fight?schema=public"
    );
    expect(env.OPENROUTER_API_KEY).toBeUndefined();
    expect(env.OPENAI_API_KEY).toBeUndefined();
    expect(env.GEMINI_API_KEY).toBeUndefined();
    expect(env.GOOGLE_GENERATIVE_AI_API_KEY).toBeUndefined();
    expect(env.XAI_API_KEY).toBeUndefined();
    expect(env.ANTHROPIC_API_KEY).toBeUndefined();
    expect(env.GOOGLE_CLIENT_ID).toBeUndefined();
    expect(env.GOOGLE_CLIENT_SECRET).toBeUndefined();
    expect(env.GITHUB_CLIENT_ID).toBeUndefined();
    expect(env.GITHUB_CLIENT_SECRET).toBeUndefined();
    expect(env.STRIPE_SECRET_KEY).toBeUndefined();
    expect(env.STRIPE_WEBHOOK_SECRET).toBeUndefined();
    expect(env.STRIPE_PRICE_STARTER_50).toBeUndefined();
    expect(env.STRIPE_PRICE_MAIN_EVENT_120).toBeUndefined();
  });

  it("should trim optional OAuth provider credentials when provided", () => {
    const env = getEnv({
      NODE_ENV: "development",
      GOOGLE_CLIENT_ID: "  google-id  ",
      GOOGLE_CLIENT_SECRET: "  google-secret  ",
      GITHUB_CLIENT_ID: "  github-id  ",
      GITHUB_CLIENT_SECRET: "  ",
    });

    expect(env.GOOGLE_CLIENT_ID).toBe("google-id");
    expect(env.GOOGLE_CLIENT_SECRET).toBe("google-secret");
    expect(env.GITHUB_CLIENT_ID).toBe("github-id");
    expect(env.GITHUB_CLIENT_SECRET).toBeUndefined();
  });

  it("should accept postgresql:// and postgres:// DATABASE_URL protocols", () => {
    expect(
      getEnv({
        NODE_ENV: "production",
        DATABASE_URL:
          "postgresql://user:secret@containers.railway.app:6543/railway",
      }).DATABASE_URL
    ).toBe("postgresql://user:secret@containers.railway.app:6543/railway");

    expect(
      getEnv({
        NODE_ENV: "development",
        DATABASE_URL: "postgres://postgres:postgres@localhost:5432/test_db",
      }).DATABASE_URL
    ).toBe("postgres://postgres:postgres@localhost:5432/test_db");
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

  it("should reject malformed URLs, non-Postgres DATABASE_URLs, and invalid boolean flags", () => {
    expect(() =>
      getEnv({
        NODE_ENV: "development",
        NEXT_PUBLIC_APP_URL: "not-a-valid-url",
      })
    ).toThrow(/NEXT_PUBLIC_APP_URL/);

    expect(() =>
      getEnv({
        NODE_ENV: "development",
        DATABASE_URL: "http://localhost:5432/prompt_fight",
      })
    ).toThrow(/DATABASE_URL/);

    expect(() =>
      getEnv({
        NODE_ENV: "development",
        DATABASE_URL: "not-a-database-url",
      })
    ).toThrow(/DATABASE_URL/);

    expect(() =>
      getEnv({
        NODE_ENV: "development",
        AI_MOCK_MODE: "definitely",
      })
    ).toThrow(/AI_MOCK_MODE/);
  });
});
