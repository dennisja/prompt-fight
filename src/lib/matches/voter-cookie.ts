import {
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import type { NextResponse } from "next/server";

import { getEnv } from "@/lib/env";

export const VOTER_COOKIE_NAME = "pf_voter";
const VOTER_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 180;
const DEV_FALLBACK_SECRET = "pf-local-voter-cookie-secret";

export type RequestVoterIdentity = {
  voterKey: string;
  cookieValueToSet: string | null;
};

function getCookieSecret(rawEnv: NodeJS.ProcessEnv = process.env): string {
  return getEnv(rawEnv).BETTER_AUTH_SECRET ?? DEV_FALLBACK_SECRET;
}

export function signVoterToken(
  token: string,
  secret: string = getCookieSecret()
): string {
  return createHmac("sha256", secret).update(token).digest("base64url");
}

export function hashAnonymousVoterToken(token: string): string {
  return `anon:${createHash("sha256").update(token).digest("hex").slice(0, 32)}`;
}

function safeDecodeCookieValue(rawValue: string): string | null {
  if (rawValue.length === 0) return null;
  try {
    return decodeURIComponent(rawValue);
  } catch {
    return null;
  }
}

export function readCookieValue(request: Request, name: string): string | null {
  const header = request.headers.get("cookie");
  if (!header) return null;
  for (const part of header.split(";")) {
    const trimmed = part.trim();
    if (!trimmed.startsWith(`${name}=`)) continue;
    return safeDecodeCookieValue(trimmed.slice(name.length + 1));
  }
  return null;
}

export function verifySignedVoterCookie(
  rawValue: string,
  secret: string = getCookieSecret()
): string | null {
  const dotIndex = rawValue.indexOf(".");
  if (dotIndex <= 0 || dotIndex === rawValue.length - 1) return null;

  const token = rawValue.slice(0, dotIndex);
  const signature = rawValue.slice(dotIndex + 1);
  const expected = signVoterToken(token, secret);

  const actualBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expected);
  if (actualBuf.length !== expectedBuf.length) return null;
  return timingSafeEqual(actualBuf, expectedBuf) ? token : null;
}

/**
 * Resolves a verified anonymous voter key from a cookie value without issuing
 * a new token (safe for read-only Server Components).
 */
export function resolveVoterKeyFromCookieValue(
  rawCookieValue: string | undefined | null,
  rawEnv: NodeJS.ProcessEnv = process.env
): string | null {
  if (!rawCookieValue) return null;
  const decoded = safeDecodeCookieValue(rawCookieValue);
  if (!decoded) return null;
  const verifiedToken = verifySignedVoterCookie(
    decoded,
    getCookieSecret(rawEnv)
  );
  return verifiedToken ? hashAnonymousVoterToken(verifiedToken) : null;
}

/**
 * Resolves the dedupe voter key for an incoming request: authenticated users
 * map to `user:<id>`, while anonymous visitors use a verified HMAC-signed
 * `pf_voter` cookie (issuing a fresh signed cookie when missing or invalid).
 */
export function resolveRequestVoterIdentity(
  request: Request,
  userId: string | null,
  rawEnv: NodeJS.ProcessEnv = process.env
): RequestVoterIdentity {
  if (userId) {
    return {
      voterKey: `user:${userId}`,
      cookieValueToSet: null,
    };
  }

  const secret = getCookieSecret(rawEnv);
  const rawCookie = readCookieValue(request, VOTER_COOKIE_NAME);
  if (rawCookie) {
    const verifiedToken = verifySignedVoterCookie(rawCookie, secret);
    if (verifiedToken) {
      return {
        voterKey: hashAnonymousVoterToken(verifiedToken),
        cookieValueToSet: null,
      };
    }
  }

  const freshToken = randomBytes(18).toString("base64url");
  const signedCookie = `${freshToken}.${signVoterToken(freshToken, secret)}`;
  return {
    voterKey: hashAnonymousVoterToken(freshToken),
    cookieValueToSet: signedCookie,
  };
}

export function applyVoterCookie(
  response: NextResponse,
  cookieValue: string | null,
  rawEnv: NodeJS.ProcessEnv = process.env
): void {
  if (!cookieValue) return;
  response.cookies.set(VOTER_COOKIE_NAME, cookieValue, {
    httpOnly: true,
    sameSite: "lax",
    secure: getEnv(rawEnv).NODE_ENV === "production",
    path: "/",
    maxAge: VOTER_COOKIE_MAX_AGE_SECONDS,
  });
}
