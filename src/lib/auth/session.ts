import { headers } from "next/headers";

import { auth } from "@/lib/auth/server";
import { prisma } from "@/lib/db";

export type AuthenticatedUser = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  creditBalance: number;
  mode2JudgedRoundsCount: number;
};

type SessionLookupResult = {
  user?: {
    id: string;
  };
} | null;

type SessionDependencies = {
  getHeaders?: () => Promise<Headers> | Headers;
  getSession?: (requestHeaders: Headers) => Promise<SessionLookupResult>;
  findUserById?: (userId: string) => Promise<AuthenticatedUser | null>;
};

/**
 * Thrown by server routes and actions when a request has no valid user session.
 * A class is used so callers can map it to HTTP 401 via `instanceof`.
 */
export class UnauthorizedError extends Error {
  readonly code = "UNAUTHORIZED";

  constructor(message = "Authentication required.") {
    super(message);
    this.name = "UnauthorizedError";
  }
}

async function defaultFindUserById(
  userId: string
): Promise<AuthenticatedUser | null> {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      creditBalance: true,
      mode2JudgedRoundsCount: true,
    },
  });
}

/**
 * Reads the Better Auth session from incoming request headers and loads the
 * corresponding user record with credit balance metadata, or `null` if signed out.
 */
export async function getCurrentUser(
  deps: SessionDependencies = {}
): Promise<AuthenticatedUser | null> {
  const requestHeaders = deps.getHeaders
    ? await deps.getHeaders()
    : await headers();

  const session = deps.getSession
    ? await deps.getSession(requestHeaders)
    : await auth.api.getSession({ headers: requestHeaders });

  const userId = session?.user?.id;
  if (!userId) {
    return null;
  }

  const findUser = deps.findUserById ?? defaultFindUserById;
  return (await findUser(userId)) ?? null;
}

/**
 * Returns the authenticated user or throws {@link UnauthorizedError} when signed out.
 */
export async function requireUser(
  deps: SessionDependencies = {}
): Promise<AuthenticatedUser> {
  const user = await getCurrentUser(deps);
  if (!user) {
    throw new UnauthorizedError();
  }
  return user;
}
