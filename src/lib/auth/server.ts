import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";

import { grantSignupCredits } from "@/lib/credits";
import { prisma } from "@/lib/db";
import { getEnv } from "@/lib/env";

const DEV_AUTH_SECRET_FALLBACK =
  "promptfight-dev-fallback-secret-change-in-production-32b";

export type SocialProviderId = "google" | "github";

type SocialProviderCredentials = {
  clientId: string;
  clientSecret: string;
};

export type SocialProvidersConfig = Partial<
  Record<SocialProviderId, SocialProviderCredentials>
>;

type AuthEnvSlice = Pick<
  ReturnType<typeof getEnv>,
  | "NODE_ENV"
  | "BETTER_AUTH_SECRET"
  | "BETTER_AUTH_URL"
  | "NEXT_PUBLIC_APP_URL"
  | "GOOGLE_CLIENT_ID"
  | "GOOGLE_CLIENT_SECRET"
  | "GITHUB_CLIENT_ID"
  | "GITHUB_CLIENT_SECRET"
>;

/**
 * Resolves the Better Auth signing secret. Requires an explicit secret in production
 * runtime while allowing a safe fallback in dev, test, and Next.js build phases.
 */
export function resolveAuthSecret(
  env: Pick<AuthEnvSlice, "NODE_ENV" | "BETTER_AUTH_SECRET">,
  nextPhase?: string
): string {
  if (env.BETTER_AUTH_SECRET) {
    return env.BETTER_AUTH_SECRET;
  }

  if (env.NODE_ENV === "production" && nextPhase !== "phase-production-build") {
    throw new Error(
      "BETTER_AUTH_SECRET must be configured in production environments."
    );
  }

  return DEV_AUTH_SECRET_FALLBACK;
}

/**
 * Enables each OAuth provider only when both its client ID and client secret are set.
 */
export function buildSocialProviders(
  env: Pick<
    AuthEnvSlice,
    | "GOOGLE_CLIENT_ID"
    | "GOOGLE_CLIENT_SECRET"
    | "GITHUB_CLIENT_ID"
    | "GITHUB_CLIENT_SECRET"
  >
): SocialProvidersConfig {
  const providers: SocialProvidersConfig = {};

  if (env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) {
    providers.google = {
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
    };
  }

  if (env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET) {
    providers.github = {
      clientId: env.GITHUB_CLIENT_ID,
      clientSecret: env.GITHUB_CLIENT_SECRET,
    };
  }

  return providers;
}

/**
 * Lists the OAuth provider IDs enabled by the current environment configuration.
 */
export function getEnabledSocialProviders(
  rawEnv: NodeJS.ProcessEnv = process.env
): SocialProviderId[] {
  const providers = buildSocialProviders(getEnv(rawEnv));
  const enabled: SocialProviderId[] = [];

  if (providers.google) {
    enabled.push("google");
  }
  if (providers.github) {
    enabled.push("github");
  }

  return enabled;
}

/**
 * Grants starter Fight Credits once after Better Auth persists a new user record.
 */
export async function handleUserCreatedAfter(
  user: { id: string },
  grantCredits: (userId: string) => Promise<unknown> = grantSignupCredits
): Promise<void> {
  await grantCredits(user.id);
}

/**
 * Constructs a Better Auth server instance backed by Prisma PostgreSQL.
 */
export function createAuth(rawEnv: NodeJS.ProcessEnv = process.env) {
  const env = getEnv(rawEnv);

  return betterAuth({
    secret: resolveAuthSecret(env, rawEnv.NEXT_PHASE),
    baseURL: env.BETTER_AUTH_URL ?? env.NEXT_PUBLIC_APP_URL,
    database: prismaAdapter(prisma, {
      provider: "postgresql",
    }),
    emailAndPassword: {
      enabled: true,
    },
    socialProviders: buildSocialProviders(env),
    plugins: [nextCookies()],
    databaseHooks: {
      user: {
        create: {
          after: async (user) => {
            await handleUserCreatedAfter(user);
          },
        },
      },
    },
  });
}

export const auth = createAuth();
