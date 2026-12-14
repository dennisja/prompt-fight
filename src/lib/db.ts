import { PrismaClient } from "@prisma/client";

import { getEnv } from "@/lib/env";

type GlobalPrismaStore = {
  prismaGlobal?: PrismaClient;
};

const defaultGlobalStore = globalThis as unknown as GlobalPrismaStore;

/**
 * Returns a configured PrismaClient instance, caching it on globalThis outside production
 * so Next.js hot reloads do not exhaust PostgreSQL connections.
 */
export function getPrismaClient(
  rawEnv: NodeJS.ProcessEnv = process.env,
  globalStore: GlobalPrismaStore = defaultGlobalStore
): PrismaClient {
  if (globalStore.prismaGlobal) {
    return globalStore.prismaGlobal;
  }

  const env = getEnv(rawEnv);
  const client = new PrismaClient({
    datasourceUrl: env.DATABASE_URL,
    log: env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

  if (env.NODE_ENV !== "production") {
    globalStore.prismaGlobal = client;
  }

  return client;
}

export const prisma: PrismaClient = getPrismaClient();
