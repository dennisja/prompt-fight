import { describe, expect, it, vi } from "vitest";

import {
  getCurrentUser,
  requireUser,
  UnauthorizedError,
  type AuthenticatedUser,
} from "@/lib/auth/session";

const SAMPLE_USER: AuthenticatedUser = {
  id: "user-1",
  name: "Judge Whiskers",
  email: "whiskers@example.com",
  image: null,
  creditBalance: 3,
  mode2JudgedRoundsCount: 1,
};

describe("getCurrentUser", () => {
  it("should return null when no session exists", async () => {
    const getSession = vi.fn().mockResolvedValue(null);
    const findUserById = vi.fn();

    const user = await getCurrentUser({
      getHeaders: () => new Headers(),
      getSession,
      findUserById,
    });

    expect(user).toBeNull();
    expect(getSession).toHaveBeenCalledTimes(1);
    expect(findUserById).not.toHaveBeenCalled();
  });

  it("should return null when the session user no longer exists in Prisma", async () => {
    const findUserById = vi.fn().mockResolvedValue(null);

    const user = await getCurrentUser({
      getHeaders: () => new Headers(),
      getSession: vi.fn().mockResolvedValue({ user: { id: "ghost-user" } }),
      findUserById,
    });

    expect(user).toBeNull();
    expect(findUserById).toHaveBeenCalledWith("ghost-user");
  });

  it("should return the full user profile and credit metadata when authenticated", async () => {
    const requestHeaders = new Headers({ cookie: "better-auth.session=abc" });
    const getSession = vi.fn().mockResolvedValue({ user: { id: "user-1" } });
    const findUserById = vi.fn().mockResolvedValue(SAMPLE_USER);

    const user = await getCurrentUser({
      getHeaders: () => requestHeaders,
      getSession,
      findUserById,
    });

    expect(getSession).toHaveBeenCalledWith(requestHeaders);
    expect(findUserById).toHaveBeenCalledWith("user-1");
    expect(user).toEqual(SAMPLE_USER);
  });
});

describe("requireUser", () => {
  it("should return the authenticated user when signed in", async () => {
    const user = await requireUser({
      getHeaders: () => new Headers(),
      getSession: vi.fn().mockResolvedValue({ user: { id: "user-1" } }),
      findUserById: vi.fn().mockResolvedValue(SAMPLE_USER),
    });

    expect(user).toEqual(SAMPLE_USER);
  });

  it("should throw UnauthorizedError when signed out", async () => {
    await expect(
      requireUser({
        getHeaders: () => new Headers(),
        getSession: vi.fn().mockResolvedValue(null),
      })
    ).rejects.toBeInstanceOf(UnauthorizedError);
  });
});
