import { describe, expect, it, vi } from "vitest";

import {
  buildSocialProviders,
  createAuth,
  getEnabledSocialProviders,
  handleUserCreatedAfter,
  resolveAuthSecret,
} from "@/lib/auth/server";

describe("resolveAuthSecret", () => {
  it("should return BETTER_AUTH_SECRET when explicitly configured", () => {
    const secret = resolveAuthSecret({
      NODE_ENV: "production",
      BETTER_AUTH_SECRET: "super-secret-production-key-at-least-32-chars",
    });

    expect(secret).toBe("super-secret-production-key-at-least-32-chars");
  });

  it("should provide a fallback secret outside production and during next build", () => {
    const devSecret = resolveAuthSecret({
      NODE_ENV: "development",
      BETTER_AUTH_SECRET: undefined,
    });
    const testSecret = resolveAuthSecret({
      NODE_ENV: "test",
      BETTER_AUTH_SECRET: undefined,
    });
    const buildSecret = resolveAuthSecret(
      {
        NODE_ENV: "production",
        BETTER_AUTH_SECRET: undefined,
      },
      "phase-production-build"
    );

    expect(devSecret.length).toBeGreaterThanOrEqual(32);
    expect(testSecret).toBe(devSecret);
    expect(buildSecret).toBe(devSecret);
  });

  it("should throw in production runtime when BETTER_AUTH_SECRET is missing", () => {
    expect(() =>
      resolveAuthSecret({
        NODE_ENV: "production",
        BETTER_AUTH_SECRET: undefined,
      })
    ).toThrow(/BETTER_AUTH_SECRET/);
  });
});

describe("buildSocialProviders & getEnabledSocialProviders", () => {
  it("should omit OAuth providers when credentials are missing or incomplete", () => {
    const providers = buildSocialProviders({
      GOOGLE_CLIENT_ID: "google-only-id",
      GOOGLE_CLIENT_SECRET: undefined,
      GITHUB_CLIENT_ID: undefined,
      GITHUB_CLIENT_SECRET: "github-only-secret",
    });

    expect(providers).toEqual({});
    expect(
      getEnabledSocialProviders({
        NODE_ENV: "test",
        GOOGLE_CLIENT_ID: "google-only-id",
      })
    ).toEqual([]);
  });

  it("should enable Google and GitHub only when both ID and secret are present", () => {
    const rawEnv: NodeJS.ProcessEnv = {
      NODE_ENV: "test",
      GOOGLE_CLIENT_ID: "google-client-id",
      GOOGLE_CLIENT_SECRET: "google-client-secret",
      GITHUB_CLIENT_ID: "github-client-id",
      GITHUB_CLIENT_SECRET: "github-client-secret",
    };

    const providers = buildSocialProviders({
      GOOGLE_CLIENT_ID: "google-client-id",
      GOOGLE_CLIENT_SECRET: "google-client-secret",
      GITHUB_CLIENT_ID: "github-client-id",
      GITHUB_CLIENT_SECRET: "github-client-secret",
    });

    expect(providers).toEqual({
      google: {
        clientId: "google-client-id",
        clientSecret: "google-client-secret",
      },
      github: {
        clientId: "github-client-id",
        clientSecret: "github-client-secret",
      },
    });
    expect(getEnabledSocialProviders(rawEnv)).toEqual(["google", "github"]);
  });
});

describe("handleUserCreatedAfter", () => {
  it("should grant starter credits to the newly created user", async () => {
    const grantCredits = vi.fn().mockResolvedValue({
      isApplied: true,
      balance: 3,
    });

    await handleUserCreatedAfter({ id: "user-123" }, grantCredits);

    expect(grantCredits).toHaveBeenCalledTimes(1);
    expect(grantCredits).toHaveBeenCalledWith("user-123");
  });
});

describe("createAuth", () => {
  it("should configure email/password, optional OAuth providers, and user.create.after hook", () => {
    const authInstance = createAuth({
      NODE_ENV: "test",
      NEXT_PUBLIC_APP_URL: "http://localhost:3105",
      GOOGLE_CLIENT_ID: "g-id",
      GOOGLE_CLIENT_SECRET: "g-secret",
    });

    expect(authInstance.options.emailAndPassword?.enabled).toBe(true);
    expect(authInstance.options.socialProviders?.google).toEqual({
      clientId: "g-id",
      clientSecret: "g-secret",
    });
    expect(authInstance.options.socialProviders?.github).toBeUndefined();
    expect(typeof authInstance.options.databaseHooks?.user?.create?.after).toBe(
      "function"
    );
  });
});
